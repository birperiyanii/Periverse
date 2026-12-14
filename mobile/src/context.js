import { createContext, useContext } from 'react';

// me, setMe, config, refreshConfig, c (renkler), themeMode, setThemeMode,
// push(screen), pop(), setTab(tab), openCreate(), openComments(post), openPost(post), toast(msg, opts), logout()
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);
export const flagOn = (config, key) => !!(config && config.flags && config.flags[key]);
