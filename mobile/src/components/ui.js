import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Image, TextInput, Modal, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context';
import { ACCENT, BADGE_COLORS, COUNTER_RED } from '../theme';
import { media } from '../api';

export function Avatar({ user, size = 32, ring }) {
  const { c } = useApp();
  const st = { width: size, height: size, borderRadius: size / 2, backgroundColor: c.hi };
  const inner = user && user.avatarUrl
    ? <Image source={{ uri: media(user.avatarUrl) }} style={st} />
    : <View style={[st, { alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: c.muted, fontWeight: '700', fontSize: size * 0.42 }}>{((user && (user.displayName || user.username)) || '?').trim().charAt(0).toUpperCase()}</Text></View>;
  if (!ring) return inner;
  return <View style={{ padding: 3, borderRadius: size, borderWidth: 2, borderColor: ring === 'seen' ? c.line : c.muted }}>{inner}</View>;
}

export function BadgeIcon({ type, size = 16 }) {
  return <Ionicons name="checkmark-circle" size={size} color={BADGE_COLORS[type] || '#999'} />;
}

export function Badges({ user, size = 15 }) {
  const { config } = useApp();
  const [open, setOpen] = useState(false);
  const list = (user && user.badges) || [];
  if (!list.length || !config) return null;
  return (
    <>
      <Pressable onPress={() => setOpen(true)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 4, gap: 2 }} accessibilityLabel="Rozetler">
        {list.slice(0, 2).map((b) => <BadgeIcon key={b} type={b} size={size} />)}
        {list.length > 2 && <View style={{ backgroundColor: COUNTER_RED, borderRadius: 8, paddingHorizontal: 5, marginLeft: 1 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800', lineHeight: 15 }}>+{list.length - 2}</Text></View>}
      </Pressable>
      <BadgeSheet visible={open} user={user} onClose={() => setOpen(false)} />
    </>
  );
}

export function BadgeSheet({ visible, user, onClose }) {
  const { c, config } = useApp();
  if (!user) return null;
  return (
    <Sheet visible={visible} onClose={onClose} title="Rozetler" subtitle={'@' + user.username}>
      {(user.badges || []).map((b) => {
        const d = config.badges[b]; if (!d) return null;
        return (
          <View key={b} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line }}>
            <BadgeIcon type={b} size={30} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: d.color, fontWeight: '700', fontSize: 15 }}>{d.label}</Text>
              <Text style={{ color: c.muted, fontSize: 13 }}>{d.desc}</Text>
            </View>
          </View>
        );
      })}
    </Sheet>
  );
}

export function UserName({ user, size = 14, onPress }) {
  const { c } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text onPress={onPress} style={{ color: c.text, fontWeight: '700', fontSize: size }} numberOfLines={1}>{user.username}</Text>
      <Badges user={user} />
    </View>
  );
}

export function Btn({ title, onPress, primary, danger, disabled, loading, style, small, icon }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [{
        backgroundColor: primary ? ACCENT : c.hi, borderRadius: 12, paddingVertical: small ? 8 : 12, paddingHorizontal: small ? 12 : 16,
        alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, borderWidth: primary ? 0 : 1, borderColor: c.line,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      }, style]}>
      {loading ? <ActivityIndicator color={primary ? '#fff' : c.text} /> : <>
        {icon ? <Ionicons name={icon} size={18} color={primary ? '#fff' : danger ? c.danger : c.text} /> : null}
        <Text style={{ color: primary ? '#fff' : danger ? c.danger : c.text, fontWeight: '700', fontSize: small ? 13 : 15 }}>{title}</Text>
      </>}
    </Pressable>
  );
}

export function Field(props) {
  const { c } = useApp();
  return <TextInput placeholderTextColor={c.muted} {...props}
    style={[{ backgroundColor: c.field, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: c.text, fontSize: 15 }, props.multiline && { minHeight: 90, textAlignVertical: 'top' }, props.style]} />;
}

export function Label({ children }) {
  const { c } = useApp();
  return <Text style={{ color: c.muted, fontSize: 13, marginTop: 12, marginBottom: 6 }}>{children}</Text>;
}

export function Seg({ options, value, onChange }) {
  const { c } = useApp();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.field, borderRadius: 12, padding: 3, gap: 3 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} disabled={o.disabled} onPress={() => onChange(o.value)}
            style={{ flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center', backgroundColor: on ? c.cardSolid : 'transparent', opacity: o.disabled ? 0.45 : 1 }}>
            <Text style={{ color: on ? c.text : c.muted, fontWeight: '700', fontSize: 13 }}>{o.label}</Text>
            {o.tag ? <Text style={{ color: c.muted, fontSize: 9, fontWeight: '700' }}>{o.tag}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function SoonTag({ phase, text }) {
  const { c } = useApp();
  return <View style={{ borderWidth: 1, borderColor: c.line, backgroundColor: c.hi, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}><Text style={{ color: c.muted, fontSize: 10, fontWeight: '700' }}>{text || `Yakında (Faz ${phase})`}</Text></View>;
}

export function Soon({ icon, title, text, phase }) {
  const { c } = useApp();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 70, paddingHorizontal: 28 }}>
      <Ionicons name={icon} size={56} color={c.muted} />
      <Text style={{ color: c.text, fontSize: 20, fontWeight: '700', marginTop: 14 }}>{title}</Text>
      <Text style={{ color: c.muted, textAlign: 'center', marginTop: 6, lineHeight: 21 }}>{text}</Text>
      <View style={{ marginTop: 12 }}><SoonTag phase={phase} /></View>
    </View>
  );
}

export function Empty({ icon, title, text, children }) {
  const { c } = useApp();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 }}>
      <Ionicons name={icon} size={50} color={c.muted} />
      <Text style={{ color: c.text, fontSize: 17, fontWeight: '700', marginTop: 10 }}>{title}</Text>
      {text ? <Text style={{ color: c.muted, textAlign: 'center', marginTop: 4 }}>{text}</Text> : null}
      {children}
    </View>
  );
}

export function Loading() {
  const { c } = useApp();
  return <View style={{ padding: 30 }}><ActivityIndicator color={c.text} /></View>;
}

export function Sheet({ visible, onClose, title, subtitle, children, full, scroll = true }) {
  const { c } = useApp();
  const insets = useSafeAreaInsets();
  const Body = scroll ? ScrollView : View;
  return (
    <Modal visible={!!visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }} onPress={onClose} />
        <View style={{ backgroundColor: c.sheet, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingBottom: insets.bottom + 18, maxHeight: '92%', height: full ? '92%' : undefined, borderWidth: 1, borderColor: c.line }}>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.line, alignSelf: 'center', marginTop: 8, marginBottom: 10 }} />
          {title ? <Text style={{ color: c.text, fontSize: 17, fontWeight: '700', textAlign: 'center' }}>{title}</Text> : null}
          {subtitle ? <Text style={{ color: c.muted, fontSize: 13, textAlign: 'center', marginTop: 2 }}>{subtitle}</Text> : null}
          <Body style={full ? { flex: 1 } : null} contentContainerStyle={scroll ? { paddingTop: 10 } : null} keyboardShouldPersistTaps="handled">{children}</Body>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function MenuSheet({ visible, onClose, items }) {
  const { c } = useApp();
  return (
    <Sheet visible={visible} onClose={onClose}>
      {items.filter(Boolean).map((it, i) => (
        <Pressable key={i} onPress={() => { onClose(); it.onPress && it.onPress(); }} style={{ paddingVertical: 15, borderBottomWidth: i < items.length - 1 ? 1 : 0, borderColor: c.line }}>
          <Text style={{ textAlign: 'center', fontWeight: '700', fontSize: 15, color: it.danger ? c.danger : it.muted ? c.muted : c.text }}>{it.label}</Text>
        </Pressable>
      ))}
    </Sheet>
  );
}

export function Header({ title, left, right, onBack }) {
  const { c } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.bg, borderBottomWidth: 1, borderColor: c.line }}>
      <View style={{ height: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
        {onBack ? <IconBtn name="chevron-back" onPress={onBack} label="Geri" /> : null}
        {left || <Text style={{ color: c.text, fontSize: 18, fontWeight: '700', marginLeft: onBack ? 2 : 8, flex: 1 }} numberOfLines={1}>{title}</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>{right}</View>
      </View>
    </View>
  );
}

export function Header3({ left, center, right }) {
  const { c } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.bg, borderBottomWidth: 1, borderColor: c.line }}>
      <View style={{ height: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
        <View style={{ width: 52, alignItems: 'flex-start' }}>{left}</View>
        <View style={{ flex: 1, alignItems: 'center' }}>{center}</View>
        <View style={{ width: 52, alignItems: 'flex-end' }}>{right}</View>
      </View>
    </View>
  );
}

export function IconBtn({ name, onPress, color, size = 25, label, badge, dot }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityLabel={label} style={({ pressed }) => ({ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: pressed ? c.hi : 'transparent' })}>
      <Ionicons name={name} size={size} color={color || c.text} />
      {dot ? <View style={{ position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: COUNTER_RED }} /> : null}
      {badge ? <View style={{ position: 'absolute', top: 5, right: 4, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: COUNTER_RED, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{badge > 9 ? '9+' : badge}</Text></View> : null}
    </Pressable>
  );
}

export function Logo({ size = 24 }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Ionicons name="planet" size={size + 2} color={ACCENT} />
      <Text style={{ color: ACCENT, fontSize: size, fontWeight: '800', letterSpacing: -0.5 }}>Periverse</Text>
    </View>
  );
}

// Basit toast (Geri Al geri sayımı destekli)
export function ToastHost({ toast, onHide }) {
  const { c } = useApp();
  const insets = useSafeAreaInsets();
  const [left, setLeft] = useState(0);
  const op = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!toast) return;
    Animated.timing(op, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const end = toast.until || Date.now() + (toast.ms || 3000);
    const tick = () => { const l = Math.ceil((end - Date.now()) / 1000); setLeft(l); if (Date.now() >= end) onHide(); };
    tick();
    const iv = setInterval(tick, 250);
    return () => clearInterval(iv);
  }, [toast]);
  if (!toast) return null;
  return (
    <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 96, opacity: op }}>
      <View style={{ backgroundColor: c.cardSolid, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.line, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 }}>
        <Text style={{ color: c.text, flex: 1, fontSize: 14 }}>{toast.msg}</Text>
        {toast.action ? (
          <Pressable onPress={() => { onHide(); toast.onAction && toast.onAction(); }} hitSlop={10}>
            <Text style={{ color: c.text, fontWeight: '800', textDecorationLine: 'underline' }}>{toast.action}{toast.until && left > 0 ? ` (${left})` : ''}</Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}
