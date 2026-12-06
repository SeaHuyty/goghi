"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { motion } from "motion/react";
import { Asterisk } from "@/components/ui/shapes";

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
  /** id of the form error, linked while there is one */
  errorId?: string;
};

const inputClass = "w-full bg-transparent px-4 py-2.5 text-base outline-none";

/** Labelled text input (the label is always visible). */
export function Field({ label, hint, index, errorId, ...input }: InputProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, errorId ?? null].filter(Boolean).join(" ") || undefined;
  return (
    <Stagger index={index} className="flex flex-col gap-1.5">
      <label htmlFor={id} className="nb-caption font-bold">
        {label}
      </label>
      <span className="nb-input flex items-center has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink">
        <input id={id} aria-describedby={describedBy} aria-invalid={errorId ? true : undefined} className={inputClass} {...input} />
      </span>
      {hint && (
        <span id={hintId} className="nb-caption text-grey-600">
          {hint}
        </span>
      )}
    </Stagger>
  );
}

/** Password input with a show / hide toggle. */
export function PasswordField({ label, hint, index, errorId, ...input }: Omit<InputProps, "type">) {
  const id = useId();
  const hintId = `${id}-hint`;
  const [visible, setVisible] = useState(false);
  const describedBy = [hint ? hintId : null, errorId ?? null].filter(Boolean).join(" ") || undefined;
  return (
    <Stagger index={index} className="flex flex-col gap-1.5">
      <label htmlFor={id} className="nb-caption font-bold">
        {label}
      </label>
      <span className="nb-input flex items-center pr-1.5 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink">
        <input
          id={id}
          type={visible ? "text" : "password"}
          aria-describedby={describedBy}
          aria-invalid={errorId ? true : undefined}
          className={inputClass}
          {...input}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-controls={id}
          className="nb-caption shrink-0 rounded-full border-2 border-ink px-2.5 py-1 font-bold transition-colors hover:bg-ink hover:text-white motion-reduce:transition-none"
        >
          {visible ? "Hide" : "Show"}
          <span className="sr-only"> password</span>
        </button>
      </span>
      {hint && (
        <span id={hintId} className="nb-caption text-grey-600">
          {hint}
        </span>
      )}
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
