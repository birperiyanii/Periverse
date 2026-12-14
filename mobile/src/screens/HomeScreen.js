import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, FlatList, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp, flagOn } from '../context';
import { api } from '../api';
import PostCard from '../components/PostCard';
import StoriesBar from '../components/StoriesBar';
import { Header3, IconBtn, Empty, Soon, Loading, Sheet, SoonTag } from '../components/ui';

const FEEDS = [['default', 'Senin için'], ['following', 'Takip ettiklerin'], ['photos', 'Fotoğraflar'], ['videos', 'Videolar'], ['text', 'Metinler']];

export default function HomeScreen({ visible }) {
  const { c, config, openCreate, push, activityNew, refreshKey } = useApp();
  const [filter, setFilter] = useState('default');
  const [menu, setMenu] = useState(false);
  const [posts, setPosts] = useState(null);
  const [soon, setSoon] = useState(null);
  const [next, setNext] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [storyKey, setStoryKey] = useState(0);
  const loadingMore = useRef(false);

  const load = useCallback(async (reset = true) => {
    if (!reset && (!next || loadingMore.current)) return;
    loadingMore.current = true;
    try {
      const q = 'filter=' + encodeURIComponent(filter) + (!reset && next ? '&before=' + next : '');
      const r = await api('GET', '/api/feed?' + q);
      setSoon(r.soon ? r.phase || 4 : null);
      setPosts((p) => (reset ? r.posts : [...(p || []), ...r.posts]));
      setNext(r.nextBefore);
    } catch (e) { if (reset) { setPosts([]); setSoon(null); } }
    finally { loadingMore.current = false; }
  }, [filter, next]);

  useEffect(() => { setPosts(null); load(true); }, [filter, refreshKey]);
  const onRefresh = async () => { setRefreshing(true); setStoryKey((k) => k + 1); await load(true); setRefreshing(false); };

  const viewCfg = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewable = useRef(({ viewableItems }) => {
    const v = viewableItems.find((x) => x.item && x.item.kind === 'video');
    setActiveId(v ? v.item.id : null);
  }).current;

  const onRemoved = (p, what) => {
    if (what === 'removed') setPosts((l) => (l || []).filter((x) => x.id !== p.id));
    else load(true);
  };
  const title = FEEDS.find(([k]) => k === filter)[1];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header3
        left={<IconBtn name="add" size={30} onPress={openCreate} label="Oluştur" />}
        center={<Pressable onPress={() => setMenu(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6 }}>
          <Text style={{ color: c.text, fontSize: 21, fontWeight: '800', letterSpacing: -0.3 }}>{title}</Text>
          <Ionicons name="chevron-down" size={18} color={c.text} />
        </Pressable>}
        right={<IconBtn name="heart-outline" onPress={() => push({ screen: 'activity' })} label="Bildirimler" dot={activityNew > 0} />} />
      <FlatList
        data={soon ? [] : posts || []}
        keyExtractor={(p) => String(p.id)}
        renderItem={({ item }) => <PostCard post={item} active={visible && item.id === activeId} onRemoved={onRemoved} />}
        ListHeaderComponent={<StoriesBar refreshKey={storyKey + refreshKey} />}
        ListEmptyComponent={posts === null ? <Loading /> : soon ? <Soon icon="document-text-outline" title="Metin akışı" text="Metin gönderileri henüz herkese açık değil. Yeterli içerik birikince açılacak." phase={soon} />
          : <Empty icon="camera-outline" title="Henüz gönderi yok" text={filter === 'following' ? 'Takip ettiğin kişilerin gönderileri burada görünür.' : 'İlk gönderiyi paylaşmak için sol üstteki + butonuna dokun.'} />}
        onEndReached={() => load(false)} onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.text} />}
        viewabilityConfig={viewCfg} onViewableItemsChanged={onViewable}
        contentContainerStyle={{ paddingBottom: 110 }}
        removeClippedSubviews windowSize={7}
      />
      <Sheet visible={menu} onClose={() => setMenu(false)} title="Akış">
        {FEEDS.map(([k, l]) => {
          const locked = k === 'text' && !flagOn(config, 'module_text_stream');
          return (
            <Pressable key={k} disabled={locked} onPress={() => { setMenu(false); setFilter(k); }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderColor: c.line, opacity: locked ? 0.5 : 1 }}>
              <Text style={{ color: c.text, fontSize: 16, fontWeight: '600', flex: 1 }}>{l}</Text>
              {locked ? <SoonTag phase={4} /> : filter === k ? <Ionicons name="checkmark" size={22} color={c.text} /> : null}
            </Pressable>
          );
        })}
      </Sheet>
    </View>
  );
}
