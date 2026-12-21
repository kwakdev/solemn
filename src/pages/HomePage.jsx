import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";

function prefersReducedMotion() {
  return typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export default function HomePage({ isMenuOpen }) {
  const videoRef = useRef(null);

  // The video plays on its own, with no pause button. Visitors who ask their
  // device for reduced motion see the first frame instead.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion()) return;
    video.play()?.catch(() => {});
  }, []);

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
