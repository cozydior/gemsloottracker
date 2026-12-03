const ICON_SIZE = 128
const MAX_INPUT_BYTES = 8 * 1024 * 1024

export async function fileToIconDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Pick an image file, like a PNG or JPG.")
  if (file.size > MAX_INPUT_BYTES) throw new Error("That image is over 8 MB. Pick a smaller one.")

  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement("canvas")
  canvas.width = ICON_SIZE
  canvas.height = ICON_SIZE
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Your browser could not process that image.")

  const side = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - side) / 2
  const sy = (bitmap.height - side) / 2
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, ICON_SIZE, ICON_SIZE)
  bitmap.close()

  const webp = canvas.toDataURL("image/webp", 0.88)
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png")
}
