/** Teks ringkas untuk hasil POST /api/sessions/:id/invite-email. */
export function inviteEmailMessage(result) {
  if (!result) return { text: "Email undangan tidak dikirim.", tone: "error" };
  if (result.sent) {
    return { text: `Email undangan terkirim ke ${result.to}.`, tone: "ok" };
  }
  const code = result.accessCode ? ` Kode akses: ${result.accessCode}.` : "";
  return {
    text: `Email belum terkirim (${result.error || "provider email belum aktif"}).${code}`,
    tone: "error",
  };
}
