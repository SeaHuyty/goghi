"use client";

import { useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type RefObject } from "react";
import { motion } from "motion/react";
import { Asterisk } from "@/components/ui/shapes";
import { EyeIcon, EyeOffIcon, LockIcon } from "@/components/ui/Icons";

/** Wrapper that slides each form row in, one after another. */
export function Stagger({ index, children, className = "" }: { index: number; children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -28 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 26, delay: 0.15 + index * 0.08 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className"> & {
  label: string;
  hint?: string;
  index: number;
  /** Icon shown at the left inside the pill (decorative). */
  icon?: ReactNode;
  /** id of the form error, linked while there is one */
  errorId?: string;
};

/**
 * The visible pill is the wrapper (border, radius, and one hard shadow as the focus cue via :focus-within). The input inside is
 * borderless, transparent and fully rounded, so the white autofill paint from globals.css stays inside
 * the pill instead of showing a square box. A click anywhere on the pill focuses the input.
 */
function Pill({ icon, children, inputRef }: { icon?: ReactNode; children: ReactNode; inputRef: RefObject<HTMLInputElement | null> }) {
  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.pillIcon !== undefined) {
          e.preventDefault();
          inputRef.current?.focus();
        }
      }}
      className="nb-input flex h-12 cursor-text items-center overflow-hidden focus-within:shadow-brut"
    >
      {icon && (
        <span data-pill-icon="" aria-hidden className="grid h-full shrink-0 place-items-center pl-4 pr-0.5 text-ink [&>svg]:pointer-events-none [&>svg]:size-[1.15rem]">
          {icon}
        </span>
      )}
      {children}
    </div>
  );
}

const inputClass =
  "h-full min-w-0 flex-1 appearance-none rounded-full border-0 bg-transparent px-3 text-base text-ink shadow-none outline-none ring-0 placeholder:text-grey-600 focus:outline-none focus-visible:outline-none";

function useDescribedBy(id: string, hint?: string, errorId?: string) {
  return [hint ? `${id}-hint` : null, errorId ?? null].filter(Boolean).join(" ") || undefined;
}

function Hint({ id, hint }: { id: string; hint?: string }) {
  return hint ? (
    <span id={`${id}-hint`} className="nb-caption text-grey-600">
      {hint}
    </span>
  ) : null;
}

/** Labelled text input (the label is always visible). */
export function Field({ label, hint, index, icon, errorId, ...input }: InputProps) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const describedBy = useDescribedBy(id, hint, errorId);
  return (
    <Stagger index={index} className="flex flex-col gap-1.5">
      <label htmlFor={id} className="nb-caption font-bold">
        {label}
      </label>
      <Pill icon={icon} inputRef={ref}>
        <input
          ref={ref}
          id={id}
          aria-describedby={describedBy}
          aria-invalid={errorId ? true : undefined}
          className={`${inputClass} ${icon ? "pl-2" : "pl-4"} pr-4`}
          {...input}
        />
      </Pill>
      <Hint id={id} hint={hint} />
    </Stagger>
  );
}

/** Password input with a lock icon and an eye button that shows / hides the password. */
export function PasswordField({ label, hint, index, icon = <LockIcon />, errorId, ...input }: Omit<InputProps, "type">) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(false);
  const describedBy = useDescribedBy(id, hint, errorId);
  return (
    <Stagger index={index} className="flex flex-col gap-1.5">
      <label htmlFor={id} className="nb-caption font-bold">
        {label}
      </label>
      <Pill icon={icon} inputRef={ref}>
        <input
          ref={ref}
          id={id}
          type={visible ? "text" : "password"}
          aria-describedby={describedBy}
          aria-invalid={errorId ? true : undefined}
          autoCapitalize="none"
          spellCheck={false}
          className={`${inputClass} pl-2 pr-1`}
          {...input}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-controls={id}
          aria-label={visible ? "Hide password" : "Show password"}
          title={visible ? "Hide password" : "Show password"}
          className="mr-1.5 grid size-9 shrink-0 place-items-center rounded-full border-2 border-transparent text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:border-ink focus-visible:outline-none aria-pressed:bg-ink aria-pressed:text-white motion-reduce:transition-none"
        >
          {visible ? <EyeOffIcon className="size-[1.15rem]" /> : <EyeIcon className="size-[1.15rem]" />}
        </button>
      </Pill>
      <Hint id={id} hint={hint} />
    </Stagger>
  );
}

/** Submit button with a spinning asterisk and its own label while the action runs. */
export function SubmitButton({ pending, label, pendingLabel }: { pending: boolean; label: string; pendingLabel: string }) {
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className="nb-btn nb-btn-primary w-full px-5 py-3 text-sm">
      {pending ? (
        <>
          <Asterisk className="nb-spin size-4" />
          {pendingLabel}
        </>
      ) : (
        label
      )}
    </button>
  );
}
