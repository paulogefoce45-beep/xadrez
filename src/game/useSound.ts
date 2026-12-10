import { useCallback, useRef, useState } from "react";

export type SoundName =
  | "start"
  | "select"
  | "move"
  | "capture"
  | "check"
  | "mate"
  | "win"
  | "lose"
  | "tick"
  | "pause"
  | "resume";

type Note = {
  freq: number;
  duration: number;
  type: OscillatorType;
  gain: number;
  delay?: number;
  slide?: number;
};

const SOUNDS: Record<SoundName, Note[]> = {
  start: [
    { freq: 196, duration: 0.13, type: "triangle", gain: 0.1 },
    { freq: 293.66, duration: 0.13, type: "triangle", gain: 0.09, delay: 0.09 },
    { freq: 392, duration: 0.28, type: "triangle", gain: 0.08, delay: 0.18 },
  ],
  select: [{ freq: 660, duration: 0.045, type: "sine", gain: 0.035 }],
  move: [{ freq: 220, duration: 0.07, type: "triangle", gain: 0.07, slide: 40 }],
  capture: [
    { freq: 150, duration: 0.12, type: "sawtooth", gain: 0.08, slide: -70 },
    { freq: 330, duration: 0.1, type: "triangle", gain: 0.08, delay: 0.045 },
    { freq: 520, duration: 0.16, type: "sine", gain: 0.05, delay: 0.08 },
  ],
  check: [
    { freq: 440, duration: 0.1, type: "square", gain: 0.045 },
    { freq: 622, duration: 0.18, type: "square", gain: 0.045, delay: 0.09 },
  ],
  mate: [
    { freq: 523.25, duration: 0.22, type: "triangle", gain: 0.07 },
    { freq: 659.25, duration: 0.24, type: "triangle", gain: 0.065, delay: 0.1 },
    { freq: 783.99, duration: 0.34, type: "triangle", gain: 0.06, delay: 0.2 },
    { freq: 1046.5, duration: 0.5, type: "sine", gain: 0.05, delay: 0.32 },
  ],
  win: [
    { freq: 392, duration: 0.18, type: "triangle", gain: 0.07 },
    { freq: 523.25, duration: 0.18, type: "triangle", gain: 0.07, delay: 0.12 },
    { freq: 659.25, duration: 0.3, type: "triangle", gain: 0.06, delay: 0.24 },
    { freq: 783.99, duration: 0.5, type: "sine", gain: 0.05, delay: 0.36 },
  ],
  lose: [
    { freq: 196, duration: 0.28, type: "triangle", gain: 0.07, slide: -50 },
    { freq: 146.83, duration: 0.42, type: "triangle", gain: 0.06, delay: 0.16, slide: -35 },
  ],
  tick: [{ freq: 880, duration: 0.035, type: "sine", gain: 0.03 }],
  pause: [{ freq: 320, duration: 0.08, type: "sine", gain: 0.05, slide: -80 }],
  resume: [{ freq: 420, duration: 0.08, type: "sine", gain: 0.05, slide: 100 }],
};

export function useSound() {
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(muted);
  const contextRef = useRef<AudioContext | null>(null);
  mutedRef.current = muted;

  const play = useCallback((name: SoundName) => {
    if (mutedRef.current) return;
    try {
      if (!contextRef.current) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtor) return;
        contextRef.current = new AudioCtor();
      }
      const context = contextRef.current;
      if (context.state === "suspended") void context.resume();
      const now = context.currentTime;
      for (const note of SOUNDS[name]) {
        const osc = context.createOscillator();
        const gain = context.createGain();
        const start = now + (note.delay ?? 0);
        osc.type = note.type;
        osc.frequency.setValueAtTime(note.freq, start);
        if (note.slide) {
          osc.frequency.linearRampToValueAtTime(
            Math.max(40, note.freq + note.slide),
            start + note.duration
          );
        }
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(note.gain, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);
        osc.connect(gain);
        gain.connect(context.destination);
        osc.start(start);
        osc.stop(start + note.duration + 0.03);
      }
    } catch {
      /* Audio is a bonus, never a blocker. */
    }
  }, []);

  const toggleMuted = useCallback(() => {
    setMuted((value) => !value);
  }, []);

  return { muted, toggleMuted, play };
}
