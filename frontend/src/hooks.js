import { useCallback, useEffect, useRef, useState } from "react";

// value that only updates after the user stops typing
export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

// small success / error message at the bottom of the screen
export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef();
  const flash = useCallback((text, type = "success") => {
    setToast({ text, type });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3000);
  }, []);
  return [toast, flash];
}
