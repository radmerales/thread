import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./theme/tokens.css";
import "./theme/app.css";
import "./theme/ui.css";
import "./theme/map.css";
import "./theme/settings.css";
import "./theme/inspector.css";
import "./theme/note.css";
import "./theme/prose.css";
import "./theme/overlays.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
