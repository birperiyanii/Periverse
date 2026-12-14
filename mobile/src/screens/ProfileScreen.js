import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, FlatList, useWindowDimensions, RefreshControl, Share, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp, flagOn } from '../context';
import { api, fmtNum, getServer } from '../api';
import { Header, Header3, IconBtn, Avatar, Badges, Btn, Empty, Loading, Sheet, UserName, SoonTag, Field } from '../components/ui';
import { GridCell } from './ExploreScreen';

export function shareProfile(u) {
  Share.share({ message: `${u.displayName} (@${u.username}) · Periverse\n${getServer()}/#/u/${encodeURIComponent(u.username)}` }).catch(() => {});
}

export default function ProfileScreen({ username, onBack, isTab }) {
  const { c, me, config, push, openPost, openCreate, openStory, openStoryCreate, toast, refreshKey } = useApp();
  const { width } = useWindowDimensions();
  const size = Math.floor(width / 3) - 2;
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('all');
  const [extra, setExtra] = useState({});
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const name = username || (me && me.username);

  const load = useCallback(async () => {
    try { setData(await api('GET', '/api/users/' + encodeURIComponent(name))); setErr(''); setExtra({}); } catch (e) { setErr(e.message); }
  }, [name]);
  useEffect(() => { load(); }, [name, refreshKey, me && me.avatarUrl, me && me.bio, me && me.displayName, me && me.website, me && me.pronouns]);
  useEffect(() => {
    if (!data || tab === 'all' || tab === 'video' || extra[tab]) return;
    api('GET', tab === 'saved' ? '/api/me/saved' : `/api/users/${encodeURIComponent(data.user.username)}/reposts`)
      .then((r) => setExtra((x) => ({ ...x, [tab]: r.posts }))).catch((e) => { toast(e.message); setExtra((x) => ({ ...x, [tab]: [] })); });
  }, [tab, data]);

  const follow = async () => {
    setBusy(true);
    try {
      const r = await api(data.following ? 'DELETE' : 'POST', `/api/users/${encodeURIComponent(data.user.username)}/follow`);
      setData((d) => ({ ...d, following: r.following, stats: { ...d.stats, followers: r.followers } }));
    } catch (e) { toast(e.message); } finally { setBusy(false); }
  };
  const saveNote = async (t) => { try { await api('POST', '/api/notes', { text: t }); setNoteOpen(false); load(); } catch (e) { toast(e.message); } };

  const titleNode = <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: c.text, fontSize: 19, fontWeight: '800' }} numberOfLines={1}>{name}</Text>{data && isTab ? <Badges user={data.user} /> : null}</View>;
  const header = isTab
    ? <Header3 left={<IconBtn name="add" size={30} onPress={openCreate} label="Oluştur" />} center={titleNode} right={<IconBtn name="menu" onPress={() => push({ screen: 'settings' })} label="Ayarlar" />} />
    : <Header title={name} onBack={onBack} right={data ? <IconBtn name="share-outline" onPress={() => shareProfile(data.user)} label="Profili paylaş" /> : null} />;
  if (err) return <View style={{ flex: 1, backgroundColor: c.bg }}>{header}<Empty icon="person-outline" title="Profil bulunamadı" text={err} /></View>;
  if (!data) return <View style={{ flex: 1, backgroundColor: c.bg }}>{header}<Loading /></View>;

  const u = data.user;
  const posts = tab === 'all' ? data.posts : tab === 'video' ? data.posts.filter((p) => p.kind === 'video') : extra[tab];
  const tabs = [['all', 'grid-outline'], ['video', 'film-outline'], ['reposts', 'repeat-outline']].concat(data.isMe ? [['saved', 'bookmark-outline']] : []);
  const showNote = data.note || (data.isMe && flagOn(config, 'module_messages'));
  const Stat = ({ n, label, onPress }) => (
    <Pressable onPress={onPress} style={{ paddingVertical: 2 }}>
      <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>{fmtNum(n)}</Text>
      <Text style={{ color: c.text, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );

  const top = (
    <View>
      <View style={{ paddingHorizontal: 16, paddingTop: showNote ? 44 : 16, paddingBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 18 }}>
          <Pressable onPress={() => (data.hasStory ? openStory(u.username) : data.isMe ? openStoryCreate() : null)}>
            <View style={{ padding: 4, borderRadius: 60, borderWidth: 2, borderColor: data.hasStory ? c.muted : c.line }}>
              <Avatar user={u} size={88} />
            </View>
            {data.isMe ? (
              <Pressable onPress={openStoryCreate} hitSlop={6} style={{ position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: c.text, borderWidth: 3, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="add" size={18} color={c.bg} />
              </Pressable>
            ) : null}
            {showNote ? (
              <Pressable onPress={() => { if (data.isMe) { setNoteText(data.note || ''); setNoteOpen(true); } }} style={{ position: 'absolute', top: -38, left: -4, maxWidth: 150, backgroundColor: c.cardSolid, borderWidth: 1, borderColor: c.line, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6 }}>
                <Text numberOfLines={2} style={{ color: data.note ? c.text : c.muted, fontSize: 12 }}>{data.note || 'Not bırak…'}</Text>
              </Pressable>
            ) : null}
          </Pressable>
          <View style={{ flex: 1, paddingBottom: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
              <Text style={{ color: c.text, fontWeight: '700', fontSize: 16 }}>{u.displayName}</Text>
              <Badges user={u} />
              {u.pronouns ? <Text style={{ color: c.muted, fontSize: 14 }}>{u.pronouns}</Text> : null}
              {data.isMe && me.premium ? <SoonTag text="Premium" /> : null}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Stat n={data.stats.posts} label="gönderi" />
              <Stat n={data.stats.followers} label="takipçi" onPress={() => setList({ kind: 'followers', title: 'Takipçiler' })} />
              <Stat n={data.stats.following} label={data.isMe ? 'takip ettiklerin' : 'takip'} onPress={() => setList({ kind: 'following', title: 'Takip edilenler' })} />
            </View>
          </View>
        </View>
        {u.bio ? <Text style={{ color: c.text, marginTop: 14, lineHeight: 21, fontSize: 15 }}>{u.bio}</Text> : null}
        {u.website ? (
          <Pressable onPress={() => Linking.openURL(u.website).catch(() => {})} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
            <Ionicons name="link-outline" size={18} color={c.text} />
            <Text style={{ color: c.text, fontWeight: '600' }} numberOfLines={1}>{u.website.replace(/^https?:\/\//, '')}</Text>
          </Pressable>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 6 }}>
          {data.isMe ? (<>
            <Btn style={{ flex: 1 }} title="Profili düzenle" onPress={() => push({ screen: 'editProfile' })} />
            <Btn style={{ flex: 1 }} title="Profili paylaş" onPress={() => shareProfile(u)} />
          </>) : (<>
            <Btn style={{ flex: 1 }} primary={!data.following} title={data.following ? 'Takiptesin' : data.followsYou ? 'Sen de takip et' : 'Takip et'} onPress={follow} loading={busy} />
            {flagOn(config, 'module_messages')
              ? <Btn style={{ flex: 1 }} title="Mesaj" onPress={() => push({ screen: 'chat', userId: u.id })} />
              : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: c.hi, flexDirection: 'row', gap: 6, opacity: 0.7 }}><Text style={{ color: c.text, fontWeight: '700' }}>Mesaj</Text><SoonTag text="Faz 2" /></View>}
          </>)}
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        {tabs.map(([k, icon]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderColor: tab === k ? c.text : 'transparent' }}>
            <Ionicons name={icon} size={25} color={tab === k ? c.text : c.muted} />
          </Pressable>
        ))}
      </View>
    </View>
  );

  const emptyMsg = { all: ['camera-outline', 'Henüz gönderi yok', data.isMe ? 'Paylaştıkların burada görünecek.' : ''], video: ['film-outline', 'Henüz video yok', ''], reposts: ['repeat-outline', 'Yeniden paylaşım yok', 'Yeniden paylaşılan gönderiler burada görünür.'], saved: ['bookmark-outline', 'Kaydedilen yok', 'Kaydettiklerin yalnızca sana görünür.'] }[tab];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {header}
      <FlatList data={posts || []} numColumns={3} key="grid3" keyExtractor={(p) => String(p.id)} ListHeaderComponent={top}
        renderItem={({ item }) => <GridCell post={item} size={size} onPress={(p) => openPost(p, load)} />}
        ListEmptyComponent={posts === undefined ? <Loading /> : <Empty icon={emptyMsg[0]} title={emptyMsg[1]} text={emptyMsg[2]} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={c.text} />}
        contentContainerStyle={{ paddingBottom: 110 }} />
      <UserListSheet username={u.username} list={list} onClose={() => setList(null)} />
      <Sheet visible={noteOpen} onClose={() => setNoteOpen(false)} title="Not">
        <Field value={noteText} onChangeText={setNoteText} maxLength={60} placeholder="Ne düşünüyorsun? (60 karakter, 24 saat)" />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Btn style={{ flex: 1 }} title="Notu kaldır" onPress={() => saveNote('')} />
          <Btn style={{ flex: 1 }} primary title="Paylaş" onPress={() => saveNote(noteText)} />
        </View>
      </Sheet>
    </View>
  );
}

function UserListSheet({ username, list, onClose }) {
  const { c, push } = useApp();
  const [users, setUsers] = useState(null);
  useEffect(() => { if (!list) return; setUsers(null); api('GET', `/api/users/${encodeURIComponent(username)}/${list.kind}`).then((r) => setUsers(r.users)).catch(() => setUsers([])); }, [list]);
  return (
    <Sheet visible={!!list} onClose={onClose} title={list ? list.title : ''}>
      {users === null ? <Loading /> : !users.length ? <Text style={{ color: c.muted, textAlign: 'center', padding: 30 }}>Henüz kimse yok.</Text> : users.map((u) => (
        <Pressable key={u.id} onPress={() => { onClose(); push({ screen: 'profile', username: u.username }); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
          <Avatar user={u} size={40} /><View><UserName user={u} /><Text style={{ color: c.muted, fontSize: 13 }}>{u.displayName}</Text></View>
        </Pressable>
      ))}
    </Sheet>
  );
}
