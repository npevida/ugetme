import { File, Paths } from "expo-file-system";
import type { ImagePickerAsset } from "expo-image-picker";
export async function persistInspiration(
  asset: ImagePickerAsset,
  id: string,
): Promise<string> {
  const extension =
    asset.uri
      .split(".")
      .pop()
      ?.split("?")[0]
      ?.replace(/[^a-zA-Z0-9]/g, "") || "jpg";
  const target = new File(
    Paths.document,
    `board-inspiration-${id}.${extension}`,
  );
  await new File(asset.uri).copy(target);
  return target.uri;
}
