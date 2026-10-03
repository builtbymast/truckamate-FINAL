import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// In dev, scrub any previously-registered service workers + caches.
// A stale dev SW can serve dead module URLs → blank white screen.
if (import.meta.env.DEV && "serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((r) => r.unregister());
  });
  if ("caches" in window) {
    caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
