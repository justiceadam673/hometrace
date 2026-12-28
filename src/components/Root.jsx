import { useEffect } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";

export default function Root() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const id = requestAnimationFrame(() => {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, hash]);
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
