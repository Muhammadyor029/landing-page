import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../context/LanguageContext';
import { getPrefersReducedMotion } from '../utils/device';
import { CipherText } from './CipherText';

gsap.registerPlugin(ScrollTrigger);

interface AboutSectionProps {
  sectionRef: (el: HTMLElement | null) => void;
}

export function AboutSection({ sectionRef }: AboutSectionProps) {
  const { language, t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    if (getPrefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const heading = root.querySelector('.about-heading-reveal');
      if (heading) {
        gsap.fromTo(
          heading,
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

      const blocks = gsap.utils.toArray<HTMLElement>('.about-reveal', root);
      gsap.fromTo(
        blocks,
        { autoAlpha: 0, x: -24, y: 8 },
        {
          autoAlpha: 1,
          x: 0,
          y: 0,
          duration: 0.8,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: root,
            start: 'top 82%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      const rows = gsap.utils.toArray<HTMLElement>('.philosophy-row, .skill-group', root);
      gsap.fromTo(
        rows,
        { autoAlpha: 0, x: -16 },
        {
          autoAlpha: 1,
          x: 0,
          duration: 0.65,
          stagger: 0.06,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: root,
            start: 'top 76%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="portfolio-section about-section"
      aria-labelledby="about-heading"
    >
      <div className="section-shell" ref={containerRef}>
        <div className="section-header about-reveal">
          <div>
            <p className="section-index tabular-nums">
              <CipherText
                text={t.about.sectionIndex}
                trigger="inView"
                duration={540}
                replayKey={language}
              />
            </p>
            <h2 id="about-heading" className="section-title about-heading-reveal">
              <CipherText
                text={t.about.heading}
                trigger="inView"
                delay={80}
                duration={880}
                replayKey={language}
              />
            </h2>
          </div>
        </div>

        <div className="about-grid">
          <div className="about-narrative about-reveal">
            <div className="about-bio">
              {t.about.bio.map((paragraph, i) => (
                <p key={i} className="about-bio-p">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="about-philosophy">
              <h3 className="about-subhead">
                <CipherText
                  text={t.about.philosophyHeading}
                  trigger="inView"
                  duration={580}
                  replayKey={language}
                />
              </h3>
              <div className="philosophy-list">
                {t.about.philosophy.map((item) => (
                  <div key={item.index} className="philosophy-row">
                    <span className="philosophy-num tabular-nums">{item.index}</span>
                    <div>
                      <h4 className="philosophy-title">{item.title}</h4>
                      <p className="philosophy-detail">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="about-capabilities about-reveal">
            <h3 className="about-subhead">
              <CipherText
                text={t.about.skillsHeading}
                trigger="inView"
                duration={580}
                replayKey={language}
              />
            </h3>
            <div className="skill-groups">
              {t.about.skillGroups.map((grp, grpIdx) => (
                <div key={grpIdx} className="skill-group">
                  <h4 className="skill-group-title">{grp.group}</h4>
                  <p className="skill-group-items">
                    {grp.items.map((tech, i) => (
                      <span key={tech}>
                        {i > 0 && (
                          <span className="project-stack-sep" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <span>{tech}</span>
                      </span>
                    ))}
                  </p>
                </div>
              ))}
            </div>

            <div className="about-interests">
              <h3 className="about-subhead">
                <CipherText
                  text={t.about.interestsHeading}
                  trigger="inView"
                  duration={580}
                  replayKey={language}
                />
              </h3>
              <ul className="interest-list">
                {t.about.interests.map((interest, idx) => (
                  <li key={idx} className="interest-item">
                    {interest}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
