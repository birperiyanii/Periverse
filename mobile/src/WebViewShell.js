// YEDEK (fallback): Periverse web arayüzünü uygulama içinde açan WebView kabuğu.
// Ana uygulama gerçek native ekranları kullanır; bu dosya varsayılan olarak hiçbir yerde içe aktarılmaz.
// Gerekirse index.js içinde App yerine bunu kaydet:
//   import WebViewShell from './src/WebViewShell';  registerRootComponent(WebViewShell);
// Bağımlılık: react-native-webview (npm run setup ile kurulur).
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ActivityIndicator, BackHandler, Pressable } from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { loadSession, getServer } from './api';
import { ACCENT } from './theme';

export default function WebViewShell() {
  const ref = useRef(null);
  const [url, setUrl] = useState(null);
  const [canBack, setCanBack] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => { loadSession().then(() => setUrl(getServer())); }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (canBack && ref.current) { ref.current.goBack(); return true; } return false; });
    return () => sub.remove();
  }, [canBack]);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0B0B10' }}>
        <StatusBar style="light" />
        {!url ? <ActivityIndicator style={{ flex: 1 }} color="#fff" /> : error ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>Sunucuya ulaşılamıyor</Text>
            <Text style={{ color: '#9A9AA5', marginTop: 6, textAlign: 'center' }}>{url}</Text>
            <Pressable onPress={() => setError(false)} style={{ marginTop: 16, backgroundColor: ACCENT, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12 }}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>Tekrar dene</Text>
            </Pressable>
          </View>
        ) : (
          <WebView ref={ref} source={{ uri: url }} style={{ flex: 1, backgroundColor: '#0B0B10' }}
            allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} javaScriptEnabled domStorageEnabled
            allowFileAccess setSupportMultipleWindows={false}
            onNavigationStateChange={(s) => setCanBack(s.canGoBack)} onError={() => setError(true)} onHttpError={() => {}} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
