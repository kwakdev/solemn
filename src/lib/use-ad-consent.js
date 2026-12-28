import { useSyncExternalStore } from "react";
import { getAdConsent, subscribeToAdConsent } from "./ad-consent.js";

export function useAdConsent() {
  return useSyncExternalStore(subscribeToAdConsent, getAdConsent, () => "denied");
}
