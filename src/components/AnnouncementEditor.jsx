import { useEffect, useState } from "react";
import { MAX_ANNOUNCEMENT_LENGTH, MAX_ANNOUNCEMENT_MESSAGES, normalizeAnnouncement } from "../lib/announcement";
import { loadFirebaseAnnouncement, saveFirebaseAnnouncement } from "../lib/firebase-admin-client";

const inputClasses = "w-full border border-[#0F4C81]/70 bg-white px-4 py-3 focus:border-[#0F4C81]";

// Admin controls for the scrolling bar under the header.
export default function AnnouncementEditor() {
  const [enabled, setEnabled] = useState(true);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadFirebaseAnnouncement()
      .catch(() => {
        if (!cancelled) setStatus("Couldn't load the saved announcement, so the defaults are shown.");
        return normalizeAnnouncement();
      })
      .then((announcement) => {
        if (cancelled || !announcement) return;
        setEnabled(announcement.enabled);
        setMessages(announcement.messages.length ? announcement.messages : [""]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function updateMessage(index, value) {
    setMessages((current) => current.map((message, i) => (i === index ? value : message)));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setStatus("");
    try {
      const saved = await saveFirebaseAnnouncement({ enabled, messages });
      setMessages(saved.messages.length ? saved.messages : [""]);
      window.dispatchEvent(new CustomEvent("solemn-announcement-updated", { detail: saved }));
      setStatus(
        !saved.enabled
          ? "Saved. The announcement bar is hidden."
          : saved.messages.length
            ? "Saved. The bar on the site now shows these messages."
            : "Saved, but with no messages the bar stays hidden.",
      );
    } catch (error) {
      setStatus(
        error?.code === "permission-denied"
          ? "Firebase refused the save. The latest security rules may not be deployed yet."
          : "Couldn't save the announcement. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-10 border border-[#0F4C81]/20 p-5 sm:p-6" aria-busy={loading}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl">Announcement bar</h2>
          <p className="mt-1 text-sm opacity-80">The scrolling line under the header. Messages loop in this order.</p>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={enabled}
            disabled={loading}
            onChange={(event) => setEnabled(event.target.checked)}
            className="h-4 w-4 accent-[#0F4C81]"
          />
          Show on the site
        </label>
      </div>

      <ol className="mt-5 space-y-3">
        {messages.map((message, index) => (
          <li key={index} className="flex items-center gap-3">
            <label className="block flex-1">
              <span className="sr-only">Message {index + 1}</span>
              <input
                value={message}
                maxLength={MAX_ANNOUNCEMENT_LENGTH}
                disabled={loading}
                placeholder="Free shipping on Canadian orders"
                onChange={(event) => updateMessage(index, event.target.value)}
                className={inputClasses}
              />
            </label>
            <button
              type="button"
              disabled={loading}
              onClick={() => setMessages((current) => current.filter((_, i) => i !== index))}
              aria-label={`Remove message ${index + 1}`}
              className="text-sm underline underline-offset-4"
            >
              Remove
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-5 flex flex-wrap items-center gap-5">
        <button
          type="button"
          disabled={loading || messages.length >= MAX_ANNOUNCEMENT_MESSAGES}
          onClick={() => setMessages((current) => [...current, ""])}
          className="text-sm underline underline-offset-4 disabled:opacity-45"
        >
          Add message
        </button>
        <button
          type="submit"
          disabled={loading || saving}
          className="bg-[#0F4C81] px-6 py-3 text-white transition hover:opacity-90 disabled:cursor-wait disabled:opacity-45"
        >
          {saving ? "Saving…" : "Save announcement"}
        </button>
        <p role="status" className="w-full text-sm">
          {status}
        </p>
      </div>
    </form>
  );
}
