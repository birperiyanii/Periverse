import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, Image, TextInput, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useApp, flagOn } from '../context';
import { api, upload, getServer, setServer, fileFromAsset } from '../api';
import { APP_VERSION } from '../config';
import { BADGE_COLORS } from '../theme';
import { Header, Avatar, Btn, Field, Label, Seg, Sheet, SoonTag, Loading, BadgeIcon } from '../components/ui';

function Row({ icon, title, sub, onPress, right }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: c.line, backgroundColor: pressed ? c.hi : 'transparent' })}>
      <Ionicons name={icon} size={22} color={c.muted} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontSize: 15 }}>{title}</Text>
        {sub ? <Text style={{ color: c.muted, fontSize: 12, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {right || (onPress ? <Ionicons name="chevron-forward" size={18} color={c.muted} /> : null)}
    </Pressable>
  );
}
function Group({ title, children }) {
  const { c } = useApp();
  return (
    <View>
      <Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, marginTop: 22, marginHorizontal: 26, marginBottom: 8 }}>{title}</Text>
      <View style={{ marginHorizontal: 12, borderRadius: 22, overflow: 'hidden', backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>{children}</View>
    </View>
  );
}

export default function SettingsScreen({ onBack }) {
  const { c, me, config, themeMode, setThemeMode, logout } = useApp();
  const [sheet, setSheet] = useState(null);
  const close = () => setSheet(null);
  const owner = me.role === 'owner';
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title="Ayarlar" onBack={onBack} />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Group title="GÖRÜNÜM">
          <View style={{ padding: 14 }}>
            <Text style={{ color: c.text, marginBottom: 8 }}>Tema</Text>
            <Seg value={themeMode} onChange={setThemeMode} options={[{ value: 'auto', label: 'Otomatik' }, { value: 'light', label: 'Gündüz' }, { value: 'dark', label: 'Gece' }]} />
          </View>
        </Group>
        <Group title="HESAP">
          <Row icon="key-outline" title="Parolayı değiştir" onPress={() => setSheet('password')} />
          {flagOn(config, 'feature_premium') ? <Row icon="star-outline" title="Periverse Premium" sub={me.premium ? 'Aktif' : 'Ayrıcalıkları gör'} onPress={() => setSheet('premium')} /> : <Row icon="star-outline" title="Periverse Premium" right={<SoonTag phase={7} />} />}
          {flagOn(config, 'feature_verification') ? <Row icon="shield-checkmark-outline" title="Doğrulama başvurusu" sub="Kimlik, Tanınmış Kişi, AI Creator" onPress={() => setSheet('verify')} /> : <Row icon="shield-checkmark-outline" title="Doğrulama başvurusu" right={<SoonTag phase={8} />} />}
        </Group>
        {owner ? (
          <Group title="KURUCU">
            <Row icon="options-outline" title="Yapılandırma paneli" sub="8 bayrak + 3 parametre" onPress={() => setSheet('config')} />
            <Row icon="ribbon-outline" title="Rozet yönetimi" sub="Kimlik · Tanınmış Kişi · AI Creator · Resmî Ekip" onPress={() => setSheet('badges')} />
            <Row icon="people-outline" title="Doğrulama başvuruları" onPress={() => setSheet('verifs')} />
            <Row icon="star-outline" title="Premium ver / kaldır" onPress={() => setSheet('premiumAdmin')} />
            <Row icon="stats-chart-outline" title="İstatistikler" onPress={() => setSheet('stats')} />
            <Row icon="document-text-outline" title="Denetim kaydı" onPress={() => setSheet('audit')} />
          </Group>
        ) : null}
        <Group title="BAĞLANTI">
          <Row icon="server-outline" title="Sunucu adresi" sub={getServer()} onPress={() => setSheet('server')} />
        </Group>
        <Group title="HAKKINDA">
          <Row icon="planet-outline" title={'Periverse ' + APP_VERSION} sub="Your World. Your Universe." />
          <Row icon="qr-code-outline" title="Uygulamayı paylaş (bağlantı + QR)" sub={getServer() + '/indir'} onPress={() => Linking.openURL(getServer() + '/indir').catch(() => {})} />
          <Row icon="log-out-outline" title="Çıkış yap" sub={'@' + me.username} onPress={logout} />
        </Group>
      </ScrollView>
      <PasswordSheet visible={sheet === 'password'} onClose={close} />
      {sheet === 'premium' ? <PremiumSheet onClose={close} /> : null}
      {sheet === 'verify' ? <VerifySheet onClose={close} /> : null}
      {sheet === 'config' ? <ConfigSheet onClose={close} /> : null}
      <BadgeAdminSheet visible={sheet === 'badges'} onClose={close} />
      {sheet === 'verifs' ? <VerifAdminSheet onClose={close} /> : null}
      <PremiumAdminSheet visible={sheet === 'premiumAdmin'} onClose={close} />
      {sheet === 'stats' ? <StatsSheet onClose={close} /> : null}
      {sheet === 'audit' ? <AuditSheet onClose={close} /> : null}
      <ServerSheet visible={sheet === 'server'} onClose={close} />
    </View>
  );
}

function Err({ text }) { const { c } = useApp(); return text ? <Text style={{ color: c.danger, marginTop: 8 }}>{text}</Text> : null; }

function PasswordSheet({ visible, onClose }) {
  const { toast } = useApp();
  const [cur, setCur] = useState(''); const [nw, setNw] = useState(''); const [err, setErr] = useState('');
  return (
    <Sheet visible={visible} onClose={onClose} title="Parolayı değiştir">
      <Field value={cur} onChangeText={setCur} secureTextEntry placeholder="Mevcut parola" />
      <Field value={nw} onChangeText={setNw} secureTextEntry placeholder="Yeni parola (en az 8)" style={{ marginTop: 8 }} />
      <Err text={err} />
      <Btn primary title="Güncelle" style={{ marginTop: 12 }} onPress={async () => { try { await api('PUT', '/api/me/password', { current: cur, password: nw }); setCur(''); setNw(''); onClose(); toast('Parola güncellendi.'); } catch (e) { setErr(e.message); } }} />
    </Sheet>
  );
}

function ServerSheet({ visible, onClose }) {
  const { c, toast, reload } = useApp();
  const [v, setV] = useState(getServer());
  useEffect(() => { if (visible) setV(getServer()); }, [visible]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Sunucu adresi">
      <Text style={{ color: c.muted, fontSize: 13 }}>Aynı Wi-Fi'de: http://192.168.1.136:3000{'\n'}İnternetten: Cloudflare tünel adresi (https://…trycloudflare.com). Tünel her açılışta değişir.</Text>
      <Label>Adres</Label>
      <Field value={v} onChangeText={setV} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
      <Btn primary title="Kaydet" style={{ marginTop: 12 }} onPress={async () => { await setServer(v); onClose(); toast('Sunucu adresi kaydedildi.'); reload(); }} />
    </Sheet>
  );
}

function PremiumSheet({ onClose }) {
  const { c } = useApp();
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api('GET', '/api/premium').then(setD).catch((e) => setErr(e.message)); }, []);
  return (
    <Sheet visible onClose={onClose} title="Periverse Premium">
      <Text style={{ color: c.muted, textAlign: 'center' }}>Premium bir rozet değildir; hesabına tanımlanan ayrıcalıklardır.</Text>
      {err ? <Err text={err} /> : !d ? <Loading /> : (<>
        <Text style={{ color: c.text, backgroundColor: c.hi, padding: 12, borderRadius: 12, marginTop: 12 }}>{d.active ? `Premium aktif · ${new Date(d.until).toLocaleDateString('tr-TR')} tarihine kadar` : 'Premium aktif değil.'}</Text>
        {d.entitlements.map((e) => <View key={e.key} style={{ flexDirection: 'row', gap: 10, paddingVertical: 10, alignItems: 'center' }}><Ionicons name="star-outline" size={18} color={c.muted} /><Text style={{ color: c.text, flex: 1 }}>{e.label}</Text></View>)}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, borderRadius: 12, backgroundColor: c.hi, opacity: 0.7, marginTop: 8 }}>
          <Text style={{ color: c.text, fontWeight: '700' }}>Satın al</Text><SoonTag phase={7} />
        </View>
      </>)}
    </Sheet>
  );
}

function VerifySheet({ onClose }) {
  const { c, config, toast } = useApp();
  const [badge, setBadge] = useState('identity'); const [fullName, setFullName] = useState(''); const [reason, setReason] = useState('');
  const [hist, setHist] = useState([]); const [err, setErr] = useState('');
  useEffect(() => { api('GET', '/api/verification').then((r) => setHist(r.requests)).catch(() => {}); }, []);
  const st = { pending: 'Beklemede', approved: 'Onaylandı', rejected: 'Reddedildi' };
  return (
    <Sheet visible onClose={onClose} title="Doğrulama başvurusu">
      {hist.map((h) => <Text key={h.id} style={{ color: c.text, backgroundColor: c.hi, padding: 10, borderRadius: 12, marginBottom: 6 }}>{config.badges[h.badge].label}: {st[h.status]}</Text>)}
      <Label>Rozet</Label>
      <Seg value={badge} onChange={setBadge} options={['identity', 'notable', 'ai_creator'].map((k) => ({ value: k, label: config.badges[k].label }))} />
      <Label>Ad soyad / marka adı</Label>
      <Field value={fullName} onChangeText={setFullName} maxLength={80} />
      <Label>Açıklama</Label>
      <Field value={reason} onChangeText={setReason} maxLength={1000} multiline placeholder="Neden bu rozeti istiyorsun? Bağlantılar ekleyebilirsin." />
      <Err text={err} />
      <Btn primary title="Başvur" style={{ marginTop: 12 }} onPress={async () => { try { await api('POST', '/api/verification', { badge, fullName, reason }); onClose(); toast('Başvurun alındı.'); } catch (e) { setErr(e.message); } }} />
    </Sheet>
  );
}

const FLAG_INFO = {
  module_vertical_video: 'Dikey video (Seyret)', module_text_stream: 'Metin akışı', module_horizontal_video: 'Yatay video', module_messages: 'Mesajlar ve notlar',
  feature_badges: 'Rozetler', feature_verification: 'Doğrulama başvurusu', feature_premium: 'Premium', feature_username_change: 'Kullanıcı adı değiştirme',
};
function ConfigSheet({ onClose }) {
  const { c, toast, refreshConfig } = useApp();
  const [raw, setRaw] = useState(null); const [flags, setFlags] = useState({}); const [params, setParams] = useState({}); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { api('GET', '/api/config').then((r) => { setRaw(r.raw); setFlags({ ...r.raw.flags }); setParams(Object.fromEntries(Object.entries(r.raw.params).map(([k, v]) => [k, v.value]))); }).catch((e) => setErr(e.message)); }, []);
  const hint = (k) => !raw ? '' : k === 'module_text_stream' ? ` · ${raw.counts.text}/${params.text_public_threshold}` : k === 'module_horizontal_video' ? ` · ${raw.counts.horizontalVideo}/${params.video_public_threshold}` : k === 'module_vertical_video' ? ` · ${raw.counts.verticalVideo} video` : '';
  const save = async () => { setBusy(true); setErr(''); try { await api('POST', '/api/admin/config', { flags, params }); await refreshConfig(); onClose(); toast('Yapılandırma kaydedildi.'); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return (
    <Sheet visible onClose={onClose} title="Yapılandırma paneli" subtitle="Sıra: owner_only → public → off">
      {!raw ? (err ? <Err text={err} /> : <Loading />) : (<>
        {Object.keys(FLAG_INFO).map((k) => (
          <View key={k} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line }}>
            <Text style={{ color: c.text, fontWeight: '600' }}>{FLAG_INFO[k]}</Text>
            <Text style={{ color: c.muted, fontSize: 11, marginBottom: 6 }}>{k}{hint(k)}</Text>
            <Seg value={flags[k]} onChange={(v) => setFlags((f) => ({ ...f, [k]: v }))} options={[{ value: 'owner_only', label: 'Sadece ben' }, { value: 'public', label: 'Herkes' }, { value: 'off', label: 'Kapalı' }]} />
          </View>
        ))}
        {Object.entries(raw.params).map(([k, d]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line }}>
            <View style={{ flex: 1 }}><Text style={{ color: c.text, fontWeight: '600' }}>{d.label}</Text><Text style={{ color: c.muted, fontSize: 11 }}>{k} · {d.min}–{d.max}</Text></View>
            <Pressable onPress={() => setParams((p) => ({ ...p, [k]: Math.max(d.min, p[k] - 1) }))} style={{ width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.text, fontSize: 18 }}>−</Text></Pressable>
            <Text style={{ color: c.text, fontWeight: '700', width: 36, textAlign: 'center' }}>{params[k]}</Text>
            <Pressable onPress={() => setParams((p) => ({ ...p, [k]: Math.min(d.max, p[k] + 1) }))} style={{ width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.text, fontSize: 18 }}>+</Text></Pressable>
          </View>
        ))}
        <Err text={err} />
        <Btn primary title="Kaydet" onPress={save} loading={busy} style={{ marginTop: 14 }} />
      </>)}
    </Sheet>
  );
}

function BadgeAdminSheet({ visible, onClose }) {
  const { c, config } = useApp();
  const [username, setUsername] = useState(''); const [badge, setBadge] = useState('identity'); const [out, setOut] = useState('');
  const act = async (action) => { try { const r = await api('POST', '/api/admin/badges', { username: username.trim(), badge, action }); setOut(`@${username.trim()}: ${r.badges.map((b) => config.badges[b].label).join(', ') || 'rozet yok'}`); } catch (e) { setOut(e.message); } };
  return (
    <Sheet visible={visible} onClose={onClose} title="Rozet yönetimi">
      <Field value={username} onChangeText={setUsername} placeholder="kullanıcı adı" autoCapitalize="none" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        {Object.entries(config.badges).map(([k, d]) => (
          <Pressable key={k} onPress={() => setBadge(k)} style={{ width: '48%', flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 12, backgroundColor: c.hi, borderWidth: 2, borderColor: badge === k ? BADGE_COLORS[k] : 'transparent' }}>
            <BadgeIcon type={k} size={20} /><Text style={{ color: c.text, fontWeight: '600' }}>{d.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <Btn style={{ flex: 1 }} primary title="Ver" onPress={() => act('grant')} />
        <Btn style={{ flex: 1 }} danger title="Geri al" onPress={() => act('revoke')} />
      </View>
      {out ? <Text style={{ color: c.muted, marginTop: 10 }}>{out}</Text> : null}
    </Sheet>
  );
}

function VerifAdminSheet({ onClose }) {
  const { c, config, toast } = useApp();
  const [list, setList] = useState(null);
  const load = () => api('GET', '/api/admin/verifications').then((r) => setList(r.requests)).catch((e) => { toast(e.message); setList([]); });
  useEffect(() => { load(); }, []);
  const decide = async (id, decision) => { try { await api('POST', `/api/admin/verifications/${id}`, { decision }); load(); } catch (e) { toast(e.message); } };
  const st = { pending: 'Beklemede', approved: 'Onaylandı', rejected: 'Reddedildi' };
  return (
    <Sheet visible onClose={onClose} title="Doğrulama başvuruları">
      {list === null ? <Loading /> : !list.length ? <Text style={{ color: c.muted, textAlign: 'center', padding: 30 }}>Başvuru yok.</Text> : list.map((q) => (
        <View key={q.id} style={{ backgroundColor: c.hi, borderRadius: 12, padding: 12, marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar user={q.user} size={32} />
            <View style={{ flex: 1 }}><Text style={{ color: c.text, fontWeight: '700' }}>@{q.user.username} → {config.badges[q.badge].label}</Text><Text style={{ color: c.muted, fontSize: 12 }}>{q.fullName} · {st[q.status]}</Text></View>
          </View>
          {q.reason ? <Text style={{ color: c.text, marginTop: 8 }}>{q.reason}</Text> : null}
          {q.status === 'pending' ? <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}><Btn small primary title="Onayla" onPress={() => decide(q.id, 'approve')} /><Btn small danger title="Reddet" onPress={() => decide(q.id, 'reject')} /></View> : null}
        </View>
      ))}
    </Sheet>
  );
}

function PremiumAdminSheet({ visible, onClose }) {
  const { c } = useApp();
  const [username, setUsername] = useState(''); const [days, setDays] = useState('30'); const [out, setOut] = useState('');
  return (
    <Sheet visible={visible} onClose={onClose} title="Premium ver / kaldır" subtitle="Premium rozet değildir. 0 gün = kaldır.">
      <Field value={username} onChangeText={setUsername} placeholder="kullanıcı adı" autoCapitalize="none" />
      <Field value={days} onChangeText={setDays} keyboardType="number-pad" placeholder="gün" style={{ marginTop: 8 }} />
      <Btn primary title="Uygula" style={{ marginTop: 12 }} onPress={async () => { try { const r = await api('POST', '/api/admin/premium', { username: username.trim(), days: Number(days) }); setOut(r.premiumUntil ? `Bitiş: ${new Date(r.premiumUntil).toLocaleDateString('tr-TR')}` : 'Premium kaldırıldı.'); } catch (e) { setOut(e.message); } }} />
      {out ? <Text style={{ color: c.muted, marginTop: 10 }}>{out}</Text> : null}
    </Sheet>
  );
}

function StatsSheet({ onClose }) {
  const { c } = useApp();
  const [s, setS] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api('GET', '/api/admin/stats').then(setS).catch((e) => setErr(e.message)); }, []);
  const items = s ? [['Kullanıcı', s.users], ['Test hesabı', s.testUsers], ['Gönderi', s.posts], ['Silinmiş', s.deletedPosts], ['Yorum', s.comments], ['Beğeni', s.likes], ['Mesaj', s.messages], ['Aktif hikâye', s.stories], ['Bekleyen doğrulama', s.pendingVerifications], ['Metin', s.counts.text], ['Dikey video', s.counts.verticalVideo], ['Yatay video', s.counts.horizontalVideo]] : [];
  return (
    <Sheet visible onClose={onClose} title="İstatistikler">
      {err ? <Err text={err} /> : !s ? <Loading /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {items.map(([l, v]) => <View key={l} style={{ width: '31%', backgroundColor: c.hi, borderRadius: 12, padding: 10, alignItems: 'center' }}><Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>{v}</Text><Text style={{ color: c.muted, fontSize: 11, textAlign: 'center' }}>{l}</Text></View>)}
        </View>
      )}
    </Sheet>
  );
}

function AuditSheet({ onClose }) {
  const { c } = useApp();
  const [list, setList] = useState(null);
  useEffect(() => { api('GET', '/api/admin/audit?n=150').then((r) => setList(r.entries)).catch(() => setList([])); }, []);
  return (
    <Sheet visible onClose={onClose} title="Denetim kaydı" full>
      {list === null ? <Loading /> : list.map((a) => (
        <Text key={a.id} style={{ color: c.text, fontSize: 12, fontFamily: 'monospace', paddingVertical: 6, borderBottomWidth: 1, borderColor: c.line }}>
          {new Date(a.createdAt).toLocaleString('tr-TR')} · {a.actor || 'sistem'} · {a.action}{a.targetType ? ` · ${a.targetType}#${a.targetId || ''}` : ''}
        </Text>
      ))}
    </Sheet>
  );
}

export function EditProfileScreen({ onBack }) {
  const { c, me, setMe, config, toast } = useApp();
  const [displayName, setDisplayName] = useState(me.displayName);
  const [bio, setBio] = useState(me.bio);
  const [pronouns, setPronouns] = useState(me.pronouns || '');
  const [website, setWebsite] = useState(me.website || '');
  const [uname, setUname] = useState(me.username);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const bioMax = me.premium ? 300 : 150;
  const pickAvatar = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [1, 1] });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    const fd = new FormData(); fd.append('avatar', fileFromAsset(r.assets[0], 'avatar.jpg'));
    try { const res = await upload('/api/me/avatar', fd); setMe(res.user); toast('Profil fotoğrafı güncellendi.'); } catch (e) { toast(e.message); }
  };
  const removeAvatar = async () => { const fd = new FormData(); fd.append('remove', '1'); try { const res = await upload('/api/me/avatar', fd); setMe(res.user); } catch (e) { toast(e.message); } };
  const save = async () => {
    setBusy(true); setErr('');
    try { const r = await api('PUT', '/api/me', { displayName, bio, pronouns, website }); setMe(r.user); toast('Profil kaydedildi.'); onBack(); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const changeUsername = async () => { try { const r = await api('PUT', '/api/me/username', { username: uname }); setMe(r.user); toast('Kullanıcı adı değişti.'); } catch (e) { toast(e.message); } };
  const canChange = flagOn(config, 'feature_username_change') && me.role !== 'owner';
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title="Profili düzenle" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginVertical: 10 }}><Avatar user={me} size={96} /></View>
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
          <Btn small title="Fotoğrafı değiştir" onPress={pickAvatar} />
          {me.avatarUrl ? <Btn small title="Kaldır" onPress={removeAvatar} /> : null}
        </View>
        <Label>Ad</Label>
        <Field value={displayName} onChangeText={setDisplayName} maxLength={40} />
        <Label>Kullanıcı adı</Label>
        {canChange ? (<>
          <Field value={uname} onChangeText={setUname} autoCapitalize="none" maxLength={24} />
          <Text style={{ color: c.muted, fontSize: 12, marginTop: 4 }}>14 günde bir değiştirilebilir.</Text>
          <Btn small title="Kullanıcı adını değiştir" onPress={changeUsername} style={{ marginTop: 8, alignSelf: 'flex-start' }} />
        </>) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.field, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: c.line }}>
            <Text style={{ color: c.muted }}>@{me.username}</Text>
            <SoonTag text={me.role === 'owner' ? 'Kurucu adı sabit' : 'Yakında (Faz 6)'} />
          </View>
        )}
        <Label>Zamirler</Label>
        <Field value={pronouns} onChangeText={setPronouns} maxLength={20} placeholder="ör. o, he/she" />
        <Label>Biyografi</Label>
        <Field value={bio} onChangeText={setBio} maxLength={bioMax} multiline />
        <Text style={{ color: c.muted, fontSize: 12, textAlign: 'right', marginTop: 4 }}>{bio.length}/{bioMax}</Text>
        <Label>Bağlantı</Label>
        <Field value={website} onChangeText={setWebsite} maxLength={100} autoCapitalize="none" keyboardType="url" placeholder="ör. open.spotify.com/…" />
        <Err text={err} />
        <Btn primary title="Kaydet" onPress={save} loading={busy} style={{ marginTop: 12 }} />
      </ScrollView>
    </View>
  );
}
