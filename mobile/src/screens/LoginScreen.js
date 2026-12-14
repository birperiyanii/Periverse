import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context';
import { api, getServer, setServer, setToken } from '../api';
import { Btn, Field, Logo, Sheet, Label } from '../components/ui';

export default function LoginScreen({ onLoggedIn }) {
  const { c } = useApp();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState('login');
  const [setup, setSetup] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const [server, setServerText] = useState(getServer());
  const [status, setStatus] = useState('');

  const check = async () => {
    setStatus('Sunucu kontrol ediliyor…');
    try {
      const h = await api('GET', '/api/health', undefined, { timeout: 8000 });
      setStatus(`Bağlı: ${getServer()}`);
      setSetup(!!h.setupRequired);
      if (h.setupRequired) { setMode('register'); setUsername('periverse'); }
    } catch (e) { setStatus(e.message); }
  };
  useEffect(() => { check(); }, []);

  const submit = async () => {
    setErr(''); setBusy(true);
    try {
      const r = await api('POST', mode === 'login' ? '/api/auth/login' : '/api/auth/register', { username: username.trim(), password, displayName });
      await setToken(r.token);
      onLoggedIn(r.user);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: insets.top + 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: c.card, borderRadius: 28, padding: 24, borderWidth: 1, borderColor: c.line }}>
          <View style={{ alignItems: 'center' }}><Logo size={34} /></View>
          <Text style={{ color: c.muted, textAlign: 'center', marginTop: 6, marginBottom: 22 }}>Your World. Your Universe.</Text>
          {setup ? <Text style={{ color: c.text, backgroundColor: c.hi, padding: 10, borderRadius: 12, marginBottom: 12, fontSize: 13 }}>İlk kurulum: Bu hesap kurucu (owner) olur ve kullanıcı adı "periverse" olmalıdır.</Text> : null}
          <Field placeholder="Kullanıcı adı" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} />
          {mode === 'register' ? <Field placeholder="Ad (isteğe bağlı)" value={displayName} onChangeText={setDisplayName} maxLength={40} style={{ marginTop: 10 }} /> : null}
          <Field placeholder={mode === 'register' ? 'Parola (en az 8 karakter)' : 'Parola'} value={password} onChangeText={setPassword} secureTextEntry style={{ marginTop: 10 }} onSubmitEditing={submit} />
          {err ? <Text style={{ color: c.danger, marginTop: 10, fontSize: 13 }}>{err}</Text> : null}
          <Btn primary title={mode === 'login' ? 'Giriş yap' : setup ? 'Kurucu hesabını oluştur' : 'Kayıt ol'} onPress={submit} loading={busy} style={{ marginTop: 14, paddingVertical: 14 }} />
          {!setup ? (
            <Pressable onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }} style={{ marginTop: 16 }}>
              <Text style={{ color: c.muted, textAlign: 'center' }}>{mode === 'login' ? 'Hesabın yok mu? ' : 'Zaten hesabın var mı? '}<Text style={{ color: c.text, fontWeight: '700', textDecorationLine: 'underline' }}>{mode === 'login' ? 'Kayıt ol' : 'Giriş yap'}</Text></Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={() => setServerOpen(true)} style={{ marginTop: 18 }}>
          <Text style={{ color: c.muted, textAlign: 'center', fontSize: 12 }}>{status}</Text>
          <Text style={{ color: c.text, textAlign: 'center', fontSize: 13, fontWeight: '600', marginTop: 4, textDecorationLine: 'underline' }}>Sunucu adresini değiştir</Text>
        </Pressable>
      </ScrollView>
      <Sheet visible={serverOpen} onClose={() => setServerOpen(false)} title="Sunucu adresi">
        <Text style={{ color: c.muted, fontSize: 13 }}>Aynı Wi-Fi'de: http://192.168.1.136:3000{'\n'}İnternetten: https://…trycloudflare.com</Text>
        <Label>Adres</Label>
        <Field value={server} onChangeText={setServerText} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        <Btn primary title="Kaydet ve bağlan" style={{ marginTop: 14 }} onPress={async () => { await setServer(server); setServerText(getServer()); setServerOpen(false); check(); }} />
      </Sheet>
    </KeyboardAvoidingView>
  );
}
