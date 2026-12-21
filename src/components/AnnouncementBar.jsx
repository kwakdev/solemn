import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

// Speed of the scroll in pixels per second: slow enough to read comfortably.
const SCROLL_SPEED = 40;

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(callback) {
  const media = window.matchMedia?.(reducedMotionQuery);
  media?.addEventListener("change", callback);
  return () => media?.removeEventListener("change", callback);
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.(reducedMotionQuery).matches);
}

function MessageGroup({ messages }) {
  return messages.map((message, index) => (
    <span key={index} className="flex shrink-0 items-center">
      <span className="whitespace-nowrap px-8">{message}</span>
      <span aria-hidden="true" className="h-1 w-1 rounded-full bg-current opacity-60" />
    </span>
  ));
}

// Continuously scrolling announcements under the header. Visitors who ask for
// reduced motion get the messages standing still, and everyone else can pause
// the scroll (WCAG 2.2.2) with the button or by hovering over it.
export default function AnnouncementBar({ messages }) {
  const barRef = useRef(null);
  const containerRef = useRef(null);
  const groupRef = useRef(null);
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => false);
  const [paused, setPaused] = useState(false);
  const [layout, setLayout] = useState({ repeats: 1, duration: 20 });
  const messageKey = messages.join("\n");

  // Pages leave room for the bar through --announcement-h, so keep it equal to
  // the bar's real height (it can wrap onto two lines when standing still).
  useLayoutEffect(() => {
    const bar = barRef.current;
    const root = document.documentElement;
    if (!bar) return undefined;
    const update = () => root.style.setProperty("--announcement-h", `${bar.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--announcement-h");
    };
  }, []);

  // Repeat the messages until one copy is at least as wide as the bar, so the
  // loop never shows a gap, and set the duration from the width for a steady speed.
  useLayoutEffect(() => {
    if (reducedMotion) return undefined;
    const container = containerRef.current;
    const group = groupRef.current;
    if (!container || !group) return undefined;
    const measure = () => {
      const groupWidth = group.scrollWidth || 1;
      const repeats = Math.max(1, Math.ceil(container.clientWidth / groupWidth));
      const duration = Math.max(8, (groupWidth * repeats) / SCROLL_SPEED);
      setLayout((current) =>
        current.repeats === repeats && Math.abs(current.duration - duration) < 0.5 ? current : { repeats, duration },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [messageKey, reducedMotion]);

  // The track holds two identical halves and slides left by one half, so the
  // loop restarts seamlessly.
  const track = [0, 1].map((half) => (
    <span key={half} className="flex shrink-0 items-center">
      {Array.from({ length: layout.repeats }, (_, index) => (
        <span key={index} ref={half === 0 && index === 0 ? groupRef : undefined} className="flex shrink-0 items-center">
          <MessageGroup messages={messages} />
        </span>
      ))}
    </span>
  ));

  return (
    <div
      ref={barRef}
      role="region"
      aria-label="Announcements"
      className="fixed inset-x-0 top-20 z-[185] bg-[#0F4C81] text-white sm:inset-x-[max(20vw,14rem)] sm:top-[calc(3vh+5.5rem)]"
    >
      {reducedMotion ? (
        <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-1 px-4 py-2 text-center text-sm leading-snug">
          {messages.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      ) : (
        <div className="flex items-center">
          <ul className="sr-only">
            {messages.map((message, index) => (
              <li key={index}>{message}</li>
            ))}
          </ul>
          <div ref={containerRef} aria-hidden="true" className="announcement-marquee min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_1.5rem,black_calc(100%-1.5rem),transparent)]">
            <div
              className="announcement-track flex w-max py-2 text-sm leading-snug"
              style={{ animationDuration: `${layout.duration}s`, animationPlayState: paused ? "paused" : undefined }}
            >
              {track}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPaused((current) => !current)}
            aria-label={paused ? "Play announcements" : "Pause announcements"}
            className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#0F4C81] text-white opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-white focus-visible:-outline-offset-4"
          >
            {paused ? (
              <svg aria-hidden="true" viewBox="0 0 10 10" className="h-2.5 w-2.5 fill-current">
                <path d="M2 1l7 4-7 4z" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 10 10" className="h-2.5 w-2.5 fill-current">
                <path d="M2 1h2v8H2zM6 1h2v8H6z" />
              </svg>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
