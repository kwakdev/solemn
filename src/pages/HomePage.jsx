import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { HOME_POSTER } from "../lib/home-video";

const RETRY_EVENTS = ["pageshow", "touchend", "click", "keydown"];

function prefersReducedMotion() {
  return typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export default function HomePage({ isMenuOpen }) {
  const videoRef = useRef(null);

  const [reducedMotion] = useState(prefersReducedMotion);

  // The video plays on its own, with no pause button. Visitors who ask their
  // device for reduced motion see the first frame (the poster) instead.
  // Browsers can refuse to start it (iPhone Low Power Mode, a link opened in a
  // background tab), so try again when the visitor returns or first interacts.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion) return;
    // React sets no muted attribute, which some browsers check before autoplay.
    video.defaultMuted = true;
    const play = () => {
      if (video.paused && document.visibilityState === "visible") video.play()?.catch(() => {});
    };
    play();
    document.addEventListener("visibilitychange", play);
    RETRY_EVENTS.forEach((name) => window.addEventListener(name, play, { passive: true }));
    return () => {
      document.removeEventListener("visibilitychange", play);
      RETRY_EVENTS.forEach((name) => window.removeEventListener(name, play));
    };
  }, [reducedMotion]);

  return (
    <section aria-labelledby="home-heading" className="flex min-h-screen items-center justify-center bg-white pt-20 sm:px-[6vw] sm:pb-8 sm:pt-[calc(3vh+6rem)]">
      <h1 id="home-heading" className="sr-only">
        Solemn Memory
      </h1>

      <div className="relative w-full">
        <NavLink
          to="/shop"
          aria-label="Explore New Arrivals"
          className="block w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F4C81]"
        >
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            autoPlay={!reducedMotion}
            preload={reducedMotion ? "none" : "auto"}
            poster={HOME_POSTER}
            aria-hidden="true"
            className={`h-[calc(100dvh-5rem-var(--announcement-h,0px))] w-full origin-center object-contain transition-[transform,filter,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transform-none motion-reduce:transition-none sm:h-[calc(97vh-8rem-var(--announcement-h,0px))] ${
              isMenuOpen
                ? "scale-[0.82] blur-[1px] opacity-55"
                : "scale-100 blur-0 opacity-100"
            }`}
          >
            <source
              src="/videos/main-page.mp4"
              type="video/mp4"
            />
          </video>
        </NavLink>
      </div>
    </section>
  );
}
