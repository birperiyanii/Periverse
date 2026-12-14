import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, FlatList, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, flagOn } from '../context';
import { api, media, fmtNum } from '../api';
import { ACCENT } from '../theme';
import { Avatar, Soon, Btn, Header } from '../components/ui';
import { usePostActions, sharePost, PostMenu, deletePostFlow } from '../components/PostCard';

function RailBtn({ icon, label, color, onPress }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={{ alignItems: 'center', minWidth: 44 }}>
      <Ionicons name={icon} size={31} color={color || '#fff'} style={{ textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 3 }} />
      {label ? <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700', marginTop: 3, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 }}>{label}</Text> : null}
    </Pressable>
  );
}

function Reel({ post: initial, height, active, muted, onRemoved }) {
  const { openComments, push, toast } = useApp();
  const insets = useSafeAreaInsets();
  const [post, setPost] = useState(initial);
  const [paused, setPaused] = useState(false);
  const [menu, setMenu] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [progress, setProgress] = useState(0);
  const [following, setFollowing] = useState(!!initial.followingAuthor);
  const viewed = useRef(false);
  const actions = usePostActions(post, setPost);
  const player = useVideoPlayer(media(post.mediaUrl), (p) => { p.loop = true; p.muted = true; });
  useEffect(() => { try { player.muted = muted; } catch {} }, [muted]);
  useEffect(() => {
    try {
      if (active && !paused) player.play(); else player.pause();
      if (!active) { player.currentTime = 0; setPaused(false); }
    } catch {}
    if (active && !viewed.current) { viewed.current = true; api('POST', `/api/posts/${post.id}/view`).catch(() => {}); }
  }, [active, paused]);
  useEffect(() => {
    if (!active) return;
    const iv = setInterval(() => { try { const d = player.duration; if (d > 0) setProgress(Math.min(1, player.currentTime / d)); } catch {} }, 250);
    return () => clearInterval(iv);
  }, [active]);
  const follow = async () => {
    try { await api('POST', `/api/users/${encodeURIComponent(post.author.username)}/follow`); setFollowing(true); toast(`@${post.author.username} takip ediliyor.`); }
    catch (e) { toast(e.message); }
  };
  const bottom = insets.bottom + 108;
  const capText = [post.title, post.caption].filter(Boolean).join(' · ');
  return (
    <View style={{ height, backgroundColor: '#000' }}>
      <Pressable style={{ flex: 1 }} onPress={() => setPaused(!paused)}>
        <VideoView player={player} style={{ width: '100%', height: '100%' }} contentFit="cover" nativeControls={false} />
        {paused ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={70} color="rgba(255,255,255,0.85)" /></View> : null}
      </Pressable>
      <View style={{ position: 'absolute', right: 8, bottom, alignItems: 'center', gap: 18 }}>
        <RailBtn icon={post.liked ? 'heart' : 'heart-outline'} color={post.liked ? ACCENT : null} label={post.likeCount ? fmtNum(post.likeCount) : 'Beğen'} onPress={actions.like} />
        <RailBtn icon="chatbubble-outline" label={fmtNum(post.commentCount || 0)} onPress={() => openComments(post, (n) => setPost((p) => ({ ...p, commentCount: n })))} />
        <RailBtn icon={post.reposted ? 'repeat' : 'repeat-outline'} label={fmtNum(post.repostCount || 0)} onPress={actions.repost} />
        <RailBtn icon="paper-plane-outline" onPress={() => sharePost(post)} />
        <RailBtn icon={post.saved ? 'bookmark' : 'bookmark-outline'} onPress={actions.save} />
        <RailBtn icon="reorder-two-outline" onPress={() => setMenu(true)} />
      </View>
      <View style={{ position: 'absolute', left: 14, right: 80, bottom }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable onPress={() => push({ screen: 'profile', username: post.author.username })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar user={post.author} size={38} />
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 }}>{post.author.username}</Text>
          </Pressable>
          {!post.mine && !following ? (
            <Pressable onPress={follow} style={{ borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.75)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: 'rgba(0,0,0,0.15)' }}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>Takip et</Text>
            </Pressable>
          ) : null}
        </View>
        {capText ? <Text numberOfLines={expanded ? 8 : 2} style={{ color: '#fff', marginTop: 8, lineHeight: 19, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 }}>{capText}</Text> : null}
        {capText.length > 60 ? <Text onPress={() => setExpanded(!expanded)} style={{ color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>{expanded ? 'Daha az' : 'Devamını gör'}</Text> : null}
      </View>
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: insets.bottom + 88, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' }}>
        <View style={{ height: '100%', width: `${Math.round(progress * 100)}%`, backgroundColor: '#fff' }} />
      </View>
      <PostMenu visible={menu} onClose={() => setMenu(false)} post={post} actions={actions} onDelete={() => deletePostFlow(post, toast, (p, what) => { if (what === 'removed') onRemoved(p); })} />
    </View>
  );
}

export default function WatchScreen({ visible }) {
  const { c, config, openCreate, muted, setMuted, refreshKey } = useApp();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const [filter, setFilter] = useState('default');
  const [posts, setPosts] = useState(null);
  const [next, setNext] = useState(null);
  const [active, setActive] = useState(0);
  const loading = useRef(false);

  const load = async (reset) => {
    if (loading.current || (!reset && !next)) return;
    loading.current = true;
    try {
      const q = (filter === 'following' ? 'filter=following' : '') + (!reset && next ? '&before=' + next : '');
      const r = await api('GET', '/api/watch?' + q);
      setPosts((p) => (reset ? r.posts : [...(p || []), ...r.posts])); setNext(r.nextBefore);
      if (reset) setActive(0);
    } catch (e) { if (reset) setPosts([]); } finally { loading.current = false; }
  };
  useEffect(() => { if (flagOn(config, 'module_vertical_video')) { setPosts(null); load(true); } }, [refreshKey, filter]);
  const onViewable = useRef(({ viewableItems }) => { if (viewableItems[0]) setActive(viewableItems[0].index); }).current;
  const viewCfg = useRef({ itemVisiblePercentThreshold: 70 }).current;

  if (!flagOn(config, 'module_vertical_video')) {
    return <View style={{ flex: 1, backgroundColor: c.bg }}><Header title="Seyret" /><Soon icon="film-outline" title="Seyret" text="Dikey video akışı henüz açık değil." phase={3} /></View>;
  }
  const Tab = ({ k, label }) => (
    <Pressable onPress={() => setFilter(k)} hitSlop={6}>
      <Text style={{ color: filter === k ? '#fff' : 'rgba(255,255,255,0.6)', fontSize: 21, fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4 }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {visible ? <StatusBar barStyle="light-content" /> : null}
      {height > 0 && posts && posts.length ? (
        <FlatList key={filter} data={posts} keyExtractor={(p) => String(p.id)} pagingEnabled showsVerticalScrollIndicator={false}
          decelerationRate="fast" snapToInterval={height} snapToAlignment="start"
          getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
          renderItem={({ item, index }) => <Reel post={item} height={height} active={visible && index === active} muted={muted} onRemoved={(p) => setPosts((l) => l.filter((x) => x.id !== p.id))} />}
          onViewableItemsChanged={onViewable} viewabilityConfig={viewCfg}
          onEndReached={() => load(false)} onEndReachedThreshold={1.5} windowSize={3} initialNumToRender={2} maxToRenderPerBatch={2} />
      ) : posts && !posts.length ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
          <Ionicons name="film-outline" size={56} color="rgba(255,255,255,0.7)" />
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 10 }}>{filter === 'following' ? 'Takip ettiklerinden video yok' : 'Henüz dikey video yok'}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.7)', marginTop: 4, marginBottom: 14, textAlign: 'center' }}>{filter === 'following' ? 'Takip ettiğin kişiler dikey video paylaşınca burada görünür.' : 'İlk dikey videoyu sen paylaş.'}</Text>
          <Btn primary title="Video paylaş" onPress={openCreate} />
        </View>
      ) : null}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 6, left: 6, right: 6, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable onPress={openCreate} hitSlop={8} style={{ padding: 6 }}><Ionicons name="add" size={30} color="#fff" /></Pressable>
        <Tab k="default" label="Senin için" />
        <Tab k="following" label="Arkadaşlar" />
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => setMuted(!muted)} hitSlop={8} style={{ padding: 8 }}><Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={24} color="#fff" /></Pressable>
      </View>
    </View>
  );
}
