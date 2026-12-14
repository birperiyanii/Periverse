import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, FlatList, Image, TextInput, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context';
import { api, media, fmtNum } from '../api';
import { Avatar, UserName, Empty, Loading, Sheet } from '../components/ui';

// Dikey (3:4) ızgara hücresi — videolarda izlenme sayısı
export function GridCell({ post, size, onPress }) {
  const { c } = useApp();
  const h = Math.round(size * 4 / 3);
  const thumb = post.kind === 'photo' ? media(post.mediaUrl) : post.kind === 'video' ? media(post.thumbUrl) : null;
  return (
    <Pressable onPress={() => onPress(post)} style={{ width: size, height: h, backgroundColor: c.hi, margin: 1 }}>
      {thumb ? <Image source={{ uri: thumb }} style={{ width: '100%', height: '100%' }} /> : null}
      {post.kind === 'video' && !thumb ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111' }}><Ionicons name="play" size={28} color="#fff" /></View> : null}
      {post.kind === 'text' ? <View style={{ flex: 1, padding: 8, justifyContent: 'center' }}><Text style={{ color: c.text, fontSize: 12, textAlign: 'center' }} numberOfLines={8}>{post.text}</Text></View> : null}
      {post.kind === 'video' ? (
        <>
          <View style={{ position: 'absolute', top: 6, right: 6 }}><Ionicons name="film-outline" size={17} color="#fff" /></View>
          <View style={{ position: 'absolute', left: 7, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="eye-outline" size={15} color="#fff" />
            <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 3 }}>{fmtNum(post.viewCount || 0)}</Text>
          </View>
        </>
      ) : null}
      {post.kind === 'text' ? <View style={{ position: 'absolute', top: 6, right: 6 }}><Ionicons name="text-outline" size={16} color={c.muted} /></View> : null}
    </Pressable>
  );
}

export function GridSheet({ visible, title, path, onClose }) {
  const { c, openPost } = useApp();
  const { width } = useWindowDimensions();
  const [posts, setPosts] = useState(null);
  useEffect(() => { if (visible) { setPosts(null); api('GET', path).then((r) => setPosts(r.posts)).catch(() => setPosts([])); } }, [visible]);
  const size = Math.floor((width - 2) / 3) - 2;
  return (
    <Sheet visible={visible} onClose={onClose} title={title} full scroll={false}>
      {posts === null ? <Loading /> : (
        <FlatList data={posts} numColumns={3} keyExtractor={(p) => String(p.id)} style={{ marginHorizontal: -18, flex: 1 }}
          renderItem={({ item }) => <GridCell post={item} size={size} onPress={(p) => { onClose(); openPost(p); }} />}
          ListEmptyComponent={<Empty icon="bookmark-outline" title="Henüz bir şey yok" text="Kaydettiğin gönderiler yalnızca sana görünür." />} />
      )}
    </Sheet>
  );
}

export default function ExploreScreen() {
  const { c, openPost, push } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const size = Math.floor(width / 3) - 2;
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [saved, setSaved] = useState(false);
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
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 12, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderColor: c.line }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.field, borderRadius: 16, paddingHorizontal: 12, borderWidth: 1, borderColor: c.line }}>
          <Ionicons name="search" size={19} color={c.muted} />
          <TextInput value={q} onChangeText={onChange} placeholder="Ara" placeholderTextColor={c.muted} autoCapitalize="none" style={{ flex: 1, color: c.text, paddingVertical: 11, fontSize: 16 }} />
          {q ? <Pressable onPress={() => onChange('')} hitSlop={8}><Ionicons name="close-circle" size={18} color={c.muted} /></Pressable> : null}
        </View>
        <Pressable onPress={() => setSaved(true)} hitSlop={8} style={{ padding: 6 }} accessibilityLabel="Kaydedilenler"><Ionicons name="bookmark-outline" size={26} color={c.text} /></Pressable>
      </View>
      {data === null ? <Loading /> : (
        <FlatList
          data={data.posts}
          numColumns={3}
          keyExtractor={(p) => String(p.id)}
          renderItem={({ item }) => <GridCell post={item} size={size} onPress={(p) => openPost(p, () => load(q.trim()))} />}
          ListHeaderComponent={users.length ? (
            <View style={{ paddingVertical: 6 }}>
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
      <GridSheet visible={saved} title="Kaydedilenler" path="/api/me/saved" onClose={() => setSaved(false)} />
    </View>
  );
}
