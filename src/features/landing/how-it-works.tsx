"use client";

import { useRef, useState } from "react";
import { useT } from "@/lib/i18n/client";

/** The one-minute film, spoken in the language the visitor chose. Made by the scripts in `video/`. */
export function HowItWorks({ as: Title = "h2" }: { as?: "h1" | "h2" }) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const file = `/video/how-it-works-${t.lang}`;

  function start() {
    setStarted(true);
    video.current?.focus();
    // If it can't start, the video's own controls are there to try again.
    video.current?.play().catch(() => {});
  }

  return (
    <section aria-labelledby="how-title" className="card p-4 sm:p-6">
      <Title id="how-title" className="text-3xl font-extrabold">
        {t("How it works")}
      </Title>
      <p className="mt-1 mb-4">{t("See how a mess runs, in one minute.")}</p>
      <div className="relative aspect-video overflow-hidden rounded-control bg-raised">
        <video
          ref={video}
          src={`${file}.mp4`}
          poster={`${file}.jpg`}
          preload="none"
          playsInline
          controls={started}
          tabIndex={started ? 0 : -1}
          aria-label={t("How it works")}
          className="size-full"
        />
        {!started && (
          <button type="button" onClick={start} className="group absolute inset-0 flex cursor-pointer items-end justify-center pb-[4%]">
            <span className="inline-flex min-h-12 items-center gap-2 rounded-control bg-accent px-5 font-bold text-on-accent shadow-lg transition-transform group-hover:scale-105 group-active:scale-95 sm:px-7 sm:text-xl">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
                <path d="M7 5v14l11-7Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              </svg>
              {t("Play the video")}
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
