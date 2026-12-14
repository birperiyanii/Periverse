import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, FlatList, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, flagOn } from '../context';
import { api, media, fmtNum } from '../api';
import { ACCENT } from '../theme';
import { Avatar, UserName, Soon, Btn, Header, MenuSheet } from '../components/ui';
import { useLike, sharePost } from '../components/PostCard';

function Reel({ post: initial, height, active, muted, onRemoved }) {
  const { me, openComments, push, toast } = useApp();
  const insets = useSafeAreaInsets();
  const [post, setPost] = useState(initial);
  const [paused, setPaused] = useState(false);
  const [menu, setMenu] = useState(false);
  const like = useLike(post, setPost);
  const player = useVideoPlayer(media(post.mediaUrl), (p) => { p.loop = true; p.muted = true; });
  useEffect(() => { try { player.muted = muted; } catch {} }, [muted]);
  useEffect(() => {
    try {
      if (active && !paused) player.play();
      else player.pause();
      if (!active) { player.currentTime = 0; setPaused(false); }
    } catch {}
  }, [active, paused]);
  const remove = async () => {
    try {
      const r = await api('DELETE', `/api/posts/${post.id}`);
      onRemoved(post);
      toast('Gönderi silindi.', { action: 'Geri Al', until: r.undoUntil, onAction: async () => { try { await api('POST', `/api/posts/${post.id}/restore`); toast('Geri alındı. Yenilemek için sekmeye tekrar dokun.'); } catch (e) { toast(e.message); } } });
    } catch (e) { toast(e.message); }
  };
  const bottom = insets.bottom + 100;
  return (
    <View style={{ height, backgroundColor: '#000' }}>
      <Pressable style={{ flex: 1 }} onPress={() => setPaused(!paused)}>
        <VideoView player={player} style={{ width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} />
        {paused ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={70} color="rgba(255,255,255,0.85)" /></View> : null}
      </Pressable>
      <View style={{ position: 'absolute', right: 10, bottom, alignItems: 'center', gap: 18 }}>
        <Pressable onPress={like} style={{ alignItems: 'center' }} hitSlop={6}>
          <Ionicons name={post.liked ? 'heart' : 'heart-outline'} size={32} color={post.liked ? ACCENT : '#fff'} />
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{fmtNum(post.likeCount)}</Text>
        </Pressable>
        <Pressable onPress={() => openComments(post, (n) => setPost((p) => ({ ...p, commentCount: n })))} style={{ alignItems: 'center' }} hitSlop={6}>
          <Ionicons name="chatbubble-outline" size={29} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{fmtNum(post.commentCount)}</Text>
        </Pressable>
        <Pressable onPress={() => sharePost(post)} style={{ alignItems: 'center' }} hitSlop={6}>
          <Ionicons name="paper-plane-outline" size={28} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>Paylaş</Text>
        </Pressable>
        {me && (post.mine || me.role === 'owner') ? <Pressable onPress={() => setMenu(true)} hitSlop={6}><Ionicons name="ellipsis-horizontal" size={26} color="#fff" /></Pressable> : null}
      </View>
      <View style={{ position: 'absolute', left: 14, right: 80, bottom }}>
        <Pressable onPress={() => push({ screen: 'profile', username: post.author.username })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Avatar user={post.author} size={34} />
          <Text style={{ color: '#fff', fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 }}>{post.author.username}</Text>
        </Pressable>
        {post.title ? <Text style={{ color: '#fff', fontWeight: '700', marginTop: 6, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 }}>{post.title}</Text> : null}
        {post.caption ? <Text style={{ color: '#fff', marginTop: 4, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 }} numberOfLines={3}>{post.caption}</Text> : null}
      </View>
      <MenuSheet visible={menu} onClose={() => setMenu(false)} items={[{ label: post.mine ? 'Sil' : 'Sil (moderasyon)', danger: true, onPress: remove }, { label: 'Vazgeç', muted: true }]} />
    </View>
  );
}

export default function WatchScreen({ visible }) {
  const { c, config, openCreate, muted, setMuted, refreshKey } = useApp();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const [posts, setPosts] = useState(null);
  const [next, setNext] = useState(null);
  const [active, setActive] = useState(0);
  const loading = useRef(false);

  const load = async (reset) => {
    if (loading.current || (!reset && !next)) return;
    loading.current = true;
    try {
      const r = await api('GET', '/api/watch' + (!reset && next ? '?before=' + next : ''));
      setPosts((p) => (reset ? r.posts : [...(p || []), ...r.posts])); setNext(r.nextBefore);
    } catch (e) { if (reset) setPosts([]); } finally { loading.current = false; }
  };
  useEffect(() => { if (flagOn(config, 'module_vertical_video')) load(true); }, [refreshKey]);
  const onViewable = useRef(({ viewableItems }) => { if (viewableItems[0]) setActive(viewableItems[0].index); }).current;
  const viewCfg = useRef({ itemVisiblePercentThreshold: 70 }).current;

  if (!flagOn(config, 'module_vertical_video')) {
    return <View style={{ flex: 1, backgroundColor: c.bg }}><Header title="Seyret" /><Soon icon="film-outline" title="Seyret" text="Dikey video akışı henüz açık değil." phase={3} /></View>;
  }
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {visible ? <StatusBar barStyle="light-content" /> : null}
      {height > 0 && posts && posts.length ? (
        <FlatList data={posts} keyExtractor={(p) => String(p.id)} pagingEnabled showsVerticalScrollIndicator={false}
          decelerationRate="fast" snapToInterval={height} snapToAlignment="start"
          getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
          renderItem={({ item, index }) => <Reel post={item} height={height} active={visible && index === active} muted={muted} onRemoved={(p) => setPosts((l) => l.filter((x) => x.id !== p.id))} />}
          onViewableItemsChanged={onViewable} viewabilityConfig={viewCfg}
          onEndReached={() => load(false)} onEndReachedThreshold={1.5} windowSize={3} initialNumToRender={2} maxToRenderPerBatch={2} />
      ) : posts && !posts.length ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
          <Ionicons name="film-outline" size={56} color="rgba(255,255,255,0.7)" />
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 10 }}>Henüz dikey video yok</Text>
          <Text style={{ color: 'rgba(255,255,255,0.7)', marginTop: 4, marginBottom: 14 }}>İlk dikey videoyu sen paylaş.</Text>
          <Btn primary title="Video paylaş" onPress={openCreate} />
        </View>
      ) : null}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 6, left: 16, right: 8, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontSize: 20, fontWeight: '700', flex: 1, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 3 }}>Seyret</Text>
        <Pressable onPress={() => setMuted(!muted)} hitSlop={8} style={{ padding: 8 }}><Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={24} color="#fff" /></Pressable>
        <Pressable onPress={openCreate} hitSlop={8} style={{ padding: 8 }}><Ionicons name="camera-outline" size={25} color="#fff" /></Pressable>
      </View>
    </View>
  );
}
