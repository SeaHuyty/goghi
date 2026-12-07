"use client";

import "./flight.css";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, animate, cubicBezier, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { Author, FeedPost } from "@/lib/types";
import { ArrowRightIcon, CloseIcon, MusicIcon } from "@/components/ui/Icons";
import { Asterisk, Starburst } from "@/components/ui/shapes";
import { scrollToElement } from "@/components/motion/Providers";

/**
 * Posting, end to end:
 * 1. "Post" launches a little card from the button. It arcs along a dotted trail into the bottom-right
 *    corner dock, lands with a squash and becomes a status toast underneath the Messages bubble
 *    (which gets pushed up to make room).
 * 2. Meanwhile a "posting" card sits at the top of the feed, with the same staged progress as the toast
 *    (uploading photo 1 of 3… publishing…).
 * 3. When the server answers, the real post replaces it and the toast says "Your post is live" + View.
 */

export type FlightCargo = { image?: string; music?: boolean; text?: string };

/** What the feed shows while a post is on its way. */
export type PendingPost = {
  id: number;
  author: Pick<Author, "name" | "image_url">;
  caption: string;
  images: string[];
  music: boolean;
  progress: number; // 0..1
  label: string;
};

type Status = "sending" | "done" | "failed";
type Flight = {
  id: number;
  from: { x: number; y: number };
  cargo: FlightCargo;
  status: Status;
  progress: number;
  label: string;
  landed: boolean;
  post?: FeedPost;
  onEdit?: () => void;
};

type Api = {
  /** Start a flight from the Post button's rectangle. Returns its id. */
  launch(from: DOMRect, cargo: FlightCargo, pending: Omit<PendingPost, "id" | "progress" | "label">): number;
  progress(id: number, value: number, label: string): void;
  succeed(id: number, post: FeedPost): void;
  fail(id: number, onEdit: () => void): void;
  /** Called with every post the viewer creates. Returns an unsubscribe function. */
  subscribe(fn: (post: FeedPost) => void): () => void;
};

const ApiContext = createContext<Api | null>(null);
const PendingContext = createContext<PendingPost[]>([]);
export const usePostFlight = () => useContext(ApiContext);
export const usePendingPosts = () => useContext(PendingContext);

const FLIGHT_SECONDS = 0.95;
const lob = cubicBezier(0.5, 0, 0.2, 1);
const CHIP = 56; // px: the flying card, also the toast's thumbnail
const EDGE = 15; // toast padding + border, between its edge and the thumbnail
const TRAIL_DOTS = 16;

function bezier(t: number, a: number, c: number, b: number) {
  const u = 1 - t;
  return u * u * a + 2 * u * t * c + t * t * b;
}

/**
 * Owns the bottom-right corner dock: `dock` (the Messages bubble) on top, the post toast underneath it.
 * Render once around the logged-in app.
 */
export function PostFlightProvider({ children, dock }: { children: ReactNode; dock?: ReactNode }) {
  const [flight, setFlight] = useState<Flight | null>(null);
  const [pending, setPending] = useState<PendingPost[]>([]);
  const listeners = useRef(new Set<(post: FeedPost) => void>());
  const nextId = useRef(1);
  const dockRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const api = useMemo<Api>(() => {
    const patch = (id: number, change: Partial<Flight>) =>
      setFlight((f) => (f && f.id === id ? { ...f, ...change } : f));
    const dropPending = (id: number) => setPending((list) => list.filter((p) => p.id !== id));
    return {
      launch(rect, cargo, post) {
        const id = nextId.current++;
        const label = cargo.image ? "Uploading…" : "Posting…";
        setFlight({
          id,
          from: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
          cargo,
          status: "sending",
          progress: 0.04,
          label,
          landed: false,
        });
        setPending((list) => [{ ...post, id, progress: 0.04, label }, ...list]);
        return id;
      },
      progress(id, value, label) {
        patch(id, { progress: value, label });
        setPending((list) => list.map((p) => (p.id === id ? { ...p, progress: value, label } : p)));
      },
      succeed(id, post) {
        dropPending(id);
        listeners.current.forEach((fn) => fn(post));
        patch(id, { status: "done", progress: 1, post });
      },
      fail(id, onEdit) {
        dropPending(id);
        patch(id, { status: "failed", onEdit });
      },
      subscribe(fn) {
        listeners.current.add(fn);
        return () => listeners.current.delete(fn);
      },
    };
  }, []);

  const land = useCallback((id: number) => setFlight((f) => (f && f.id === id ? { ...f, landed: true } : f)), []);
  const dismiss = useCallback(() => setFlight(null), []);
  const showToast = !!flight && (flight.landed || !!reduce);

  return (
    <ApiContext.Provider value={api}>
      <PendingContext.Provider value={pending}>
        {children}
        {flight && !flight.landed && !reduce && (
          <div className="pointer-events-none fixed inset-0 z-50" aria-hidden>
            <Trajectory key={`fly-${flight.id}`} flight={flight} dock={dockRef} onLanded={() => land(flight.id)} />
          </div>
        )}
        <div ref={dockRef} className="corner-dock pointer-events-none fixed z-40 flex flex-col items-end gap-3">
          {dock && (
            <motion.div layout="position" transition={{ type: "spring", stiffness: 420, damping: 30 }} className="pointer-events-auto">
              {dock}
            </motion.div>
          )}
          <AnimatePresence>
            {showToast && <Toast key={`toast-${flight.id}`} flight={flight} onDismiss={dismiss} />}
          </AnimatePresence>
        </div>
      </PendingContext.Provider>
    </ApiContext.Provider>
  );
}

/** The card in flight plus its dotted trail. It lands where the toast's thumbnail will appear. */
function Trajectory({ flight, dock, onLanded }: { flight: Flight; dock: RefObject<HTMLDivElement | null>; onLanded: () => void }) {
  const [path] = useState(() => {
    const box = dock.current?.getBoundingClientRect();
    const right = box ? box.right : window.innerWidth - 24;
    const bottom = box ? box.bottom : window.innerHeight - 24;
    const to = { x: right - EDGE - CHIP / 2, y: bottom - EDGE - CHIP / 2 };
    const { from } = flight;
    // A lob: the control point sits above both ends, pulled toward the landing side.
    const control = {
      x: from.x + (to.x - from.x) * 0.6,
      y: Math.max(48, Math.min(from.y, to.y) - Math.max(140, Math.abs(to.x - from.x) * 0.35)),
    };
    return { from, to, control };
  });
  const { from, to, control } = path;

  const t = useMotionValue(0);
  const x = useTransform(t, (v) => bezier(lob(v), from.x, control.x, to.x) - CHIP / 2);
  const y = useTransform(t, (v) => bezier(lob(v), from.y, control.y, to.y) - CHIP / 2);
  // Tilt with the direction of travel: nose up on the climb, down on the drop.
  const rotate = useTransform(t, [0, 0.45, 0.85, 1], [-14, -6, 12, 0]);
  const scale = useTransform(t, [0, 0.1, 0.2, 0.9, 1], [0.2, 1.25, 1, 1, 0.9]);

  useEffect(() => {
    const controls = animate(t, 1, { duration: FLIGHT_SECONDS, ease: "linear", onComplete: onLanded });
    return () => controls.stop();
    // run once per flight
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dots = Array.from({ length: TRAIL_DOTS }, (_, i) => {
    const f = (i + 1) / (TRAIL_DOTS + 1);
    const p = lob(f);
    return { f, x: bezier(p, from.x, control.x, to.x), y: bezier(p, from.y, control.y, to.y) };
  });

  return (
    <>
      <svg className="absolute inset-0 size-full overflow-visible text-ink">
        {dots.map((d, i) => (
          <motion.circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={i % 4 === 3 ? 4 : 2.5}
            fill="currentColor"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0, 1.4, 1, 0.6] }}
            transition={{ delay: d.f * FLIGHT_SECONDS, duration: 0.7, times: [0, 0.15, 0.6, 1] }}
          />
        ))}
      </svg>
      {/* launch puff at the button */}
      <motion.div
        className="absolute rounded-full border-[length:var(--stroke)] border-ink"
        style={{ left: from.x - 20, top: from.y - 20, width: 40, height: 40 }}
        initial={{ scale: 0.4, opacity: 1 }}
        animate={{ scale: 2.2, opacity: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      />
      <motion.div className="absolute left-0 top-0" style={{ x, y, rotate, scale, width: CHIP, height: CHIP }}>
        <Chip cargo={flight.cargo} />
      </motion.div>
    </>
  );
}

/** The flying card: a photo, a record for music, or a folded note for text. */
function Chip({ cargo }: { cargo: FlightCargo }) {
  return (
    <span className="relative block size-full overflow-hidden rounded-lg border-[length:var(--stroke)] border-ink bg-card shadow-[var(--shadow-sm)]">
      {cargo.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- local preview or uploaded photo
        <img src={cargo.image} alt="" className="size-full object-cover" />
      ) : cargo.music ? (
        <span className="nb-ink grid size-full place-items-center">
          <MusicIcon className="size-6" />
        </span>
      ) : (
        <span className="flex size-full flex-col justify-center gap-1.5 px-2.5">
          <span className="h-1.5 w-full rounded-full bg-ink" />
          <span className="h-1.5 w-4/5 rounded-full bg-ink" />
          <span className="h-1.5 w-3/5 rounded-full bg-ink" />
        </span>
      )}
    </span>
  );
}

/** Striped progress bar that fills to `value` and keeps its stripes moving while work is going on. */
export function FlightBar({ value, busy }: { value: number; busy: boolean }) {
  return (
    <span className="block h-2.5 overflow-hidden rounded-full border-2 border-ink bg-card">
      <motion.span
        className={`block h-full bg-ink ${busy ? "flight-bar-busy" : ""}`}
        initial={false}
        animate={{ width: `${Math.round(Math.max(0.04, Math.min(1, value)) * 100)}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 22 }}
      />
    </span>
  );
}

function Toast({ flight, onDismiss }: { flight: Flight; onDismiss: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const [hovered, setHovered] = useState(false);
  const { status, post } = flight;

  // A finished toast leaves by itself after a while (not while the pointer rests on it).
  useEffect(() => {
    if (status === "sending" || hovered) return;
    const timer = setTimeout(onDismiss, status === "done" ? 6500 : 9000);
    return () => clearTimeout(timer);
  }, [status, hovered, onDismiss]);

  function view() {
    if (!post) return;
    const card = pathname === "/feed" ? document.getElementById(`post-${post.id}`) : null;
    if (card) {
      scrollToElement(card, -window.innerHeight / 4);
      card.classList.remove("post-flash");
      void card.offsetWidth; // restart the flash if it is already there
      card.classList.add("post-flash");
    } else {
      router.push(`/post/${post.id}`);
    }
    onDismiss();
  }

  const image = post?.images[0]?.url ?? flight.cargo.image;

  return (
    <motion.div
      layout="position"
      role="status"
      aria-live="polite"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="pointer-events-auto flex w-[min(22rem,calc(100vw-2rem))] origin-bottom-right items-end gap-3 rounded-xl border-[length:var(--stroke)] border-ink bg-card p-3 shadow-[var(--shadow)]"
      // lands with a squash, then settles
      initial={{ opacity: 0, scaleX: 0.55, scaleY: 0.4, y: 8 }}
      animate={{ opacity: 1, scaleX: [0.55, 1.08, 0.97, 1], scaleY: [0.4, 0.9, 1.04, 1], y: 0 }}
      exit={{ opacity: 0, y: 16, scale: 0.92, transition: { duration: 0.2 } }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2 self-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={status === "sending" ? flight.label : status}
            className="flex items-center gap-2 text-sm font-bold"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {status === "sending" && (
              <>
                <Asterisk className="nb-spin size-3.5 shrink-0" />
                {flight.label}
              </>
            )}
            {status === "done" && (
              <>
                <Starburst points={8} inner={30} className="size-4 shrink-0" />
                Your post is live
              </>
            )}
            {status === "failed" && (
              <>
                <Asterisk className="size-3.5 shrink-0" />
                Couldn’t post. Your draft is saved
              </>
            )}
          </motion.p>
        </AnimatePresence>

        {status === "sending" && <FlightBar value={flight.progress} busy />}
        {status === "done" && (
          <span className="flex items-center gap-2">
            <button type="button" onClick={view} className="nb-btn nb-btn-primary px-3.5 py-1 text-xs">
              View post <ArrowRightIcon className="size-3.5" />
            </button>
            <button type="button" onClick={onDismiss} aria-label="Dismiss" className="nb-btn size-7 p-0">
              <CloseIcon className="size-3.5" />
            </button>
          </span>
        )}
        {status === "failed" && (
          <span className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                flight.onEdit?.();
                onDismiss();
              }}
              className="nb-btn nb-btn-primary px-3.5 py-1 text-xs"
            >
              Edit draft
            </button>
            <button type="button" onClick={onDismiss} aria-label="Dismiss" className="nb-btn size-7 p-0">
              <CloseIcon className="size-3.5" />
            </button>
          </span>
        )}
      </div>

      <span className="relative shrink-0" style={{ width: CHIP, height: CHIP }}>
        <Chip cargo={{ ...flight.cargo, image }} />
        {status === "done" && (
          <motion.span
            className="absolute -right-2 -top-2 text-ink"
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 14 }}
          >
            <Starburst points={10} inner={40} className="size-5 text-ink" />
          </motion.span>
        )}
        {/* impact ring when the card lands */}
        <motion.span
          className="absolute inset-0 rounded-lg border-[length:var(--stroke)] border-ink"
          initial={{ scale: 1, opacity: 0.9 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </span>
    </motion.div>
  );
}
