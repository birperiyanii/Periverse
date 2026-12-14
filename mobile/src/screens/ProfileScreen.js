import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, FlatList, useWindowDimensions, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp, flagOn } from '../context';
import { api, fmtNum } from '../api';
import { Header, IconBtn, Avatar, Badges, Btn, Empty, Loading, Sheet, UserName, SoonTag } from '../components/ui';
import { GridCell } from './ExploreScreen';

export default function ProfileScreen({ username, onBack, isTab }) {
  const { c, me, config, push, openPost, openCreate, toast, refreshKey } = useApp();
  const { width } = useWindowDimensions();
  const size = Math.floor(width / 3) - 2;
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('all');
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const name = username || (me && me.username);

  const load = useCallback(async () => {
    try { setData(await api('GET', '/api/users/' + encodeURIComponent(name))); setErr(''); } catch (e) { setErr(e.message); }
  }, [name]);
  useEffect(() => { load(); }, [name, refreshKey, me && me.avatarUrl, me && me.bio, me && me.displayName]);

  const follow = async () => {
    setBusy(true);
    try {
      const r = await api(data.following ? 'DELETE' : 'POST', `/api/users/${encodeURIComponent(data.user.username)}/follow`);
      setData((d) => ({ ...d, following: r.following, stats: { ...d.stats, followers: r.followers } }));
    } catch (e) { toast(e.message); } finally { setBusy(false); }
  };

  const header = isTab
    ? <Header title={name} right={<><IconBtn name="add-circle-outline" onPress={openCreate} label="Oluştur" /><IconBtn name="settings-outline" onPress={() => push({ screen: 'settings' })} label="Ayarlar" /></>} />
    : <Header title={name} onBack={onBack} />;
  if (err) return <View style={{ flex: 1, backgroundColor: c.bg }}>{header}<Empty icon="person-outline" title="Profil bulunamadı" text={err} /></View>;
  if (!data) return <View style={{ flex: 1, backgroundColor: c.bg }}>{header}<Loading /></View>;

  const u = data.user;
  const posts = data.posts.filter((p) => tab === 'all' || p.kind === tab);
  const tabs = [['all', 'grid-outline'], ['video', 'film-outline']].concat(flagOn(config, 'module_text_stream') ? [['text', 'text-outline']] : []);
  const Stat = ({ n, label, onPress }) => (
    <Pressable onPress={onPress} style={{ alignItems: 'center', padding: 4 }}>
      <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>{fmtNum(n)}</Text>
      <Text style={{ color: c.muted, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );

  const top = (
    <View>
      <View style={{ padding: 16, paddingBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Avatar user={u} size={86} />
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-around' }}>
            <Stat n={data.stats.posts} label="gönderi" />
            <Stat n={data.stats.followers} label="takipçi" onPress={() => setList({ kind: 'followers', title: 'Takipçiler' })} />
            <Stat n={data.stats.following} label="takip" onPress={() => setList({ kind: 'following', title: 'Takip' })} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, flexWrap: 'wrap', gap: 4 }}>
          <Text style={{ color: c.text, fontWeight: '700', fontSize: 15 }}>{u.displayName}</Text>
          <Badges user={u} />
          {data.isMe && me.premium ? <SoonTag text="Premium" /> : null}
        </View>
        {u.bio ? <Text style={{ color: c.text, marginTop: 4, lineHeight: 20 }}>{u.bio}</Text> : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 6 }}>
          {data.isMe ? (<>
            <Btn style={{ flex: 1 }} title="Profili düzenle" onPress={() => push({ screen: 'editProfile' })} />
            <Btn style={{ flex: 1 }} title="Ayarlar" onPress={() => push({ screen: 'settings' })} />
          </>) : (<>
            <Btn style={{ flex: 1 }} primary={!data.following} title={data.following ? 'Takiptesin' : data.followsYou ? 'Sen de takip et' : 'Takip et'} onPress={follow} loading={busy} />
            {flagOn(config, 'module_messages')
              ? <Btn style={{ flex: 1 }} title="Mesaj" onPress={() => push({ screen: 'chat', userId: u.id })} />
              : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: c.hi, flexDirection: 'row', gap: 6, opacity: 0.7 }}><Text style={{ color: c.text, fontWeight: '700' }}>Mesaj</Text><SoonTag text="Faz 2" /></View>}
          </>)}
        </View>
      </View>
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.line, marginTop: 8 }}>
        {tabs.map(([k, icon]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, marginTop: -1, borderColor: tab === k ? c.text : 'transparent' }}>
            <Ionicons name={icon} size={22} color={tab === k ? c.text : c.muted} />
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {header}
      <FlatList data={posts} numColumns={3} key="grid3" keyExtractor={(p) => String(p.id)} ListHeaderComponent={top}
        renderItem={({ item }) => <GridCell post={item} size={size} onPress={(p) => openPost(p, load)} />}
        ListEmptyComponent={<Empty icon={tab === 'video' ? 'film-outline' : 'camera-outline'} title="Henüz gönderi yok" text={data.isMe ? 'Paylaştıkların burada görünecek.' : ''} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={c.text} />}
        contentContainerStyle={{ paddingBottom: 110 }} />
      <UserListSheet username={u.username} list={list} onClose={() => setList(null)} />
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
