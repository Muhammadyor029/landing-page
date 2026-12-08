import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  PORTFOLIO_PROJECTS,
  PROJECT_CATEGORIES,
  type PortfolioProject,
  type ProjectCategory,
} from '../config/portfolio';
import { useLanguage } from '../context/LanguageContext';
import { getPrefersReducedMotion } from '../utils/device';
import { triggerElementWaterRipple } from '../utils/waterRipple';
import { CipherText } from './CipherText';
import { ProjectCard } from './ProjectCard';

gsap.registerPlugin(ScrollTrigger);

interface ProjectsSectionProps {
  sectionRef: (el: HTMLElement | null) => void;
  onInspectProject: (project: PortfolioProject) => void;
  onMoodChange: (hex: string) => void;
}

/**
 * Moderate, intentional diagonal floating entrances synced with GSAP ScrollTrigger scrub:
 * Left-aligned works glide diagonally in from (-125px..-165px, +64px, -4.4deg..-5.2deg)
 * Right-aligned works glide diagonally in from (+135px..+175px, +70px, +4.4deg..+5.4deg)
 * Gently settling to exact 0deg alignment with subtle depth (z: -70 -> 0).
 */
const TRAJECTORY_PROFILES = [
  {
    dir: 1, // enters from moderate left
    offsetX: -145,
    offsetY: 64,
    offsetZ: -72,
    startRotZ: -4.6,
    floatY: 5.5,
    floatX: 2.0,
    floatRot: 0.25,
    floatDur: 7.8,
  },
  {
    dir: -1, // enters from moderate right
    offsetX: 158,
    offsetY: 70,
    offsetZ: -78,
    startRotZ: 4.8,
    floatY: 6.0,
    floatX: -2.2,
    floatRot: -0.25,
    floatDur: 8.6,
  },
  {
    dir: 1, // enters from moderate left
    offsetX: -132,
    offsetY: 68,
    offsetZ: -68,
    startRotZ: -4.2,
    floatY: 5.2,
    floatX: 2.0,
    floatRot: 0.22,
    floatDur: 8.2,
  },
  {
    dir: -1, // enters from moderate right
    offsetX: 168,
    offsetY: 66,
    offsetZ: -74,
    startRotZ: 5.1,
    floatY: 5.8,
    floatX: -2.2,
    floatRot: -0.24,
    floatDur: 9.0,
  },
] as const;

export function ProjectsSection({
  sectionRef,
  onInspectProject,
  onMoodChange,
}: ProjectsSectionProps) {
  const { language, t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const containerRef = useRef<HTMLDivElement>(null);
  const onMoodRef = useRef(onMoodChange);
  onMoodRef.current = onMoodChange;

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return PORTFOLIO_PROJECTS;
    return PORTFOLIO_PROJECTS.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const reducedMotion = getPrefersReducedMotion();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const isNarrow = vw <= 768;

    const ctx = gsap.context(() => {
      const sectionHeading = root.querySelector('#projects-heading');
      if (sectionHeading && !reducedMotion) {
        gsap.fromTo(
          sectionHeading,
          { autoAlpha: 0, y: 16 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: root,
              start: 'top 84%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      }

      const cards = gsap.utils.toArray<HTMLElement>('.project-card', root);

      cards.forEach((card, idx) => {
        const flightWrap = card.querySelector('.project-flight-wrap');
        const floatWrap = card.querySelector('.project-float-wrap');
        const mediaSlot = card.querySelector('.project-media-slot');
        const mediaImg = card.querySelector('.project-media-img');
        const bodyEl = card.querySelector('.project-body');
        const actionsEl = card.querySelector('.project-actions');
        const moodHex = card.getAttribute('data-mood') || '#4f86d9';

        ScrollTrigger.create({
          trigger: card,
          start: 'top 62%',
          end: 'bottom 38%',
          onEnter: () => onMoodRef.current(moodHex),
          onEnterBack: () => onMoodRef.current(moodHex),
        });

        const allReveals = [
          flightWrap,
          mediaSlot,
          bodyEl,
          actionsEl,
        ].filter(Boolean);

        if (reducedMotion) {
          gsap.set(allReveals, {
            autoAlpha: 1,
            x: 0,
            y: 0,
            z: 0,
            rotation: 0,
            scale: 1,
          });
          if (floatWrap) {
            gsap.set(floatWrap, { x: 0, y: 0, rotation: 0 });
          }
          return;
        }

        const profile = TRAJECTORY_PROFILES[idx % TRAJECTORY_PROFILES.length];
        const mobileScale = isNarrow ? 0.52 : 1;
        const rotScale = isNarrow ? 0.56 : 1;

        // Scrubbed diagonal floating entrance — smoothly follows scroll & reverses naturally
        const entranceTl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: 'top 93%',
            end: 'top 28%',
            scrub: 0.85,
            invalidateOnRefresh: true,
          },
        });

        if (flightWrap) {
          entranceTl.fromTo(
            flightWrap,
            {
              autoAlpha: 0,
              x: profile.offsetX * mobileScale,
              y: profile.offsetY * mobileScale,
              z: isNarrow ? 0 : profile.offsetZ,
              rotation: profile.startRotZ * rotScale,
              transformPerspective: 1200,
              scale: 0.955,
            },
            {
              autoAlpha: 1,
              x: 0,
              y: 0,
              z: 0,
              rotation: 0,
              scale: 1,
              duration: 0.72,
              ease: 'power2.out',
            },
            0
          );
        }

        if (mediaSlot) {
          entranceTl.fromTo(
            mediaSlot,
            {
              x: -profile.dir * 22 * mobileScale,
              scale: 0.97,
            },
            {
              x: 0,
              scale: 1,
              duration: 0.68,
              ease: 'power2.out',
            },
            0.04
          );
        }

        if (bodyEl) {
          entranceTl.fromTo(
            bodyEl,
            {
              autoAlpha: 0,
              y: 22 * mobileScale,
              x: -profile.dir * 26 * mobileScale,
            },
            {
              autoAlpha: 1,
              y: 0,
              x: 0,
              duration: 0.58,
              ease: 'power2.out',
            },
            0.14
          );
        }

        // Restrained weightless zero-gravity ambient float only while visible in viewport
        if (floatWrap && !isNarrow) {
          const floatTween = gsap.fromTo(
            floatWrap,
            {
              y: -profile.floatY * 0.5,
              x: -profile.floatX * 0.5,
              rotation: -profile.floatRot * 0.4,
            },
            {
              y: profile.floatY * 0.5,
              x: profile.floatX * 0.5,
              rotation: profile.floatRot * 0.4,
              duration: profile.floatDur,
              ease: 'sine.inOut',
              repeat: -1,
              yoyo: true,
              delay: -idx * 1.4,
              paused: true,
            }
          );

          ScrollTrigger.create({
            trigger: card,
            start: 'top bottom',
            end: 'bottom top',
            onEnter: () => floatTween.play(),
            onEnterBack: () => floatTween.play(),
            onLeave: () => floatTween.pause(),
            onLeaveBack: () => floatTween.pause(),
          });
        }

        // Subtle inner image parallax across viewport scroll
        if (mediaImg) {
          gsap.fromTo(
            mediaImg,
            { yPercent: -2.5, scale: 1.05 },
            {
              yPercent: 2.5,
              scale: 1.0,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.9,
              },
            }
          );
        }
      });
    }, root);

    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => {
      cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, [filteredProjects]);

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="portfolio-section projects-section"
      aria-labelledby="projects-heading"
    >
      <div className="section-shell" ref={containerRef}>
        <div className="section-header projects-header">
          <div>
            <p className="section-index tabular-nums">
              <CipherText
                text={t.projects.sectionIndex}
                trigger="inView"
                duration={540}
                replayKey={language}
              />
            </p>
            <h2 id="projects-heading" className="section-title">
              <CipherText
                text={t.projects.heading}
                trigger="inView"
                delay={80}
                duration={860}
                replayKey={language}
              />
            </h2>
          </div>

          <div className="filter-tabs" role="group" aria-label={t.projects.filterAria}>
            {PROJECT_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={isActive}
                  className={`filter-tab${isActive ? ' is-active' : ''}`}
                  onClick={(e) => {
                    triggerElementWaterRipple(e, 0.85);
                    setActiveCategory(cat);
                  }}
                >
                  {t.projects.categories[cat]}
                </button>
              );
            })}
          </div>
        </div>

        <p className="section-placeholder-note">{t.projects.archiveCaption}</p>

        <div className="projects-list">
          {filteredProjects.map((project, idx) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={idx}
              reversed={idx % 2 === 1}
              onInspect={onInspectProject}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
