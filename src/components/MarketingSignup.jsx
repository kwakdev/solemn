import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { EMAIL_CONSENT_TEXT, SMS_CONSENT_TEXT, validateSignup } from "../lib/marketing-signup";

const FAILED = "We couldn't sign you up right now. Please try again later.";

const inputClass =
  "w-full border-0 border-b border-[#0F4C81] bg-transparent px-2 py-2 text-center text-lg text-[#0F4C81] outline-none focus:border-b-2 placeholder:text-[#0F4C81]/50";

const buttonClass =
  "cursor-pointer border border-[#0F4C81] bg-white px-6 py-1.5 text-base text-[#0F4C81] transition-colors duration-300 hover:bg-[#0F4C81] hover:text-white disabled:cursor-wait disabled:opacity-60";

const skipClass =
  "cursor-pointer bg-transparent p-0 text-sm text-[#0F4C81] underline underline-offset-4 opacity-80 hover:opacity-100";

async function postSignup(body) {
  const response = await fetch("/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    // The reason code helps the store owner see why a signup failed.
    if (result.code) console.warn(`Signup failed (${result.code})`);
    throw new Error(result.error || FAILED);
  }
}

function ConsentBox({ checked, onChange, children }) {
  return (
    <label className="flex items-start gap-2 text-left text-xs leading-5">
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

// One sliding panel of the signup box. Panels that are off to the side are
// inert, so keyboard and screen reader users only reach the current step.
// The box grows or shrinks to fit the current step as it slides.
function Step({ active, onHeight, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    if (!active || !element) return undefined;
    onHeight(element.offsetHeight);
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => onHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [active, onHeight]);

  return (
    <div ref={ref} inert={!active} aria-hidden={!active} className="w-full shrink-0 self-start px-1">
      {children}
    </div>
  );
}

// Email and text message (SMS) signup, recorded on the customer in Shopify.
// Step 1 asks for an email, then the box slides over to step 2 for a mobile
// number. Each step has its own unticked consent box that the visitor must
// tick: that is the express consent Canada's anti-spam law (CASL) and US
// texting rules require. Either step can be skipped.
export default function MarketingSignup({ className = "" }) {
  const id = useId();
  const [step, setStep] = useState(0); // 0 email, 1 sms, 2 done
  const [email, setEmail] = useState("");
  const [emailConsent, setEmailConsent] = useState(false);
  const [subscribedEmail, setSubscribedEmail] = useState(null);
  const [phone, setPhone] = useState("");
  const [smsConsent, setSmsConsent] = useState(false);
  const [subscribedPhone, setSubscribedPhone] = useState(false);
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const phoneRef = useRef(null);
  const doneRef = useRef(null);
  const movedRef = useRef(false);
  const [height, setHeight] = useState(null);

  // Move focus along with the slide, but not on first render.
  useEffect(() => {
    if (!movedRef.current) return;
    const target = step === 1 ? phoneRef.current : doneRef.current;
    const timer = setTimeout(() => target?.focus({ preventScroll: true }), 350);
    return () => clearTimeout(timer);
  }, [step]);

  function goTo(nextStep) {
    movedRef.current = true;
    setMessage("");
    setStep(nextStep);
  }

  async function submit(signup, onSuccess) {
    const { error } = validateSignup(signup);
    if (error) {
      setMessage(error);
      return;
    }
    setSending(true);
    setMessage("");
    try {
      await postSignup({ ...signup, website });
      onSuccess();
    } catch (err) {
      setMessage(err.message || FAILED);
    } finally {
      setSending(false);
    }
  }

  function submitEmail(event) {
    event.preventDefault();
    submit({ email, emailConsent }, () => {
      setSubscribedEmail(email);
      goTo(1);
    });
  }

  function submitPhone(event) {
    event.preventDefault();
    const { error } = validateSignup({ phone, smsConsent });
    if (error) {
      setMessage(error);
      return;
    }
    // Send the email from step 1 again so Shopify keeps both on one customer.
    const signup = subscribedEmail
      ? { email: subscribedEmail, emailConsent: true, phone, smsConsent }
      : { phone, smsConsent };
    submit(signup, () => {
      setSubscribedPhone(true);
      goTo(2);
    });
  }

  const signedUp = Boolean(subscribedEmail) || subscribedPhone;

  const termsLinks = (
    <p className="m-0 mt-4 text-xs leading-5">
      Sent by Solemn Memory, Vancouver, British Columbia. See our{" "}
      <Link to="/policies#marketing" className="underline underline-offset-2">marketing terms</Link>,{" "}
      <Link to="/policies#privacy" className="underline underline-offset-2">privacy policy</Link> and{" "}
      <Link to="/policies#contact" className="underline underline-offset-2">contact details</Link>.
    </p>
  );

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`w-full border border-[#0F4C81] bg-white px-5 py-5 text-center text-[#0F4C81] ${className}`}
    >
      <h2 id={`${id}-title`} className="m-0 text-lg font-normal italic">
        {step === 0
          ? "hear about new drops first"
          : step === 1
            ? subscribedEmail ? "get texts too" : "get texts instead"
            : signedUp ? "you're on the list" : "maybe next time"}
      </h2>

      <div
        className="mt-4 overflow-hidden transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={height ? { height } : undefined}
      >
        <div
          className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${step * 100}%)` }}
        >
          <Step active={step === 0} onHeight={setHeight}>
            <form onSubmit={submitEmail} noValidate className="flex flex-col items-center gap-3">
              <label htmlFor={`${id}-email`} className="sr-only">Email</label>
              <input
                id={`${id}-email`}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={254}
                className={inputClass}
              />
              <ConsentBox checked={emailConsent} onChange={setEmailConsent}>
                {EMAIL_CONSENT_TEXT}
              </ConsentBox>
              <button type="submit" disabled={sending} className={buttonClass}>
                {sending ? "signing up" : "next"}
              </button>
              <button type="button" onClick={() => goTo(1)} className={skipClass}>
                skip to texts
              </button>
            </form>
          </Step>

          <Step active={step === 1} onHeight={setHeight}>
            <form onSubmit={submitPhone} noValidate className="flex flex-col items-center gap-3">
              <label htmlFor={`${id}-phone`} className="sr-only">Mobile number</label>
              <input
                id={`${id}-phone`}
                ref={phoneRef}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="mobile number"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={20}
                className={inputClass}
              />
              <ConsentBox checked={smsConsent} onChange={setSmsConsent}>
                {SMS_CONSENT_TEXT}
              </ConsentBox>
              <button type="submit" disabled={sending} className={buttonClass}>
                {sending ? "signing up" : "sign up"}
              </button>
              <button type="button" onClick={() => goTo(2)} className={skipClass}>
                {subscribedEmail ? "no thanks, email is enough" : "no thanks"}
              </button>
            </form>
          </Step>

          <Step active={step === 2} onHeight={setHeight}>
            <p ref={doneRef} tabIndex={-1} className="m-0 py-6 text-base outline-none">
              {signedUp
                ? "Thank you. You can unsubscribe at any time."
                : "No problem. Let us know when you change your mind."}
            </p>
          </Step>
        </div>
      </div>

      {/* Hidden from people; catches form-filling bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
        </label>
      </div>

      <p role="status" className="m-0 mt-2 min-h-5 text-xs leading-5">
        {message}
      </p>

      {step < 2 && termsLinks}
    </section>
  );
}
