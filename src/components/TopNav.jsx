import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getApiBaseUrl } from '../lib/apiBase.js';
import { getSeekerProfile, logoutSeeker } from '../lib/seekerApi.js';
import { fetchRecruiterProfile } from '../lib/hrApi.js';
import { logoutRecruiter } from '../lib/recruiterApi.js';
import NotificationsMenu from './NotificationsMenu.jsx';

function initialsFromName(name, email) {
  const n = String(name || '').trim();
  if (n) {
    const parts = n.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return n.slice(0, 2).toUpperCase();
  }
  const e = String(email || '').trim();
  if (e) return e.slice(0, 2).toUpperCase();
  return '?';
}

function roleLabel(role) {
  if (role === 'recruiter') return 'Recruiter';
  if (role === 'applicant') return 'Applicant';
  return role ? String(role) : 'User';
}

const TopNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isSeeker = location.pathname.startsWith('/seeker');
  const [profile, setProfile] = React.useState(null);
  const [loggingOut, setLoggingOut] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const row = isSeeker ? await getSeekerProfile() : await fetchRecruiterProfile();
        if (!cancelled) setProfile(row);
      } catch {
        if (!cancelled) setProfile(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isSeeker]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      if (isSeeker) {
        await logoutSeeker();
      } else {
        await logoutRecruiter(getApiBaseUrl());
      }
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  const name = profile?.name || profile?.email || 'Account';
  const sub = roleLabel(profile?.role);
  const initials = initialsFromName(profile?.name, profile?.email);

  return (
    <header className="w-full sticky top-0 z-40 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur-md flex items-center justify-between px-8 h-16 border-b border-outline-variant/10">
      <div className="flex items-center gap-4">
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
          <input
            type="search"
            className="bg-surface-container-low border-none rounded-full pl-10 pr-4 py-1.5 text-sm w-80 focus:ring-2 focus:ring-primary/20 transition-all font-medium"
            placeholder={isSeeker ? 'Cari lowongan...' : 'Cari kandidat atau lowongan...'}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              const q = e.currentTarget.value.trim();
              const base = isSeeker ? '/seeker/marketplace' : '/candidates';
              navigate(q ? `${base}?q=${encodeURIComponent(q)}` : base);
            }}
          />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <NotificationsMenu mode={isSeeker ? 'seeker' : 'recruiter'} />
        <button
          type="button"
          aria-label="Pengaturan"
          title="Pengaturan"
          onClick={() => navigate(isSeeker ? '/seeker/profile' : '/settings')}
          className="p-2 text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 rounded-full transition-colors"
        >
          <span className="material-symbols-outlined">settings</span>
        </button>
        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          className="text-xs font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 hover:text-primary px-3 py-2 rounded-xl border border-outline-variant/20 hover:border-primary/30 transition-colors disabled:opacity-50"
        >
          {loggingOut ? '…' : 'Log out'}
        </button>
        <div className="flex items-center gap-3 pl-4 border-l border-outline-variant/10">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-on-surface leading-none">{name}</p>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mt-1">{sub}</p>
          </div>
          <div
            className="w-8 h-8 rounded-full bg-primary/15 text-primary text-[10px] font-black flex items-center justify-center ring-2 ring-primary/10"
            aria-hidden
          >
            {initials}
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopNav;
