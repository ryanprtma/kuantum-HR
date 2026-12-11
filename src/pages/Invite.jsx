import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { fetchPublicJobs } from '../lib/publicJobsApi.js';
import {
  createInterviewSession,
  fetchCandidates,
  inviteCandidateToJob,
  parseCandidateCsv,
  sendInvitationEmail,
} from '../lib/hrApi.js';
import useFlash from '../components/useFlash.jsx';
import { inviteEmailMessage } from '../lib/inviteMessages.js';

/** Tambahkan kandidat ke lowongan; bila diminta, langsung buat sesi (kuantum-api mengirim email undangan). */
async function inviteOne({ name, email, jobId, withSession }) {
  const app = await inviteCandidateToJob({ name, email, jobId });
  if (!withSession) return { app, email: null };
  if (app?.sessionId) {
    return { app, email: await sendInvitationEmail(app.sessionId, { reminder: false }) };
  }
  const session = await createInterviewSession(app.applicationId);
  return { app, email: session?.invitationEmail ?? null };
}

const Invite = () => {
  const [candidateName, setCandidateName] = React.useState('');
  const [candidateEmail, setCandidateEmail] = React.useState('');
  const [jobId, setJobId] = React.useState('');
  const [jobs, setJobs] = React.useState([]);
  const [candidates, setCandidates] = React.useState([]);
  const [error, setError] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [withSession, setWithSession] = React.useState(true);
  const [queueFilter, setQueueFilter] = React.useState('');
  const [busyId, setBusyId] = React.useState('');
  const [bulkStatus, setBulkStatus] = React.useState('');
  const fileRef = React.useRef(null);
  const [flashNode, flash] = useFlash();

  const visibleQueue = React.useMemo(() => {
    const q = queueFilter.trim().toLowerCase();
    return q
      ? candidates.filter((c) => [c.name, c.email, c.job].some((v) => String(v || '').toLowerCase().includes(q)))
      : candidates;
  }, [candidates, queueFilter]);

  const pending = candidates.filter((c) => c.status === 'Invited' || c.status === 'In Progress');

  const redispatch = async (c) => {
    setBusyId(String(c.id));
    try {
      const m = inviteEmailMessage(await sendInvitationEmail(c.id, { reminder: true }));
      flash(m.text, m.tone);
    } catch (e) {
      flash(e instanceof Error ? e.message : 'Gagal mengirim email', 'error');
    } finally {
      setBusyId('');
    }
  };

  const remindAll = async () => {
    if (pending.length === 0) {
      flash('Tidak ada kandidat yang menunggu interview.');
      return;
    }
    setBusyId('all');
    let sent = 0;
    let failed = 0;
    for (const c of pending) {
      try {
        const r = await sendInvitationEmail(c.id, { reminder: true });
        if (r?.sent) sent += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    }
    setBusyId('');
    flash(`Pengingat terkirim: ${sent}, gagal: ${failed}.`, failed ? 'error' : 'ok');
  };

  const onCsv = async (file) => {
    if (!file) return;
    const rows = parseCandidateCsv(await file.text());
    if (rows.length === 0) {
      flash('CSV kosong. Format per baris: nama,email', 'error');
      return;
    }
    if (!jobId) {
      flash('Pilih lowongan tujuan dulu.', 'error');
      return;
    }
    let ok = 0;
    let mailed = 0;
    const errors = [];
    for (let i = 0; i < rows.length; i += 1) {
      setBulkStatus(`Mengimpor ${i + 1}/${rows.length}…`);
      try {
        const r = await inviteOne({ ...rows[i], jobId, withSession });
        ok += 1;
        if (r.email?.sent) mailed += 1;
      } catch (e) {
        errors.push(`${rows[i].email}: ${e instanceof Error ? e.message : 'gagal'}`);
      }
    }
    setBulkStatus('');
    if (fileRef.current) fileRef.current.value = '';
    await reload();
    flash(
      `Impor selesai: ${ok}/${rows.length} kandidat${withSession ? `, ${mailed} email terkirim` : ''}.${errors.length ? ` Gagal: ${errors[0]}` : ''}`,
      errors.length ? 'error' : 'ok',
    );
  };

  const reload = React.useCallback(async () => {
    const rows = await fetchCandidates();
    setCandidates(rows);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const j = await fetchPublicJobs();
        if (cancelled) return;
        setJobs(j);
        setJobId(j[0]?.id || '');
        await reload();
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load page');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
        {/* Page Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-2">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">Curation Engine</span>
              <div className="h-px w-12 bg-primary/20"></div>
            </div>
            <h1 className="text-4xl font-black tracking-tight text-on-surface leading-none">Invite Candidates</h1>
            <p className="text-on-surface-variant mt-2 font-medium opacity-70">Scale your recruitment process with automated assessments.</p>
          </div>
          <div className="flex items-center gap-4">
             <Link to="/candidates" className="px-8 py-4 bg-surface-container-low text-on-surface font-black rounded-2xl hover:bg-surface-dim transition-all text-sm uppercase tracking-widest active:scale-95">
              Back to Hub
            </Link>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => void onCsv(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={Boolean(bulkStatus)}
              title="CSV dengan kolom: nama,email"
              onClick={() => fileRef.current?.click()}
              className="px-8 py-4 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all text-sm uppercase tracking-widest flex items-center gap-2 disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-lg">upload_file</span>
              {bulkStatus || 'Bulk CSV Import'}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-12 gap-10">
          {/* Input Panel - Sophisticated Sidebar Style */}
          <div className="col-span-12 lg:col-span-4 bg-surface-container-lowest p-10 rounded-[2.8rem] border border-outline-variant/10 shadow-sm flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[100px] -z-10 translate-x-1/2 -translate-y-1/2 animate-pulse"></div>
            
            <div>
              <div className="w-14 h-14 rounded-2xl bg-primary/10 mb-8 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>person_add</span>
              </div>
              <h3 className="text-2xl font-black text-on-surface tracking-tight mb-2">New Invitation</h3>
              <p className="text-sm text-on-surface-variant font-medium opacity-70 mb-10 leading-relaxed">
                Mendaftarkan kandidat ke lowongan (lamaran). Setelah itu, buka detail lowongan untuk membuat sesi wawancara AI dan kode akses.
              </p>
              
              <div className="space-y-6 font-sans">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant px-1">Candidate Name</label>
                  <input className="w-full bg-surface-container-low border-none rounded-2xl px-6 py-4 focus:ring-4 focus:ring-primary/10 text-on-surface transition-all font-bold placeholder:text-on-surface-variant/40" placeholder="e.g. Marcus Aurelius" type="text" value={candidateName} onChange={(e) => setCandidateName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant px-1">Email Address</label>
                  <input className="w-full bg-surface-container-low border-none rounded-2xl px-6 py-4 focus:ring-4 focus:ring-primary/10 text-on-surface transition-all font-bold placeholder:text-on-surface-variant/40" placeholder="marcus@talent-ai.com" type="email" value={candidateEmail} onChange={(e) => setCandidateEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant px-1">Target Requisition</label>
                  <select className="w-full bg-surface-container-low border-none rounded-2xl px-6 py-4 focus:ring-4 focus:ring-primary/10 text-on-surface transition-all font-bold cursor-pointer appearance-none" value={jobId} onChange={(e) => setJobId(e.target.value)}>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <label className="mt-8 flex items-start gap-3 text-sm font-bold text-on-surface-variant cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 rounded"
                checked={withSession}
                onChange={(e) => setWithSession(e.target.checked)}
              />
              Langsung buat sesi interview AI dan kirim email undangan
            </label>
            <button
              type="button"
              onClick={async () => {
                try {
                  setError('');
                  if (!candidateEmail.trim()) {
                    setError('Email kandidat wajib diisi.');
                    return;
                  }
                  setSubmitting(true);
                  const r = await inviteOne({
                    name: candidateName.trim(),
                    email: candidateEmail.trim().toLowerCase(),
                    jobId,
                    withSession,
                  });
                  if (withSession) {
                    const m = inviteEmailMessage(r.email);
                    flash(m.text, m.tone);
                  } else {
                    flash('Kandidat ditambahkan ke lamaran.');
                  }
                  setCandidateName('');
                  setCandidateEmail('');
                  await reload();
                } catch (e) {
                  setError(e instanceof Error ? e.message : 'Failed to invite candidate');
                } finally {
                  setSubmitting(false);
                }
              }}
              disabled={submitting}
              className="mt-12 w-full signature-gradient text-white py-5 rounded-[1.8rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-primary/30 hover:scale-[1.02] transition-all active:scale-95"
            >
              {submitting ? 'Menyimpan...' : withSession ? 'Undang & kirim email' : 'Tambah ke lamaran'}
            </button>
            {jobId ? (
              <Link
                to={`/jobs/${jobId}`}
                className="mt-6 block text-center text-xs font-black text-primary uppercase tracking-widest hover:underline"
              >
                Kelola pelamar &amp; buat sesi wawancara →
              </Link>
            ) : null}
          </div>

          {/* Table Area - Invite Queue */}
          <div className="col-span-12 lg:col-span-8 bg-surface-container-low rounded-[2.8rem] overflow-hidden border border-outline-variant/10 shadow-sm">
            <div className="p-8 flex items-center justify-between border-b border-outline-variant/5 bg-surface-container-low/50 backdrop-blur-md">
              <div>
                <h3 className="text-[12px] font-black text-on-surface-variant uppercase tracking-widest">Active Invite Queue</h3>
              </div>
              <div className="flex items-center gap-4 bg-white/40 backdrop-blur-md px-6 py-2 rounded-full border border-outline-variant/10 shadow-inner">
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant opacity-60">search</span>
                <input className="bg-transparent border-none focus:ring-0 text-xs font-bold w-48 placeholder:text-on-surface-variant/30" placeholder="Filter queue..." type="search" value={queueFilter} onChange={(e) => setQueueFilter(e.target.value)} />
              </div>
            </div>
            
            <div className="overflow-x-auto font-sans">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="text-left bg-surface-container-low/20">
                    <th className="px-10 py-5 text-[10px] font-black uppercase tracking-widest text-outline">Candidate Identifier</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-outline">Activity Status</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-outline">Timeframe</th>
                    <th className="px-10 py-5 text-[10px] font-black uppercase tracking-widest text-outline text-right">Sequence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/5">
                  {visibleQueue.map((c, i) => (
                    <tr key={i} className="hover:bg-white/40 transition-colors group">
                      <td className="px-10 py-6">
                        <div className="flex items-center gap-5">
                          <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm shadow-sm group-hover:scale-105 transition-transform bg-primary/10 text-primary">{String(c.name || '?').slice(0, 2).toUpperCase()}</div>
                          <div>
                            <div className="font-black text-on-surface text-base tracking-tight">{c.name}</div>
                            <div className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest opacity-40">{c.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <span className={`inline-flex items-center px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                          c.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' :
                          c.status === 'In Progress' ? 'bg-tertiary-fixed text-tertiary shadow-lg shadow-tertiary/10' :
                          'bg-primary-fixed text-primary'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-2 ${
                            c.status === 'Completed' ? 'bg-emerald-500' :
                            c.status === 'In Progress' ? 'bg-tertiary' :
                            'bg-primary'
                          } animate-pulse`}></span>
                          {c.status}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-on-surface-variant text-[11px] font-black uppercase tracking-widest opacity-40">
                        {c.date || ''}
                      </td>
                      <td className="px-10 py-6 text-right">
                        <button
                          type="button"
                          disabled={c.status === 'Completed' || busyId === String(c.id) || busyId === 'all'}
                          title={c.status === 'Completed' ? 'Interview sudah selesai' : 'Kirim ulang email undangan'}
                          onClick={() => void redispatch(c)}
                          className="text-primary font-black text-[10px] uppercase tracking-widest hover:underline flex items-center justify-end gap-1 ml-auto group-hover:gap-2 transition-all disabled:opacity-30 disabled:no-underline"
                        >
                          <span className="material-symbols-outlined text-[16px]">refresh</span>
                          {busyId === String(c.id) ? 'Mengirim…' : 'Re-dispatch'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-10 text-center">
              <p className="text-[10px] font-black text-on-surface-variant opacity-40 uppercase tracking-[0.3em]">
                Viewing {visibleQueue.length} of {candidates.length} dispatches
              </p>
            </div>
          </div>
        </div>
        
        {error && <p className="text-sm font-bold text-error">{error}</p>}
        {flashNode}

        {/* Support Card */}
        <div className="bg-surface-container-low p-10 rounded-[2.8rem] border border-outline-variant/10 shadow-sm flex items-center justify-between group">
           <div className="flex items-center gap-8">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-primary shadow-sm group-hover:rotate-12 transition-transform">
                <span className="material-symbols-outlined text-3xl">mail</span>
              </div>
              <div>
                <h4 className="text-xl font-black text-on-surface tracking-tight leading-none mb-2">Follow-up Reminders</h4>
                <p className="text-sm text-on-surface-variant font-medium opacity-60">
                  Kirim email pengingat ke {pending.length} kandidat yang belum menyelesaikan interview.
                </p>
              </div>
           </div>
           <button
             type="button"
             disabled={busyId === 'all'}
             onClick={() => void remindAll()}
             className="px-6 py-3 bg-white rounded-2xl text-[10px] font-black uppercase tracking-widest text-on-surface-variant hover:text-primary transition-colors border border-outline-variant/10 shadow-sm disabled:opacity-50"
           >
             {busyId === 'all' ? 'Mengirim…' : 'Send Reminders Now'}
           </button>
        </div>
      </div>
    </Layout>
  );
};

export default Invite;
