import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";

function prefersReducedMotion() {
  return typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export default function HomePage({ isMenuOpen }) {
  const videoRef = useRef(null);
  // Moving content that loops needs a way to stop it (WCAG 2.2.2), and
  // visitors who ask for reduced motion should not get it autoplaying.
  const [isPaused, setIsPaused] = useState(prefersReducedMotion);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isPaused) {
      video.pause();
    } else {
      video.play()?.catch(() => setIsPaused(true));
    }
  }, [isPaused]);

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
            preload="metadata"
            aria-hidden="true"
            className={`h-[calc(100dvh-5rem)] w-full origin-center object-contain transition-[transform,filter,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transform-none motion-reduce:transition-none sm:h-[calc(97vh-8rem)] ${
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

        <button
          type="button"
          onClick={() => setIsPaused((paused) => !paused)}
          className="absolute bottom-2 right-3 bg-white/80 px-2 py-1 text-sm text-[#0F4C81] underline-offset-4 hover:underline"
        >
          {isPaused ? "Play video" : "Pause video"}
        </button>
      </div>
    </section>
  );
}
