import "@fontsource-variable/manrope/index.css";
import React from "react";
import ReactDOM from "react-dom/client";
import "@tabler/icons-webfont/dist/tabler-icons-outline.min.css";
import "./index.css";
const App=React.lazy(()=>import.meta.env.VITE_PUBLIC_TOUR==="true"?import("./Tour"):import("./App"));

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <React.Suspense fallback={null}><App /></React.Suspense>
  </React.StrictMode>,
);
