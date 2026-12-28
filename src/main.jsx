import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
// Vite + React app, so this is the React entry (the /next one is for Next.js only).
import { Analytics } from "@vercel/analytics/react";
import App from "./App";
import CookieBanner from "./components/CookieBanner";
import CurrencyProvider from "./components/CurrencyProvider";
import EarlyAccessGate from "./components/EarlyAccessGate";
import MetaPixel from "./components/MetaPixel";
// Fonts are bundled with the site so visitors never connect to Google Fonts.
import "@fontsource/im-fell-great-primer/400.css";
import "@fontsource/im-fell-great-primer/400-italic.css";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      {/* Before the pages, so a page view is reported ahead of what happens on it. */}
      <MetaPixel />
      <EarlyAccessGate>
        <CurrencyProvider>
          <App />
        </CurrencyProvider>
      </EarlyAccessGate>
      <CookieBanner />
      <Analytics />
    </BrowserRouter>
  </React.StrictMode>,
);
