import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Image, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useApp } from '../context';
import { ACCENT } from '../theme';
import { api, media, timeAgoLong, fmtNum, getServer } from '../api';
import { Avatar, UserName, MenuSheet, Field, Btn, Sheet, Label } from './ui';

// Ortak aç/kapa (beğeni, yeniden paylaşım, kaydet) — iyimser güncelleme + hata durumunda geri alma
export function usePostActions(post, setPost) {
  const { toast } = useApp();
  const run = async (key, countKey, path, okMsg) => {
    const was = !!post[key];
    const optimistic = { ...post, [key]: !was };
    if (countKey) optimistic[countKey] = Math.max(0, (post[countKey] || 0) + (was ? -1 : 1));
    setPost(optimistic);
    try {
      const r = await api(was ? 'DELETE' : 'POST', `/api/posts/${post.id}/${path}`);
      setPost((p) => ({ ...p, [key]: !was, ...(r.likeCount !== undefined ? { likeCount: r.likeCount } : {}), ...(countKey && r.count !== undefined ? { [countKey]: r.count } : {}) }));
      if (okMsg) toast(okMsg(!was));
    } catch (e) { setPost(post); toast(e.message); }
  };
  return {
    like: () => run('liked', 'likeCount', 'like'),
    repost: () => { if (post.mine) { toast('Kendi gönderini yeniden paylaşamazsın.'); return; } run('reposted', 'repostCount', 'repost', (on) => (on ? 'Profilinde yeniden paylaşıldı.' : 'Yeniden paylaşım geri alındı.')); },
    save: () => run('saved', null, 'save', (on) => (on ? 'Kaydedildi.' : 'Kaydedilenlerden çıkarıldı.')),
  };
}

export function sharePost(p) {
  const url = `${getServer()}/#/p/${p.id}`;
  Share.share({ message: `${p.caption || p.title || p.text || 'Periverse gönderisi'}\n${url}` }).catch(() => {});
}

export function PostMenu({ visible, onClose, post, actions, onEdit, onDelete }) {
  const { me } = useApp();
  return (
    <MenuSheet visible={visible} onClose={onClose} items={[
      { label: post.saved ? 'Kaydedilenlerden çıkar' : 'Kaydet', onPress: actions.save },
      !post.mine && { label: post.reposted ? 'Yeniden paylaşımı geri al' : 'Yeniden paylaş', onPress: actions.repost },
      { label: 'Bağlantıyı paylaş', onPress: () => sharePost(post) },
      post.mine && onEdit && { label: 'Düzenle', onPress: onEdit },
      (post.mine || (me && me.role === 'owner')) && { label: post.mine ? 'Sil' : 'Sil (moderasyon)', danger: true, onPress: onDelete },
      { label: 'Vazgeç', muted: true },
    ]} />
  );
}

export async function deletePostFlow(post, toast, onRemoved) {
  try {
    const r = await api('DELETE', `/api/posts/${post.id}`);
    onRemoved && onRemoved(post, 'removed');
    toast('Gönderi silindi.', {
      action: 'Geri Al', until: r.undoUntil,
      onAction: async () => { try { await api('POST', `/api/posts/${post.id}/restore`); toast('Gönderi geri alındı.'); onRemoved && onRemoved(post, 'restored'); } catch (e) { toast(e.message); } },
    });
  } catch (e) { toast(e.message); }
}

function FeedVideo({ post, active, muted, onToggleMute }) {
  const player = useVideoPlayer(media(post.mediaUrl), (pl) => { pl.loop = true; pl.muted = true; });
  const viewed = useRef(false);
  useEffect(() => { try { player.muted = muted; } catch {} }, [muted]);
  useEffect(() => {
    try { if (active) player.play(); else player.pause(); } catch {}
    if (active && !viewed.current) { viewed.current = true; api('POST', `/api/posts/${post.id}/view`).catch(() => {}); }
  }, [active]);
  const vertical = post.orientation !== 'horizontal';
  return (
    <View style={{ width: '100%', aspectRatio: vertical ? 4 / 5 : 16 / 9, backgroundColor: '#000' }}>
      <VideoView player={player} style={{ width: '100%', height: '100%' }} contentFit={vertical ? 'cover' : 'contain'} nativeControls={false} />
      <Pressable onPress={onToggleMute} hitSlop={10} style={{ position: 'absolute', bottom: 12, right: 12, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={17} color="#fff" />
      </Pressable>
    </View>
  );
}

function Photo({ uri, onDoubleTap }) {
  const [ratio, setRatio] = useState(1);
  const last = useRef(0);
  useEffect(() => { Image.getSize(uri, (w, h) => w && h && setRatio(Math.min(1.91, Math.max(0.8, w / h))), () => {}); }, [uri]);
  return (
    <Pressable onPress={() => { const n = Date.now(); if (n - last.current < 300) onDoubleTap(); last.current = n; }}>
      <Image source={{ uri }} style={{ width: '100%', aspectRatio: ratio, backgroundColor: '#000' }} resizeMode="cover" />
    </Pressable>
  );
}

function Act({ icon, count, color, onPress, label, style }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} hitSlop={4} accessibilityLabel={label} style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 8 }, style]}>
      <Ionicons name={icon} size={27} color={color || c.text} />
      {count ? <Text style={{ color: c.text, fontWeight: '600', fontSize: 15 }}>{fmtNum(count)}</Text> : null}
    </Pressable>
  );
}

export function Caption({ post, limit = 110 }) {
  const { c } = useApp();
  const [open, setOpen] = useState(false);
  const text = post.caption || '';
  if (!text) return null;
  const long = text.length > limit && !open;
  return (
    <Text style={{ color: c.text, lineHeight: 21, fontSize: 15 }}>
      <Text style={{ fontWeight: '700' }}>{post.author.username} </Text>
      {long ? text.slice(0, limit).trimEnd() + '… ' : text}
      {long ? <Text onPress={() => setOpen(true)} style={{ color: c.muted }}>devamı</Text> : null}
    </Text>
  );
}

export default function PostCard({ post: initial, active = false, onRemoved }) {
  const { c, toast, openComments, push, muted, setMuted } = useApp();
  const [post, setPost] = useState(initial);
  const [menu, setMenu] = useState(false);
  const [edit, setEdit] = useState(false);
  useEffect(() => setPost(initial), [initial]);
  const actions = usePostActions(post, setPost);
  const openProfile = () => push({ screen: 'profile', username: post.author.username });
  const n = post.likeCount || 0;

  return (
    <View style={{ marginBottom: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 }}>
        <Pressable onPress={openProfile}><Avatar user={post.author} size={40} /></Pressable>
        <View style={{ flex: 1 }}>
          <UserName user={post.author} size={15} onPress={openProfile} />
          <Text style={{ color: c.muted, fontSize: 13, marginTop: 1 }}>{timeAgoLong(post.createdAt)}{post.updatedAt ? ' · düzenlendi' : ''}</Text>
        </View>
        <Pressable onPress={() => setMenu(true)} hitSlop={10} style={{ padding: 6 }} accessibilityLabel="Seçenekler"><Ionicons name="reorder-two-outline" size={26} color={c.text} /></Pressable>
      </View>

      {post.kind === 'photo' ? <Photo uri={media(post.mediaUrl)} onDoubleTap={() => { if (!post.liked) actions.like(); }} /> : null}
      {post.kind === 'video' ? <FeedVideo post={post} active={active} muted={muted} onToggleMute={() => setMuted(!muted)} /> : null}
      {post.kind === 'text' ? <View style={{ marginHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.hi, paddingHorizontal: 20, paddingVertical: 24 }}><Text style={{ color: c.text, fontSize: 19, lineHeight: 27 }}>{post.text}</Text></View> : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingTop: 6 }}>
        <Act icon={post.liked ? 'heart' : 'heart-outline'} color={post.liked ? ACCENT : null} count={post.likeCount} onPress={actions.like} label="Beğen" />
        <Act icon="chatbubble-outline" count={post.commentCount} onPress={() => openComments(post, (cnt) => setPost((p) => ({ ...p, commentCount: cnt })))} label="Yorumlar" />
        <Act icon={post.reposted ? 'repeat' : 'repeat-outline'} count={post.repostCount} onPress={actions.repost} label="Yeniden paylaş" />
        <Act icon="paper-plane-outline" onPress={() => sharePost(post)} label="Paylaş" />
        <View style={{ flex: 1 }} />
        <Act icon={post.saved ? 'bookmark' : 'bookmark-outline'} onPress={actions.save} label="Kaydet" />
      </View>
      <View style={{ paddingHorizontal: 16, paddingTop: 2, gap: 3 }}>
        {n ? (
          post.likedBy
            ? <Text style={{ color: c.text, fontSize: 15 }}><Text style={{ fontWeight: '700' }}>{post.likedBy}</Text>{n > 1 ? ' ve diğer kişiler beğendi' : ' beğendi'}</Text>
            : <Text style={{ color: c.text, fontSize: 15 }}>{post.liked ? 'Beğendin' : `${fmtNum(n)} beğenme`}</Text>
        ) : null}
        {post.title ? <Text style={{ color: c.text, fontWeight: '700', fontSize: 15 }}>{post.title}</Text> : null}
        <Caption post={post} />
      </View>

      <PostMenu visible={menu} onClose={() => setMenu(false)} post={post} actions={actions} onEdit={() => setEdit(true)} onDelete={() => deletePostFlow(post, toast, onRemoved)} />
      <EditPostSheet visible={edit} post={post} onClose={() => setEdit(false)} onSaved={(p) => setPost(p)} />
    </View>
  );
}

function EditPostSheet({ visible, post, onClose, onSaved }) {
  const { toast } = useApp();
  const [title, setTitle] = useState(post.title || '');
  const [caption, setCaption] = useState(post.caption || '');
  const [text, setText] = useState(post.text || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (visible) { setTitle(post.title || ''); setCaption(post.caption || ''); setText(post.text || ''); setErr(''); } }, [visible]);
  const save = async () => {
    setBusy(true); setErr('');
    try {
      const r = await api('PUT', `/api/posts/${post.id}`, post.kind === 'text' ? { text } : { title, caption });
      onSaved(r.post); onClose(); toast('Gönderi güncellendi.');
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Gönderiyi düzenle">
      {post.kind === 'video' ? <><Label>Başlık</Label><Field value={title} onChangeText={setTitle} maxLength={80} /></> : null}
      {post.kind === 'text'
        ? <><Label>Metin</Label><Field value={text} onChangeText={setText} maxLength={2000} multiline /></>
        : <><Label>Açıklama</Label><Field value={caption} onChangeText={setCaption} maxLength={2200} multiline /></>}
      {err ? <Text style={{ color: '#FF453A', marginTop: 8 }}>{err}</Text> : null}
      <Btn primary title="Kaydet" onPress={save} loading={busy} style={{ marginTop: 14 }} />
    </Sheet>
  );
}
