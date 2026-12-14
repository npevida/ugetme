import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  PropsWithChildren,
} from "react";
import {
  boardService,
  applyBoardAction,
} from "@/features/boards/services/boardService";
import { initialBoards } from "@/data/catalog";
import { libraryRepository, LibraryState } from "@/services/storage";
import { Board, ProductSearchFilters, SavedItem } from "@/types/models";
interface LibraryContextValue extends LibraryState {
  saveBoard: (board: Board) => Promise<void>;
  ready: boolean;
  error: string | null;
  filters: ProductSearchFilters;
  setFilters: (f: ProductSearchFilters) => void;
  toggleSave: (id: string, kind: SavedItem["kind"]) => void;
  toggleFollow: (id: string) => void;
  createBoard: (title: string) => string;
  renameBoard: (id: string, title: string) => void;
  toggleBoardProduct: (boardId: string, productId: string) => void;
}
const LibraryContext = createContext<LibraryContextValue | null>(null);
export function LibraryProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<LibraryState>({
    boards: initialBoards,
    saved: [
      { id: "p1", kind: "product", savedAt: "2026-10-01" },
      { id: "b1", kind: "board", savedAt: "2026-10-01" },
    ],
    following: [],
  });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProductSearchFilters>({});
  const queue = useRef(Promise.resolve());
  const current = useRef(state);
  useEffect(() => {
    let active = true;
    libraryRepository
      .load()
      .then((value) => {
        if (active && value) {
          current.current = value;
          setState(value);
        }
      })
      .catch(() => {
        if (active)
          setError(
            "Your saved library could not be loaded. This session is still available.",
          );
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const commit = (next: LibraryState): Promise<void> => {
    current.current = next;
    setState(next);
    const write = queue.current
      .catch(() => {})
      .then(() => libraryRepository.save(next));
    queue.current = write;
    void write
      .then(() => setError(null))
      .catch(() =>
        setError(
          "Could not save on this device. Your changes remain in this session. Try saving again.",
        ),
      );
    return write;
  };
  const mutate = (change: (s: LibraryState) => LibraryState) => {
    void commit(change(current.current)).catch(() => {});
  };
  const value: LibraryContextValue = {
    ...state,
    saveBoard: async (board) => {
      if (!ready) throw new Error("Your library is still loading.");
      if (!board.owned || board.ownerId !== "me")
        throw new Error("Only your own boards can be edited.");
      const s = current.current;
      await commit({
        ...s,
        boards: [
          ...s.boards.filter((b) => b.id !== board.id),
          { ...board, updatedAt: new Date().toISOString() },
        ],
      });
    },
    ready,
    error,
    filters,
    setFilters,
    toggleSave: (id, kind) =>
      mutate((s) => ({
        ...s,
        saved: s.saved.some((i) => i.id === id && i.kind === kind)
          ? s.saved.filter((i) => !(i.id === id && i.kind === kind))
          : [...s.saved, { id, kind, savedAt: new Date().toISOString() }],
      })),
    toggleFollow: (id) =>
      mutate((s) => ({
        ...s,
        following: s.following.includes(id)
          ? s.following.filter((i) => i !== id)
          : [...s.following, id],
      })),
    createBoard: (title) => {
      const board = boardService.create({ title: title.trim() });
      mutate((s) => ({ ...s, boards: [...s.boards, board] }));
      return board.id;
    },
    renameBoard: (id, title) =>
      mutate((s) => ({
        ...s,
        boards: s.boards.map((b) =>
          b.id === id ? { ...b, title: title.trim() } : b,
        ),
      })),
    toggleBoardProduct: (boardId, productId) =>
      mutate((s) => ({
        ...s,
        boards: s.boards.map((b) =>
          b.id !== boardId
            ? b
            : !b.owned
              ? b
              : applyBoardAction(b, {
                  type: b.items.some(
                    (i) => i.type === "product" && i.productId === productId,
                  )
                    ? "remove_product"
                    : "add_product",
                  productId,
                }),
        ),
      })),
  };
  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}
export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) throw new Error("LibraryProvider required");
  return context;
}
