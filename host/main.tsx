import { createRoot } from "react-dom/client";
import { App } from "./App";

const element = document.getElementById("root");
if (element === null) {
  throw new Error("Missing #root element");
}

// No <StrictMode>: its dev double-mount opens and closes a WebSocket at once, which can orphan a room on the server.
createRoot(element).render(<App />);
