import React from "react";

/**
 * Menu kecil di balik sebuah tombol (mis. ikon ⋮). Menutup saat klik di luar atau Escape.
 * items: [{ label, icon?, onSelect, danger?, disabled? }]
 */
const DropdownMenu = ({
  items,
  icon = "more_vert",
  label = "Menu",
  buttonClassName = "p-3 bg-surface-container-low rounded-xl text-on-surface-variant hover:text-primary hover:bg-white transition-all shadow-sm border border-outline-variant/5",
  align = "right",
  children,
}) => {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);

  React.useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative inline-block text-left" ref={ref}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        title={label}
        className={buttonClassName}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        {children ?? <span className="material-symbols-outlined">{icon}</span>}
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute z-50 mt-2 min-w-[220px] rounded-2xl bg-white shadow-2xl shadow-on-surface/10 border border-outline-variant/10 py-2 ${align === "right" ? "right-0" : "left-0"}`}
          onClick={(e) => e.stopPropagation()}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={async () => {
                setOpen(false);
                await item.onSelect?.();
              }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm font-bold transition-colors disabled:opacity-40 ${
                item.danger ? "text-error hover:bg-error/5" : "text-on-surface hover:bg-primary/5 hover:text-primary"
              }`}
            >
              {item.icon && <span className="material-symbols-outlined text-lg">{item.icon}</span>}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default DropdownMenu;
