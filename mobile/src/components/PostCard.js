import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Image, Share, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useApp } from '../context';
import { ACCENT } from '../theme';
import { api, media, timeAgo, fmtNum, getServer } from '../api';
import { Avatar, UserName, MenuSheet, Field, Btn, Sheet, Label } from './ui';

export function useLike(post, onChange) {
  const { toast } = useApp();
  return async () => {
    const was = post.liked;
    post.liked = !was; post.likeCount += was ? -1 : 1; onChange({ ...post });
    try {
      const r = await api(was ? 'DELETE' : 'POST', `/api/posts/${post.id}/like`);
      post.liked = r.liked; post.likeCount = r.likeCount; onChange({ ...post });
    } catch (e) { post.liked = was; post.likeCount += was ? 1 : -1; onChange({ ...post }); toast(e.message); }
  };
}

export function sharePost(p) {
  const url = `${getServer()}/#/p/${p.id}`;
  Share.share({ message: `${p.caption || p.title || p.text || 'Periverse gönderisi'}\n${url}` }).catch(() => {});
}

function FeedVideo({ post, active, muted, onToggleMute }) {
  const player = useVideoPlayer(media(post.mediaUrl), (pl) => { pl.loop = true; pl.muted = true; });
  useEffect(() => { try { player.muted = muted; } catch {} }, [muted]);
  useEffect(() => { try { if (active) player.play(); else player.pause(); } catch {} }, [active]);
  const vertical = post.orientation !== 'horizontal';
  return (
    <View style={{ width: '100%', aspectRatio: vertical ? 4 / 5 : 16 / 9, backgroundColor: '#000' }}>
      <VideoView player={player} style={{ width: '100%', height: '100%' }} contentFit={vertical ? 'cover' : 'contain'} nativeControls={false} />
      <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
        <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{vertical ? 'Dikey' : 'Yatay'}</Text>
      </View>
      <Pressable onPress={onToggleMute} hitSlop={10} style={{ position: 'absolute', bottom: 10, right: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={16} color="#fff" />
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

export default function PostCard({ post: initial, active = false, onRemoved, flat }) {
  const { c, me, toast, openComments, push, muted, setMuted } = useApp();
  const [post, setPost] = useState(initial);
  const [menu, setMenu] = useState(false);
  const [edit, setEdit] = useState(false);
  useEffect(() => setPost(initial), [initial]);
  const like = useLike(post, setPost);
  const canManage = me && (post.mine || me.role === 'owner');
  const openProfile = () => push({ screen: 'profile', username: post.author.username });

  const remove = async () => {
    try {
      const r = await api('DELETE', `/api/posts/${post.id}`);
      onRemoved && onRemoved(post, 'removed');
      toast('Gönderi silindi.', {
        action: 'Geri Al', until: r.undoUntil,
        onAction: async () => { try { await api('POST', `/api/posts/${post.id}/restore`); toast('Gönderi geri alındı.'); onRemoved && onRemoved(post, 'restored'); } catch (e) { toast(e.message); } },
      });
    } catch (e) { toast(e.message); }
  };

  return (
    <View style={{ marginHorizontal: flat ? 0 : 10, marginBottom: 16, borderRadius: flat ? 0 : 22, overflow: 'hidden', backgroundColor: c.card, borderWidth: flat ? 0 : 1, borderColor: c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
        <Pressable onPress={openProfile}><Avatar user={post.author} size={34} /></Pressable>
        <View style={{ flex: 1 }}>
          <UserName user={post.author} onPress={openProfile} />
          <Text style={{ color: c.muted, fontSize: 12 }}>{timeAgo(post.createdAt)}{post.updatedAt ? ' · düzenlendi' : ''}</Text>
        </View>
        {canManage ? <Pressable onPress={() => setMenu(true)} hitSlop={10} style={{ padding: 6 }}><Ionicons name="ellipsis-horizontal" size={20} color={c.text} /></Pressable> : null}
      </View>

      {post.kind === 'photo' ? <Photo uri={media(post.mediaUrl)} onDoubleTap={() => { if (!post.liked) like(); }} /> : null}
      {post.kind === 'video' ? <FeedVideo post={post} active={active} muted={muted} onToggleMute={() => setMuted(!muted)} /> : null}
      {post.kind === 'text' ? <View style={{ backgroundColor: c.hi, paddingHorizontal: 20, paddingVertical: 26 }}><Text style={{ color: c.text, fontSize: 19, lineHeight: 27 }}>{post.text}</Text></View> : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingTop: 6 }}>
        <Pressable onPress={like} hitSlop={6} style={{ padding: 8 }} accessibilityLabel="Beğen">
          <Ionicons name={post.liked ? 'heart' : 'heart-outline'} size={27} color={post.liked ? ACCENT : c.text} />
        </Pressable>
        <Pressable onPress={() => openComments(post, (n) => setPost((p) => ({ ...p, commentCount: n })))} hitSlop={6} style={{ padding: 8 }} accessibilityLabel="Yorumlar">
          <Ionicons name="chatbubble-outline" size={25} color={c.text} />
        </Pressable>
        <Pressable onPress={() => sharePost(post)} hitSlop={6} style={{ padding: 8 }} accessibilityLabel="Paylaş">
          <Ionicons name="paper-plane-outline" size={25} color={c.text} />
        </Pressable>
      </View>
      <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
        <Text style={{ color: c.text, fontWeight: '700', marginBottom: 3 }}>{post.likeCount ? `${fmtNum(post.likeCount)} beğenme` : 'İlk beğenen sen ol'}</Text>
        {post.title ? <Text style={{ color: c.text, fontWeight: '700', fontSize: 15 }}>{post.title}</Text> : null}
        {post.caption ? <Text style={{ color: c.text, lineHeight: 20 }}><Text style={{ fontWeight: '700' }}>{post.author.username} </Text>{post.caption}</Text> : null}
        <Text onPress={() => openComments(post, (n) => setPost((p) => ({ ...p, commentCount: n })))} style={{ color: c.muted, marginTop: 4 }}>
          {post.commentCount ? `${post.commentCount} yorumun tümünü gör` : 'Yorum ekle'}
        </Text>
      </View>

      <MenuSheet visible={menu} onClose={() => setMenu(false)} items={[
        post.mine && { label: 'Düzenle', onPress: () => setEdit(true) },
        { label: post.mine ? 'Sil' : 'Sil (moderasyon)', danger: true, onPress: remove },
        { label: 'Paylaş', onPress: () => sharePost(post) },
        { label: 'Vazgeç', muted: true },
      ]} />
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
