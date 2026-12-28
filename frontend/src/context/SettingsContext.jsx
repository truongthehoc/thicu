import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, resolveAssetUrl } from '../api/client';

const DEFAULT_FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%231e40af'/%3E%3Cpath d='M9 10.5A2.5 2.5 0 0 1 11.5 8H23v16H11.5A2.5 2.5 0 0 0 9 26.5v-16z' fill='none' stroke='%23fff' stroke-width='2.2' stroke-linejoin='round'/%3E%3Cpath d='M13.5 13h6M13.5 17h4' stroke='%23fff' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E";

const DEFAULT_SETTINGS = {
  appName: 'Cổng Thi & Zoom',
  appDescription: 'Tra cứu chuyên khoa & phòng thi',
  developedBy: '',
  logoUrl: '',
};

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  loading: false,
  refreshSettings: async () => {},
  setSettingsData: () => {},
});

function applyDocumentMeta(settings) {
  const title = settings.appName || DEFAULT_SETTINGS.appName;
  document.title = title;

  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta && settings.appDescription) {
    descMeta.setAttribute('content', settings.appDescription);
  }

  const iconHref = settings.logoUrl ? resolveAssetUrl(settings.logoUrl) : DEFAULT_FAVICON;
  let link = document.querySelector('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = iconHref;
  if (settings.logoUrl && !settings.logoUrl.endsWith('.svg')) {
    link.removeAttribute('type');
  }

  let appleIcon = document.querySelector('link[rel="apple-touch-icon"]');
  if (!appleIcon) {
    appleIcon = document.createElement('link');
    appleIcon.rel = 'apple-touch-icon';
    document.head.appendChild(appleIcon);
  }
  appleIcon.href = iconHref;
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const setSettingsData = useCallback((next) => {
    const merged = { ...DEFAULT_SETTINGS, ...(next || {}) };
    setSettings(merged);
    applyDocumentMeta(merged);
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.getSettings();
      setSettingsData(res.settings);
    } catch {
      // Fall back to defaults gracefully
    } finally {
      setLoading(false);
    }
  }, [setSettingsData]);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings, setSettingsData }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
