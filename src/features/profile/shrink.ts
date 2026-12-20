const SIZE = 512;

/**
 * Crops a photo to a small square. Redrawing it also drops hidden details such as GPS location.
 * GIFs are returned untouched, because redrawing would stop them moving.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const photo = await createImageBitmap(file);
  const side = Math.min(photo.width, photo.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(side, SIZE);
  canvas
    .getContext("2d")!
    .drawImage(
      photo,
      (photo.width - side) / 2,
      (photo.height - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  photo.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no image"))), "image/webp", 0.85),
  );
}
