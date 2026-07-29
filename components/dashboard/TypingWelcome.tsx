"use client";

import { useEffect, useState } from "react";

/** Types the welcome line out character by character, terminal style. */
export function TypingWelcome({ text }: { text: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    setShown(0);
    const id = setInterval(() => {
      setShown((n) => {
        if (n >= text.length) {
          clearInterval(id);
          return n;
        }
        return n + 1;
      });
    }, 22);
    return () => clearInterval(id);
  }, [text]);

  return (
    <p className="font-mono text-sm text-fg-primary">
      <span className="text-accent">$ </span>
      {text.slice(0, shown)}
      <span className="animate-blink text-accent">_</span>
    </p>
  );
}
