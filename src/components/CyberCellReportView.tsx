import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileWarning,
  Mail,
  PhoneCall,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { PredictionResult } from '../types/detector';
import { formatDateDDMMYYYY, toIsoDateString } from '../utils/dateFormat';

interface CyberCellReportViewProps {
  lastResult: PredictionResult | null;
  defaultIncidentDate?: string;
}

const STATE_CYBER_CELL_EMAILS: Record<string, string> = {
  'West Bengal': 'ncrp-ccw@policewb.gov.in',
  Delhi: 'ncrp.delhi@delhipolice.gov.in',
  Maharashtra: 'ig.cbr-mah@gov.in',
  Karnataka: 'spctrcid@ksp.gov.in',
  'Tamil Nadu': 'sp1-ccdtnpolice@gov.in',
  'Uttar Pradesh': 'adg-cybercrime.lu@up.gov.in',
  Gujarat: 'cc-cid@gujarat.gov.in',
  Telangana: 'director-tscsb@tspolice.gov.in',
};

const REPORTING_STEPS = [
  {
    step: '01',
    title: 'Preserve Digital Evidence First',
    detail:
      'Capture uncropped screenshots showing the fake headline, publisher/account handle, date/time, and exact URL. Do not delete forwarded WhatsApp/social media messages—keep the original link or export your ML forensic report below.',
  },
  {
    step: '02',
    title: 'Call 1930 Immediately for Urgent Harm or Scam',
    detail:
      'Dial National Cyber Crime Helpline 1930 (24×7 toll-free in India) if the fake news involves financial fraud, phishing links, banking impersonation, or urgent public safety risk. Dial 112 for immediate physical emergency.',
  },
  {
    step: '03',
    title: 'Open Official National Cyber Crime Portal',
    detail:
      'Visit cybercrime.gov.in (Ministry of Home Affairs, Govt. of India) → click "Report Other Cyber Crime" → register/login with mobile OTP → choose State/UT and nearest Police Station.',
  },
  {
    step: '04',
    title: 'Select Misinformation Category & Attach Dossier',
    detail:
      'Choose the appropriate sub-category (Fake News / Social Media Impersonation / Cyber Bullying / Phishing). Paste the structured Complaint Draft generated on this page and upload screenshots + URLs.',
  },
  {
    step: '05',
    title: 'Track Acknowledgement Number & Fact-Check',
    detail:
      'Save the Complaint Acknowledgement Number for tracking with your State Cyber Cell. For fabricated Government of India schemes/orders, also submit the claim to PIB Fact Check (factcheck.pib.gov.in).',
  },
];

export const CyberCellReportView: React.FC<CyberCellReportViewProps> = ({
  lastResult,
  defaultIncidentDate,
}) => {
  const [claimHeadline, setClaimHeadline] = useState(lastResult?.headline ?? '');
  const [suspectUrl, setSuspectUrl] = useState(lastResult?.sourceUrl ?? '');
  const [platform, setPlatform] = useState('WhatsApp / Social Media Forward');
  const [category, setCategory] = useState('Fake News / Public Misinformation');
  const [incidentDate, setIncidentDate] = useState(
    toIsoDateString(lastResult?.incidentDate) || toIsoDateString(defaultIncidentDate)
  );
  const [stateUt, setStateUt] = useState('West Bengal');
  const [reporterNotes, setReporterNotes] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedHelpline, setCopiedHelpline] = useState(false);

  useEffect(() => {
    if (lastResult) {
      setClaimHeadline(lastResult.headline);
      setSuspectUrl(lastResult.sourceUrl ?? '');
      if (lastResult.incidentDate) {
        setIncidentDate(toIsoDateString(lastResult.incidentDate));
      }
    }
  }, [lastResult]);

  const handleCopyHelpline = async () => {
    await navigator.clipboard.writeText('1930');
    setCopiedHelpline(true);
    setTimeout(() => setCopiedHelpline(false), 1800);
  };

  const receiverEmail = STATE_CYBER_CELL_EMAILS[stateUt];
  const emailSubject = `Cyber Crime Complaint: ${category} (${stateUt})`;

  const verificationLines = lastResult
    ? [
        `ML Model Verification: ${lastResult.modelName} | Verdict: ${lastResult.verdict} (${lastResult.fakeProbability}% Fake Probability, ${lastResult.realProbability}% Real Probability)`,
        `Forensic Summary: ${lastResult.summary}`,
        ...(lastResult.keySignals.length > 0
          ? [
              `Detected Signals: ${lastResult.keySignals.map((s) => `${s.label} [${s.impact}]`).join('; ')}`,
            ]
          : []),
      ]
    : ['ML Model Verification: Manual submission (no active scan loaded)'];

  const notesLines = reporterNotes.trim()
    ? ['', 'Additional Details / Impact:', reporterNotes.trim()]
    : [];

  const emailBody = [
    'Respected Sir/Madam,',
    '',
    'I am writing to formally report a case of suspected fake news and public misinformation currently circulating online, which may cause public panic, reputational harm, or fraud.',
    '',
    'Incident Details:',
    `Incident Date: ${formatDateDDMMYYYY(incidentDate) || '[Not specified]'}`,
    `State / UT Jurisdiction: ${stateUt}`,
    `Category: ${category}`,
    `Platform / Channel: ${platform}`,
    `Headline / Claim: ${claimHeadline.trim() || '[Not specified]'}`,
    `Suspect URL / Source: ${suspectUrl.trim() || '[Forwarded message / No direct URL]'}`,
    '',
    'Verification Summary:',
    ...verificationLines,
    ...notesLines,
    '',
    'I have preserved the available details and request the Cyber Cell to kindly look into this matter and take appropriate action. I am available to share any additional screenshots or information if required.',
    '',
    'Submitted via National Cyber Crime Reporting Portal (https://cybercrime.gov.in) / Helpline 1930 reference.',
    '',
    'Sincerely,',
    '[Your Name]',
    '[Your Contact Number]',
    '[Your Email Address]',
  ].join('\n');

  const dossierText = `Subject: ${emailSubject}\n\n${emailBody}`;
  const gmailComposeHref = `https://mail.google.com/mail/?view=cm&fs=1${
    receiverEmail ? `&to=${encodeURIComponent(receiverEmail)}` : ''
  }&su=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

  const handleCopyDossier = async () => {
    await navigator.clipboard.writeText(dossierText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadDossier = () => {
    const blob = new Blob([dossierText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = incidentDate
      ? `cyber-cell-evidence-${incidentDate}.txt`
      : 'cyber-cell-evidence.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Direct Call & Official Portal Banner */}
      <section
        className="rounded-2xl border p-6 shadow-xs"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider"
              style={{
                backgroundColor: 'var(--fake-bg)',
                borderColor: 'var(--fake-border)',
                color: 'var(--fake-text)',
              }}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              National Cyber Cell · Fake News Reporting Desk
            </div>
            <h1 className="font-serif-editorial text-2xl font-bold tracking-tight sm:text-3xl">
              Report Misinformation &amp; Cyber Fraud to India&apos;s Cyber Cell
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Follow the official step-by-step reporting workflow below, prepare a structured evidence dossier from your AI detection scan, or place a direct call to the National Cyber Crime Helpline.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
            <div className="flex gap-2">
              <a
                href="tel:1930"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-sm transition-opacity hover:opacity-95"
                style={{
                  backgroundColor: 'var(--fake-bar)',
                  color: '#ffffff',
                }}
              >
                <PhoneCall className="h-4 w-4" />
                <span>Direct Call: National Cyber Cell (1930)</span>
              </a>

              <button
                type="button"
                onClick={handleCopyHelpline}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3.5 py-3 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--fake-border)',
                  color: 'var(--fake-text)',
                }}
                title="Copy 1930 helpline number"
              >
                {copiedHelpline ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                <span>{copiedHelpline ? 'Copied' : '1930'}</span>
              </button>
            </div>

            <div className="flex gap-2">
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--accent-ink)',
                  borderColor: 'var(--accent-ink)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <span>cybercrime.gov.in</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <a
                href="tel:112"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Emergency 112</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Step-by-step Cyber Cell Process & Official Channels */}
        <section className="space-y-4 lg:col-span-6">
          <div
            className="rounded-2xl border p-6 shadow-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <h2 className="font-serif-editorial mb-1 text-xl font-semibold">
              Step-by-Step Cyber Cell Reporting Process
            </h2>
            <p className="mb-4 text-xs" style={{ color: 'var(--text-muted)' }}>
              Official filing procedure for fake news, impersonation, and digital rumor complaints in India
            </p>

            <ol className="space-y-3">
              {REPORTING_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex gap-3 rounded-xl border p-3.5"
                  style={{
                    backgroundColor: 'var(--bg-inset)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <span
                    className="font-mono-tech flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--accent-ink)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    {item.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold">{item.title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Official Escalation Channels & Legal Context */}
          <div
            className="rounded-2xl border p-5 shadow-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="mb-3 flex items-center gap-2">
              <Scale className="h-4 w-4" style={{ color: 'var(--accent-ink)' }} />
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Official Portals &amp; Legal Context (Informational)
              </h3>
            </div>

            <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <a
                href="https://factcheck.pib.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border p-3 text-xs font-semibold hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <div>
                  <div>PIB Fact Check</div>
                  <div className="text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>
                    Govt. scheme &amp; policy fake news
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>

              <a
                href="https://www.cert-in.org.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border p-3 text-xs font-semibold hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <div>
                  <div>CERT-In</div>
                  <div className="text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>
                    Phishing &amp; malicious fake links
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>

              <a
                href="https://sancharsaathi.gov.in/sfc/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border p-3 text-xs font-semibold hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <div>
                  <div>Chakshu (DoT)</div>
                  <div className="text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>
                    Suspected SMS/WhatsApp scam
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              In India, malicious fabrication or circulation of false news causing public fear, communal disharmony, or fraud can be reported to State Cyber Cells under relevant provisions of the <strong>Information Technology Act, 2000</strong> and <strong>Bharatiya Nyaya Sanhita (BNS), 2023</strong> (such as Sections 196 &amp; 353 for statements conducing to public mischief).
            </p>
          </div>
        </section>

        {/* Right: Interactive Evidence & Complaint Dossier Builder */}
        <section
          className="rounded-2xl border p-6 shadow-xs lg:col-span-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileWarning className="h-5 w-5" style={{ color: 'var(--fake-bar)' }} />
              <div>
                <h2 className="font-serif-editorial text-xl font-semibold">
                  Evidence &amp; Complaint Dossier Builder
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Auto-filled from your latest AI scan for quick submission on cybercrime.gov.in
                </p>
              </div>
            </div>

            {lastResult && (
              <span
                className="font-mono-tech inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
                style={{
                  backgroundColor:
                    lastResult.verdict === 'FAKE'
                      ? 'var(--fake-bg)'
                      : lastResult.verdict === 'REAL'
                        ? 'var(--real-bg)'
                        : 'var(--uncertain-bg)',
                  color:
                    lastResult.verdict === 'FAKE'
                      ? 'var(--fake-text)'
                      : lastResult.verdict === 'REAL'
                        ? 'var(--real-text)'
                        : 'var(--uncertain-text)',
                }}
              >
                {lastResult.verdict === 'REAL' ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <AlertOctagon className="h-3 w-3" />
                )}
                Scan Loaded: {lastResult.verdict} ({lastResult.confidence}%)
              </span>
            )}
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Suspected Fake News Headline / Claim
              </label>
              <textarea
                rows={2}
                value={claimHeadline}
                onChange={(e) => setClaimHeadline(e.target.value)}
                placeholder="Paste the misleading headline or viral message..."
                className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Suspect URL / Profile Link
                </label>
                <input
                  type="text"
                  value={suspectUrl}
                  onChange={(e) => setSuspectUrl(e.target.value)}
                  placeholder="https://... or Forwarded Post"
                  className="font-mono-tech w-full rounded-xl border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-inset)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Incident Date
                </label>
                <input
                  type="date"
                  lang="en-GB"
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(toIsoDateString(e.target.value))}
                  className="font-mono-tech w-full rounded-xl border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-inset)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  State / UT
                </label>
                <select
                  value={stateUt}
                  onChange={(e) => setStateUt(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-inset)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option>West Bengal</option>
                  <option>Delhi</option>
                  <option>Maharashtra</option>
                  <option>Karnataka</option>
                  <option>Tamil Nadu</option>
                  <option>Uttar Pradesh</option>
                  <option>Gujarat</option>
                  <option>Telangana</option>
                  <option>Other State / UT</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Platform
                </label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-inset)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option>WhatsApp / Social Media Forward</option>
                  <option>Facebook / Instagram</option>
                  <option>X (Twitter)</option>
                  <option>YouTube / Video Reel</option>
                  <option>Website / News Blog</option>
                  <option>SMS / Phishing Link</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--bg-inset)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option>Fake News / Public Misinformation</option>
                  <option>Financial / Phishing Scam</option>
                  <option>Social Media Impersonation</option>
                  <option>Deepfake / Manipulated Media</option>
                  <option>Communal / Public Panic Rumor</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Additional Details / Impact Notes
              </label>
              <textarea
                rows={2}
                value={reporterNotes}
                onChange={(e) => setReporterNotes(e.target.value)}
                placeholder="Describe where you saw it, account handle, or whether anyone suffered financial/reputational harm..."
                className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <div className="mb-2 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Generated Cyber Cell Complaint Text
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Receiver Email (Cyber Cell):
                    </span>{' '}
                    {receiverEmail ? (
                      <span className="font-mono-tech" style={{ color: 'var(--text-primary)' }}>
                        {receiverEmail}
                      </span>
                    ) : (
                      <span>
                        Not mapped — check State/UT contacts at{' '}
                        <a
                          href="https://cybercrime.gov.in"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline"
                          style={{ color: 'var(--accent-ink)' }}
                        >
                          https://cybercrime.gov.in
                        </a>
                      </span>
                    )}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={gmailComposeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={
                        receiverEmail
                          ? `Open pre-filled Gmail draft to ${receiverEmail}`
                          : 'Open pre-filled Gmail draft'
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-inset)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Open Email Draft</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyDossier}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-inset)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy Draft'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadDossier}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-inset)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download .txt</span>
                    </button>
                  </div>
                </div>
              </div>

              <pre
                className="font-mono-tech max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border p-3 text-[11px] leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {dossierText}
              </pre>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
