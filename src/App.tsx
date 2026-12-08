import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { AboutSection } from './components/AboutSection';
import { CelestialCursor } from './components/CelestialCursor';
import { CipherText } from './components/CipherText';
import { ContactSection } from './components/ContactSection';
import { Loader } from './components/Loader';
import { Navigation, type NavOpticalPayload } from './components/Navigation';
import { ProjectModal } from './components/ProjectModal';
import { ProjectsSection } from './components/ProjectsSection';
import { WaterRippleOverlay } from './components/WaterRippleOverlay';
import { WebGLErrorFallback } from './components/WebGLErrorFallback';
import type { PortfolioProject } from './config/portfolio';
import { useLanguage } from './context/LanguageContext';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { useWindAudio } from './hooks/useWindAudio';
import { MigrationEngine } from './three/MigrationEngine';
import type { NavTarget } from './types/migration';
import { getPrefersReducedMotion } from './utils/device';
import { subscribeWaterRipples, triggerElementWaterRipple } from './utils/waterRipple';

gsap.registerPlugin(ScrollTrigger);

const SECTION_TARGETS: readonly NavTarget[] = ['hero', 'projects', 'about', 'contact'];

export default function App() {
  const { language, t } = useLanguage();
  const [loadProgress, setLoadProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const [inspectedProject, setInspectedProject] = useState<PortfolioProject | null>(
    null
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hairlineProgressRef = useRef<HTMLDivElement>(null);
  const heroShellRef = useRef<HTMLDivElement>(null);
  const sectionsRef = useRef<(HTMLElement | null)[]>([]);
  const engineRef = useRef<MigrationEngine | null>(null);

  const { soundOn, setSound, toggleSound, modulateByVelocity } = useWindAudio();
  const { scrollToNav } = useSmoothScroll(sectionsRef);

  const modulateRef = useRef(modulateByVelocity);
  modulateRef.current = modulateByVelocity;

  useEffect(() => {
    const canvas = canvasRef.current;
    const s0 = sectionsRef.current[0];
    const s1 = sectionsRef.current[1];
    const s2 = sectionsRef.current[2];
    const s3 = sectionsRef.current[3];

    if (!canvas || !s0 || !s1 || !s2 || !s3) {
      return;
    }

    const engine = new MigrationEngine(
      {
        canvas,
        hairlineProgress: hairlineProgressRef.current,
        sections: [s0, s1, s2, s3],
      },
      {
        onLoadProgress: (pct) => setLoadProgress(pct),
        onLoadComplete: () => setIsLoaded(true),
        onActiveSectionChange: (idx) => setActiveSectionIdx(idx),
        onScrollVelocity: (absVel) => modulateRef.current(absVel),
        onWebGLError: (reason) => {
          setIsLoaded(true);
          setWebglError(reason);
        },
      }
    );

    engineRef.current = engine;
    void engine.start();

    const unsubscribeRipples = subscribeWaterRipples(({ x, y, strength }) => {
      engine.triggerWaterRipple(x, y, strength);
    });

    return () => {
      unsubscribeRipples();
      engineRef.current = null;
      engine.dispose();
    };
  }, []);

  // Recalculate ScrollTrigger geometry cleanly after text changes without altering scroll position
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [language]);

  // Editorial Hero reveal once assets finish loading
  useEffect(() => {
    if (!isLoaded) return;
    const shell = heroShellRef.current;
    if (!shell || getPrefersReducedMotion()) return;

    const identity = shell.querySelector('.hero-identity');
    const lines = shell.querySelectorAll('.hero-line-inner');
    const sub = shell.querySelector('.hero-subheadline');
    const actions = shell.querySelector('.hero-actions');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.18 });
      if (identity) {
        tl.fromTo(
          identity,
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.75, ease: 'power3.out' },
          0
        );
      }
      if (lines.length > 0) {
        tl.fromTo(
          lines,
          {
            autoAlpha: 0,
            y: 16,
          },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.95,
            stagger: 0.12,
            ease: 'power3.out',
          },
          0.08
        );
      }
      if (sub) {
        tl.fromTo(
          sub,
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power3.out' },
          0.28
        );
      }
      if (actions) {
        tl.fromTo(
          actions,
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.75, ease: 'power3.out' },
          0.4
        );
      }
    }, shell);

    return () => ctx.revert();
  }, [isLoaded]);

  // Fade the hero scroll cue cleanly after initial scroll
  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero((window.scrollY || 0) > 64);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Keyboard shortcut: 'M' toggles ambient audio outside input fields
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        toggleSound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleSound]);

  const handleEnableAudio = useCallback(() => {
    if (!soundOn) {
      setSound(true);
    }
  }, [soundOn, setSound]);

  const handleMoodChange = useCallback((hex: string) => {
    engineRef.current?.setProjectMood(hex);
  }, []);

  const handleNavOpticalChange = useCallback((payload: NavOpticalPayload) => {
    engineRef.current?.setNavOpticalState(payload);
  }, []);

  const pushHeroHoverOptical = useCallback((el: HTMLElement, strength: number) => {
    const rect = el.getBoundingClientRect();
    const vw = Math.max(window.innerWidth, 1);
    const vh = Math.max(window.innerHeight, 1);
    engineRef.current?.setNavOpticalState({
      hoverX: (rect.left + rect.width * 0.5) / vw,
      hoverY: 1 - (rect.top + rect.height * 0.5) / vh,
      hoverStrength: strength,
    });
  }, []);

  const clearHeroHoverOptical = useCallback(() => {
    engineRef.current?.setNavOpticalState({ hoverStrength: 0 });
  }, []);

  const activeNav: NavTarget = SECTION_TARGETS[activeSectionIdx] ?? 'hero';

  return (
    <>
      <Loader
        progress={loadProgress}
        loaded={isLoaded}
        onEnableAudio={handleEnableAudio}
      />

      <canvas id="gl-canvas" ref={canvasRef} aria-hidden="true" />
      <WaterRippleOverlay />
      <CelestialCursor />

      {webglError && (
        <WebGLErrorFallback
          reason={webglError}
          onNavigate={() => window.location.reload()}
        />
      )}

      <Navigation
        activeNav={activeNav}
        soundOn={soundOn}
        isLoaded={isLoaded}
        hairlineProgressRef={hairlineProgressRef}
        onNavigate={scrollToNav}
        onToggleSound={toggleSound}
        onNavOpticalChange={handleNavOpticalChange}
      />

      <main className="portfolio-main">
        {/* Chapter 1 — Cinematic Developer Hero */}
        <section
          id="hero"
          ref={(el) => {
            sectionsRef.current[0] = el;
          }}
          className="hero-section"
          aria-labelledby="hero-headline"
        >
          <div className="hero-shell" ref={heroShellRef}>
            <div className="hero-identity">
              <span className="hero-name">
                <CipherText
                  text={t.hero.exhibitionLabel}
                  trigger="immediate"
                  ready={isLoaded}
                  delay={100}
                  duration={560}
                  replayKey={language}
                />
              </span>
              <span className="hero-sep" aria-hidden="true">
                /
              </span>
              <span className="hero-role">
                <CipherText
                  text={t.hero.role}
                  trigger="immediate"
                  ready={isLoaded}
                  delay={180}
                  duration={680}
                  replayKey={language}
                />
              </span>
            </div>

            <h1 id="hero-headline" className="hero-headline">
              {t.hero.headlineLines.map((line, idx) => (
                <span key={idx} className="hero-line">
                  <span className="hero-line-inner">
                    <CipherText
                      text={line}
                      trigger="immediate"
                      ready={isLoaded}
                      delay={140 + idx * 140}
                      duration={860}
                      replayKey={language}
                    />
                  </span>
                </span>
              ))}
            </h1>

            <p className="hero-subheadline">{t.hero.subheadline}</p>

            <div className="hero-actions">
              <button
                type="button"
                className="text-action text-action--primary"
                onMouseEnter={(e) => pushHeroHoverOptical(e.currentTarget, 0.92)}
                onFocus={(e) => pushHeroHoverOptical(e.currentTarget, 0.92)}
                onMouseLeave={clearHeroHoverOptical}
                onBlur={clearHeroHoverOptical}
                onClick={(e) => {
                  triggerElementWaterRipple(e, 1.0);
                  scrollToNav('projects');
                }}
              >
                <CipherText
                  text={t.hero.primaryCta}
                  trigger="immediate"
                  ready={isLoaded}
                  delay={340}
                  duration={520}
                  replayKey={language}
                />
                <ArrowUpRight size={15} className="text-action-icon" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="text-action text-action--secondary"
                onMouseEnter={(e) => pushHeroHoverOptical(e.currentTarget, 0.78)}
                onFocus={(e) => pushHeroHoverOptical(e.currentTarget, 0.78)}
                onMouseLeave={clearHeroHoverOptical}
                onBlur={clearHeroHoverOptical}
                onClick={(e) => {
                  triggerElementWaterRipple(e, 0.92);
                  scrollToNav('contact');
                }}
              >
                <span>{t.hero.secondaryCta}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            className={`hero-scroll-cue${scrolledPastHero ? ' is-hidden' : ''}`}
            aria-label={t.hero.scrollCueAria}
            onClick={(e) => {
              triggerElementWaterRipple(e, 0.8);
              scrollToNav('projects');
            }}
          >
            <span className="hero-scroll-text">{t.hero.scrollCue}</span>
            <span className="hero-scroll-track" aria-hidden="true">
              <ArrowDown size={14} className="hero-scroll-arrow" />
            </span>
          </button>
        </section>

        {/* Chapter 2 — Projects Showcase */}
        <ProjectsSection
          sectionRef={(el) => {
            sectionsRef.current[1] = el;
          }}
          onInspectProject={(proj) => setInspectedProject(proj)}
          onMoodChange={handleMoodChange}
        />

        {/* Chapter 3 — About & Capabilities */}
        <AboutSection
          sectionRef={(el) => {
            sectionsRef.current[2] = el;
          }}
        />

        {/* Chapter 4 — Contact & Footer */}
        <ContactSection
          sectionRef={(el) => {
            sectionsRef.current[3] = el;
          }}
          onBackToTop={() => scrollToNav('hero')}
        />
      </main>

      <ProjectModal
        project={inspectedProject}
        onClose={() => setInspectedProject(null)}
      />
    </>
  );
}
