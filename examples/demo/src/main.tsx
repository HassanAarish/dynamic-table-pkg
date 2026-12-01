import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// The package's stylesheet: import it once in your app
import "dynamic-table-pkg/dist/dynamic-table-pkg.css";
import "./demo.css";

import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
