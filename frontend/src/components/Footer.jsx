import { useSettings } from '../context/SettingsContext';

export function Footer({ compact = false }) {
  const { settings } = useSettings();
  const year = new Date().getFullYear();

  return (
    <footer className={`site-footer${compact ? ' is-compact' : ''}`}>
      <div className="site-footer-inner">
        <span>
          Copyright &copy; {year} <strong>{settings.appName}</strong>.
        </span>
        {settings.developedBy && (
          <span className="site-footer-dev">
            Phát triển bởi <strong>{settings.developedBy}</strong>
          </span>
        )}
      </div>
    </footer>
  );
}
