import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, FlatList, ScrollView, TextInput, KeyboardAvoidingView, Platform, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, flagOn } from '../context';
import { api, timeAgo } from '../api';
import { Ionicons } from '@expo/vector-icons';
import { Header, Header3, IconBtn, Avatar, UserName, Badges, Soon, Empty, Loading, Sheet, Field, Btn } from '../components/ui';
import { COUNTER_RED } from '../theme';

export default function MessagesScreen({ visible }) {
  const { c, me, config, push, refreshUnread } = useApp();
  const [threads, setThreads] = useState(null);
  const [notes, setNotes] = useState([]);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('primary');
  const [q, setQ] = useState('');
  const [hits, setHits] = useState([]);
  const tmr = useRef(null);
  const enabled = flagOn(config, 'module_messages');

  const load = useCallback(async () => {
    if (!enabled) return;
    try { setThreads((await api('GET', '/api/messages/threads')).threads); } catch { setThreads([]); }
    try { setNotes((await api('GET', '/api/notes')).notes); } catch {}
    refreshUnread();
  }, [enabled]);
  useEffect(() => { if (visible) load(); }, [visible]);

  if (!enabled) return <View style={{ flex: 1, backgroundColor: c.bg }}><Header3 center={<Text style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>{me.username}</Text>} /><Soon icon="paper-plane-outline" title="Mesajlar" text="Direkt mesajlar ve notlar hazırlanıyor. Açıldığında burada sohbet edebileceksin." phase={2} /></View>;

  const mine = notes.find((n) => n.mine);
  const saveNote = async (t) => { try { await api('POST', '/api/notes', { text: t }); setNoteOpen(false); load(); } catch (e) {} };
  const all = threads || [];
  const counts = { primary: all.filter((t) => !t.isRequest && t.unread).length, requests: all.filter((t) => t.isRequest).length, unread: all.filter((t) => t.unread).length };
  const query = q.trim().toLowerCase();
  const rows = query ? all.filter((t) => t.user.username.toLowerCase().includes(query) || (t.user.displayName || '').toLowerCase().includes(query))
    : all.filter((t) => (filter === 'primary' ? !t.isRequest : filter === 'requests' ? t.isRequest : t.unread > 0));
  const known = new Set(all.map((t) => t.user.id));
  const extra = query ? hits.filter((u) => !known.has(u.id) && u.id !== me.id) : [];
  const onSearch = (t) => {
    setQ(t); clearTimeout(tmr.current);
    if (!t.trim()) { setHits([]); return; }
    tmr.current = setTimeout(async () => { try { setHits((await api('GET', '/api/explore?q=' + encodeURIComponent(t.trim()))).users); } catch {} }, 300);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header3 center={<Text style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>{me.username}</Text>} right={<IconBtn name="create-outline" onPress={() => setNewOpen(true)} label="Yeni mesaj" />} />
      <FlatList
        data={rows}
        keyExtractor={(t) => String(t.user.id)}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={c.text} />}
        ListHeaderComponent={
          <View>
            <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.field, borderRadius: 16, paddingHorizontal: 12, borderWidth: 1, borderColor: c.line }}>
                <Ionicons name="search" size={19} color={c.muted} />
                <TextInput value={q} onChangeText={onSearch} placeholder="Ara" placeholderTextColor={c.muted} autoCapitalize="none" style={{ flex: 1, color: c.text, paddingVertical: 11, fontSize: 16 }} />
              </View>
            </View>
            {!query ? (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 40, paddingBottom: 12, gap: 18 }}>
                  <NoteBubble user={me} text={mine ? mine.text : 'Not bırak…'} faded={!mine} label="Notun" onPress={() => { setNoteText(mine ? mine.text : ''); setNoteOpen(true); }} />
                  {notes.filter((n) => !n.mine).map((n) => <NoteBubble key={n.user.id} user={n.user} text={n.text} label={n.user.username} onPress={() => push({ screen: 'chat', userId: n.user.id })} />)}
                </ScrollView>
                <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingBottom: 8 }}>
                  {[['primary', 'Birincil'], ['requests', 'İstekler'], ['unread', 'Okunmamış']].map(([k, l]) => (
                    <Pressable key={k} onPress={() => setFilter(k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: filter === k ? c.hi : 'transparent', borderWidth: 1, borderColor: filter === k ? c.border : c.line }}>
                      <Text style={{ color: c.text, fontWeight: '700' }}>{l}</Text>
                      {counts[k] ? <View style={{ backgroundColor: COUNTER_RED, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{counts[k]}</Text></View> : null}
                    </Pressable>
                  ))}
                </View>
                {filter === 'requests' ? <Text style={{ color: c.muted, fontSize: 13, paddingHorizontal: 16, paddingBottom: 6 }}>Takip etmediğin ve henüz yanıt vermediğin kişilerden gelen mesajlar.</Text> : null}
              </>
            ) : <View style={{ height: 8 }} />}
          </View>}
        ListEmptyComponent={threads === null ? <Loading /> : extra.length ? null : <Empty icon="paper-plane-outline" title={query ? 'Sonuç yok' : filter === 'requests' ? 'Mesaj isteği yok' : 'Henüz mesaj yok'} text={query ? '' : 'Bir profilden "Mesaj" diyerek veya sağ üstten yeni sohbet başlat.'} />}
        renderItem={({ item: t }) => (
          <Pressable onPress={() => push({ screen: 'chat', userId: t.user.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Avatar user={t.user} size={56} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text numberOfLines={1} style={{ color: c.text, fontSize: 15, fontWeight: t.unread ? '700' : '400' }}>{t.user.displayName || t.user.username}</Text>
                <Badges user={t.user} />
              </View>
              <Text numberOfLines={1} style={{ color: t.unread ? c.text : c.muted, fontWeight: t.unread ? '700' : '400', fontSize: 14 }}>{(t.last.mine ? (t.last.read ? 'Görüldü' : 'Gönderildi') : t.last.body)} · {timeAgo(t.last.createdAt)}</Text>
            </View>
            {t.unread ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.text }} /> : null}
          </Pressable>
        )}
        ListFooterComponent={extra.length ? (
          <View>
            <Text style={{ color: c.muted, fontWeight: '700', fontSize: 12, marginHorizontal: 16, marginTop: 12, marginBottom: 4 }}>KİŞİLER</Text>
            {extra.map((u) => (
              <Pressable key={u.id} onPress={() => push({ screen: 'chat', userId: u.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 }}>
                <Avatar user={u} size={44} /><View><UserName user={u} /><Text style={{ color: c.muted, fontSize: 13 }}>{u.displayName}</Text></View>
              </Pressable>
            ))}
          </View>) : null}
        contentContainerStyle={{ paddingBottom: 110 }}
      />
      <Sheet visible={noteOpen} onClose={() => setNoteOpen(false)} title="Not">
        <Field value={noteText} onChangeText={setNoteText} maxLength={60} placeholder="Ne düşünüyorsun? (60 karakter, 24 saat)" />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Btn style={{ flex: 1 }} title="Notu kaldır" onPress={() => saveNote('')} />
          <Btn style={{ flex: 1 }} primary title="Paylaş" onPress={() => saveNote(noteText)} />
        </View>
      </Sheet>
      <NewMessage visible={newOpen} onClose={() => setNewOpen(false)} onPick={(u) => { setNewOpen(false); push({ screen: 'chat', userId: u.id }); }} />
    </View>
  );
}

function NoteBubble({ user, text, label, onPress, faded }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} style={{ width: 88, alignItems: 'center' }}>
      <View style={{ backgroundColor: c.cardSolid, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 6, marginBottom: -6, zIndex: 2, maxWidth: 80 }}>
        <Text numberOfLines={3} style={{ fontSize: 11, color: faded ? c.muted : c.text }}>{text}</Text>
      </View>
      <Avatar user={user} size={66} />
      <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>{label}</Text>
    </Pressable>
  );
}

function NewMessage({ visible, onClose, onPick }) {
  const { c, me } = useApp();
  const [q, setQ] = useState('');
  const [users, setUsers] = useState([]);
  const tmr = useRef(null);
  const search = (t) => {
    setQ(t); clearTimeout(tmr.current);
    tmr.current = setTimeout(async () => { if (!t.trim()) return setUsers([]); try { setUsers((await api('GET', '/api/explore?q=' + encodeURIComponent(t.trim()))).users.filter((u) => u.id !== me.id)); } catch {} }, 250);
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Yeni mesaj">
      <Field value={q} onChangeText={search} placeholder="Kişi ara…" autoCapitalize="none" autoFocus />
      {users.map((u) => (
        <Pressable key={u.id} onPress={() => onPick(u)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 }}>
          <Avatar user={u} size={40} /><View><UserName user={u} /><Text style={{ color: c.muted, fontSize: 13 }}>{u.displayName}</Text></View>
        </Pressable>
      ))}
    </Sheet>
  );
}

export function ChatScreen({ userId, onBack }) {
  const { c, push, toast, refreshUnread } = useApp();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);
  const load = useCallback(async () => {
    try {
      const r = await api('GET', `/api/messages/${userId}`);
      const lastOf = (l) => (l && l.length ? l[l.length - 1] : null);
      setData((d) => {
        if (!d || !d.messages || d.messages.length !== r.messages.length) return r;
        const a = lastOf(d.messages), b = lastOf(r.messages);
        return a && b && a.id === b.id && a.readAt === b.readAt ? d : r;
      });
    }
    catch (e) { setData((d) => d || { error: e.message, messages: [] }); }
  }, [userId]);
  useEffect(() => { load(); refreshUnread(); const iv = setInterval(load, 4000); return () => { clearInterval(iv); refreshUnread(); }; }, [userId]);
  const send = async () => {
    const b = body.trim(); if (!b) return;
    setBusy(true);
    try { await api('POST', `/api/messages/${userId}`, { body: b }); setBody(''); await load(); setTimeout(() => listRef.current && listRef.current.scrollToEnd({ animated: true }), 100); }
    catch (e) { toast(e.message); } finally { setBusy(false); }
  };
  const user = data && data.user;
  const msgs = (data && data.messages) || [];
  const last = msgs[msgs.length - 1];
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Header onBack={onBack} left={user ? (
        <Pressable onPress={() => push({ screen: 'profile', username: user.username })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Avatar user={user} size={30} /><UserName user={user} size={15} />
        </Pressable>) : <View style={{ flex: 1 }} />} />
      {data === null ? <Loading /> : (
        <FlatList ref={listRef} data={msgs} keyExtractor={(m) => String(m.id)} contentContainerStyle={{ padding: 14, gap: 6, flexGrow: 1 }}
          onContentSizeChange={() => listRef.current && listRef.current.scrollToEnd({ animated: false })}
          ListEmptyComponent={user ? <Empty icon="chatbubbles-outline" title={user.displayName} text="Sohbeti başlatmak için bir mesaj yaz." /> : <Empty icon="alert-circle-outline" title="Sohbet açılamadı" text={data.error} />}
          renderItem={({ item: m }) => (
            <View style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '78%', backgroundColor: m.mine ? c.text : c.cardSolid, borderWidth: m.mine ? 0 : 1, borderColor: c.line, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 20, borderBottomRightRadius: m.mine ? 6 : 20, borderBottomLeftRadius: m.mine ? 20 : 6 }}>
              <Text style={{ color: m.mine ? c.bg : c.text, fontSize: 15 }}>{m.body}</Text>
            </View>
          )}
          ListFooterComponent={last && last.mine && last.readAt ? <Text style={{ color: c.muted, fontSize: 12, alignSelf: 'flex-end', marginTop: 4 }}>Görüldü</Text> : null} />
      )}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingTop: 10, paddingBottom: insets.bottom + 10, borderTopWidth: 1, borderColor: c.line }}>
        <TextInput value={body} onChangeText={setBody} placeholder="Mesaj…" placeholderTextColor={c.muted} maxLength={2000} multiline
          style={{ flex: 1, color: c.text, backgroundColor: c.field, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, maxHeight: 120 }} />
        <Btn primary title="Gönder" onPress={send} loading={busy} disabled={!body.trim()} />
      </View>
    </KeyboardAvoidingView>
  );
}
