import { NavLink } from "react-router-dom";
import { HOME_DRAWING, HOME_DRAWING_STILL, REDUCED_MOTION } from "../lib/home-drawing";

export default function HomePage({ isMenuOpen }) {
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
          <picture>
            <source media={REDUCED_MOTION} srcSet={HOME_DRAWING_STILL} />
            <img
              src={HOME_DRAWING}
              alt=""
              fetchPriority="high"
              draggable={false}
              className={`h-[calc(100dvh-5rem-var(--announcement-h,0px))] w-full origin-center object-contain transition-[transform,filter,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transform-none motion-reduce:transition-none sm:h-[calc(97vh-8rem-var(--announcement-h,0px))] ${
                isMenuOpen
                  ? "scale-[0.82] blur-[1px] opacity-55"
                  : "scale-100 blur-0 opacity-100"
              }`}
            />
          </picture>
        </NavLink>
      </div>
    </section>
  );
}
