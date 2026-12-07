import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import CurrencyProvider from "./components/CurrencyProvider";
// Fonts are bundled with the site so visitors never connect to Google Fonts.
import "@fontsource/im-fell-great-primer/400.css";
import "@fontsource/im-fell-great-primer/400-italic.css";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <CurrencyProvider>
        <App />
      </CurrencyProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
