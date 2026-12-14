import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, FlatList, Image, RefreshControl } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useApp } from '../context';
import { api, media, timeAgo } from '../api';
import { Header, Avatar, Btn, Empty, Loading } from '../components/ui';

const LABEL = { like: 'gönderini beğendi.', comment: 'yorum yaptı:', repost: 'gönderini yeniden paylaştı.', follow: 'seni takip etmeye başladı.' };

export default function ActivityScreen({ onBack }) {
  const { c, push, openPost, toast, setActivityNew } = useApp();
  const [items, setItems] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const load = async () => {
    try {
      const r = await api('GET', '/api/activity'); setItems(r.items);
      await AsyncStorage.setItem('pv_act_seen', String(Date.now())); setActivityNew(0);
    } catch (e) { setItems([]); toast(e.message); }
  };
  useEffect(() => { load(); }, []);
  const follow = async (a) => {
    try { await api('POST', `/api/users/${encodeURIComponent(a.user.username)}/follow`); setItems((l) => l.map((x) => (x.user.id === a.user.id ? { ...x, following: true } : x))); }
    catch (e) { toast(e.message); }
  };
  const openItem = async (a) => {
    if (!a.post) return push({ screen: 'profile', username: a.user.username });
    try { const r = await api('GET', `/api/posts/${a.post.id}`); openPost(r.post); } catch (e) { toast(e.message); }
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title="Bildirimler" onBack={onBack} />
      {items === null ? <Loading /> : (
        <FlatList data={items} keyExtractor={(a, i) => a.type + a.createdAt + i}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={c.text} />}
          ListEmptyComponent={<Empty icon="heart-outline" title="Henüz bildirim yok" text="Beğeniler, yorumlar, yeniden paylaşımlar ve yeni takipçiler burada görünür." />}
          renderItem={({ item: a }) => (
            <Pressable onPress={() => openItem(a)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
              <Pressable onPress={() => push({ screen: 'profile', username: a.user.username })}><Avatar user={a.user} size={44} /></Pressable>
              <Text style={{ flex: 1, color: c.text, fontSize: 14, lineHeight: 19 }}>
                <Text style={{ fontWeight: '700' }}>{a.user.username}</Text> {LABEL[a.type]}{a.body ? ' ' + a.body : ''} <Text style={{ color: c.muted }}>{timeAgo(a.createdAt)}</Text>
              </Text>
              {a.type === 'follow'
                ? (a.following ? <Text style={{ color: c.muted, fontSize: 13 }}>Takiptesin</Text> : <Btn small primary title="Takip et" onPress={() => follow(a)} />)
                : a.post ? (a.post.thumbUrl
                  ? <Image source={{ uri: media(a.post.thumbUrl) }} style={{ width: 46, height: 46, borderRadius: 8, backgroundColor: c.hi }} />
                  : <View style={{ width: 46, height: 46, borderRadius: 8, backgroundColor: c.hi, padding: 4 }}><Text numberOfLines={3} style={{ color: c.muted, fontSize: 9 }}>{a.post.text}</Text></View>) : null}
            </Pressable>
          )}
          contentContainerStyle={{ paddingBottom: 110 }} />
      )}
    </View>
  );
}
