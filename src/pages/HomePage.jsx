import { NavLink } from "react-router-dom";

export default function HomePage({ isMenuOpen }) {
  return (
    <section className="flex min-h-screen items-center justify-center bg-white pt-20 sm:px-[6vw] sm:pb-8 sm:pt-[calc(3vh+6rem)]">
      <NavLink
        to="/shop"
        aria-label="Explore New Arrivals"
        className="block w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F4C81]"
      >
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="Solemn Memory featured video"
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

          Your browser does not support the
          video element.
        </video>
      </NavLink>
    </section>
  );
}
