import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, FlatList, Image, TextInput, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context';
import { api, media } from '../api';
import { Header, IconBtn, Avatar, UserName, Empty, Loading } from '../components/ui';

export function GridCell({ post, size, onPress }) {
  const { c } = useApp();
  const thumb = post.kind === 'photo' ? media(post.mediaUrl) : post.kind === 'video' ? media(post.thumbUrl) : null;
  return (
    <Pressable onPress={() => onPress(post)} style={{ width: size, height: size, backgroundColor: c.hi, margin: 1 }}>
      {thumb ? <Image source={{ uri: thumb }} style={{ width: '100%', height: '100%' }} /> : null}
      {post.kind === 'video' && !thumb ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111' }}><Ionicons name="play" size={28} color="#fff" /></View> : null}
      {post.kind === 'text' ? <View style={{ flex: 1, padding: 8, justifyContent: 'center' }}><Text style={{ color: c.text, fontSize: 12, textAlign: 'center' }} numberOfLines={6}>{post.text}</Text></View> : null}
      {post.kind !== 'photo' ? <View style={{ position: 'absolute', top: 6, right: 6 }}><Ionicons name={post.kind === 'video' ? 'film-outline' : 'text-outline'} size={16} color={post.kind === 'video' ? '#fff' : c.muted} /></View> : null}
    </Pressable>
  );
}

export default function ExploreScreen() {
  const { c, openPost, push, setTab, unread } = useApp();
  const { width } = useWindowDimensions();
  const size = Math.floor(width / 3) - 2;
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const tmr = useRef(null);

  const load = async (query) => {
    setData(null);
    try { setData(await api('GET', '/api/explore' + (query ? '?q=' + encodeURIComponent(query) : ''))); }
    catch (e) { setData({ users: [], posts: [], error: e.message }); }
  };
  useEffect(() => { load(''); }, []);
  const onChange = (t) => { setQ(t); clearTimeout(tmr.current); tmr.current = setTimeout(() => load(t.trim()), 300); };

  const users = (data && data.users) || [];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title="Keşfet" right={<IconBtn name="paper-plane-outline" onPress={() => setTab('messages')} badge={unread} label="Mesajlar" />} />
      <View style={{ padding: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.field, borderRadius: 14, paddingHorizontal: 12, borderWidth: 1, borderColor: c.line }}>
          <Ionicons name="search" size={18} color={c.muted} />
          <TextInput value={q} onChangeText={onChange} placeholder="Ara: kişi, açıklama, #etiket" placeholderTextColor={c.muted} autoCapitalize="none" style={{ flex: 1, color: c.text, paddingVertical: 11 }} />
          {q ? <Pressable onPress={() => onChange('')} hitSlop={8}><Ionicons name="close-circle" size={18} color={c.muted} /></Pressable> : null}
        </View>
      </View>
      {data === null ? <Loading /> : (
        <FlatList
          data={data.posts}
          numColumns={3}
          keyExtractor={(p) => String(p.id)}
          renderItem={({ item }) => <GridCell post={item} size={size} onPress={(p) => openPost(p, () => load(q.trim()))} />}
          ListHeaderComponent={users.length ? (
            <View style={{ paddingBottom: 8 }}>
              <Text style={{ color: c.muted, fontWeight: '700', fontSize: 12, marginHorizontal: 14, marginBottom: 4 }}>HESAPLAR</Text>
              {users.map((u) => (
                <Pressable key={u.id} onPress={() => push({ screen: 'profile', username: u.username })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8 }}>
                  <Avatar user={u} size={44} />
                  <View><UserName user={u} /><Text style={{ color: c.muted, fontSize: 13 }}>{u.displayName}</Text></View>
                </Pressable>
              ))}
              {data.posts.length ? <Text style={{ color: c.muted, fontWeight: '700', fontSize: 12, marginHorizontal: 14, marginTop: 10 }}>GÖNDERİLER</Text> : null}
            </View>
          ) : null}
          ListEmptyComponent={users.length ? null : <Empty icon="search" title={q ? 'Sonuç yok' : 'Keşfedilecek bir şey yok'} text={data.error || (q ? `"${q}" için bir şey bulunamadı.` : 'Gönderiler paylaşıldıkça burada görünecek.')} />}
          contentContainerStyle={{ paddingBottom: 110 }}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </View>
  );
}
