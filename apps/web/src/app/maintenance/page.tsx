'use client';

import { useEffect, useState } from 'react';

// Same instant as MAINTENANCE_UNTIL in middleware.ts — midnight tonight, Oman time.
const BACK_AT = Date.parse('2026-06-16T00:00:00+04:00');
// Start of the maintenance window (today, Oman time) — used to fill the bar.
const STARTED_AT = Date.parse('2026-06-15T00:00:00+04:00');

const QUOTES = [
  'Every breakdown is a setup for a comeback.',
  'A well-tuned engine, like a well-run shop, runs quietly and never quits.',
  'Patience is also a form of action.',
  'The road to reliability is paved with good maintenance.',
  'Slow is smooth, and smooth is fast.',
  'Great things take a little time — and a quick restart.',
  'Quality is not an act, it is a habit.',
  'We are tightening the last bolt. Almost there.',
];

function progressPct(now: number) {
  const pct = ((now - STARTED_AT) / (BACK_AT - STARTED_AT)) * 100;
  return Math.min(100, Math.max(0, pct));
}

export default function Maintenance() {
  const [quote, setQuote] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const q = setInterval(() => setQuote((i) => (i + 1) % QUOTES.length), 5000);
    const t = setInterval(() => setRemaining(BACK_AT - Date.now()), 1000);
    setRemaining(BACK_AT - Date.now());
    return () => {
      clearInterval(q);
      clearInterval(t);
    };
  }, []);

  // Once the window passes, send the user back into the app.
  useEffect(() => {
    if (remaining !== null && remaining <= 0) {
      const r = setTimeout(() => window.location.reload(), 1500);
      return () => clearTimeout(r);
    }
  }, [remaining]);

  return (
    <main className="wrap">
      <div className="card">
        <div className="brand">KAS ERP</div>

        <h1 className="title">Server Restarting</h1>
        <p className="subtitle">الخادم قيد إعادة التشغيل</p>

        <div className="divider">
          <span className="bar" />
        </div>

        <p className="msg">
          We&rsquo;re performing a quick restart and will be back shortly.
          <br />
          <span className="muted">سنعود قريباً — شكراً لصبركم</span>
        </p>

        <div className="quote" key={quote}>
          “{QUOTES[quote]}”
        </div>

        <div className="countdown">
          {remaining !== null && remaining > 0 ? (
            <>
              <div className="progress">
                <span className="fill" style={{ width: `${progressPct(BACK_AT - remaining)}%` }} />
              </div>
              <span className="muted">Back online tonight at 12:00 AM</span>
            </>
          ) : (
            <span className="muted">Coming back online…</span>
          )}
        </div>
      </div>

      <style>{`
        .wrap {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          background: radial-gradient(1200px 600px at 50% -10%, #1f2937 0%, #0b0f17 60%, #060912 100%);
          color: #e5e7eb;
          font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        }
        .card {
          width: 100%;
          max-width: 460px;
          text-align: center;
          background: rgba(17, 24, 39, 0.6);
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 20px;
          padding: 40px 28px;
          box-shadow: 0 24px 60px rgba(0,0,0,0.45);
          backdrop-filter: blur(6px);
        }
        .brand {
          text-align: center;
          margin-bottom: 22px;
          font-size: 52px;
          font-weight: 900;
          letter-spacing: 2px;
          line-height: 1;
          color: #fff;
          text-shadow: 0 6px 22px rgba(220,38,38,0.45);
          animation: pulse 2.4s ease-in-out infinite;
        }
        .title {
          margin: 0;
          font-size: 26px;
          font-weight: 700;
          letter-spacing: 0.2px;
          color: #fff;
        }
        .subtitle {
          margin: 6px 0 0;
          font-size: 16px;
          color: #9ca3af;
        }
        .divider {
          position: relative;
          height: 4px;
          margin: 26px auto;
          width: 100%;
          background: rgba(255,255,255,0.08);
          border-radius: 999px;
          overflow: hidden;
        }
        .bar {
          position: absolute;
          top: 0;
          left: 0;
          height: 100%;
          width: 40%;
          border-radius: 999px;
          background: linear-gradient(90deg, transparent, #dc2626, #f87171, transparent);
          animation: slide 1.4s ease-in-out infinite;
        }
        .msg {
          margin: 0 0 22px;
          font-size: 15px;
          line-height: 1.7;
          color: #cbd5e1;
        }
        .muted { color: #94a3b8; font-size: 13px; }
        .quote {
          min-height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-style: italic;
          font-size: 15px;
          color: #e2e8f0;
          padding: 0 6px;
          animation: fade 0.6s ease;
        }
        .countdown {
          margin-top: 22px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          align-items: center;
        }
        .progress {
          width: 100%;
          height: 10px;
          background: rgba(255,255,255,0.08);
          border-radius: 999px;
          overflow: hidden;
        }
        .fill {
          display: block;
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #dc2626, #f87171);
          box-shadow: 0 0 12px rgba(220,38,38,0.5);
          transition: width 1s linear;
        }
        @keyframes slide {
          0%   { left: -40%; }
          100% { left: 100%; }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%      { transform: scale(1.05); opacity: 0.85; }
        }
        @keyframes fade {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}
