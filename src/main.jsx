import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
// Vite + React app, so this is the React entry (the /next one is for Next.js only).
import { Analytics } from "@vercel/analytics/react";
import App from "./App";
import CurrencyProvider from "./components/CurrencyProvider";
import EarlyAccessGate from "./components/EarlyAccessGate";
// Fonts are bundled with the site so visitors never connect to Google Fonts.
import "@fontsource/im-fell-great-primer/400.css";
import "@fontsource/im-fell-great-primer/400-italic.css";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <EarlyAccessGate>
        <CurrencyProvider>
          <App />
        </CurrencyProvider>
      </EarlyAccessGate>
      <Analytics />
    </BrowserRouter>
  </React.StrictMode>,
);
