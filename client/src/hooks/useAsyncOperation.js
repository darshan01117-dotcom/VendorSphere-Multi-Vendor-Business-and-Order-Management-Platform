import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Wraps an async request with loading, error, data state, AbortController cancellation,
 * and a request-ID guard so obsolete responses never overwrite newer state.
 */
export function useAsyncOperation(asyncFn) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const requestIdRef = useRef(0);
  const abortControllerRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const execute = useCallback(
    async (...args) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const currentRequestId = requestIdRef.current + 1;
      requestIdRef.current = currentRequestId;

      setLoading(true);
      setError(null);

      try {
        const result = await asyncFn(...args, controller.signal);
        if (isMountedRef.current && requestIdRef.current === currentRequestId) {
          setData(result);
        }
        return result;
      } catch (err) {
        if (err?.isCanceled) return null;
        if (isMountedRef.current && requestIdRef.current === currentRequestId) {
          setError(err?.message || "Unexpected request error.");
        }
        throw err;
      } finally {
        if (isMountedRef.current && requestIdRef.current === currentRequestId) {
          setLoading(false);
        }
      }
    },
    [asyncFn]
  );

  const reset = useCallback(() => {
    abortControllerRef.current?.abort();
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return { data, loading, error, execute, reset };
}
