import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useLanguage } from '../context/LanguageContext';

interface LoaderProps {
  progress: number;
  loaded: boolean;
  onEnableAudio: () => void;
}

export function Loader({ progress, loaded, onEnableAudio }: LoaderProps) {
  const { t } = useLanguage();
  const loaderRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loaded || !loaderRef.current || !ringRef.current) return;
    const tl = gsap.timeline({
      delay: 0.25,
      defaults: { duration: 0.3, ease: 'power3.inOut' },
    });
    tl.to(ringRef.current, { autoAlpha: 0, duration: 0.65 }, 0.15)
      .to(ringRef.current, { scale: 0.98, duration: 0.75 }, 0.15)
      .to(loaderRef.current, { autoAlpha: 0, duration: 0.7 }, 0.3)
      .set(loaderRef.current, { pointerEvents: 'none', display: 'none' }, 1.0);

    return () => {
      tl.kill();
    };
  }, [loaded]);

  const clamped = Math.min(100, Math.max(0, progress));
  const dashOffset = (301.6 * (1 - clamped / 100)).toFixed(2);

  return (
    <div
      ref={loaderRef}
      className="loader"
      id="loader"
      role="status"
      aria-label={t.loaderAria}
      onClick={onEnableAudio}
    >
      <div className="loader-ring" ref={ringRef} id="loader-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r="48"
            fill="none"
            stroke="rgba(238,239,242,0.18)"
            strokeWidth="1"
          />
          <circle
            cx="50"
            cy="50"
            r="48"
            fill="none"
            stroke="#eeeff2"
            strokeWidth="1"
            strokeDasharray="301.6"
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="loader-percent" id="loader-percent">
          {Math.round(clamped)}%
        </div>
      </div>
      <div className="loader-audio-hint">{t.loaderAudioHint}</div>
    </div>
  );
}
