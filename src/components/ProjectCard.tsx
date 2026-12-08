import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Code2, Eye } from 'lucide-react';
import type { PortfolioProject } from '../config/portfolio';
import { useLanguage } from '../context/LanguageContext';
import { getPrefersReducedMotion } from '../utils/device';
import { triggerElementWaterRipple } from '../utils/waterRipple';
import { CipherText } from './CipherText';

interface ProjectCardProps {
  project: PortfolioProject;
  index: number;
  reversed?: boolean;
  onInspect: (project: PortfolioProject) => void;
}

export function ProjectCard({
  project,
  index,
  reversed = false,
  onInspect,
}: ProjectCardProps) {
  const { language, t } = useLanguage();
  const [imgError, setImgError] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const mediaTiltRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const inspectTimerRef = useRef<number | null>(null);
  const pointerStateRef = useRef({
    mediaRx: 0,
    mediaRy: 0,
    mediaTx: 0,
    mediaTy: 0,
    gx: 50,
    gy: 32,
  });

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      if (inspectTimerRef.current !== null) {
        window.clearTimeout(inspectTimerRef.current);
      }
    };
  }, []);

  const handleCoordinatedInspect = (e: React.MouseEvent<HTMLElement>) => {
    triggerElementWaterRipple(e, 1.05);
    if (inspectTimerRef.current !== null) {
      window.clearTimeout(inspectTimerRef.current);
    }
    if (getPrefersReducedMotion()) {
      onInspect(project);
      return;
    }
    inspectTimerRef.current = window.setTimeout(() => {
      inspectTimerRef.current = null;
      onInspect(project);
    }, 135);
  };

  const applyTiltTransform = () => {
    rafRef.current = null;
    const mediaEl = mediaTiltRef.current;
    const { mediaRx, mediaRy, mediaTx, mediaTy, gx, gy } = pointerStateRef.current;

    if (mediaEl) {
      mediaEl.style.transform = `perspective(1150px) rotateX(${mediaRx.toFixed(2)}deg) rotateY(${mediaRy.toFixed(2)}deg) translate3d(${mediaTx.toFixed(1)}px, ${mediaTy.toFixed(1)}px, 0)`;
      mediaEl.style.setProperty('--glass-x', `${gx.toFixed(1)}%`);
      mediaEl.style.setProperty('--glass-y', `${gy.toFixed(1)}%`);
    }
  };

  const handleMediaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (getPrefersReducedMotion()) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(pointer: fine)').matches) {
      return;
    }
    const mediaEl = mediaTiltRef.current;
    if (!mediaEl) return;

    const mRect = mediaEl.getBoundingClientRect();
    if (mRect.width <= 0 || mRect.height <= 0) return;

    const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - mRect.left) / mRect.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - mRect.top) / mRect.height - 0.5));

    pointerStateRef.current = {
      mediaRx: -ny * 4.4,
      mediaRy: nx * 5.0,
      mediaTx: nx * 6.0,
      mediaTy: ny * 4.5,
      gx: Math.min(100, Math.max(0, (nx + 0.5) * 100)),
      gy: Math.min(100, Math.max(0, (ny + 0.5) * 100)),
    };

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(applyTiltTransform);
    }
  };

  const handleMediaPointerLeave = () => {
    pointerStateRef.current = {
      mediaRx: 0,
      mediaRy: 0,
      mediaTx: 0,
      mediaTy: 0,
      gx: 50,
      gy: 32,
    };
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaTiltRef.current) {
      mediaTiltRef.current.style.transform =
        'perspective(1150px) rotateX(0deg) rotateY(0deg) translate3d(0px, 0px, 0)';
      mediaTiltRef.current.style.setProperty('--glass-x', '50%');
      mediaTiltRef.current.style.setProperty('--glass-y', '32%');
    }
  };

  const title = project.title[language];
  const categoryLabel = t.projects.categories[project.category];
  const yearLabel = project.year[language];
  const description = project.description[language];
  const imageAlt = project.imageAlt[language];

  const mediaContent = (
    <>
      {!imgError ? (
        <img
          src={project.image}
          alt={imageAlt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="project-media-img"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="project-media-fallback" aria-hidden="true">
          <span className="project-fallback-index">{project.indexLabel}</span>
          <span className="project-fallback-title">{title}</span>
        </div>
      )}
      <span className="project-media-scrim" aria-hidden="true" />
      <span className="project-media-glare" aria-hidden="true" />
      <span className="project-media-whisper" aria-hidden="true">
        {project.liveUrl ? (
          <>
            <span>{t.projects.openLive}</span>
            <ArrowUpRight size={14} />
          </>
        ) : (
          <>
            <Eye size={14} />
            <span>{t.projects.details}</span>
          </>
        )}
      </span>
    </>
  );

  const compVariant = index % 4;

  return (
    <article
      className={`project-card project-card--comp-${compVariant}${
        reversed ? ' project-card--reversed' : ''
      }`}
      data-project-id={project.id}
      data-mood={project.moodHex}
      data-comp-index={compVariant}
    >
      <div className="project-flight-wrap">
        <div className="project-float-wrap">
          <div className="project-stage" ref={stageRef}>
            <div className="project-media-slot">
              <div
                className="project-media-wrap"
                ref={mediaTiltRef}
                onPointerMove={handleMediaPointerMove}
                onPointerLeave={handleMediaPointerLeave}
              >
                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-media-btn"
                    data-cursor="media"
                    aria-label={`${t.projects.openLiveAriaPrefix} ${title}`}
                    onClick={(e) => triggerElementWaterRipple(e, 1.05)}
                  >
                    {mediaContent}
                  </a>
                ) : (
                  <button
                    type="button"
                    className="project-media-btn"
                    data-cursor="media"
                    aria-label={`${t.projects.inspectAriaPrefix} ${title}`}
                    onClick={handleCoordinatedInspect}
                  >
                    {mediaContent}
                  </button>
                )}
              </div>
            </div>

            <div className="project-body">
              <div className="project-meta">
                <span className="project-index tabular-nums">
                  <CipherText
                    text={project.indexLabel}
                    trigger="inView"
                    duration={420}
                    replayKey={language}
                  />
                </span>
                <span className="project-meta-detail">
                  <span aria-hidden="true">/</span>
                  <span>{categoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="project-slot-note">{yearLabel}</span>
                </span>
              </div>

              <h3 className="project-title">
                <span className="project-title-mask">
                  <CipherText
                    text={title}
                    trigger="inView"
                    delay={60}
                    duration={740}
                    replayKey={language}
                  />
                </span>
              </h3>

              <p className="project-desc">
                <span className="project-desc-mask">{description}</span>
              </p>

              <div className="project-stack" aria-label={t.projects.stackAria}>
                {project.stack.map((tech, i) => (
                  <span key={tech} className="project-stack-item">
                    {i > 0 && (
                      <span className="project-stack-sep" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span>{tech}</span>
                  </span>
                ))}
              </div>

              <div className="project-actions">
                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-link project-link--editorial"
                    data-cursor="link"
                    onClick={(e) => triggerElementWaterRipple(e, 1.08)}
                  >
                    <span>{t.projects.viewProject}</span>
                    <ArrowUpRight size={15} className="project-link-arrow" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    type="button"
                    className="project-link project-link--editorial"
                    data-cursor="link"
                    onClick={handleCoordinatedInspect}
                  >
                    <span>{t.projects.viewProject}</span>
                    <ArrowUpRight size={15} className="project-link-arrow" aria-hidden="true" />
                  </button>
                )}

                {project.githubUrl ? (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-link project-link--secondary"
                    data-cursor="link"
                    onClick={(e) => triggerElementWaterRipple(e, 0.9)}
                  >
                    <Code2 size={14} aria-hidden="true" />
                    <span>{t.projects.github}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    className="project-link project-link--secondary"
                    data-cursor="link"
                    onClick={handleCoordinatedInspect}
                  >
                    <Code2 size={14} aria-hidden="true" />
                    <span>{t.projects.details}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
