import React, { useEffect, useState } from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useApp, flagOn } from '../context';
import { upload, fileFromAsset } from '../api';
import { Sheet, Seg, Btn, Field, Label } from '../components/ui';

function VideoPreview({ uri }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = true; p.muted = true; p.play(); });
  return <VideoView player={player} style={{ width: '100%', height: 260, marginTop: 10, borderRadius: 14, backgroundColor: '#000' }} contentFit="contain" nativeControls />;
}

export default function CreateScreen({ visible, onClose, onPosted }) {
  const { c, config, toast } = useApp();
  const vOn = flagOn(config, 'module_vertical_video'), hOn = flagOn(config, 'module_horizontal_video'), tOn = flagOn(config, 'module_text_stream');
  const [kind, setKind] = useState('photo');
  const [orientation, setOrientation] = useState(vOn ? 'vertical' : 'horizontal');
  const [asset, setAsset] = useState(null);
  const [thumb, setThumb] = useState(null);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [text, setText] = useState('');
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { if (visible) { setAsset(null); setThumb(null); setTitle(''); setCaption(''); setText(''); setErr(''); setProgress(0); setOrientation(vOn ? 'vertical' : 'horizontal'); } }, [visible]);
  const switchKind = (k) => { setKind(k); setAsset(null); setThumb(null); setErr(''); };

  const pick = async () => {
    setErr('');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setErr('Galeri izni gerekli. Ayarlardan izin verebilirsin.'); return; }
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: [kind === 'photo' ? 'images' : 'videos'], quality: 0.9, allowsEditing: false, videoMaxDuration: 180 });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    const a = r.assets[0];
    const limitMB = kind === 'photo' ? config.limits.imageMB : config.limits.videoMB;
    if (a.fileSize && a.fileSize > limitMB * 1048576) { setErr(`Dosya çok büyük (en fazla ${limitMB} MB).`); return; }
    setAsset(a);
    if (kind === 'video') {
      if (a.width && a.height && vOn && hOn) setOrientation(a.width > a.height ? 'horizontal' : 'vertical');
      try { const t = await VideoThumbnails.getThumbnailAsync(a.uri, { time: 100, quality: 0.8 }); setThumb(t); } catch { setThumb(null); }
    }
  };
  const shoot = async () => {
    setErr('');
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { setErr('Kamera izni gerekli.'); return; }
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: [kind === 'photo' ? 'images' : 'videos'], quality: 0.9, videoMaxDuration: 180 });
    if (r.canceled || !r.assets || !r.assets[0]) return;
    const a = r.assets[0]; setAsset(a);
    if (kind === 'video') { try { setThumb(await VideoThumbnails.getThumbnailAsync(a.uri, { time: 100, quality: 0.8 })); } catch {} }
  };

  const submit = async () => {
    setErr('');
    const fd = new FormData();
    fd.append('kind', kind);
    if (kind === 'text') { if (!text.trim()) return setErr('Metin boş olamaz.'); fd.append('text', text); }
    else {
      if (!asset) return setErr(kind === 'photo' ? 'Bir fotoğraf seçin.' : 'Bir video seçin.');
      fd.append('file', fileFromAsset(asset, kind === 'photo' ? 'photo.jpg' : 'video.mp4'));
      fd.append('caption', caption);
      if (kind === 'video') {
        fd.append('orientation', orientation); fd.append('title', title);
        if (asset.width) { fd.append('width', String(asset.width)); fd.append('height', String(asset.height)); }
        if (thumb) fd.append('thumb', { uri: thumb.uri, name: 'thumb.jpg', type: 'image/jpeg' });
      }
    }
    setBusy(true); setProgress(0);
    try { await upload('/api/posts', fd, setProgress); toast('Gönderi paylaşıldı.'); onClose(); onPosted && onPosted(kind); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <Sheet visible={visible} onClose={busy ? () => {} : onClose} title="Yeni gönderi">
      <Seg value={kind} onChange={switchKind} options={[
        { value: 'photo', label: 'Fotoğraf' },
        { value: 'video', label: 'Video', disabled: !vOn && !hOn, tag: !vOn && !hOn ? 'Faz 3' : null },
        { value: 'text', label: 'Metin', disabled: !tOn, tag: !tOn ? 'Yakında (Faz 4)' : null },
      ]} />
      {kind === 'text' ? (
        <><Label>Metin</Label><Field value={text} onChangeText={setText} maxLength={2000} multiline placeholder="Ne düşünüyorsun?" style={{ minHeight: 140, fontSize: 17 }} /></>
      ) : (
        <>
          {kind === 'video' ? (
            <View style={{ marginTop: 12 }}>
              <Seg value={orientation} onChange={setOrientation} options={[
                { value: 'vertical', label: 'Dikey (9:16)', disabled: !vOn, tag: !vOn ? 'Yakında (Faz 3)' : null },
                { value: 'horizontal', label: 'Yatay (16:9)', disabled: !hOn, tag: !hOn ? 'Yakında (Faz 5)' : null },
              ]} />
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Btn style={{ flex: 1 }} icon="images-outline" title={asset ? 'Değiştir' : kind === 'photo' ? 'Galeriden seç' : 'Video seç'} onPress={pick} />
            <Btn style={{ flex: 1 }} icon="camera-outline" title="Çek" onPress={shoot} />
          </View>
          {asset && kind === 'photo' ? <Image source={{ uri: asset.uri }} style={{ width: '100%', height: 260, marginTop: 10, borderRadius: 14, backgroundColor: '#000' }} resizeMode="contain" /> : null}
          {asset && kind === 'video' ? <VideoPreview uri={asset.uri} /> : null}
          {kind === 'video' ? <><Label>Başlık</Label><Field value={title} onChangeText={setTitle} maxLength={80} placeholder="Başlık (isteğe bağlı)" /></> : null}
          <Label>Açıklama</Label>
          <Field value={caption} onChangeText={setCaption} maxLength={2200} multiline placeholder="Açıklama yaz… #etiket" />
        </>
      )}
      {busy ? <View style={{ height: 6, backgroundColor: c.line, borderRadius: 3, marginTop: 12, overflow: 'hidden' }}><View style={{ height: '100%', width: `${Math.round(progress * 100)}%`, backgroundColor: c.text }} /></View> : null}
      {err ? <Text style={{ color: c.danger, marginTop: 8 }}>{err}</Text> : null}
      <Btn primary title="Paylaş" onPress={submit} loading={busy} style={{ marginTop: 14 }} />
    </Sheet>
  );
}
