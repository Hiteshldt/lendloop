/**
 * Prepares a listing photo in the browser before upload: scales it down and
 * re-encodes it as JPEG. Re-encoding through a canvas drops all metadata,
 * including the GPS location phones embed in photos, so a lender's home
 * address can't leak through a picture of their ladder.
 */
const MAX_SIDE = 1600;
const MAX_INPUT_BYTES = 20 * 1024 * 1024;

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
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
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
