import { Check, Copy, KeyRound, Link2, Lock, ShieldCheck, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { GLOBAL_PASSCODE_HASH } from '../config/security';

const PW_KEY = 'express_consult_pw_hash_v1';
const SESSION_KEY = 'express_consult_unlocked_v1';

export async function sha256Hex(str: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getHashFromUrl(): string | null {
  try {
    const hash = window.location.hash || '';
    const match = hash.match(/lock=([a-f0-9]{64})/i);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

export function getActivePasswordHash(): string | null {
  const urlHash = getHashFromUrl();
  if (urlHash) {
    try {
      const existing = localStorage.getItem(PW_KEY);
      if (existing !== urlHash) {
        localStorage.setItem(PW_KEY, urlHash);
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
    return urlHash;
  }
  if (GLOBAL_PASSCODE_HASH && /^[a-f0-9]{64}$/i.test(GLOBAL_PASSCODE_HASH)) {
    return GLOBAL_PASSCODE_HASH.toLowerCase();
  }
  try {
    return localStorage.getItem(PW_KEY);
  } catch {
    return null;
  }
}

export function hasStoredPassword(): boolean {
  return Boolean(getActivePasswordHash());
}

export function isSessionUnlocked(): boolean {
  const activeHash = getActivePasswordHash();
  if (!activeHash) return true;
  try {
    return sessionStorage.getItem(SESSION_KEY) === activeHash;
  } catch {
    return false;
  }
}

interface LockScreenProps {
  onUnlock: () => void;
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!password) {
      setError('Please enter your passcode.');
      return;
    }
    const stored = getActivePasswordHash();
    const hash = await sha256Hex(password);
    if (stored && hash === stored) {
      sessionStorage.setItem(SESSION_KEY, stored);
      onUnlock();
    } else {
      setError('Incorrect passcode. Please try again.');
      setPassword('');
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-7 shadow-2xl"
      >
        <div className="w-11 h-11 rounded-lg bg-slate-900 text-white flex items-center justify-center mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Express Consult Ltd</h2>
        <p className="text-sm text-slate-500 mt-1 mb-5">
          Enter your workspace passcode to view, sign, and print reference letters.
        </p>

        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
          Passcode
        </label>
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter passcode"
          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
        />
        {error && <p className="text-xs font-medium text-red-600 mt-2">{error}</p>}

        <button
          type="submit"
          className="mt-4 w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Unlock Studio
        </button>
      </form>
    </div>
  );
}

interface LockSettingsModalProps {
  onClose: () => void;
  onLockNow: () => void;
}

export function LockSettingsModal({ onClose, onLockNow }: LockSettingsModalProps) {
  const [activeHash, setActiveHash] = useState<string | null>(() => getActivePasswordHash());
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (newPw.length < 4) {
      setError('Passcode must be at least 4 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setError('Passcodes do not match.');
      return;
    }
    const hash = await sha256Hex(newPw);
    localStorage.setItem(PW_KEY, hash);
    sessionStorage.setItem(SESSION_KEY, hash);
    // Update URL hash too so refreshing or copying the address keeps the same lock portable!
    window.history.replaceState(null, '', `#lock=${hash}`);
    setActiveHash(hash);
    setNewPw('');
    setConfirmPw('');
    setMessage('Passcode enabled and locked to URL.');
  };

  const handleDisable = () => {
    localStorage.removeItem(PW_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (window.location.hash.includes('lock=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setActiveHash(GLOBAL_PASSCODE_HASH || null);
    setMessage(
      GLOBAL_PASSCODE_HASH
        ? 'Browser override removed (global GitHub config passcode still active).'
        : 'Passcode lock removed.'
    );
  };

  const handleCopyProtectedLink = async () => {
    if (!activeHash) return;
    const url = `${window.location.origin}${window.location.pathname}#lock=${activeHash}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyConfigSnippet = async () => {
    if (!activeHash) return;
    const snippet = `export const GLOBAL_PASSCODE_HASH = '${activeHash}';`;
    await navigator.clipboard.writeText(snippet);
    setCopiedConfig(true);
    setTimeout(() => setCopiedConfig(false), 2000);
  };

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 shadow-xl">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Express Consult Ltd — Passcode
              </h3>
              <p className="text-xs text-slate-500">
                Protect workspace and share the locked link across any device
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {activeHash ? 'Change Passcode' : 'Create Passcode'}
            </label>
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="Minimum 4 characters"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Confirm Passcode
            </label>
            <input
              type="password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              placeholder="Re-enter passcode"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          {message && (
            <p className="text-xs font-medium text-emerald-700 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {message}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {activeHash ? 'Update Passcode' : 'Enable Lock'}
            </button>
            {activeHash && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem(SESSION_KEY);
                    onLockNow();
                  }}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Lock Now
                </button>
                <button
                  type="button"
                  onClick={handleDisable}
                  className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Remove
                </button>
              </>
            )}
          </div>
        </form>

        {activeHash && (
          <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
            <p className="text-[11px] font-semibold text-slate-600">
              Use the same passcode on any phone or computer:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyProtectedLink}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg text-[11.5px] font-bold text-slate-800 cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
                {copiedLink ? 'Copied Link!' : 'Copy Locked Link'}
              </button>
              <button
                type="button"
                onClick={handleCopyConfigSnippet}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg text-[11.5px] font-bold text-slate-800 cursor-pointer"
              >
                {copiedConfig ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedConfig ? 'Copied Config!' : 'Copy GitHub Hash'}
              </button>
            </div>
            <p className="text-[10.5px] text-slate-500 leading-snug">
              Open the copied link anywhere to enforce this exact passcode, or paste the GitHub
              hash into <code className="font-mono-num">src/config/security.ts</code> before
              pushing to GitHub.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
