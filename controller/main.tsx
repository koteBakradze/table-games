// The browser entry of the phone controller: mounts the React app into the page.

import { createRoot } from "react-dom/client";
import { App } from "./App";

const element = document.getElementById("root");
if (element === null) {
  throw new Error("Missing #root element");
}

// No <StrictMode>: its development double-mount would open and close a WebSocket and send a stray rejoin.
createRoot(element).render(<App />);
