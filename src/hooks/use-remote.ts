import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { isAxiosError } from "axios";
export function apiError(error: unknown): string {
  return isAxiosError(error)
    ? (error.response?.data?.message ?? error.message)
    : error instanceof Error
      ? error.message
      : "Không thể kết nối máy chủ.";
}
// Loader must be a stable function (module export or useCallback).
export function useRemote<T>(loader: () => Promise<T>, initial: T) {
  const [data, setData] = useState(initial),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((v) => v + 1), []);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setError("");
      loader()
        .then((v) => {
          if (active) setData(v);
        })
        .catch((e) => {
          if (active) {
            setData(initial);
            setError(apiError(e));
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
      // initial is a display fallback, not a dependency.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loader, revision]),
  );
  return { data, loading, error, refresh };
}
