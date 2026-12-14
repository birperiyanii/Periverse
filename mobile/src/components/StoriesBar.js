import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, Modal, Image, Animated, Easing, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context';
import { api, upload, media, timeAgo, fileFromAsset } from '../api';
import { Avatar, Sheet, Seg, Field, Label, Btn } from './ui';

const STORY_BG = ['#2A2A35', '#1E3A5F', '#3D2B56', '#1F4D3A', '#5A2A2A', '#4A4A4A'];
const DUR = 5000;

export default function StoriesBar({ refreshKey, openFor }) {
  const { c, me } = useApp();
  const [groups, setGroups] = useState([]);
  const [seen, setSeen] = useState({});
  const [viewer, setViewer] = useState(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try { const r = await api('GET', '/api/stories'); setGroups(r.stories); } catch {}
    try { setSeen(JSON.parse((await AsyncStorage.getItem('pv_seen')) || '{}')); } catch {}
  }, []);
  useEffect(() => { load(); }, [refreshKey]);

  const mineIdx = groups.findIndex((g) => g.mine);
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 16, gap: 16 }}>
        <Pressable style={{ width: 90, alignItems: 'center' }} onPress={() => (mineIdx >= 0 ? setViewer(mineIdx) : setCreating(true))}>
          <View>
            <Avatar user={me} size={80} ring={mineIdx >= 0 ? 'new' : 'seen'} />
            <Pressable onPress={() => setCreating(true)} hitSlop={8} style={{ position: 'absolute', right: 0, bottom: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: c.text, borderWidth: 3, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="add" size={19} color={c.bg} />
            </Pressable>
          </View>
          <Text style={{ color: c.text, fontSize: 13, marginTop: 6 }} numberOfLines={1}>Hikâyen</Text>
        </Pressable>
        {groups.map((g, i) => g.mine ? null : (
          <Pressable key={g.user.id} style={{ width: 90, alignItems: 'center' }} onPress={() => setViewer(i)}>
            <Avatar user={g.user} size={80} ring={g.items.every((it) => seen[it.id]) ? 'seen' : 'new'} />
            <Text style={{ color: c.text, fontSize: 13, marginTop: 6 }} numberOfLines={1}>{g.user.username}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {viewer !== null ? <StoryViewer groups={groups} start={viewer} onClose={() => { setViewer(null); load(); }} /> : null}
      <StoryCreate visible={creating} onClose={() => setCreating(false)} onDone={load} />
    </>
  );
}

export function StoryViewer({ groups: initialGroups, start, onClose }) {
  const { toast } = useApp();
  const insets = useSafeAreaInsets();
  const [groups, setGroups] = useState(initialGroups);
  const [gi, setGi] = useState(start);
  const [ii, setIi] = useState(0);
  const prog = useRef(new Animated.Value(0)).current;
  const anim = useRef(null);
  const g = groups[gi];
  const it = g && g.items[ii];

  const next = () => {
    if (!g) return onClose();
    if (ii < g.items.length - 1) setIi(ii + 1);
    else if (gi < groups.length - 1) { setGi(gi + 1); setIi(0); }
    else onClose();
  };
  const prev = () => { if (ii > 0) setIi(ii - 1); else if (gi > 0) { setGi(gi - 1); setIi(groups[gi - 1].items.length - 1); } };

  useEffect(() => {
    if (!it) return;
    AsyncStorage.getItem('pv_seen').then((s) => { const o = JSON.parse(s || '{}'); o[it.id] = 1; AsyncStorage.setItem('pv_seen', JSON.stringify(o)); }).catch(() => {});
    prog.setValue(0);
    anim.current = Animated.timing(prog, { toValue: 1, duration: DUR, easing: Easing.linear, useNativeDriver: false });
    anim.current.start(({ finished }) => { if (finished) next(); });
    return () => anim.current && anim.current.stop();
  }, [gi, ii]);

  const pause = () => anim.current && anim.current.stop();
  const resume = () => {
    prog.stopAnimation((v) => {
      anim.current = Animated.timing(prog, { toValue: 1, duration: Math.max(1, DUR * (1 - v)), easing: Easing.linear, useNativeDriver: false });
      anim.current.start(({ finished }) => { if (finished) next(); });
    });
  };
  const del = async () => {
    pause();
    try {
      await api('DELETE', `/api/stories/${it.id}`);
      toast('Hikâye silindi.');
      const ng = groups.map((x) => ({ ...x, items: [...x.items] }));
      ng[gi].items.splice(ii, 1);
      if (!ng[gi].items.length) { ng.splice(gi, 1); if (!ng.length) return onClose(); setGroups(ng); setGi(Math.min(gi, ng.length - 1)); setIi(0); }
      else { setGroups(ng); setIi(Math.min(ii, ng[gi].items.length - 1)); }
    } catch (e) { toast(e.message); resume(); }
  };
  if (!g || !it) return null;

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1, backgroundColor: it.kind === 'text' ? it.bg || '#2A2A35' : '#000', justifyContent: 'center' }}>
        {it.kind === 'image'
          ? <Image source={{ uri: media(it.mediaUrl) }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
          : <Text style={{ color: '#fff', fontSize: 26, fontWeight: '700', textAlign: 'center', padding: 30 }}>{it.text}</Text>}
        <View style={{ position: 'absolute', top: insets.top + 8, left: 8, right: 8, flexDirection: 'row', gap: 4 }}>
          {g.items.map((x, k) => (
            <View key={x.id} style={{ flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,0.35)', borderRadius: 2, overflow: 'hidden' }}>
              <Animated.View style={{ height: '100%', backgroundColor: '#fff', width: k < ii ? '100%' : k === ii ? prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) : '0%' }} />
            </View>
          ))}
        </View>
        <Pressable style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '35%' }} onPress={prev} onLongPress={pause} onPressOut={resume} delayLongPress={200} />
        <Pressable style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '65%' }} onPress={next} onLongPress={pause} onPressOut={resume} delayLongPress={200} />
        <View style={{ position: 'absolute', top: insets.top + 20, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar user={g.user} size={32} />
          <Text style={{ color: '#fff', fontWeight: '700' }}>{g.user.username}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13 }}>{timeAgo(it.createdAt)}</Text>
          <View style={{ flex: 1 }} />
          {g.mine ? <Pressable onPress={del} hitSlop={10} style={{ padding: 6 }}><Ionicons name="trash-outline" size={22} color="#fff" /></Pressable> : null}
          <Pressable onPress={onClose} hitSlop={10} style={{ padding: 6 }}><Ionicons name="close" size={26} color="#fff" /></Pressable>
        </View>
      </View>
    </Modal>
  );
}

export function StoryCreate({ visible, onClose, onDone }) {
  const { c, toast } = useApp();
  const [kind, setKind] = useState('text');
  const [text, setText] = useState('');
  const [bg, setBg] = useState(STORY_BG[0]);
  const [asset, setAsset] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!r.canceled && r.assets && r.assets[0]) setAsset(r.assets[0]);
  };
  const go = async () => {
    setErr('');
    const fd = new FormData();
    fd.append('kind', kind);
    if (kind === 'text') { if (!text.trim()) return setErr('Metin boş olamaz.'); fd.append('text', text); fd.append('bg', bg); }
    else { if (!asset) return setErr('Görsel seçin.'); fd.append('file', fileFromAsset(asset, 'story.jpg')); }
    setBusy(true);
    try { await upload('/api/stories', fd); toast('Hikâye paylaşıldı (24 saat görünür).'); setText(''); setAsset(null); onClose(); onDone(); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Hikâye ekle">
      <Seg value={kind} onChange={setKind} options={[{ value: 'text', label: 'Metin' }, { value: 'image', label: 'Görsel' }]} />
      {kind === 'text' ? (
        <>
          <Label>Metin</Label>
          <Field value={text} onChangeText={setText} maxLength={200} multiline placeholder="Hikâyene bir şey yaz…" />
          <Label>Arka plan</Label>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {STORY_BG.map((x) => <Pressable key={x} onPress={() => setBg(x)} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: x, borderWidth: 2, borderColor: bg === x ? c.text : 'transparent' }} />)}
          </View>
        </>
      ) : (
        <>
          <Btn title={asset ? 'Başka görsel seç' : 'Görsel seç'} icon="image-outline" onPress={pick} style={{ marginTop: 12 }} />
          {asset ? <Image source={{ uri: asset.uri }} style={{ width: '100%', height: 260, marginTop: 10, borderRadius: 14, backgroundColor: '#000' }} resizeMode="contain" /> : null}
        </>
      )}
      {err ? <Text style={{ color: c.danger, marginTop: 8 }}>{err}</Text> : null}
      <Btn primary title="Paylaş" onPress={go} loading={busy} style={{ marginTop: 14 }} />
    </Sheet>
  );
}
