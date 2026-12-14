import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";
import type { InspirationItem } from "../types/board";
import { newId } from "./boardService";
import { persistInspiration } from "./inspiration-files";
export interface InspirationService {
  pickImages(): Promise<InspirationItem[]>;
}
export const inspirationService: InspirationService = {
  async pickImages() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 8,
      quality: 0.65,
      base64: Platform.OS === "web",
    });
    if (result.canceled) return [];
    return Promise.all(
      result.assets.slice(0, 8).map(async (asset) => {
        const id = newId();
        return {
          id,
          type: "inspiration" as const,
          imageUri: await persistInspiration(asset, id),
          label: asset.fileName ?? "Personal inspiration",
          addedAt: new Date().toISOString(),
        };
      }),
    );
  },
};
