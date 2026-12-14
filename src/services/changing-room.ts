import * as ImagePicker from "expo-image-picker";
export interface TryOnResult {
  photoUri: string;
  productId: string;
  prototype: true;
}
export interface ChangingRoomService {
  selectPhoto(): Promise<string | null>;
  tryOn(photoUri: string, productId: string): Promise<TryOnResult>;
}
export const changingRoomService: ChangingRoomService = {
  async selectPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    return result.canceled ? null : result.assets[0].uri;
  },
  async tryOn(photoUri, productId) {
    return { photoUri, productId, prototype: true };
  },
};
