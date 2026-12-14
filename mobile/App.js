// Periverse — native (Expo / React Native). Your World. Your Universe.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Pressable, BackHandler, useColorScheme, ActivityIndicator, Image, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppCtx, flagOn } from './src/context';
import { palettes, ACCENT } from './src/theme';
import { api, loadSession, setToken, setUnauthorizedHandler, hasToken, media } from './src/api';
import { ToastHost, Sheet, Logo } from './src/components/ui';
import PostCard from './src/components/PostCard';
import CommentsModal from './src/components/CommentsModal';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import ExploreScreen from './src/screens/ExploreScreen';
import WatchScreen from './src/screens/WatchScreen';
import MessagesScreen, { ChatScreen } from './src/screens/MessagesScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen, { EditProfileScreen } from './src/screens/SettingsScreen';
import CreateScreen from './src/screens/CreateScreen';
import ActivityScreen from './src/screens/ActivityScreen';
import { StoryViewer, StoryCreate } from './src/components/StoriesBar';

export default function App() {
  return <SafeAreaProvider><Root /></SafeAreaProvider>;
}

function Root() {
  const system = useColorScheme();
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState(null);
  const [config, setConfig] = useState(null);
  const [themeMode, setThemeModeState] = useState('auto');
  const [tab, setTabState] = useState('home');
  const [visited, setVisited] = useState({ home: true });
  const [stack, setStack] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [comments, setComments] = useState(null);
  const [postModal, setPostModal] = useState(null);
  const [toastState, setToastState] = useState(null);
  const [muted, setMuted] = useState(true);
  const [unread, setUnread] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activityNew, setActivityNew] = useState(0);
  const [storyView, setStoryView] = useState(null);
  const [storyCreate, setStoryCreate] = useState(false);

  const c = palettes[themeMode === 'auto' ? (system === 'light' ? 'light' : 'dark') : themeMode];

  const toast = useCallback((msg, opts = {}) => setToastState({ msg, ...opts, key: Date.now() }), []);
  const refreshConfig = useCallback(async () => { const cf = await api('GET', '/api/config'); setConfig(cf); return cf; }, []);
  const refreshUnread = useCallback(async () => {
    try {
      if (!hasToken()) return;
      const cf = config;
      if (!flagOn(cf, 'module_messages')) { setUnread(0); return; }
      const r = await api('GET', '/api/messages/threads');
      setUnread(r.threads.reduce((s, t) => s + t.unread, 0));
    } catch {}
  }, [config]);

  const boot = useCallback(async () => {
    setReady(false);
    await loadSession();
    const tm = await AsyncStorage.getItem('pv_theme');
    if (tm) setThemeModeState(tm);
    try {
      await refreshConfig();
      if (hasToken()) { const r = await api('GET', '/api/me'); setMe(r.user); }
    } catch (e) {
      if (e.status === 401) { await setToken(null); setMe(null); }
      else if (hasToken()) toast(e.message);
    }
    setReady(true);
  }, []);

  const logout = useCallback(async () => {
    await setToken(null);
    setMe(null); setStack([]); setTabState('home'); setVisited({ home: true });
    try { await refreshConfig(); } catch {}
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { logout(); toast('Oturum süresi doldu. Lütfen tekrar giriş yapın.'); });
    boot();
  }, []);
  const refreshActivity = useCallback(async () => {
    try {
      if (!hasToken()) return;
      const r = await api('GET', '/api/activity');
      const seen = Number((await AsyncStorage.getItem('pv_act_seen')) || 0);
      setActivityNew(r.items.filter((a) => a.createdAt > seen).length);
    } catch {}
  }, []);
  useEffect(() => {
    if (!me) return;
    refreshUnread(); refreshActivity();
    const iv = setInterval(() => { refreshUnread(); refreshActivity(); }, 30000);
    return () => clearInterval(iv);
  }, [me, config]);
  const openStory = async (username) => {
    try {
      const r = await api('GET', '/api/stories');
      const i = r.stories.findIndex((g) => g.user.username.toLowerCase() === String(username).toLowerCase());
      if (i >= 0) setStoryView({ groups: r.stories, start: i });
    } catch (e) { toast(e.message); }
  };

  const setThemeMode = async (m) => {
    setThemeModeState(m); await AsyncStorage.setItem('pv_theme', m);
    try { await api('PUT', '/api/me', { theme: m }); } catch {}
  };
  const setTab = (t) => {
    setStack([]);
    if (t === tab) setRefreshKey((k) => k + 1);
    setTabState(t); setVisited((v) => ({ ...v, [t]: true }));
  };
  const push = (s) => setStack((st) => [...st, s]);
  const pop = () => setStack((st) => st.slice(0, -1));

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) { pop(); return true; }
      if (tab !== 'home') { setTabState('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [stack, tab]);

  const ctx = {
    c, me, setMe, config, refreshConfig, themeMode, setThemeMode, toast, logout, push, pop, setTab,
    openCreate: () => setCreateOpen(true),
    openComments: (post, onCount) => setComments({ post, onCount }),
    openPost: (post, onChanged) => setPostModal({ post, onChanged }),
    muted, setMuted, unread, refreshUnread, refreshKey, reload: boot,
    activityNew, setActivityNew, openStory, openStoryCreate: () => setStoryCreate(true),
  };

  if (!ready) {
    return (
      <AppCtx.Provider value={ctx}>
        <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
          <StatusBar style={c.statusBar} />
          <Logo size={34} />
          <ActivityIndicator color={c.text} />
        </View>
      </AppCtx.Provider>
    );
  }
  if (!me) {
    return (
      <AppCtx.Provider value={ctx}>
        <StatusBar style={c.statusBar} />
        <LoginScreen onLoggedIn={async (u) => { setMe(u); try { await refreshConfig(); } catch {} }} />
        <ToastHost toast={toastState} onHide={() => setToastState(null)} />
      </AppCtx.Provider>
    );
  }

  const top = stack[stack.length - 1];
  const tabs = [
    { key: 'home', icon: 'home' },
    { key: 'watch', icon: 'play-circle' },
    { key: 'messages', icon: 'paper-plane', dot: unread > 0 },
    { key: 'explore', icon: 'search' },
    { key: 'profile', icon: 'person' },
  ];
  const screenStyle = (k) => ({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: tab === k && !top ? 'flex' : 'none' });

  return (
    <AppCtx.Provider value={ctx}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style={tab === 'watch' && !top ? 'light' : c.statusBar} />
        {visited.home ? <View style={screenStyle('home')}><HomeScreen visible={tab === 'home' && !top} /></View> : null}
        {visited.explore ? <View style={screenStyle('explore')}><ExploreScreen /></View> : null}
        {visited.watch ? <View style={screenStyle('watch')}><WatchScreen visible={tab === 'watch' && !top} /></View> : null}
        {visited.messages ? <View style={screenStyle('messages')}><MessagesScreen visible={tab === 'messages' && !top} /></View> : null}
        {visited.profile ? <View style={screenStyle('profile')}><ProfileScreen isTab /></View> : null}

        {top ? (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
            {top.screen === 'profile' ? <ProfileScreen key={'p' + top.username} username={top.username} onBack={pop} /> : null}
            {top.screen === 'chat' ? <ChatScreen key={'c' + top.userId} userId={top.userId} onBack={pop} /> : null}
            {top.screen === 'settings' ? <SettingsScreen onBack={pop} /> : null}
            {top.screen === 'editProfile' ? <EditProfileScreen onBack={pop} /> : null}
            {top.screen === 'activity' ? <ActivityScreen onBack={pop} /> : null}
          </View>
        ) : null}

        {!top || top.screen === 'profile' || top.screen === 'activity' ? (
          <View style={{ position: 'absolute', left: 10, right: 10, bottom: insets.bottom + 10, height: 64, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: c.border }}>
            <BlurView intensity={60} tint={c.blurTint} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 6, backgroundColor: c.card }}>
              {tabs.map((t) => {
                const active = t.key === tab && !top;
                if (t.key === 'profile') {
                  return (
                    <Pressable key={t.key} onPress={() => setTab('profile')} style={{ flex: 1, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.hi : 'transparent' }} accessibilityLabel="Profil">
                      {me.avatarUrl ? <Image source={{ uri: media(me.avatarUrl) }} style={{ width: 28, height: 28, borderRadius: 14, borderWidth: active ? 2 : 0, borderColor: ACCENT }} /> : <Ionicons name={active ? 'person' : 'person-outline'} size={26} color={active ? ACCENT : c.text} />}
                    </Pressable>
                  );
                }
                return (
                  <Pressable key={t.key} onPress={() => setTab(t.key)} style={{ flex: 1, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.hi : 'transparent' }} accessibilityLabel={t.key}>
                    <Ionicons name={active ? t.icon : t.icon + '-outline'} size={26} color={active ? ACCENT : c.text} />
                    {t.dot ? <View style={{ position: 'absolute', top: 12, right: '30%', width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' }} /> : null}
                  </Pressable>
                );
              })}
            </BlurView>
          </View>
        ) : null}

        <CreateScreen visible={createOpen} onClose={() => setCreateOpen(false)} onPosted={() => { setRefreshKey((k) => k + 1); setTab('home'); }} />
        {comments ? <CommentsModal post={comments.post} onCount={comments.onCount} onClose={() => setComments(null)} /> : null}
        <Sheet visible={!!postModal} onClose={() => setPostModal(null)} title="Gönderi">
          {postModal ? <View style={{ marginHorizontal: -18 }}><PostCard post={postModal.post} active onRemoved={() => { const cb = postModal.onChanged; setPostModal(null); cb && cb(); }} /></View> : null}
        </Sheet>
        {storyView ? <StoryViewer groups={storyView.groups} start={storyView.start} onClose={() => { setStoryView(null); setRefreshKey((k) => k + 1); }} /> : null}
        <StoryCreate visible={storyCreate} onClose={() => setStoryCreate(false)} onDone={() => setRefreshKey((k) => k + 1)} />
        <ToastHost toast={toastState} onHide={() => setToastState(null)} />
      </View>
    </AppCtx.Provider>
  );
}
