"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type HeroClip = {
  /** Company/product represented by the clip. Used only for internal clip identity. */
  src: string;
  /** Still frame used when autoplay is blocked or motion is reduced. */
  poster: string;
};

// The same 20-second Shield AI, 1X and Figure AI stretches the hero has always
// cycled, cut at 1080p from the original masters instead of the 480x270 copies
// that were encoded for the old ASCII shader.
const HERO_CLIPS: HeroClip[] = [
  {
    src: "/hero-videos/hero-shield-ai.mp4",
    poster: "/hero-videos/hero-shield-ai-poster.jpg",
  },
  {
    src: "/hero-videos/hero-1x.mp4",
    poster: "/hero-videos/hero-1x-poster.jpg",
  },
  {
    src: "/hero-videos/hero-figure.mp4",
    poster: "/hero-videos/hero-figure-poster.jpg",
  },
];

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function VideoHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [clip, setClip] = useState(0);
  const clipRef = useRef(0);
  const inViewRef = useRef(true);
  const unlockArmedRef = useRef(false);

  // OS reduced-motion preference, tracked live.
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );

  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    const shouldRun = () =>
      inViewRef.current && !document.hidden && !reducedMotion;

    // --- Autoplay unlock (activation-granting events only) ------------------
    const UNLOCK_EVENTS = ["pointerup", "touchend", "keydown"] as const;
    const disarmUnlock = () => {
      if (!unlockArmedRef.current) return;
      unlockArmedRef.current = false;
      UNLOCK_EVENTS.forEach((t) => window.removeEventListener(t, unlock));
    };
    function unlock() {
      if (!shouldRun() || !video) return;
      video.play().then(disarmUnlock).catch(() => undefined);
    }
    const armUnlock = () => {
      if (reducedMotion || unlockArmedRef.current) return;
      unlockArmedRef.current = true;
      UNLOCK_EVENTS.forEach((t) => window.addEventListener(t, unlock));
    };

    const playCurrent = () => {
      if (!shouldRun()) return;
      video.muted = true;
      video.play().catch(() => {
        // Autoplay blocked: the poster stays up; retry on a real user activation.
        armUnlock();
      });
    };

    const advanceClip = () => {
      clipRef.current = (clipRef.current + 1) % HERO_CLIPS.length;
      setClip(clipRef.current);
    };

    const onPlaying = () => disarmUnlock();
    const onEnded = () => advanceClip();
    const onError = () => advanceClip();
    const onPause = () => {
      if (shouldRun() && !video.ended) {
        video.play().catch(() => undefined);
      }
    };

    video.addEventListener("playing", onPlaying);
    video.addEventListener("ended", onEnded);
    video.addEventListener("error", onError);
    video.addEventListener("pause", onPause);

    // --- Visibility ---------------------------------------------------------
    const syncPlayback = () => {
      if (shouldRun()) {
        playCurrent();
      } else {
        video.pause();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries[0]?.isIntersecting ?? true;
        syncPlayback();
      },
      { rootMargin: "120px 0px 120px 0px", threshold: 0.01 },
    );
    io.observe(section);
    document.addEventListener("visibilitychange", syncPlayback);

    if (reducedMotion) {
      video.pause();
    } else {
      syncPlayback();
    }

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", onError);
      video.removeEventListener("pause", onPause);
      disarmUnlock();
      video.pause();
    };
  }, [reducedMotion, clip]);

  const current = HERO_CLIPS[clip];

  return (
    <section ref={sectionRef} className="ascii-hero" aria-label="Machine Spirit Capital film reel">
      <video
        ref={videoRef}
        className="ascii-hero-video"
        src={current.src}
        poster={current.poster}
        muted
        playsInline
        autoPlay={!reducedMotion}
        preload={reducedMotion ? "none" : "auto"}
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
      />
    </section>
  );
}
