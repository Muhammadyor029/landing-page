import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../config/i18n';
import { HERO_PROFILE } from '../config/portfolio';
import { useLanguage } from '../context/LanguageContext';
import type { NavTarget } from '../types/migration';
import { triggerElementWaterRipple } from '../utils/waterRipple';
import { BrandLogo } from './BrandLogo';
import { CipherText } from './CipherText';

export interface NavOpticalPayload {
  hoverX?: number;
  hoverY?: number;
  hoverStrength?: number;
}

interface NavigationProps {
  activeNav: NavTarget;
  soundOn: boolean;
  isLoaded?: boolean;
  hairlineProgressRef: React.RefObject<HTMLDivElement | null>;
  onNavigate: (target: NavTarget) => void;
  onToggleSound: () => void;
  onNavOpticalChange?: (payload: NavOpticalPayload) => void;
}

const NAV_KEYS: readonly NavTarget[] = ['hero', 'projects', 'about', 'contact'];

export function Navigation({
  activeNav,
  soundOn,
  isLoaded = true,
  hairlineProgressRef,
  onNavigate,
  onToggleSound,
  onNavOpticalChange,
}: NavigationProps) {
  const { language, setLanguage, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [hoverGlow, setHoverGlow] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });

  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const navBtnRefs = useRef<Record<NavTarget, HTMLButtonElement | null>>({
    hero: null,
    projects: null,
    about: null,
    contact: null,
  });
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const menuCloseRef = useRef<HTMLButtonElement>(null);
  const hoveredNavKeyRef = useRef<NavTarget | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled((window.scrollY || 0) > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const pushElementOpticalHover = useCallback(
    (el: HTMLElement, strength = 1) => {
      if (!onNavOpticalChange) return;
      const rect = el.getBoundingClientRect();
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      onNavOpticalChange({
        hoverX: (rect.left + rect.width * 0.5) / vw,
        hoverY: 1 - (rect.top + rect.height * 0.5) / vh,
        hoverStrength: strength,
      });
    },
    [onNavOpticalChange]
  );

  const moveLiquidToButton = useCallback(
    (targetKey: NavTarget, visible = true) => {
      const btn = navBtnRefs.current[targetKey];
      if (!btn) return;
      hoveredNavKeyRef.current = visible ? targetKey : null;
      setHoverGlow({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        visible,
      });
      if (visible) {
        pushElementOpticalHover(btn, 0.95);
      }
    },
    [pushElementOpticalHover]
  );

  // Re-sync liquid shimmer geometry if language labels resize while hovered
  useEffect(() => {
    if (hoverGlow.visible && hoveredNavKeyRef.current) {
      const targetKey = hoveredNavKeyRef.current;
      const raf = window.requestAnimationFrame(() => {
        moveLiquidToButton(targetKey, true);
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [language, hoverGlow.visible, moveLiquidToButton]);

  const handleHeaderPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!onNavOpticalChange) return;
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      onNavOpticalChange({
        hoverX: e.clientX / vw,
        hoverY: 1 - e.clientY / vh,
        hoverStrength: 0.65,
      });
    },
    [onNavOpticalChange]
  );

  const handleHeaderPointerLeave = useCallback(() => {
    onNavOpticalChange?.({ hoverStrength: 0 });
  }, [onNavOpticalChange]);

  useEffect(() => {
    const panel = menuPanelRef.current;
    if (!panel) return;

    if (menuOpen) {
      document.body.dataset.modalOpen = 'true';
    } else {
      delete document.body.dataset.modalOpen;
    }

    const links = panel.querySelectorAll('.menu-panel-link');
    gsap.killTweensOf([panel, links]);
    gsap.to(panel, {
      autoAlpha: menuOpen ? 1 : 0,
      duration: 0.35,
      ease: 'power3.inOut',
    });

    if (menuOpen) {
      gsap.fromTo(
        links,
        { y: 18, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 0.9,
          duration: 0.45,
          stagger: 0.055,
          delay: 0.04,
          ease: 'power3.out',
        }
      );
      menuCloseRef.current?.focus();
    }

    return () => {
      delete document.body.dataset.modalOpen;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleNavClick = (
    target: NavTarget,
    event?: React.MouseEvent<HTMLElement>
  ) => {
    triggerElementWaterRipple(event, 0.92);
    if (menuOpen) {
      setMenuOpen(false);
    }
    onNavigate(target);
  };

  const activeLangIndex = Math.max(
    0,
    SUPPORTED_LANGUAGES.findIndex((l) => l.code === language)
  );

  return (
    <>
      <header
        ref={headerRef}
        className={`topbar${isScrolled ? ' is-scrolled' : ''}`}
        onPointerMove={handleHeaderPointerMove}
        onPointerLeave={handleHeaderPointerLeave}
      >
        <div className="topbar-inner">
          {/* Zone 1: Brand mark & wordmark on left */}
          <a
            href="#hero"
            className="logo"
            aria-label={`${HERO_PROFILE.brandName} — ${t.returnToTopAria}`}
            onMouseEnter={(e) => pushElementOpticalHover(e.currentTarget, 0.78)}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('hero', e);
            }}
          >
            <BrandLogo />
          </a>

          {/* Zone 2: Minimal Text-Based Horizontal Center Navigation */}
          <nav
            ref={navRef}
            className="nav"
            aria-label={t.navAria}
            onMouseLeave={() => {
              hoveredNavKeyRef.current = null;
              setHoverGlow((prev) => ({ ...prev, visible: false }));
            }}
          >
            <span
              className={`nav-liquid-highlight${hoverGlow.visible ? ' is-visible' : ''}`}
              aria-hidden="true"
              style={{
                transform: `translate3d(${hoverGlow.left}px, 0, 0)`,
                width: `${hoverGlow.width}px`,
              }}
            />
            {NAV_KEYS.map((key, idx) => {
              const isActive = activeNav === key;
              return (
                <button
                  key={key}
                  ref={(el) => {
                    navBtnRefs.current[key] = el;
                  }}
                  type="button"
                  className={`nav-link${isActive ? ' is-active' : ''}`}
                  aria-current={isActive ? 'location' : undefined}
                  onMouseEnter={() => moveLiquidToButton(key, true)}
                  onFocus={() => moveLiquidToButton(key, true)}
                  onBlur={() => {
                    hoveredNavKeyRef.current = null;
                    setHoverGlow((prev) => ({ ...prev, visible: false }));
                    onNavOpticalChange?.({ hoverStrength: 0 });
                  }}
                  onClick={(e) => handleNavClick(key, e)}
                >
                  <CipherText
                    text={t.nav[key]}
                    trigger="immediate"
                    ready={isLoaded}
                    delay={90 + idx * 45}
                    duration={460}
                    replayKey={language}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Minimal Inline Language Selector + Text View Work Link + Mobile Trigger */}
          <div className="topbar-actions">
            <div
              className="lang-switcher"
              role="group"
              aria-label={t.languageSelectorAria}
              style={
                {
                  '--lang-count': SUPPORTED_LANGUAGES.length,
                } as React.CSSProperties
              }
            >
              <span
                className="lang-active-line"
                aria-hidden="true"
                style={{
                  transform: `translate3d(${activeLangIndex * 100}%, 0, 0)`,
                }}
              />
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isCurrent = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    className={`lang-btn${isCurrent ? ' is-active' : ''}`}
                    aria-pressed={isCurrent}
                    aria-label={lang.nativeName}
                    title={lang.nativeName}
                    onMouseEnter={(e) => pushElementOpticalHover(e.currentTarget, 0.85)}
                    onFocus={(e) => pushElementOpticalHover(e.currentTarget, 0.85)}
                    onBlur={() => onNavOpticalChange?.({ hoverStrength: 0 })}
                    onClick={(e) => {
                      triggerElementWaterRipple(e, 0.78);
                      setLanguage(lang.code);
                    }}
                  >
                    {lang.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="topbar-cta"
              onMouseEnter={(e) => pushElementOpticalHover(e.currentTarget, 1.0)}
              onFocus={(e) => pushElementOpticalHover(e.currentTarget, 1.0)}
              onBlur={() => onNavOpticalChange?.({ hoverStrength: 0 })}
              onClick={(e) => handleNavClick('projects', e)}
            >
              <CipherText
                text={t.nav.viewWork}
                trigger="immediate"
                ready={isLoaded}
                delay={260}
                duration={480}
                replayKey={language}
              />
              <ArrowUpRight size={13} className="topbar-cta-icon" aria-hidden="true" />
            </button>

            <button
              ref={menuBtnRef}
              type="button"
              className="menu-btn"
              id="menu-btn"
              aria-label={t.openMenuAria}
              aria-expanded={menuOpen}
              aria-controls="menu-panel"
              onClick={(e) => {
                triggerElementWaterRipple(e, 0.85);
                setMenuOpen(true);
              }}
            >
              <span />
              <span />
            </button>
          </div>
        </div>

        <div className="hairline" aria-hidden="true">
          <div
            ref={hairlineProgressRef}
            className="hairline-progress"
            id="hairline-progress"
          />
        </div>
      </header>

      <button
        type="button"
        className={`sound-btn${soundOn ? ' is-playing' : ''}`}
        id="sound-btn"
        aria-pressed={soundOn}
        aria-label={soundOn ? t.soundMuteAria : t.soundEnableAria}
        onClick={onToggleSound}
      >
        <span className="sound-bar" />
        <span className="sound-bar" />
        <span className="sound-bar" />
        <span className="sound-bar" />
      </button>

      <div
        ref={menuPanelRef}
        className={`menu-panel${menuOpen ? ' is-open' : ''}`}
        id="menu-panel"
        role="dialog"
        aria-modal="true"
        aria-label={t.menuAria}
        aria-hidden={!menuOpen}
      >
        <button
          ref={menuCloseRef}
          type="button"
          className="menu-close"
          id="menu-close"
          aria-label={t.closeMenuAria}
          onClick={() => {
            setMenuOpen(false);
            menuBtnRef.current?.focus();
          }}
        >
          ✕
        </button>
        <span className="menu-panel-kicker">{HERO_PROFILE.brandName}</span>
        {NAV_KEYS.map((key) => {
          const isActive = activeNav === key;
          return (
            <button
              key={key}
              type="button"
              className={`menu-panel-link${isActive ? ' is-active' : ''}`}
              tabIndex={menuOpen ? 0 : -1}
              onClick={(e) => handleNavClick(key, e)}
            >
              {t.nav[key]}
            </button>
          );
        })}

        <div
          className="lang-switcher lang-switcher--mobile"
          role="group"
          aria-label={t.languageSelectorAria}
          style={
            {
              '--lang-count': SUPPORTED_LANGUAGES.length,
            } as React.CSSProperties
          }
        >
          <span
            className="lang-active-line"
            aria-hidden="true"
            style={{
              transform: `translate3d(${activeLangIndex * 100}%, 0, 0)`,
            }}
          />
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isCurrent = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                className={`lang-btn${isCurrent ? ' is-active' : ''}`}
                aria-pressed={isCurrent}
                aria-label={lang.nativeName}
                tabIndex={menuOpen ? 0 : -1}
                onClick={(e) => {
                  triggerElementWaterRipple(e, 0.78);
                  setLanguage(lang.code);
                }}
              >
                {lang.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
