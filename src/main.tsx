import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { LatticeBench } from "./components/LatticeBench";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LatticeBench />
  </StrictMode>
);
