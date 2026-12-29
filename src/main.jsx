import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { registerSW } from "virtual:pwa-register";
import "./index.css";
import { router } from "./App";
import Toaster from "./components/Toaster";

registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user" transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
      <RouterProvider router={router} />
      <Toaster />
    </MotionConfig>
  </React.StrictMode>
);
