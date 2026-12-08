import { useEffect, useRef } from 'react';
import { ArrowUpRight, Code2, X } from 'lucide-react';
import type { PortfolioProject } from '../config/portfolio';
import { useLanguage } from '../context/LanguageContext';
import { triggerElementWaterRipple } from '../utils/waterRipple';
import { CipherText } from './CipherText';

interface ProjectModalProps {
  project: PortfolioProject | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const { language, t } = useLanguage();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!project) {
      delete document.body.dataset.modalOpen;
      return;
    }

    document.body.dataset.modalOpen = 'true';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      delete document.body.dataset.modalOpen;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="project-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="project-modal-panel">
        <button
          ref={closeBtnRef}
          type="button"
          className="project-modal-close"
          aria-label={t.modal.closeAria}
          onClick={(e) => {
            triggerElementWaterRipple(e, 0.78);
            onClose();
          }}
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="project-modal-media">
          <img
            src={project.image}
            alt={project.imageAlt[language]}
            referrerPolicy="no-referrer"
            className="project-modal-img"
          />
        </div>

        <div className="project-modal-content">
          <div className="project-meta">
            <span className="project-index tabular-nums">{project.indexLabel}</span>
            <span aria-hidden="true">/</span>
            <span>{t.projects.categories[project.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="project-slot-note">{project.year[language]}</span>
          </div>

          <h3 id="project-modal-title" className="project-modal-title">
            <CipherText
              text={project.title[language]}
              trigger="immediate"
              duration={560}
              replayKey={language}
            />
          </h3>
          <p className="project-desc">{project.description[language]}</p>
          <p className="project-modal-note">{project.architectureNote[language]}</p>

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
                className="project-link project-link--primary"
                onClick={(e) => triggerElementWaterRipple(e, 1.05)}
              >
                <span>{t.modal.openLiveProject}</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            ) : (
              <span className="project-placeholder-notice">
                {t.modal.archiveNote}
              </span>
            )}

            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="project-link project-link--secondary"
                onClick={(e) => triggerElementWaterRipple(e, 0.9)}
              >
                <Code2 size={15} aria-hidden="true" />
                <span>{t.modal.githubRepository}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
