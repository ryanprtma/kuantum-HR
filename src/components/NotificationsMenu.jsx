import React from "react";
import { useNavigate } from "react-router-dom";
import { fetchCandidates } from "../lib/hrApi.js";
import { getMyApplications } from "../lib/seekerApi.js";

const SEEN_KEY = "kuantum.notifications.seen";

function describe(item) {
  const who = item.name || "Kandidat";
  const job = item.job ? ` · ${item.job}` : "";
  if (item.status === "Completed") {
    return { icon: "task_alt", text: `${who} menyelesaikan interview${job}`, tone: "text-tertiary" };
  }
  if (item.status === "In Progress") {
    return { icon: "graphic_eq", text: `${who} sedang interview${job}`, tone: "text-secondary" };
  }
  return { icon: "send", text: `Undangan terkirim ke ${who}${job}`, tone: "text-primary" };
}

function formatDate(v) {
  if (!v) return "";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

/** Lamaran kandidat → item notifikasi (undangan terbaru di atas). */
function seekerItems(payload) {
  const rows = Array.isArray(payload) ? payload : payload?.items || payload?.applications || [];
  return rows
    .filter((r) => r.sessionId)
    .map((r) => {
      const job = `${r.jobTitle || "Posisi"}${r.companyName ? ` · ${r.companyName}` : ""}`;
      const base = {
        id: r.id,
        key: `${r.id}:${r.status}`,
        date: formatDate(r.invitedAt || r.createdAt),
        path: r.status === "completed" ? `/seeker/results/${r.id}` : `/seeker/interview/prepare/${r.id}`,
      };
      if (r.status === "completed") return { ...base, icon: "task_alt", tone: "text-tertiary", text: `Interview selesai: ${job}` };
      if (r.status === "in_progress") return { ...base, icon: "graphic_eq", tone: "text-secondary", text: `Interview berlangsung: ${job}` };
      const exp = formatDate(r.expiresAt);
      return { ...base, icon: "mail", tone: "text-primary", text: `Undangan interview: ${job}${exp ? ` (berlaku s.d. ${exp})` : ""}` };
    })
    .slice(0, 8);
}

function resultPath(item) {
  const q = new URLSearchParams();
  if (item.applicationId) q.set("applicationId", String(item.applicationId));
  if (item.id) q.set("sessionId", String(item.id));
  return `/results/detail?${q.toString()}`;
}

/**
 * Notifikasi dari kuantum-api.
 * mode "recruiter": aktivitas sesi interview terbaru. mode "seeker": undangan & status interview milik kandidat.
 */
const NotificationsMenu = ({ buttonClassName, mode = "recruiter" }) => {
  const navigate = useNavigate();
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState([]);
  const [error, setError] = React.useState("");
  const [seen, setSeen] = React.useState(() => localStorage.getItem(SEEN_KEY) || "");
  const ref = React.useRef(null);

  React.useEffect(() => {
    let cancelled = false;
    const load =
      mode === "seeker"
        ? getMyApplications().then(seekerItems)
        : fetchCandidates().then((rows) =>
            rows.slice(0, 8).map((item) => {
              const d = describe(item);
              return {
                ...d,
                id: item.id,
                key: `${item.id}:${item.status}`,
                date: `${item.date}${item.score && item.score !== "--" ? ` · skor ${item.score}` : ""}`,
                path: resultPath(item),
              };
            }),
          );
    load
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Gagal memuat notifikasi");
      });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  React.useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const latestKey = items[0]?.key || "";
  const hasUnread = Boolean(latestKey) && latestKey !== seen;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Notifikasi"
        title="Notifikasi"
        aria-expanded={open}
        className={
          buttonClassName ||
          "p-2 text-slate-500 hover:bg-slate-200/50 rounded-full transition-colors relative"
        }
        onClick={() => {
          setOpen((v) => !v);
          if (latestKey) {
            localStorage.setItem(SEEN_KEY, latestKey);
            setSeen(latestKey);
          }
        }}
      >
        <span className="material-symbols-outlined">notifications</span>
        {hasUnread && (
          <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full border-2 border-slate-50"></span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl bg-white shadow-2xl shadow-on-surface/10 border border-outline-variant/10">
          <div className="px-4 py-3 border-b border-outline-variant/10 flex items-center justify-between">
            <p className="text-xs font-black uppercase tracking-widest text-on-surface">Aktivitas terbaru</p>
            <button
              type="button"
              className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline"
              onClick={() => {
                setOpen(false);
                navigate(mode === "seeker" ? "/seeker/schedule" : "/candidates");
              }}
            >
              Lihat semua
            </button>
          </div>
          {error && <p className="px-4 py-3 text-xs font-bold text-error">{error}</p>}
          {!error && items.length === 0 && (
            <p className="px-4 py-6 text-xs font-bold text-on-surface-variant text-center">Belum ada aktivitas.</p>
          )}
          <ul className="max-h-96 overflow-y-auto py-1">
            {items.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  className="w-full flex gap-3 px-4 py-3 text-left hover:bg-primary/5"
                  onClick={() => {
                    setOpen(false);
                    navigate(item.path);
                  }}
                >
                  <span className={`material-symbols-outlined text-lg ${item.tone}`}>{item.icon}</span>
                  <span>
                    <span className="block text-sm font-bold text-on-surface leading-snug">{item.text}</span>
                    <span className="block text-[10px] font-black uppercase tracking-widest text-outline mt-1">
                      {item.date}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default NotificationsMenu;
