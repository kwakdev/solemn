import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { stopPixel, trackPixel } from "../lib/meta-pixel";
import { useAdConsent } from "../lib/use-ad-consent";

// Reports page views to Meta once the visitor has accepted cookies.
export default function MetaPixel() {
  const { pathname } = useLocation();
  const consent = useAdConsent();
  const previousConsent = useRef(consent);

  useEffect(() => {
    if (previousConsent.current === "granted" && consent !== "granted") stopPixel();
    previousConsent.current = consent;
  }, [consent]);

  useEffect(() => {
    if (consent === "granted" && !pathname.startsWith("/admin")) trackPixel("PageView");
  }, [consent, pathname]);

  return null;
}
