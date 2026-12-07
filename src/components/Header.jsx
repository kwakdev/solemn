import { useEffect } from "react";
import { NavLink } from "react-router-dom";

function CartButton({ itemCount }) {
  return (
    <NavLink
      to="/cart"
      aria-label={`Cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
      className="fixed right-3 top-3 z-[200] no-underline sm:right-[5vw] sm:top-[3vh]"
    >
      <div className="relative">
        <img
          src="/cart.png"
          alt=""
          draggable="false"
          className="h-14 w-14 object-contain sm:h-20 sm:w-20"
        />

        {itemCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-black px-1.5 text-xs text-white sm:-right-1 sm:-top-1 sm:h-7 sm:min-w-7 sm:px-2 sm:text-xs">
            {itemCount}
          </span>
        )}
      </div>
    </NavLink>
  );
}

function Navigation({
  isMenuOpen,
  setIsMenuOpen,
}) {
  // Escape closes the mobile menu, as keyboard users expect from an overlay.
  useEffect(() => {
    if (!isMenuOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === "Escape") setIsMenuOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isMenuOpen, setIsMenuOpen]);

  const linkClasses =
    "py-2 text-2xl leading-none text-[#0F4C81] no-underline transition-opacity duration-300 hover:opacity-40 sm:py-0 sm:text-2xl";

  return (
    <>
      <button
        type="button"
        aria-label={
          isMenuOpen
            ? "Close navigation menu"
            : "Open navigation menu"
        }
        aria-expanded={isMenuOpen}
        aria-controls="primary-navigation"
        onClick={() => {
          setIsMenuOpen(
            (currentValue) =>
              !currentValue,
          );
        }}
        className="fixed left-3 top-3 z-[210] flex h-14 w-14 items-center justify-center bg-transparent text-[#0F4C81] sm:hidden"
      >
        {isMenuOpen ? (
          <span
            aria-hidden="true"
            className="relative block h-9 w-9"
          >
            <span className="absolute left-1/2 top-1/2 h-0.5 w-10 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-current" />
            <span className="absolute left-1/2 top-1/2 h-0.5 w-10 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-current" />
          </span>
        ) : (
          <img
            src="/drawer.png"
            alt=""
            aria-hidden="true"
            draggable="false"
            className="h-full w-full scale-[1.4] object-contain"
          />
        )}
      </button>

      <nav
        id="primary-navigation"
        aria-label="Primary navigation"
        className={`fixed inset-0 z-[200] flex min-h-[100dvh] flex-col items-center justify-center bg-white/65 px-6 py-24 backdrop-blur-sm transition-opacity duration-500 ease-out sm:inset-auto sm:left-[5vw] sm:top-[4vh] sm:min-h-0 sm:items-start sm:justify-start sm:gap-6 sm:bg-transparent sm:p-0 sm:opacity-100 sm:backdrop-blur-none sm:transition-none ${
          isMenuOpen
            ? "opacity-100"
            : "invisible pointer-events-none opacity-0 sm:visible sm:pointer-events-auto"
        }`}
      >
        <NavLink
          to="/"
          onClick={() => {
            setIsMenuOpen(false);
          }}
          className={`mb-10 whitespace-nowrap text-4xl leading-none text-[#0F4C81] no-underline transition-all duration-500 sm:hidden ${
            isMenuOpen
              ? "translate-y-0 opacity-100"
              : "translate-y-4 opacity-0"
          }`}
        >
          solemn memory.
        </NavLink>

        <div
          className={`flex flex-col items-center gap-5 transition-all delay-75 duration-500 sm:items-start sm:gap-6 sm:transform-none sm:opacity-100 ${
            isMenuOpen
              ? "translate-y-0 opacity-100"
              : "translate-y-5 opacity-0"
          }`}
        >
          <NavLink
            to="/shop"
            onClick={() => {
              setIsMenuOpen(false);
            }}
            className={linkClasses}
          >
            New Arrivals
          </NavLink>

          <NavLink
            to="/shop-all"
            onClick={() => {
              setIsMenuOpen(false);
            }}
            className={linkClasses}
          >
            Shop All
          </NavLink>

          <NavLink
            to="/policies"
            onClick={() => {
              setIsMenuOpen(false);
            }}
            className={linkClasses}
          >
            Policies
          </NavLink>

          <NavLink
            to="/about"
            onClick={() => {
              setIsMenuOpen(false);
            }}
            className={linkClasses}
          >
            About
          </NavLink>
        </div>
      </nav>
    </>
  );
}

export default function Header({
  cartItemCount,
  isMenuOpen,
  setIsMenuOpen,
}) {
  return (
    <header>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[190] h-20 bg-white sm:h-[calc(3vh+5.5rem)]"
      />

      <Navigation
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
      />

      <NavLink
        to="/"
        className={`fixed left-1/2 top-7 z-[200] -translate-x-1/2 whitespace-nowrap text-xl leading-none text-[#0F4C81] no-underline transition-opacity duration-300 sm:top-[3vh] sm:text-6xl sm:opacity-100 ${
          isMenuOpen
            ? "opacity-0"
            : "opacity-100"
        }`}
      >
        solemn memory.
      </NavLink>

      <CartButton
        itemCount={cartItemCount}
      />

      <NavLink
        to="/admin"
        className="fixed bottom-3 left-3 z-[180] text-sm leading-none text-[#0F4C81] no-underline opacity-80 transition-opacity duration-300 hover:opacity-100 sm:bottom-[4vh] sm:left-[5vw]"
      >
        Admin
      </NavLink>
    </header>
  );
}
