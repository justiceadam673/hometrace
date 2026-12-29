import { upload } from "./store";

const encode = (canvas, quality) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("That photo couldn't be read. Try a JPG or PNG."))), "image/jpeg", quality)
  );

const base64 = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.slice(r.result.indexOf(",") + 1));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

/** Shrinks a photo in the browser, sends it to the server and returns its address. */
export const uploadImage = async (file, max = 1200, target = 160_000) => {
  let bmp;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error("That photo couldn't be read. Try a JPG or PNG.");
  }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  let blob;
  for (const q of [0.8, 0.68, 0.55, 0.42]) {
    blob = await encode(c, q);
    if (blob.size <= target) break;
  }
  return upload(await base64(blob));
};
