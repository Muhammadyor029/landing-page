import { useCallback, useEffect, useRef, useState } from 'react';

export function useWindAudio() {
  const [soundOn, setSoundOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const windFilterRef = useRef<BiquadFilterNode | null>(null);
  const soundOnRef = useRef(false);

  const ensureAudioContext = useCallback(() => {
    if (audioCtxRef.current) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;

    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      const out = (lastOut + 0.02 * white) / 1.02;
      lastOut = out;
      data[i] = out * 3.5;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    windFilterRef.current = filter;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGainRef.current = masterGain;

    src.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    src.start();
    lfo.start();
  }, []);

  const setSound = useCallback(
    (on: boolean) => {
      ensureAudioContext();
      const ctx = audioCtxRef.current;
      const gain = masterGainRef.current;
      if (!ctx || !gain) return;

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      soundOnRef.current = on;
      setSoundOn(on);

      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(on ? 0.5 : 0, now + 0.8);
    },
    [ensureAudioContext]
  );

  const toggleSound = useCallback(() => {
    setSound(!soundOnRef.current);
  }, [setSound]);

  const modulateByVelocity = useCallback((absVelocity: number) => {
    const filter = windFilterRef.current;
    const ctx = audioCtxRef.current;
    if (!filter || !ctx || !soundOnRef.current) return;
    const targetFreq = 600 + Math.min(absVelocity * 0.14, 320);
    filter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.15);
  }, []);

  useEffect(() => {
    return () => {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      masterGainRef.current = null;
      windFilterRef.current = null;
      if (ctx && ctx.state !== 'closed') {
        void ctx.close();
      }
    };
  }, []);

  return {
    soundOn,
    setSound,
    toggleSound,
    modulateByVelocity,
  };
}
