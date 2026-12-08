import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { HERO_PROFILE, PORTFOLIO_CONTACT, type ContactChannel } from '../config/portfolio';
import { useLanguage } from '../context/LanguageContext';
import { getPrefersReducedMotion } from '../utils/device';
import { triggerElementWaterRipple } from '../utils/waterRipple';
import { CipherText } from './CipherText';

gsap.registerPlugin(ScrollTrigger);

interface ContactSectionProps {
  sectionRef: (el: HTMLElement | null) => void;
  onBackToTop: () => void;
}

export function ContactSection({ sectionRef, onBackToTop }: ContactSectionProps) {
  const { t, language } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    if (getPrefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const heading = root.querySelector('.contact-title');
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
              start: 'top 86%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      }

      const items = gsap.utils.toArray<HTMLElement>('.contact-reveal', root);
      gsap.fromTo(
        items,
        { autoAlpha: 0, x: -22, y: 6 },
        {
          autoAlpha: 1,
          x: 0,
          y: 0,
          duration: 0.78,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: root,
            start: 'top 84%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      const channels = gsap.utils.toArray<HTMLElement>('.channel-row', root);
      gsap.fromTo(
        channels,
        { autoAlpha: 0, x: -16 },
        {
          autoAlpha: 1,
          x: 0,
          duration: 0.6,
          stagger: 0.05,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: root,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, root);

    return () => ctx.revert();
  }, []);


  return (
    <section
      id="contact"
      ref={sectionRef}
      className="portfolio-section contact-section"
      aria-labelledby="contact-heading"
    >
      <div className="section-shell contact-shell" ref={containerRef}>
        <div className="contact-hero contact-reveal">
          <p className="section-index tabular-nums">
            <CipherText
              text={t.contact.sectionIndex}
              trigger="inView"
              duration={540}
              replayKey={language}
            />
          </p>
          <h2 id="contact-heading" className="contact-title">
            <CipherText
              text={t.contact.heading}
              trigger="inView"
              delay={80}
              duration={880}
              replayKey={language}
            />
          </h2>
          <p className="contact-subtext">{t.contact.subtext}</p>
        </div>
        </div>

        <div className="contact-channels contact-reveal">
          {PORTFOLIO_CONTACT.channels.map((ch) => {
            const label = t.contact.channelLabels[ch.id];
            if (ch.url) {
              const isExternal = ch.url.startsWith('http');
              return (
                <a
                  key={ch.id}
                  href={ch.url}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noopener noreferrer' : undefined}
                  className="channel-row"
                  onClick={(e) => triggerElementWaterRipple(e, 0.9)}
                >
                  <span className="channel-label">{label}</span>
                  <span className="channel-handle">{ch.handle}</span>
                  <ArrowUpRight size={16} className="channel-icon" aria-hidden="true" />
                </a>
              );
            }

            return (
              <button
                key={ch.id}
                type="button"
                className="channel-row"
                onClick={(e) => {
                  triggerElementWaterRipple(e, 0.88);
                  handlePlaceholderChannel(ch);
                }}
              >
                <span className="channel-label">{label}</span>
                <span className="channel-handle">{ch.handle}</span>
                <ArrowUpRight size={16} className="channel-icon" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <footer className="portfolio-footer contact-reveal">
          <p className="footer-copy">
            &copy; {new Date().getFullYear()} {t.hero.developerName} &middot;{' '}
            {HERO_PROFILE.brandName}
          </p>
          <button
            type="button"
            className="footer-top-btn"
            onClick={(e) => {
              triggerElementWaterRipple(e, 0.9);
              onBackToTop();
            }}
          >
            <span>{t.contact.backToTop}</span>
            <ArrowUp size={14} aria-hidden="true" />
          </button>
        </footer>
      </div>
    </section>
  );
}
