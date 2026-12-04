/**
 * Prepares a listing photo in the browser before upload: scales it to at most
 * 1600px on its longest side and re-encodes it as WebP, or JPEG where the
 * browser can't write WebP (Safari's canvas falls back to PNG, so the result's
 * type is checked). Quality steps down until the file fits the byte budget, so
 * a 12 MB phone photo usually uploads as 150–400 KB.
 *
 * Re-encoding through a canvas also drops all metadata, including the GPS
 * location phones embed in photos, so a lender's home address can't leak
 * through a picture of their ladder.
 */
const MAX_SIDE = 1600;
const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const TARGET_BYTES = 450 * 1024;
const QUALITIES = [0.82, 0.74, 0.66, 0.58];

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/** The best format this browser can write: WebP if it really produces WebP, else JPEG. */
async function compress(canvas: HTMLCanvasElement): Promise<Blob | null> {
  const probe = await encode(canvas, "image/webp", QUALITIES[0]);
  const type = probe?.type === "image/webp" ? "image/webp" : "image/jpeg";
  let best = type === "image/webp" ? probe : await encode(canvas, type, QUALITIES[0]);
  for (const quality of QUALITIES.slice(1)) {
    if (!best || best.size <= TARGET_BYTES) break;
    best = (await encode(canvas, type, quality)) ?? best;
  }
  return best;
}

export async function prepareListingPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file (JPEG, PNG or WebP).");
  if (file.size > MAX_INPUT_BYTES) throw new Error("That image is too large. Please choose one under 20 MB.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("We couldn't read that image. Try a JPEG or PNG.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser couldn't process the image.");
  // A white backdrop, so transparent PNGs don't turn black as JPEG.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await compress(canvas);
  if (!blob) throw new Error("Your browser couldn't process the image.");
  return blob;
}

/** Uploads a prepared photo to Convex storage and returns its storage id. */
export async function uploadPhoto(uploadUrl: string, photo: Blob): Promise<string> {
  const response = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": photo.type }, body: photo });
  if (!response.ok) throw new Error("The photo didn't upload. Please try again.");
  const { storageId } = (await response.json()) as { storageId: string };
  return storageId;
}
