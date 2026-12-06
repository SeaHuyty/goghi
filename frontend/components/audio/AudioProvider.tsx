"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";

/*
 * One audio player for a page of posts, Instagram-style:
 * - a single <audio> element, so only one song preview plays at a time;
 * - every music post registers its media box; the post most in view (≥ 60%) plays from the start,
 *   and scrolling it away pauses it (autoplay mode);
 * - browsers block sound before the first user gesture: the preview then plays muted and the post
 *   shows "Tap for sound"; after a tap the next posts play with sound;
 * - volume and mute are remembered in localStorage; playback pauses while the tab is hidden.
 */

// ---- remembered preferences (localStorage, shared by every provider) ----------------------

type Prefs = { muted: boolean; volume: number };
const PREFS_KEY = "goghi:audio";
const DEFAULT_PREFS: Prefs = { muted: false, volume: 0.8 };
let prefsCache: Prefs | null = null;
const prefsListeners = new Set<() => void>();

function readPrefs(): Prefs {
  if (prefsCache) return prefsCache;
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null") as Partial<Prefs> | null;
    prefsCache = {
      muted: typeof raw?.muted === "boolean" ? raw.muted : DEFAULT_PREFS.muted,
      volume: typeof raw?.volume === "number" && raw.volume >= 0 && raw.volume <= 1 ? raw.volume : DEFAULT_PREFS.volume,
    };
  } catch {
    prefsCache = DEFAULT_PREFS;
  }
  return prefsCache;
}

function writePrefs(patch: Partial<Prefs>) {
  prefsCache = { ...readPrefs(), ...patch };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefsCache));
  } catch {
    /* private mode: keep it for this page only */
  }
  prefsListeners.forEach((l) => l());
}

const subscribePrefs = (l: () => void) => {
  prefsListeners.add(l);
  return () => prefsListeners.delete(l);
};

// Pages can hold more than one provider (e.g. tap-to-play cards outside the feed): keep one playing.
let playingElement: HTMLAudioElement | null = null;

// ---- context ---------------------------------------------------------------------------

type Controls = {
  autoplay: boolean;
  /** Key of the card whose preview is loaded (see useAudioTrack). */
  activeKey: string | null;
  playing: boolean;
  /** The <audio> element is muted (by the user or because the browser blocked sound). */
  elementMuted: boolean;
  /** The browser refused to play with sound: playing muted until the user taps. */
  blocked: boolean;
  volume: number;
  register: (key: string, src: string, el: Element) => () => void;
  toggleSound: (key: string) => void;
  setVolume: (v: number) => void;
};

const ControlsContext = createContext<Controls | null>(null);
const ProgressContext = createContext<{ key: string | null; progress: number }>({ key: null, progress: 0 });

const SHOW_RATIO = 0.6;
const THRESHOLDS = [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

export function AudioProvider({ children, autoplay = true }: { children: ReactNode; autoplay?: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const tracks = useRef(new Map<string, { src: string; el: Element }>());
  const keyOf = useRef(new Map<Element, string>());
  const ratios = useRef(new Map<string, number>());
  const observer = useRef<IntersectionObserver | null>(null);
  const activeRef = useRef<string | null>(null);

  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [elementMuted, setElementMuted] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [progress, setProgress] = useState(0);
  const prefs = useSyncExternalStore(subscribePrefs, readPrefs, () => DEFAULT_PREFS);

  /** Plays the loaded preview; with sound unless muted. Falls back to muted when the browser blocks sound. */
  const start = useCallback(async (withSound?: boolean) => {
    const a = audioRef.current;
    if (!a || document.hidden) return;
    const p = readPrefs();
    const sound = withSound ?? !p.muted;
    a.volume = p.volume;
    a.muted = !sound;
    try {
      await a.play();
      setBlocked(false);
    } catch (e) {
      if ((e as DOMException)?.name !== "NotAllowedError" || !sound || activeRef.current === null) return;
      // No user gesture yet: muted autoplay is allowed, like a muted video on Instagram.
      a.muted = true;
      setBlocked(true);
      try {
        await a.play();
      } catch {
        /* the browser blocks even muted playback: the sound button still works */
      }
    }
  }, []);

  const activate = useCallback(
    (key: string, withSound?: boolean) => {
      const a = audioRef.current;
      const t = tracks.current.get(key);
      if (!a || !t) return;
      activeRef.current = key;
      setActiveKey(key);
      setProgress(0);
      if (a.getAttribute("src") !== t.src) a.src = t.src;
      a.currentTime = 0;
      void start(withSound);
    },
    [start],
  );

  const deactivate = useCallback(() => {
    activeRef.current = null;
    setActiveKey(null);
    audioRef.current?.pause();
  }, []);

  /** Picks the post most in view (≥ 60%); keeps the current one on near ties so it doesn't flicker. */
  const pick = useCallback(() => {
    if (document.hidden) return;
    const current = activeRef.current;
    const currentRatio = current ? (ratios.current.get(current) ?? 0) : 0;
    if (!autoplay) {
      if (current && currentRatio === 0) deactivate();
      return;
    }
    let best = currentRatio >= SHOW_RATIO ? current : null;
    let bestRatio = best ? currentRatio : 0;
    for (const [key, r] of ratios.current) {
      if (r >= SHOW_RATIO && r > bestRatio + (best === current ? 0.05 : 0)) {
        best = key;
        bestRatio = r;
      }
    }
    if (best === current) return;
    if (best) activate(best);
    else deactivate();
  }, [autoplay, activate, deactivate]);

  const getObserver = useCallback(() => {
    if (!observer.current) {
      observer.current = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const key = keyOf.current.get(e.target);
            if (key) ratios.current.set(key, e.isIntersecting ? e.intersectionRatio : 0);
          }
          pick();
        },
        { threshold: THRESHOLDS },
      );
    }
    return observer.current;
  }, [pick]);

  const register = useCallback(
    (key: string, src: string, el: Element) => {
      tracks.current.set(key, { src, el });
      keyOf.current.set(el, key);
      getObserver().observe(el);
      return () => {
        observer.current?.unobserve(el);
        tracks.current.delete(key);
        keyOf.current.delete(el);
        ratios.current.delete(key);
        if (activeRef.current === key) deactivate();
      };
    },
    [getObserver, deactivate],
  );

  const toggleSound = useCallback(
    (key: string) => {
      const a = audioRef.current;
      if (!a) return;
      // Another card, or nothing playing: play this one from the start, with sound (we're in a user gesture).
      if (activeRef.current !== key) {
        writePrefs({ muted: false });
        activate(key, true);
        return;
      }
      if (a.paused) {
        writePrefs({ muted: false });
        void start(true);
        return;
      }
      if (a.muted) {
        a.muted = false;
        if (a.volume === 0) a.volume = readPrefs().volume || DEFAULT_PREFS.volume;
        setBlocked(false);
        writePrefs({ muted: false });
      } else if (!autoplay) {
        // Tap-to-play cards: the button is play/pause.
        deactivate();
      } else {
        a.muted = true;
        writePrefs({ muted: true });
      }
    },
    [activate, autoplay, deactivate, start],
  );

  const setVolume = useCallback((v: number) => {
    const a = audioRef.current;
    const volume = Math.min(1, Math.max(0, v));
    if (a) {
      a.volume = volume;
      a.muted = volume === 0;
    }
    setBlocked(false);
    writePrefs({ volume: volume || readPrefs().volume, muted: volume === 0 });
  }, []);

  // Pause while the tab is hidden; resume (not restart) when it's back.
  useEffect(() => {
    const onVisibility = () => {
      const a = audioRef.current;
      if (!a) return;
      if (document.hidden) a.pause();
      else if (activeRef.current) void start(!a.muted);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [start]);

  useEffect(
    () => () => {
      observer.current?.disconnect();
      observer.current = null;
      const a = audioRef.current;
      if (a) a.pause();
      if (playingElement === a) playingElement = null;
    },
    [],
  );

  const controls = useMemo<Controls>(
    () => ({ autoplay, activeKey, playing, elementMuted, blocked, volume: prefs.volume, register, toggleSound, setVolume }),
    [autoplay, activeKey, playing, elementMuted, blocked, prefs.volume, register, toggleSound, setVolume],
  );
  const progressValue = useMemo(() => ({ key: activeKey, progress }), [activeKey, progress]);

  return (
    <ControlsContext.Provider value={controls}>
      <ProgressContext.Provider value={progressValue}>
        {children}
        <audio
          ref={audioRef}
          preload="none"
          loop
          playsInline
          data-goghi-audio=""
          onPlay={(e) => {
            const a = e.currentTarget;
            if (playingElement && playingElement !== a) playingElement.pause();
            document.querySelectorAll<HTMLAudioElement>("audio[data-goghi-preview]").forEach((el) => el.pause());
            playingElement = a;
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
          onVolumeChange={(e) => setElementMuted(e.currentTarget.muted || e.currentTarget.volume === 0)}
          onTimeUpdate={(e) => {
            const a = e.currentTarget;
            if (a.duration > 0) setProgress(a.currentTime / a.duration);
          }}
          onError={() => setPlaying(false)}
          className="hidden"
        />
      </ProgressContext.Provider>
    </ControlsContext.Provider>
  );
}

/** The page's audio controls, or null outside an AudioProvider. */
export function useAudioControls() {
  return useContext(ControlsContext);
}

/**
 * Registers a card's media box (`ref`) with the player and returns the card's playback state.
 * Must be used inside an AudioProvider.
 */
export function useAudioTrack(src: string | null, ref: RefObject<HTMLElement | null>) {
  const controls = useContext(ControlsContext);
  if (!controls) throw new Error("useAudioTrack needs an AudioProvider");
  const key = useId();
  const { register } = controls;

  useEffect(() => {
    if (!src || !ref.current) return;
    return register(key, src, ref.current);
  }, [key, src, register, ref]);

  const active = controls.activeKey === key;
  const playing = active && controls.playing;
  return {
    key,
    active,
    playing,
    soundOn: playing && !controls.elementMuted,
    needsTap: playing && controls.blocked,
    autoplay: controls.autoplay,
    volume: controls.volume,
    toggleSound: () => controls.toggleSound(key),
    setVolume: controls.setVolume,
  };
}

/** Playback progress (0–1) of a card; 0 when it isn't the active one. */
export function useAudioProgress(key: string) {
  const p = useContext(ProgressContext);
  return p.key === key ? p.progress : 0;
}
