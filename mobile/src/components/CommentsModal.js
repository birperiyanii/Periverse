import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, FlatList, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context';
import { api, timeAgo } from '../api';
import { Avatar, UserName, Sheet, Loading } from './ui';

export default function CommentsModal({ post, onClose, onCount }) {
  const { c, me, toast, push } = useApp();
  const [list, setList] = useState(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(post ? post.commentCount : 0);

  const load = async () => {
    try { const r = await api('GET', `/api/posts/${post.id}/comments`); setList(r.comments); setCount(r.comments.length); }
    catch (e) { toast(e.message); setList([]); }
  };
  useEffect(() => { if (post) { setList(null); load(); } }, [post && post.id]);
  useEffect(() => { onCount && post && onCount(count); }, [count]);
  if (!post) return null;

  const send = async () => {
    const b = body.trim(); if (!b) return;
    setBusy(true);
    try { await api('POST', `/api/posts/${post.id}/comments`, { body: b }); setBody(''); await load(); }
    catch (e) { toast(e.message); } finally { setBusy(false); }
  };
  const del = async (cm) => {
    try { await api('DELETE', `/api/comments/${cm.id}`); setList((l) => l.filter((x) => x.id !== cm.id)); setCount((n) => Math.max(0, n - 1)); }
    catch (e) { toast(e.message); }
  };
  const go = (u) => { onClose(); push({ screen: 'profile', username: u.username }); };

  return (
    <Sheet visible={!!post} onClose={onClose} title="Yorumlar" full scroll={false}>
      {list === null ? <Loading /> : (
        <FlatList style={{ flex: 1 }} data={list} keyExtractor={(x) => String(x.id)} keyboardShouldPersistTaps="handled"
          ListHeaderComponent={(post.caption || post.text) ? (
            <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line, marginBottom: 6 }}>
              <Avatar user={post.author} size={32} />
              <Text style={{ color: c.text, flex: 1, lineHeight: 20 }}><Text style={{ fontWeight: '700' }}>{post.author.username} </Text>{post.caption || post.text}</Text>
            </View>) : null}
          ListEmptyComponent={<Text style={{ color: c.muted, textAlign: 'center', padding: 30 }}>Henüz yorum yok. İlk yorumu sen yaz.</Text>}
          renderItem={({ item }) => (
            <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 8 }}>
              <Pressable onPress={() => go(item.author)}><Avatar user={item.author} size={32} /></Pressable>
              <View style={{ flex: 1 }}>
                <UserName user={item.author} size={13} onPress={() => go(item.author)} />
                <Text style={{ color: c.text, lineHeight: 20 }}>{item.body}</Text>
                <Text style={{ color: c.muted, fontSize: 12, marginTop: 2 }}>{timeAgo(item.createdAt)}</Text>
              </View>
              {item.canDelete ? <Pressable onPress={() => del(item)} hitSlop={10} style={{ padding: 4 }}><Ionicons name="trash-outline" size={18} color={c.muted} /></Pressable> : null}
            </View>
          )} />
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: c.line, paddingTop: 10 }}>
        <Avatar user={me} size={32} />
        <TextInput value={body} onChangeText={setBody} placeholder="Yorum ekle…" placeholderTextColor={c.muted} maxLength={1000}
          style={{ flex: 1, color: c.text, backgroundColor: c.field, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10 }} onSubmitEditing={send} returnKeyType="send" />
        <Pressable onPress={send} disabled={busy || !body.trim()} hitSlop={8}>
          <Text style={{ color: body.trim() ? c.text : c.muted, fontWeight: '800' }}>Paylaş</Text>
        </Pressable>
      </View>
    </Sheet>
  );
}
