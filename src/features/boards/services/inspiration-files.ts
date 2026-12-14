import type { ImagePickerAsset } from "expo-image-picker";
// Web persists data URIs, never temporary blob URLs. Native uses document files.
export async function persistInspiration(
  asset: ImagePickerAsset,
  _id: string,
): Promise<string> {
  if (!asset.base64)
    throw new Error("That image could not be imported. Try a JPEG or PNG.");
  if (asset.base64.length > 2_500_000)
    throw new Error(
      "Choose a smaller image (under 2 MB) for the browser preview.",
    );
  return `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`;
}
