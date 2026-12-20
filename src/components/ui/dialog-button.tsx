"use client";

import { useId, useState, type ReactNode } from "react";
import { useT } from "@/lib/i18n/client";

type Props = {
  label: ReactNode;
  /** Read out instead of `label`, when the label alone isn't clear. */
  ariaLabel?: string;
  className: string;
  title: string;
  children: (close: () => void) => ReactNode;
};

/** A button that opens a dialog. The content starts fresh each time it opens. */
export function DialogButton({ label, ariaLabel, className, title, children }: Props) {
  const t = useT();
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [opened, setOpened] = useState(0);
  const close = () => dialog?.close();
  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        className={className}
        onClick={() => {
          setOpened((n) => n + 1);
          dialog?.showModal();
        }}
      >
        {label}
      </button>
      <dialog
        ref={setDialog}
        aria-labelledby={titleId}
        className="pop-dialog m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-lg flex-col overflow-hidden rounded-card bg-surface text-left text-ink shadow-lift open:flex"
      >
        <div className="flex items-start justify-between gap-3 p-4 pb-2 sm:px-6">
          <h2 id={titleId} className="pt-1.5 text-2xl leading-tight font-bold">
            {title}
          </h2>
          <button
            type="button"
            aria-label={t("Close")}
            onClick={close}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-2xl leading-none font-bold text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            ×
          </button>
        </div>
        {opened > 0 && (
          <div key={opened} className="overflow-y-auto overscroll-contain px-4 pt-2 sm:px-6">
            {children(close)}
          </div>
        )}
      </dialog>
    </>
  );
}
