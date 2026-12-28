import { Link, useLocation } from "react-router-dom";
import { setAdConsent } from "../lib/ad-consent";
import { useAdConsent } from "../lib/use-ad-consent";

const buttonClass =
  "min-w-28 flex-1 cursor-pointer border border-[#0F4C81] bg-white px-5 py-2 text-base text-[#0F4C81] transition-colors duration-300 hover:bg-[#0F4C81] hover:text-white sm:flex-none";

// Asks once before any advertising cookie is set. Both answers look the same
// so neither is pushed on the visitor.
export default function CookieBanner() {
  const { pathname } = useLocation();
  const consent = useAdConsent();

  if (consent !== null || pathname.startsWith("/admin")) return null;

  return (
    <section
      aria-label="Cookie choices"
      className="solemn-font fixed inset-x-0 bottom-0 z-[190] border-t border-[#0F4C81] bg-white px-5 py-4 text-[#0F4C81]"
    >
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <p className="m-0 text-center text-sm leading-6 sm:text-left">
          We&apos;d like to use Meta (Facebook and Instagram) cookies to measure our ads and show you
          relevant ones. The store works the same either way.{" "}
          <Link to="/policies#cookies" className="underline underline-offset-4">Cookie policy</Link>
        </p>
        <div className="flex w-full shrink-0 gap-3 sm:w-auto">
          <button type="button" onClick={() => setAdConsent("denied")} className={buttonClass}>
            Decline
          </button>
          <button type="button" onClick={() => setAdConsent("granted")} className={buttonClass}>
            Accept
          </button>
        </div>
      </div>
    </section>
  );
}
