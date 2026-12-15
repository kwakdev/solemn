import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import MarketingSignup from "./MarketingSignup";
import PoliciesCornerLink from "./PoliciesCornerLink";
import { checkCode, hasEarlyAccess, isOpenPath, rememberEarlyAccess } from "../lib/early-access";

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

// Shows the early-access screen in place of the store until the visitor enters
// the code once; the browser then remembers it.
export default function EarlyAccessGate({ children }) {
  const { pathname } = useLocation();
  const [unlocked, setUnlocked] = useState(hasEarlyAccess);

  if (unlocked || isOpenPath(pathname)) return children;
  return <EarlyAccessScreen onUnlock={() => setUnlocked(true)} />;
}
