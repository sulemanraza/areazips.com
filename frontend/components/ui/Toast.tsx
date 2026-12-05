"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TOAST_MS = 2600;

/** Short message state for <Toast>: `show("Copied")` displays it for a few seconds. */
export function useToast() {
  const [message, setMessage] = useState("");
  const timer = useRef<number>(0);
  const show = useCallback((text: string) => {
    setMessage(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), TOAST_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { message, show };
}

/** Feedback for copy / share / location (role="status", read by screen readers). */
export function Toast({ message }: { message: string }) {
  return (
    <div
      className={message ? "toast show" : "toast"}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}
