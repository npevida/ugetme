import { useEffect, useState } from "react";
import { catalogRepository } from "@/services/catalog";
import { Board, Curator, Product } from "@/types/models";
export function useCatalogLoader() {
  const [data, setData] = useState<{
    products: Product[];
    boards: Board[];
    curators: Curator[];
  }>({ products: [], boards: [], curators: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      catalogRepository.listProducts(),
      catalogRepository.listBoards(),
      catalogRepository.listCurators(),
    ])
      .then(([products, boards, curators]) => {
        if (active) {
          setData({ products, boards, curators });
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError("The edit could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  return {
    ...data,
    loading,
    error,
    retry: () => {
      setLoading(true);
      setAttempt((n) => n + 1);
    },
  };
}
