import React from "react";

/**
 * Pesan singkat di pojok layar (pengganti alert()).
 * const [flashNode, flash] = useFlash(); flash("Tersimpan"); flash("Gagal", "error");
 */
export default function useFlash() {
  const [msg, setMsg] = React.useState(null);
  const timer = React.useRef(null);

  const flash = React.useCallback((text, tone = "ok") => {
    clearTimeout(timer.current);
    setMsg({ text, tone });
    timer.current = setTimeout(() => setMsg(null), 4500);
  }, []);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const node = msg ? (
    <div
      role="status"
      className={`fixed bottom-6 right-6 z-[60] max-w-sm px-5 py-4 rounded-2xl shadow-2xl text-sm font-bold ${
        msg.tone === "error" ? "bg-error text-white" : "bg-on-surface text-surface"
      }`}
    >
      {msg.text}
    </div>
  ) : null;

  return [node, flash];
}
