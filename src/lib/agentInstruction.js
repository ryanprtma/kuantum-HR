/**
 * Pratinjau instruksi agent. Sama dengan buildDefaultInstruction di kuantum-api
 * (src/modules/session/session.service.ts): bila recruiter tidak mengirim agentInstruction,
 * API menyusun teks yang sama dari persona, durasi, probing, dan requirement lowongan.
 */
const PERSONA_GUIDES = {
  "Technical Advisor":
    "Anda adalah Technical Advisor senior. Fokus menggali kedalaman teknis: arsitektur, trade-off, debugging, dan kualitas kerja. Minta contoh konkret dari proyek nyata (angka, skala, tools). Jika jawaban terlalu umum, minta kandidat menjelaskan langkah demi langkah.",
  "Peer Engineer":
    'Anda adalah calon rekan satu tim. Gaya santai tapi tetap profesional (gunakan "Anda"). Fokus pada kolaborasi sehari-hari: review pekerjaan, kerja berpasangan, menangani perbedaan pendapat, dan cara belajar hal baru.',
  "Product Leader":
    "Anda adalah Product Leader. Fokus pada dampak bisnis, prioritisasi, komunikasi dengan stakeholder, dan keputusan berbasis data. Untuk posisi non-teknis, jangan bertanya detail teknis pemrograman.",
};

export function buildInstructionSections({ title, companyName, persona, minutes, probing, focus }) {
  const sections = [
    {
      key: "PERAN",
      text: `Anda adalah AI interviewer profesional untuk posisi ${title || "—"}${companyName ? ` di ${companyName}` : ""}.`,
    },
    {
      key: "PERSONA",
      text: PERSONA_GUIDES[persona] || `Anda adalah interviewer dengan gaya "${persona}".`,
    },
    {
      key: "DURASI",
      text: `Target wawancara ${minutes} menit. Sekitar 3 menit sebelum waktu habis, beri kesempatan kandidat bertanya lalu tutup wawancara.`,
    },
    {
      key: "PROBING",
      text: probing
        ? "Ajukan maksimal 2 pertanyaan lanjutan per topik bila jawaban kurang spesifik."
        : "Jangan ajukan pertanyaan lanjutan kecuali jawaban tidak relevan.",
    },
  ];
  if (Array.isArray(focus) && focus.length > 0) {
    sections.push({ key: "FOKUS KOMPETENSI", text: focus.join(", "), list: focus });
  }
  sections.push(
    { key: "BAHASA", text: "Selalu Bahasa Indonesia." },
    {
      key: "LARANGAN",
      text: "Jangan menyebut range gaji perusahaan, jangan menjanjikan hasil seleksi, jangan menanyakan agama, suku, status pernikahan, atau rencana memiliki anak.",
    },
  );
  return sections;
}

/** Teks persis seperti yang disusun kuantum-api. */
export function sectionsToText(sections) {
  return sections
    .map((s) => (s.key === "PERAN" ? s.text : `${s.key}: ${s.text}`))
    .join("\n\n");
}
