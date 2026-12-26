import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { useLocation } from "react-router-dom";
import MarketingSignup from "./MarketingSignup";
import PoliciesCornerLink from "./PoliciesCornerLink";
import {
  cacheWall,
  checkCode,
  EARLY_ACCESS_EVENT,
  hasEarlyAccess,
  isOpenPath,
  loadCachedWall,
  rememberEarlyAccess,
} from "../lib/early-access";
import { isFirebaseConfigured } from "../lib/firebase-config";
import { HOME_DRAWING, REDUCED_MOTION } from "../lib/home-drawing";

function EarlyAccessScreen({ onUnlock }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    document.title = "Early access | Solemn Memory";
    inputRef.current?.focus();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (checking) return;
    setChecking(true);
    setError("");
    try {
      if (await checkCode(code)) {
        rememberEarlyAccess();
        onUnlock();
        return;
      }
      setError("That code isn't right. Try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setCode("");
    setChecking(false);
    inputRef.current?.focus();
  }

  return (
    <main className="solemn-font flex min-h-[100dvh] flex-col items-center justify-center bg-white px-6 pb-16 pt-12 text-center text-[#0F4C81]">
      <h1 className="m-0 whitespace-nowrap text-4xl font-normal leading-none sm:text-6xl">solemn memory.</h1>
      <p className="mb-0 mt-6 text-lg italic sm:text-xl">early access</p>

      <form onSubmit={handleSubmit} className="mt-10 flex w-full max-w-xs flex-col items-center gap-4" noValidate>
        <label htmlFor="early-access-code" className="sr-only">
          Access code
        </label>
        <input
          id="early-access-code"
          ref={inputRef}
          type="password"
          inputMode="numeric"
          autoComplete="off"
          placeholder="enter code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "early-access-error" : undefined}
          className="w-full border-0 border-b border-[#0F4C81] bg-transparent px-2 py-2 text-center text-2xl tracking-[0.3em] text-[#0F4C81] outline-none focus:border-b-2 placeholder:tracking-normal placeholder:text-[#0F4C81]/50"
        />
        <button
          type="submit"
          disabled={checking}
          className="cursor-pointer border border-[#0F4C81] bg-white px-8 py-2 text-lg text-[#0F4C81] transition-colors duration-300 hover:bg-[#0F4C81] hover:text-white disabled:cursor-wait disabled:opacity-60"
        >
          enter
        </button>
        <p id="early-access-error" role="alert" className="m-0 min-h-6 text-base">
          {error}
        </p>
      </form>

      <MarketingSignup className="mt-4 max-w-xs" />

      <PoliciesCornerLink />
    </main>
  );
}

// How long a first visit waits for the setting before showing the code screen.
const SETTING_TIMEOUT_MS = 4000;

// Firestore loads in its own chunk, off the first paint.
async function loadWall() {
  if (!isFirebaseConfigured) return null;
  const { loadFirebaseEarlyAccess } = await import("../lib/firebase");
  return loadFirebaseEarlyAccess();
}

// While the admin has the wall on, shows the early-access screen in place of
// the store until the visitor enters the code once; the browser then remembers
// it. If the setting can't be read, the last one seen applies, else it's on.
export default function EarlyAccessGate({ children }) {
  const { pathname } = useLocation();
  const [unlocked, setUnlocked] = useState(hasEarlyAccess);
  const [wall, setWall] = useState(() => loadCachedWall() ?? (isFirebaseConfigured ? "loading" : "on"));

  useEffect(() => {
    let cancelled = false;
    function apply(setting) {
      if (cancelled) return;
      const next = setting.enabled ? "on" : "off";
      cacheWall(next);
      setWall(next);
    }
    const stopWaiting = () => {
      if (!cancelled) setWall((current) => (current === "loading" ? "on" : current));
    };
    const onUpdated = (event) => apply(event.detail);

    const timer = setTimeout(stopWaiting, SETTING_TIMEOUT_MS);
    loadWall()
      .then((setting) => (setting ? apply(setting) : stopWaiting()))
      .catch(stopWaiting);
    window.addEventListener(EARLY_ACCESS_EVENT, onUpdated);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener(EARLY_ACCESS_EVENT, onUpdated);
    };
  }, []);

  if (unlocked || wall === "off" || isOpenPath(pathname)) return children;
  // Blank rather than flashing a code screen that may be switched off.
  if (wall === "loading") {
    // Fetch the home page drawing meanwhile, so it shows as soon as this ends.
    if (pathname === "/" && !window.matchMedia?.(REDUCED_MOTION).matches) {
      preload(HOME_DRAWING, { as: "image", fetchPriority: "high" });
    }
    return <div aria-busy="true" className="min-h-[100dvh] bg-white" />;
  }
  return <EarlyAccessScreen onUnlock={() => setUnlocked(true)} />;
}
