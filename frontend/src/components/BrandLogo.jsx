import { resolveAssetUrl } from '../api/client';

export function BrandLogo({ logoUrl, alt = 'Logo', className = 'brand-mark' }) {
  if (logoUrl) {
    return (
      <img
        src={resolveAssetUrl(logoUrl)}
        alt={alt}
        className={`brand-logo-frameless ${className === 'auth-icon' ? 'is-auth-logo' : ''}`}
      />
    );
  }

  return (
    <div className={className} aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        <path d="M9 8h6" />
        <path d="M9 12h4" />
      </svg>
    </div>
  );
}
