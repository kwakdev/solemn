import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { EMAIL_CONSENT_TEXT, SMS_CONSENT_TEXT, validateSignup } from "../lib/marketing-signup";

const FAILED = "We couldn't sign you up right now. Please try again later.";

const inputClass =
  "w-full border border-[#0F4C81] bg-white px-3 py-2 text-base outline-none placeholder:text-[#0F4C81]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C81]";

function ConsentBox({ checked, onChange, children }) {
  return (
    <label className="mt-2 flex items-start gap-2 text-xs leading-5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 accent-[#0F4C81]"
      />
      <span>{children}</span>
    </label>
  );
}

// Footer form for email and text message (SMS) marketing, recorded on the
// customer in Shopify. Each channel has its own box that starts unticked and
// must be ticked by the visitor: that is the express consent Canada's
// anti-spam law (CASL) and US texting rules require.
export default function MarketingSignup({ className = "" }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [emailConsent, setEmailConsent] = useState(false);
  const [smsConsent, setSmsConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const signup = { email, phone, emailConsent, smsConsent };
    const { error } = validateSignup(signup);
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
        body: JSON.stringify({ ...signup, website }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || FAILED);
      setStatus("done");
      setMessage("You're signed up. You can unsubscribe at any time.");
      setEmail("");
      setPhone("");
      setEmailConsent(false);
      setSmsConsent(false);
    } catch (err) {
      setStatus("error");
      setMessage(err.message || FAILED);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={`text-left text-[#0F4C81] ${className}`}>
      <h2 className="text-base">Hear about new drops first</h2>

      <label htmlFor={`${id}-email`} className="sr-only">Email</label>
      <input
        id={`${id}-email`}
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="Email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        maxLength={254}
        aria-describedby={`${id}-status`}
        className={`mt-2 ${inputClass}`}
      />
      <ConsentBox checked={emailConsent} onChange={setEmailConsent}>
        {EMAIL_CONSENT_TEXT}
      </ConsentBox>

      <label htmlFor={`${id}-phone`} className="sr-only">Mobile number</label>
      <input
        id={`${id}-phone`}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="Mobile number"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        maxLength={20}
        aria-describedby={`${id}-status`}
        className={`mt-4 ${inputClass}`}
      />
      <ConsentBox checked={smsConsent} onChange={setSmsConsent}>
        {SMS_CONSENT_TEXT}
      </ConsentBox>

      {/* Hidden from people; catches form-filling bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
        </label>
      </div>

      <p className="mt-3 text-xs leading-5">
        Sent by Solemn Memory, Toronto, Ontario. See our{" "}
        <Link to="/policies#marketing" className="underline underline-offset-2">marketing terms</Link>,{" "}
        <Link to="/policies#privacy" className="underline underline-offset-2">privacy policy</Link> and{" "}
        <Link to="/policies#contact" className="underline underline-offset-2">contact details</Link>.
      </p>

      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-3 w-full cursor-pointer border border-[#0F4C81] bg-white px-4 py-2 text-base transition-colors duration-300 hover:bg-[#0F4C81] hover:text-white disabled:cursor-wait disabled:opacity-60"
      >
        {status === "sending" ? "Signing up" : "Sign up"}
      </button>

      <p id={`${id}-status`} role="status" className="mt-2 min-h-5 text-xs leading-5">
        {message}
      </p>
    </form>
  );
}
