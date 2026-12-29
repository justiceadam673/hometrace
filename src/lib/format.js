export const naira = (n) => "₦" + Number(n || 0).toLocaleString("en-NG");

export const nairaShort = (n) => {
  n = Number(n || 0);
  const cut = (d, unit) => `₦${+(n / d).toFixed(1)}${unit}`;
  if (n >= 1e9) return cut(1e9, " Billion");
  if (n >= 1e6) return cut(1e6, " Million");
  return naira(n);
};

export const priceLabel = (l) => nairaShort(l.price) + (l.purpose === "rent" ? " / year" : "");

export const ago = (ts) => {
  const m = Math.floor((Date.now() - new Date(ts)) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.floor(m / 60)} hr ago`;
  if (m < 10080) return `${Math.floor(m / 1440)} d ago`;
  return new Date(ts).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
};

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export const isPhone = (s) => /^\+?[\d\s()-]+$/.test(s) && s.replace(/\D/g, "").length >= 10;

export const passwordIssue = (p) =>
  p.length < 8
    ? "Use at least 8 characters"
    : !/[A-Z]/.test(p)
      ? "Add at least one uppercase letter"
      : !/\d/.test(p)
        ? "Add at least one number"
        : "";

export const youtubeId = (url) => String(url || "").match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/)?.[1] || "";
