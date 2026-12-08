import { useLanguage } from '../context/LanguageContext';
import type { NavTarget } from '../types/migration';

interface WebGLErrorFallbackProps {
  reason: string;
  onNavigate: (target: NavTarget) => void;
}

export function WebGLErrorFallback({
  reason,
  onNavigate,
}: WebGLErrorFallbackProps) {
  const { t } = useLanguage();

  return (
    <div className="webgl-fallback" role="alert">
      <div className="hero-identity">
        <span className="hero-name">{t.hero.exhibitionLabel}</span>
        <span className="hero-sep" aria-hidden="true">
          /
        </span>
        <span className="hero-role">{t.hero.role}</span>
      </div>
      <h1 className="hero-headline">{t.hero.headline}</h1>
      <p className="hero-subheadline">{t.hero.subheadline}</p>
      <p className="webgl-fallback-reason">{reason}</p>
      <div className="hero-actions">
        <button
          type="button"
          className="text-action text-action--primary"
          onClick={() => onNavigate('hero')}
        >
          {t.webglFallback.reloadButton}
        </button>
      </div>
    </div>
  );
}
