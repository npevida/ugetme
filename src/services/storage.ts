import AsyncStorage from "@react-native-async-storage/async-storage";
import { normalizeBoard } from "@/features/boards/services/boardService";
import { Board, SavedItem } from "@/types/models";
export interface LibraryState {
  boards: Board[];
  saved: SavedItem[];
  following: string[];
}
export interface LibraryRepository {
  load(): Promise<LibraryState | null>;
  save(state: LibraryState): Promise<void>;
}
function valid(value: unknown): value is LibraryState {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<LibraryState>;
  return (
    Array.isArray(s.boards) &&
    s.boards.every(
      (b) =>
        typeof b.id === "string" &&
        typeof b.title === "string" &&
        Array.isArray(b.items),
    ) &&
    Array.isArray(s.saved) &&
    s.saved.every(
      (i) => typeof i.id === "string" && ["product", "board"].includes(i.kind),
    ) &&
    Array.isArray(s.following) &&
    s.following.every((i) => typeof i === "string")
  );
}
export const libraryRepository: LibraryRepository = {
  async load() {
    const raw = await AsyncStorage.getItem("you-get-me:library:v1");
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!valid(value)) throw new Error("Invalid saved library");
    return { ...value, boards: value.boards.map(normalizeBoard) };
  },
  save: (state) =>
    AsyncStorage.setItem("you-get-me:library:v1", JSON.stringify(state)),
};
