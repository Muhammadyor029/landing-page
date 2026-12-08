import { useEffect, useMemo, useRef, useState } from 'react';
import { getPrefersReducedMotion } from '../utils/device';

const LATIN_UPPER = 'ABCDEFGHJKLMNOPQRSTUVWXYZ';
const LATIN_LOWER = 'abcdefghijkmnopqrstuvwxyz';
const CYRILLIC_UPPER = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯЎҚҒҲ';
const CYRILLIC_LOWER = 'абвгдежзиклмнопрстуфхцчшэюяўқғҳ';
const PERSIAN_LETTERS = 'ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی';
const JAPANESE_KANA =
  'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンあいうえおかきくけこさしすせそ';
const DIGITS = '0123456789';

function pickGlyphForChar(ch: string, index: number, step: number): string {
  // Preserve whitespace and punctuation for layout & line-break stability
  if (/[\s.,·/—–\-:!?()[\]'""«»「」、。،؛٪]/.test(ch)) {
    return ch;
  }

  const hash = Math.abs((index * 73 + step * 37 + ch.charCodeAt(0) * 19) | 0);

  if (/[0-9]/.test(ch)) {
    return DIGITS[hash % DIGITS.length];
  }
  if (/[۰-۹]/.test(ch)) {
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
    return persianDigits[hash % persianDigits.length];
  }
  if (/[A-Z]/.test(ch)) {
    return LATIN_UPPER[hash % LATIN_UPPER.length];
  }
  if (/[a-zÀ-ÖØ-öø-ÿĀ-žƏəĞğİıŞşŃńǴǵÚúÁáÍíÓó]/.test(ch)) {
    return LATIN_LOWER[hash % LATIN_LOWER.length];
  }
  if (/[А-ЯЁЎҚҒҲ]/.test(ch)) {
    return CYRILLIC_UPPER[hash % CYRILLIC_UPPER.length];
  }
  if (/[а-яёўқғҳ]/.test(ch)) {
    return CYRILLIC_LOWER[hash % CYRILLIC_LOWER.length];
  }
  if (/[\u0600-\u06FF]/.test(ch)) {
    return PERSIAN_LETTERS[hash % PERSIAN_LETTERS.length];
  }
  if (/[\u3040-\u30FF\u4E00-\u9FFF]/.test(ch)) {
    return JAPANESE_KANA[hash % JAPANESE_KANA.length];
  }

  return LATIN_LOWER[hash % LATIN_LOWER.length];
}

export interface CipherTextProps {
  text: string;
  className?: string;
  /** 'inView' waits for element to enter viewport; 'immediate' starts once `ready` is true. */
  trigger?: 'inView' | 'immediate';
  /** Gate before starting animation (e.g., wait until splash loader fades). */
  ready?: boolean;
  /** Delay in milliseconds before decoding starts. */
  delay?: number;
  /** Total decode sweep duration in milliseconds. */
  duration?: number;
  /** Optional key hint (e.g. language code) to re-run gently on language change. */
  replayKey?: string;
}

export function CipherText({
  text,
  className = '',
  trigger = 'inView',
  ready = true,
  delay = 0,
  duration = 840,
  replayKey,
}: CipherTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    getPrefersReducedMotion()
  );
  const [inView, setInView] = useState<boolean>(trigger === 'immediate');
  const [rendered, setRendered] = useState<string>(text);
  const [isDecoding, setIsDecoding] = useState<boolean>(false);

  const chars = useMemo(() => Array.from(text), [text]);
  const lastRunKeyRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (trigger === 'immediate') {
      setInView(true);
      return;
    }
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -4% 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [trigger]);

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (reducedMotion || !ready || !inView) {
      setRendered(text);
      setIsDecoding(false);
      return;
    }

    const runSignature = `${text}::${replayKey ?? ''}`;
    if (lastRunKeyRef.current === runSignature) {
      setRendered(text);
      setIsDecoding(false);
      return;
    }
    lastRunKeyRef.current = runSignature;

    const len = chars.length;
    if (len === 0) {
      setRendered(text);
      setIsDecoding(false);
      return;
    }

    // Brief, calm initial displacement before character-by-character resolution
    const buildFrameString = (progress: number): string => {
      const frontier = progress * (len + 3);
      let out = '';
      for (let i = 0; i < len; i++) {
        const ch = chars[i];
        if (progress >= 1 || i <= frontier - 3) {
          out += ch;
        } else if (i > frontier) {
          // Ahead of frontier: quiet displaced state (no per-frame jitter)
          out += pickGlyphForChar(ch, i, 0);
        } else {
          // Soft 2-step calm decode inside active 3-character frontier band
          const bandPhase = frontier - i;
          const step = bandPhase < 1.5 ? 1 : 2;
          out += pickGlyphForChar(ch, i, step);
        }
      }
      return out;
    };

    setIsDecoding(true);
    setRendered(buildFrameString(0));

    const startDecode = () => {
      const startTime = performance.now();
      let prevStr = '';

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const linear = Math.min(1, Math.max(0, elapsed / duration));
        // Gentle cubic ease-out near resolution so final letters settle smoothly
        const eased = 1 - Math.pow(1 - linear, 1.35);

        const nextStr = linear >= 1 ? text : buildFrameString(eased);
        if (nextStr !== prevStr) {
          prevStr = nextStr;
          setRendered(nextStr);
        }

        if (linear < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          setRendered(text);
          setIsDecoding(false);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    };

    if (delay > 0) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        startDecode();
      }, delay);
    } else {
      startDecode();
    }

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [text, chars, ready, inView, reducedMotion, delay, duration, replayKey]);

  return (
    <span
      ref={rootRef}
      className={`cipher-text${isDecoding ? ' is-decoding' : ''}${className ? ` ${className}` : ''}`}
    >
      <span className="sr-only">{text}</span>
      <span className="cipher-text-inline" aria-hidden="true">
        {rendered}
      </span>
    </span>
  );
}
