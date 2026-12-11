/** File .ics untuk undangan interview AI (dipakai tombol Sync Calendar / Add to calendar). */
function icsDate(d) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeText(v) {
  return String(v || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/**
 * items: [{ id, jobTitle, companyName, expiresAt }]
 * Tiap undangan jadi event 30 menit, dimulai 1 jam sebelum batas waktu undangan (atau besok 09:00 bila tanpa batas).
 */
export function buildInterviewIcs(items, origin = window.location.origin) {
  const now = new Date();
  const events = items.map((it) => {
    let start;
    if (it.expiresAt) {
      start = new Date(new Date(it.expiresAt).getTime() - 60 * 60 * 1000);
      if (start < now) start = new Date(now.getTime() + 15 * 60 * 1000);
    } else {
      start = new Date(now);
      start.setDate(start.getDate() + 1);
      start.setHours(9, 0, 0, 0);
    }
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const url = `${origin}/seeker/interview/prepare/${it.id}`;
    return [
      "BEGIN:VEVENT",
      `UID:kuantum-${it.id}@kuantum-hr`,
      `DTSTAMP:${icsDate(now)}`,
      `DTSTART:${icsDate(start)}`,
      `DTEND:${icsDate(end)}`,
      `SUMMARY:${escapeText(`Interview AI: ${it.jobTitle || "Posisi"}${it.companyName ? ` - ${it.companyName}` : ""}`)}`,
      `DESCRIPTION:${escapeText(`Mulai interview sebelum ${it.expiresAt ? new Date(it.expiresAt).toLocaleString("id-ID") : "batas waktu"}: ${url}`)}`,
      `URL:${url}`,
      "END:VEVENT",
    ].join("\r\n");
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kuantum AI//Interview//ID", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].join("\r\n");
}

export function downloadIcs(items, filename = "kuantum-interview.ics") {
  const blob = new Blob([buildInterviewIcs(items)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
