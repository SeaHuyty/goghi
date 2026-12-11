"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { User } from "@/lib/types";
import { updateProfile, type ProfileState } from "@/lib/api/actions";
import { Avatar } from "@/components/ui/Avatar";
import { ImageIcon } from "@/components/ui/Icons";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

export function EditProfile({ user }: { user: Pick<User, "name" | "bio" | "image_url"> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [notice, setNotice] = useState("");

  // Free the blob preview when it is replaced or the dialog goes away.
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  useEffect(() => {
    if (state?.saved) {
      dialog.current?.close();
      setPreview(null);
      setRemoved(false);
    }
  }, [state]);

  function pick(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) {
      setNotice("Use a JPEG, PNG, GIF or WebP photo up to 5 MB.");
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setNotice("");
    setRemoved(false);
    setPreview(URL.createObjectURL(file));
  }

  function clearPhoto() {
    if (fileInput.current) fileInput.current.value = "";
    setPreview(null);
    setRemoved(true);
    setNotice("");
  }

  // What the avatar shows right now: the new pick, nothing (illustration) once removed, or the saved photo.
  const shown = preview ?? (removed ? null : user.image_url);
  const error = notice || state?.error;

  return (
    <>
      <button type="button" className="nb-btn px-3.5 py-2 text-xs" onClick={() => dialog.current?.showModal()}>
        Edit profile
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="edit-profile-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="nb-card m-auto w-[min(32rem,calc(100vw-2rem))] p-0 backdrop:bg-black/50"
      >
        <form action={action} className="flex flex-col gap-4 p-5 sm:p-6">
          <h2 id="edit-profile-title" className="text-2xl leading-none">
            Edit profile
          </h2>

          <div className="flex items-center gap-4">
            <Avatar key={shown ?? "default"} author={{ name: user.name, image_url: shown }} size="xl" ring />
            <div className="flex flex-col items-start gap-2">
              <button type="button" className="nb-btn px-3 py-2 text-xs" onClick={() => fileInput.current?.click()}>
                <ImageIcon className="size-4" /> Change photo
              </button>
              {(shown || preview) && (
                <button type="button" onClick={clearPhoto} className="text-xs font-bold underline underline-offset-2">
                  Remove photo
                </button>
              )}
            </div>
            <input
              ref={fileInput}
              name="photo"
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              hidden
              onChange={(e) => pick(e.target.files?.[0])}
            />
            <input type="hidden" name="remove_photo" value={removed ? "1" : ""} />
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-bold">
            Name
            <input
              name="name"
              defaultValue={user.name}
              required
              minLength={2}
              maxLength={60}
              className="nb-input h-11 px-3.5 text-base font-normal focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-bold">
            Bio
            <textarea
              name="bio"
              defaultValue={user.bio ?? ""}
              rows={3}
              maxLength={300}
              className="nb-input resize-none rounded-2xl px-3.5 py-2.5 text-base font-normal focus:outline-none"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm font-bold">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" className="nb-btn px-4 py-2 text-sm" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className="nb-btn nb-btn-primary px-4 py-2 text-sm">
              {pending ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
