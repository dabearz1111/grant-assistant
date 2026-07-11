'use client';

import { useEffect, useState } from 'react';
import {
  EMPTY_ORG_PROFILE,
  ORG_PROFILE_STORAGE_KEY,
  deserializeOrgProfile,
  serializeOrgProfile,
  type GrantResponse,
  type OrgProfile,
} from '@/lib/schema';

const GUARDRAIL_NOTE =
  "This is an AI-generated first draft. Verify every eligibility claim and requirement against the funder's official RFP before submitting.";

export default function Home() {
  const [profile, setProfile] = useState<OrgProfile>(EMPTY_ORG_PROFILE);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [rfpText, setRfpText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  const [result, setResult] = useState<GrantResponse | null>(null);

  // Load the saved org profile from localStorage on first render.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ORG_PROFILE_STORAGE_KEY);
      if (raw) setProfile(deserializeOrgProfile(raw));
    } catch {
      /* ignore storage errors */
    }
  }, []);

  function updateField(field: keyof OrgProfile, value: string) {
    setProfile((p) => ({ ...p, [field]: value }));
  }

  function saveProfile() {
    try {
      window.localStorage.setItem(ORG_PROFILE_STORAGE_KEY, serializeOrgProfile(profile));
      setSavedAt(new Date().toLocaleTimeString());
    } catch {
      setError('Could not save profile to browser storage.');
    }
  }

  function clearProfile() {
    try {
      window.localStorage.removeItem(ORG_PROFILE_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setProfile(EMPTY_ORG_PROFILE);
    setSavedAt(null);
  }

  async function generate() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, rfpText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? 'Something went wrong.');
        return;
      }
      setDemo(Boolean(data.demo));
      setResult(data.result as GrantResponse);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500';

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Grant Assistant
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          For small nonprofits. Save your organization&apos;s profile once, paste a grant
          RFP, and get a tailored first-draft narrative, eligibility-mismatch flags, and a
          required-attachments checklist.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Left column: inputs */}
        <section className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Organization profile</h2>
              {savedAt && (
                <span className="text-xs text-emerald-600">Saved {savedAt}</span>
              )}
            </div>
            <p className="mb-4 text-xs text-slate-500">
              Saved in your browser (localStorage) and reused across drafts. Nothing here is
              stored on a server.
            </p>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Organization name</label>
                <input
                  className={inputClass}
                  value={profile.orgName}
                  onChange={(e) => updateField('orgName', e.target.value)}
                  placeholder="Riverside Youth Collective"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Mission</label>
                <textarea
                  className={inputClass}
                  rows={3}
                  value={profile.mission}
                  onChange={(e) => updateField('mission', e.target.value)}
                  placeholder="What your organization does and who it serves."
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">Annual budget</label>
                  <input
                    className={inputClass}
                    value={profile.annualBudget}
                    onChange={(e) => updateField('annualBudget', e.target.value)}
                    placeholder="$220,000"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Location</label>
                  <input
                    className={inputClass}
                    value={profile.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    placeholder="Springfield, IL"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Focus areas</label>
                <input
                  className={inputClass}
                  value={profile.focusAreas}
                  onChange={(e) => updateField('focusAreas', e.target.value)}
                  placeholder="education, youth development, STEM"
                />
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={saveProfile}
                className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-700"
              >
                Save profile
              </button>
              <button
                onClick={clearProfile}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-2 text-lg font-semibold">Grant RFP</h2>
            <p className="mb-3 text-xs text-slate-500">
              Paste the funder&apos;s request for proposals (or the relevant section).
            </p>
            <textarea
              className={inputClass}
              rows={10}
              value={rfpText}
              onChange={(e) => setRfpText(e.target.value)}
              placeholder="Paste the full RFP text here..."
            />
            <button
              onClick={generate}
              disabled={loading || !rfpText.trim()}
              className="mt-4 w-full rounded-md bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Generating first draft…' : 'Generate first draft'}
            </button>
          </div>
        </section>

        {/* Right column: output */}
        <section className="space-y-4">
          {/* Always-visible guardrail note */}
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <span className="font-semibold">First draft — verify before submitting. </span>
            {GUARDRAIL_NOTE}
          </div>

          {demo && result && (
            <div className="rounded-xl border border-slate-300 bg-slate-100 p-3 text-sm text-slate-700">
              <span className="font-semibold">Demo mode</span> — set{' '}
              <code className="rounded bg-slate-200 px-1">ANTHROPIC_API_KEY</code> for live
              results.
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
              {error}
            </div>
          )}

          {!result && !error && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              Your first-draft narrative, eligibility flags, and attachments checklist will
              appear here.
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-lg font-semibold">Draft narrative</h3>
                <div className="space-y-3 text-sm leading-relaxed text-slate-700">
                  {result.narrative.split('\n').filter(Boolean).map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-1 text-lg font-semibold">
                  Eligibility-mismatch flags
                </h3>
                <p className="mb-3 text-xs text-slate-500">
                  Places you may NOT fit this RFP. Confirm each against the funder&apos;s
                  official criteria.
                </p>
                {result.eligibilityFlags.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No specific mismatches flagged — still verify eligibility directly with
                    the funder.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {result.eligibilityFlags.map((flag, i) => (
                      <li
                        key={i}
                        className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm"
                      >
                        <p className="font-medium text-amber-900">⚠ {flag.concern}</p>
                        <p className="text-amber-800">{flag.reason}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-lg font-semibold">
                  Required-attachments checklist
                </h3>
                {result.requiredAttachments.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No attachments detected in the RFP text.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {result.requiredAttachments.map((att, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <span className="mt-0.5 text-brand-600">☐</span>
                        <span>
                          <span className="font-medium text-slate-800">{att.item}</span>
                          {att.note && (
                            <span className="text-slate-500"> — {att.note}</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      <footer className="mt-12 border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
        Grant Assistant — a portfolio project. Output is a first draft, not legal or
        eligibility advice.
      </footer>
    </main>
  );
}
