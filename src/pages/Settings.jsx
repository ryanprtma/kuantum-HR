import React from "react";
import Layout from "../components/Layout";
import useFlash from "../components/useFlash.jsx";
import { fetchApiHealth, fetchRecruiterProfile, updateRecruiterProfile } from "../lib/hrApi.js";

const INDUSTRIES = ["Technology", "Retail", "Financial Services", "Healthcare", "Manufacturing", "Education", "Other"];

const Settings = () => {
  const [profile, setProfile] = React.useState(null);
  const [name, setName] = React.useState("");
  const [industry, setIndustry] = React.useState("Technology");
  const [health, setHealth] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [flashNode, flash] = useFlash();

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [p, h] = await Promise.all([fetchRecruiterProfile(), fetchApiHealth().catch(() => null)]);
        if (cancelled) return;
        setProfile(p);
        setName(p?.name || "");
        setIndustry(p?.industry_preference || p?.industryPreference || "Technology");
        setHealth(h);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Gagal memuat profil");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateRecruiterProfile({ name: name.trim(), industryPreference: industry });
      setProfile(updated?.user || updated);
      flash("Profil tersimpan.");
    } catch (err) {
      flash(err instanceof Error ? err.message : "Gagal menyimpan", "error");
    } finally {
      setSaving(false);
    }
  };

  const email = health?.email;

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-10">
        <header className="px-2">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">Workspace</span>
            <div className="h-px w-12 bg-primary/20"></div>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-on-surface leading-none">Settings</h1>
          <p className="text-on-surface-variant mt-2 font-medium opacity-70">Profil recruiter dan status layanan.</p>
        </header>

        {error && <p className="text-sm font-bold text-error px-2">{error}</p>}

        <form onSubmit={save} className="bg-surface-container-lowest p-10 rounded-[2.5rem] border border-outline-variant/10 shadow-sm space-y-6">
          <h2 className="text-lg font-black text-on-surface">Profil</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <label className="space-y-2 block">
              <span className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Nama</span>
              <input
                className="w-full bg-surface-container-low border-none rounded-2xl px-5 py-4 font-bold"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label className="space-y-2 block">
              <span className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Email</span>
              <input className="w-full bg-surface-container-low border-none rounded-2xl px-5 py-4 font-bold opacity-60" value={profile?.email || ""} readOnly />
            </label>
            <label className="space-y-2 block">
              <span className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Industri utama</span>
              <select
                className="w-full bg-surface-container-low border-none rounded-2xl px-5 py-4 font-bold"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
              >
                {INDUSTRIES.map((i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </label>
            <label className="space-y-2 block">
              <span className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Peran</span>
              <input className="w-full bg-surface-container-low border-none rounded-2xl px-5 py-4 font-bold opacity-60" value={profile?.role || "-"} readOnly />
            </label>
          </div>
          <button
            type="submit"
            disabled={saving || !profile}
            className="px-8 py-4 signature-gradient text-white font-black rounded-2xl text-xs uppercase tracking-widest disabled:opacity-50"
          >
            {saving ? "Menyimpan…" : "Simpan profil"}
          </button>
        </form>

        <section className="bg-surface-container-lowest p-10 rounded-[2.5rem] border border-outline-variant/10 shadow-sm space-y-4">
          <h2 className="text-lg font-black text-on-surface">Email undangan</h2>
          {!health ? (
            <p className="text-sm font-bold text-on-surface-variant">Status layanan tidak tersedia.</p>
          ) : email?.configured ? (
            <p className="text-sm font-bold text-on-surface">
              Aktif lewat <span className="text-primary uppercase">{email.provider}</span>, pengirim {email.from}. Email undangan
              terkirim otomatis saat sesi interview dibuat, dan bisa dikirim ulang dari Candidates atau Invite.
            </p>
          ) : (
            <p className="text-sm font-bold text-error">
              Belum aktif: email undangan hanya dicatat di log server. Isi BREVO_API_KEY dan EMAIL_FROM_ADDRESS di kuantum-api.
            </p>
          )}
          <p className="text-xs text-on-surface-variant">
            Email ke akun demo bisa dibuka di{" "}
            <a className="text-primary font-bold hover:underline" href="https://yopmail.com/?kuantum-candidate-demo" target="_blank" rel="noreferrer">
              yopmail.com
            </a>
            .
          </p>
        </section>
      </div>
      {flashNode}
    </Layout>
  );
};

export default Settings;
