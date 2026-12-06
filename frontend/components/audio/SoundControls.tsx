"use client";

import "./audio.css";
import { useId } from "react";
import { SoundOffIcon, SoundOnIcon } from "./icons";
import { useAudioProgress, useAudioTrack } from "./AudioProvider";

type Track = ReturnType<typeof useAudioTrack>;

/**
 * Overlays for a post's media while it has a song preview, Instagram-style:
 * a round sound button bottom-right (vertical volume slider on hover/focus), a "Tap for sound"
 * pill while the browser keeps the preview muted, and a thin progress bar along the bottom edge.
 */
export function SoundControls({ track, title }: { track: Track; title: string }) {
  const sliderId = useId();
  const { soundOn, needsTap, playing, toggleSound, setVolume, volume } = track;
  const shownVolume = playing && !soundOn ? 0 : volume;
  const label = soundOn ? "Mute" : "Turn sound on";

  return (
    <>
      {needsTap && (
        <button
          type="button"
          onClick={toggleSound}
          className="nb-ink absolute bottom-4 left-3 z-20 inline-flex items-center gap-1.5 rounded-full border-2 border-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wide shadow-[2px_2px_0_0_#fff] focus-visible:outline-offset-2"
        >
          <SoundOffIcon className="size-3.5" /> Tap for sound
        </button>
      )}

      {/* column-reverse: the button comes first for Tab, the slider shows above it */}
      <div className="group/sound absolute bottom-4 right-3 z-20 flex flex-col-reverse items-center gap-2">
        <button
          type="button"
          onClick={toggleSound}
          aria-label={label}
          aria-pressed={soundOn}
          title={`${label}: ${title}`}
          className="nb-ink grid size-10 place-items-center rounded-full border-2 border-white shadow-[2px_2px_0_0_#fff] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-offset-2 motion-reduce:transition-none"
        >
          {soundOn ? <SoundOnIcon className="size-5" /> : <SoundOffIcon className="size-5" />}
        </button>
        <div className="pointer-events-none flex translate-y-1 flex-col items-center gap-1 border-2 border-ink bg-card px-1 pb-1 pt-2 opacity-0 shadow-[var(--shadow-sm)] transition-[opacity,transform] duration-150 group-focus-within/sound:pointer-events-auto group-focus-within/sound:translate-y-0 group-focus-within/sound:opacity-100 group-hover/sound:pointer-events-auto group-hover/sound:translate-y-0 group-hover/sound:opacity-100 motion-reduce:transition-none">
          <label htmlFor={sliderId} className="sr-only">
            Volume
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(shownVolume * 100)}
            onChange={(e) => setVolume(Number(e.target.value) / 100)}
            aria-valuetext={`${Math.round(shownVolume * 100)}%`}
            className="audio-volume"
            style={{ ["--fill" as string]: `${Math.round(shownVolume * 100)}%` }}
          />
          <span className="font-mono text-[9px] font-bold" aria-hidden>
            {Math.round(shownVolume * 100)}
          </span>
        </div>
      </div>

      <Progress trackKey={track.key} />
    </>
  );
}

function Progress({ trackKey }: { trackKey: string }) {
  const progress = useAudioProgress(trackKey);
  const pct = Math.round(progress * 100);
  return (
    <div
      role="progressbar"
      aria-label="Song preview progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="absolute inset-x-0 bottom-0 z-10 h-[5px] bg-white/70"
    >
      <div
        className="h-full origin-left bg-ink transition-transform duration-300 ease-linear motion-reduce:transition-none"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
