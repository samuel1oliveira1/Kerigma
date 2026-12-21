"use client";

import { useLayoutEffect, useRef } from "react";

/** Campo de texto que cresce com o conteúdo. */
export function TextoCrescente({
  valor,
  aoMudar,
  className = "campo",
  ...resto
}: { valor: string; aoMudar: (v: string) => void } & Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  "value" | "onChange"
>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [valor]);
  return <textarea ref={ref} rows={1} className={className} value={valor} onChange={(e) => aoMudar(e.target.value)} {...resto} />;
}
