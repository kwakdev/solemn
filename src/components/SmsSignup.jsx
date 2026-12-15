import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { SMS_CONSENT_TEXT, validateSignup } from "../lib/sms-signup";

// Footer form for text message (SMS) updates. The consent box starts
// unticked and must be ticked by the visitor: that is the express consent
// Canada's anti-spam law (CASL) and US texting rules require.
export default function SmsSignup({ className = "" }) {
  const id = useId();
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const { error } = validateSignup({ phone, consent });
    if (error) {
      setStatus("error");
      setMessage(error);
      return;
    }

    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, consent, website }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "We couldn't sign you up right now. Please try again later.");
      setStatus("done");
      setMessage("You're signed up for texts. Reply STOP at any time to unsubscribe.");
      setPhone("");
      setConsent(false);
    } catch (err) {
      setStatus("error");
      setMessage(err.message || "We couldn't sign you up right now. Please try again later.");
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={`text-left text-[#0F4C81] ${className}`}>
      <label htmlFor={`${id}-phone`} className="block text-base">
        Get texts about new drops
      </label>
      <div className="mt-2 flex">
        <input
          id={`${id}-phone`}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="Mobile number"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          maxLength={20}
          aria-describedby={`${id}-consent-text ${id}-status`}
          className="min-w-0 flex-1 border border-[#0F4C81] bg-white px-3 py-2 text-base outline-none placeholder:text-[#0F4C81]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C81]"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="cursor-pointer border border-l-0 border-[#0F4C81] bg-white px-4 py-2 text-base transition-colors duration-300 hover:bg-[#0F4C81] hover:text-white disabled:cursor-wait disabled:opacity-60"
        >
          {status === "sending" ? "Signing up" : "Sign up"}
        </button>
      </div>

      {/* Hidden from people; catches form-filling bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
        </label>
      </div>

      <label className="mt-3 flex items-start gap-2 text-xs leading-5">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-[#0F4C81]"
        />
        <span id={`${id}-consent-text`}>
          {SMS_CONSENT_TEXT} See our{" "}
          <Link to="/policies#sms" className="underline underline-offset-2">text message terms</Link>{" "}
          and <Link to="/policies#privacy" className="underline underline-offset-2">privacy policy</Link>.
          Sent by Solemn Memory, Toronto, Ontario (<Link to="/policies#contact" className="underline underline-offset-2">contact</Link>).
        </span>
      </label>

      <p id={`${id}-status`} role="status" className="mt-2 min-h-5 text-xs leading-5">
        {message}
      </p>
    </form>
  );
}
