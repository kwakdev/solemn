import { setAdConsent } from "../lib/ad-consent";
import { useAdConsent } from "../lib/use-ad-consent";

// Lets visitors turn advertising cookies off or on at any time, on /policies#cookies.
export default function CookieChoice() {
  const consent = useAdConsent();
  const allowed = consent === "granted";

  return (
    <div className="space-y-4 border border-[#0F4C81]/40 px-5 py-5">
      <p role="status">Advertising cookies are {allowed ? "on" : "off"} in this browser.</p>
      <button
        type="button"
        onClick={() => setAdConsent(allowed ? "denied" : "granted")}
        className="cursor-pointer border border-[#0F4C81] bg-white px-6 py-1.5 text-base text-[#0F4C81] transition-colors duration-300 hover:bg-[#0F4C81] hover:text-white"
      >
        {allowed ? "Turn off" : "Turn on"}
      </button>
    </div>
  );
}
