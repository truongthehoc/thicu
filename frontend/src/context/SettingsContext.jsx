import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, resolveAssetUrl } from '../api/client';

const STORAGE_KEY = 'thicu_site_settings_v1';

const DEFAULT_FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%231e40af'/%3E%3Cpath d='M9 10.5A2.5 2.5 0 0 1 11.5 8H23v16H11.5A2.5 2.5 0 0 0 9 26.5v-16z' fill='none' stroke='%23fff' stroke-width='2.2' stroke-linejoin='round'/%3E%3Cpath d='M13.5 13h6M13.5 17h4' stroke='%23fff' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E";

const DEFAULT_SETTINGS = {
  appName: 'Cổng Thi & Zoom',
  appDescription: 'Tra cứu chuyên khoa & phòng thi',
  developedBy: '',
  logoUrl: '',
};

function readInitialSettings() {
  // 1. Server-injected settings on HTML (instant, authoritative, zero flash!)
  if (typeof window !== 'undefined' && window.__SITE_SETTINGS__) {
    return { ...DEFAULT_SETTINGS, ...window.__SITE_SETTINGS__ };
  }
  // 2. LocalStorage cache fallback (instant in dev mode)
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_SETTINGS };
}

function saveSettingsCache(merged) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
}

function applyDocumentMeta(settings) {
  const title = settings.appName || DEFAULT_SETTINGS.appName;
  document.title = title;

  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta && settings.appDescription) {
    descMeta.setAttribute('content', settings.appDescription);
  }

  const iconHref = settings.logoUrl ? resolveAssetUrl(settings.logoUrl) : DEFAULT_FAVICON;

  // Replace favicon link element cleanly so Chrome/Edge/Safari immediately re-render the tab icon
  document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach((el) => el.remove());
  const iconLink = document.createElement('link');
  iconLink.rel = 'icon';
  if (!settings.logoUrl || settings.logoUrl.endsWith('.svg')) {
    iconLink.type = 'image/svg+xml';
  }
  iconLink.href = iconHref;
  document.head.appendChild(iconLink);

  document.querySelectorAll('link[rel="apple-touch-icon"]').forEach((el) => el.remove());
  const appleIcon = document.createElement('link');
  appleIcon.rel = 'apple-touch-icon';
  appleIcon.href = iconHref;
  document.head.appendChild(appleIcon);
}

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  loading: false,
  refreshSettings: async () => {},
  setSettingsData: () => {},
});

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(readInitialSettings);
  const [loading, setLoading] = useState(
    !(typeof window !== 'undefined' && window.__SITE_SETTINGS__)
  );

  const setSettingsData = useCallback((next) => {
    const merged = { ...DEFAULT_SETTINGS, ...(next || {}) };
    setSettings(merged);
    saveSettingsCache(merged);
    if (typeof window !== 'undefined') {
      window.__SITE_SETTINGS__ = merged;
    }
    applyDocumentMeta(merged);
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.getSettings();
      if (res?.settings) {
        setSettingsData(res.settings);
      }
    } catch {
      // Keep current/cached settings gracefully
    } finally {
      setLoading(false);
    }
  }, [setSettingsData]);

  useEffect(() => {
    applyDocumentMeta(settings);
    refreshSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings, setSettingsData }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
