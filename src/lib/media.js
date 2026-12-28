// Uploaded photos and videos live in IndexedDB, because localStorage is too small for them.
import { useEffect, useState } from "react";

let dbPromise;
const db = () =>
  (dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("hometrace", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("media");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = undefined;
      reject(req.error);
    };
  }));

const run = async (mode, fn) => {
  const store = (await db()).transaction("media", mode).objectStore("media");
  return new Promise((resolve, reject) => {
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

const urls = new Map();

export const putMedia = async (blob) => {
  const ref = "idb:" + crypto.randomUUID();
  await run("readwrite", (s) => s.put(blob, ref));
  return ref;
};

export const dropMedia = (refs) =>
  Promise.all(
    refs
      .filter((r) => r?.startsWith("idb:"))
      .map((r) => {
        if (urls.has(r)) URL.revokeObjectURL(urls.get(r));
        urls.delete(r);
        return run("readwrite", (s) => s.delete(r)).catch(() => {});
      })
  );

export const compressImage = async (file, max = 1400) => {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read image"))), "image/jpeg", 0.82)
  );
};

/** Turns a stored reference (or a plain URL) into something an <img> can show. */
export function useMedia(ref) {
  const stored = ref?.startsWith("idb:");
  const [loaded, setLoaded] = useState({});
  useEffect(() => {
    if (!stored || urls.has(ref)) return;
    let live = true;
    run("readonly", (s) => s.get(ref))
      .then((blob) => {
        if (!blob) return;
        if (!urls.has(ref)) urls.set(ref, URL.createObjectURL(blob));
        if (live) setLoaded({ ref, url: urls.get(ref) });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [ref, stored]);
  if (!stored) return ref || "";
  return urls.get(ref) || (loaded.ref === ref ? loaded.url : "");
}
