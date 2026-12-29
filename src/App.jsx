import { createBrowserRouter, Navigate } from "react-router-dom";
import SiteLayout from "./components/SiteLayout";
import Root from "./components/Root";
import Splash from "./components/Splash";
import ErrorPage from "./pages/ErrorPage";
import Home from "./pages/Home";

const page = (load) => async () => ({ Component: (await load()).default });
const moved = (path, to) => ({ path, element: <Navigate to={to} replace /> });

export const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <ErrorPage />,
    HydrateFallback: Splash,
    children: [
      {
        element: <SiteLayout />,
        children: [
          { path: "/", element: <Home /> },
          { path: "/explore", lazy: page(() => import("./pages/Explore")) },
          { path: "/property/:id", lazy: page(() => import("./pages/Property")) },
          { path: "/saved", lazy: page(() => import("./pages/Saved")) },
          { path: "/plans", lazy: page(() => import("./pages/Plans")) },
          { path: "*", lazy: page(() => import("./pages/NotFound")) },
        ],
      },
      { path: "/signin", lazy: page(() => import("./pages/auth/SignIn")) },
      { path: "/signup", lazy: page(() => import("./pages/auth/SignUp")) },
      { path: "/forgot-password", lazy: page(() => import("./pages/auth/ForgotPassword")) },
      { path: "/verification", lazy: page(() => import("./pages/auth/Verification")) },
      {
        path: "/agent",
        lazy: page(() => import("./components/AgentLayout")),
        children: [
          { index: true, lazy: page(() => import("./pages/agent/Overview")) },
          { path: "activity", lazy: page(() => import("./pages/agent/Activity")) },
          { path: "listings", lazy: page(() => import("./pages/agent/Listings")) },
          { path: "listings/new", lazy: page(() => import("./pages/agent/ListingEditor")) },
          { path: "listings/:id/edit", lazy: page(() => import("./pages/agent/ListingEditor")) },
          { path: "orders", lazy: page(() => import("./pages/agent/Orders")) },
          { path: "review", lazy: page(() => import("./pages/agent/Review")) },
          { path: "adverts", lazy: page(() => import("./pages/agent/Adverts")) },
          { path: "settings", lazy: page(() => import("./pages/agent/Settings")) },
        ],
      },
      // Addresses used by the previous version of the site
      moved("/AdminUp", "/signup"),
      moved("/AdminSignIn", "/signin"),
      moved("/subscription", "/plans"),
      moved("/AdminDashBoard", "/agent"),
      moved("/recentAgent", "/agent/activity"),
      moved("/ListingAgent", "/agent/listings"),
      moved("/OrderPage", "/agent/orders"),
      moved("/DashBoardAdvert", "/agent/adverts"),
      moved("/Settings", "/agent/settings"),
    ],
  },
]);
