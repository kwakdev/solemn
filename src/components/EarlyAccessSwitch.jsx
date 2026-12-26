import { useEffect, useState } from "react";
import { EARLY_ACCESS_EVENT } from "../lib/early-access";
import { loadFirebaseEarlyAccess, saveFirebaseEarlyAccess } from "../lib/firebase-admin-client";

// Admin switch for the early-access code screen in front of the store.
export default function EarlyAccessSwitch() {
  // null until the saved setting is known.
  const [enabled, setEnabled] = useState(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadFirebaseEarlyAccess()
      .then((setting) => {
        if (!cancelled && setting) setEnabled(setting.enabled);
      })
      .catch((error) => {
        if (cancelled) return;
        setFailed(true);
        setStatus(
          error?.code === "permission-denied"
            ? "Firebase refused to read this setting. The latest security rules may not be deployed yet."
            : "Couldn't load this setting. Refresh the page to try again.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggle() {
    setSaving(true);
    setStatus("");
    try {
      const saved = await saveFirebaseEarlyAccess(!enabled);
      setEnabled(saved.enabled);
      window.dispatchEvent(new CustomEvent(EARLY_ACCESS_EVENT, { detail: saved }));
      setStatus(saved.enabled ? "Saved. Visitors now need the code." : "Saved. The store is open to everyone.");
    } catch (error) {
      setStatus(
        error?.code === "permission-denied"
          ? "Firebase refused the save. The latest security rules may not be deployed yet."
          : "Couldn't save the change. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const loading = enabled === null;
  let description = "Checking whether the wall is on…";
  if (failed) description = "The code screen in front of the store.";
  else if (enabled) description = "On. Visitors must enter the early access code to see the store.";
  else if (!loading) description = "Off. Anyone can see the store without a code.";

  return (
    <section className="mt-10 border border-[#0F4C81]/20 p-5 sm:p-6" aria-labelledby="early-access-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="early-access-heading" className="text-2xl">
            Password wall
          </h2>
          <p className="mt-1 text-sm opacity-80">{description}</p>
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={loading || saving}
          className="shrink-0 bg-[#0F4C81] px-6 py-3 text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {saving ? "Saving…" : enabled === false ? "Turn on password wall" : "Turn off password wall"}
        </button>
      </div>
      <p role="status" className="mt-3 text-sm empty:mt-0">
        {status}
      </p>
    </section>
  );
}
