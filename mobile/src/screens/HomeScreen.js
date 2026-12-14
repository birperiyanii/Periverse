import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, FlatList, RefreshControl, ScrollView } from 'react-native';
import { useApp, flagOn } from '../context';
import { api } from '../api';
import PostCard from '../components/PostCard';
import StoriesBar from '../components/StoriesBar';
import { Header, IconBtn, Logo, Empty, Soon, Loading, SoonTag } from '../components/ui';

const CHIPS = [['default', 'Akış'], ['following', 'Takip'], ['photos', 'Fotoğraflar'], ['videos', 'Videolar'], ['text', 'Metinler']];

export default function HomeScreen({ visible }) {
  const { c, config, openCreate, setTab, unread, refreshKey } = useApp();
  const [filter, setFilter] = useState('default');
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

  const header = (
    <View>
      <StoriesBar refreshKey={storyKey + refreshKey} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 10, gap: 8 }}>
        {CHIPS.map(([k, l]) => {
          const on = filter === k;
          return (
            <Pressable key={k} onPress={() => setFilter(k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18, backgroundColor: on ? c.chipOnBg : c.field, borderWidth: 1, borderColor: on ? 'transparent' : c.line }}>
              <Text style={{ color: on ? c.chipOnText : c.text, fontWeight: '600', fontSize: 13 }}>{l}</Text>
              {k === 'text' && !flagOn(config, 'module_text_stream') ? <SoonTag text="Faz 4" /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header left={<View style={{ flex: 1, paddingLeft: 8 }}><Logo /></View>} right={<>
        <IconBtn name="add-circle-outline" onPress={openCreate} label="Oluştur" />
        <IconBtn name="paper-plane-outline" onPress={() => setTab('messages')} label="Mesajlar" badge={unread} />
      </>} />
      <FlatList
        data={soon ? [] : posts || []}
        keyExtractor={(p) => String(p.id)}
        renderItem={({ item }) => <PostCard post={item} active={visible && item.id === activeId} onRemoved={onRemoved} />}
        ListHeaderComponent={header}
        ListEmptyComponent={posts === null ? <Loading /> : soon ? <Soon icon="document-text-outline" title="Metin akışı" text="Metin gönderileri henüz herkese açık değil. Yeterli içerik birikince açılacak." phase={soon} />
          : <Empty icon="camera-outline" title="Henüz gönderi yok" text={filter === 'following' ? 'Takip ettiğin kişilerin gönderileri burada görünür.' : 'İlk gönderiyi paylaşmak için + butonuna dokun.'} />}
        onEndReached={() => load(false)} onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.text} />}
        viewabilityConfig={viewCfg} onViewableItemsChanged={onViewable}
        contentContainerStyle={{ paddingBottom: 110 }}
        removeClippedSubviews windowSize={7}
      />
    </View>
  );
}
