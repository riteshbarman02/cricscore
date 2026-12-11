/**
 * Shrinks a photo in the browser before it is uploaded: a centred square, at most `size` pixels
 * a side, as a JPEG. A phone camera photo of several megabytes becomes a few tens of kilobytes,
 * so uploads are quick and stay well under the server's size limit.
 */
export async function resizeToSquare(file: File, size = 512, quality = 0.86): Promise<Blob> {
  // 'from-image' applies the EXIF rotation, so a portrait phone photo is not drawn sideways
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const target = Math.min(size, side);
    const canvas = document.createElement("canvas");
    canvas.width = target;
    canvas.height = target;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot resize photos.");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, target, target);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not prepare the photo."))), "image/jpeg", quality));
  } finally {
    bitmap.close();
  }
}
