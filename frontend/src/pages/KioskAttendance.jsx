import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Wifi,
  CreditCard,
  Check,
  Lock,
  AlertCircle,
  ChevronDown,
  ClipboardCheck,
} from 'lucide-react';
import { useNfcScanner } from '../hooks/useNfcScanner';
import skCover from '../assets/SKCOVER.jpg';
import './KioskAttendance.css';

const attendanceActivities = [
  'Regular Duty',
  'General Cleaning',
  'Event Preparation',
  'Event Facilitation',
  'Volunteer Work',
  'Administrative Tasks',
];

export default function KioskAttendance() {
  const [now, setNow] = useState(() => new Date());
  const [screenState, setScreenState] = useState('READY'); // 'READY' | 'CONFIRMED' | 'ERROR'
  const [result, setResult] = useState(null);
  const [selectedActivity, setSelectedActivity] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedClock = new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);

  const formattedDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Manila',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const handleScan = useCallback(
    async (cardUid) => {
      if (isSubmitting) return;
      setIsSubmitting(true);

      try {
        if (!selectedActivity) {
          setResult({
            activityRequired: true,
            message: 'Please select an activity before tapping your NFC card.',
          });
          setScreenState('ERROR');
          return;
        }

        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/attendance/tap`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cardUid,
            activity: selectedActivity,
            stationId: 'Station 01 · Potrero SK Office',
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          setResult({ message: data.message || 'Card not recognized? Ask the SK Secretary for help.' });
          setScreenState('ERROR');
        } else {
          setResult(data);
          setScreenState('CONFIRMED');
          if (data.action === 'TAP_OUT' || data.action === 'ALREADY_COMPLETED') {
            setSelectedActivity('');
          }
        }
      } catch {
        setResult({ message: 'Unable to reach attendance server.' });
        setScreenState('ERROR');
      } finally {
        setIsSubmitting(false);
        setTimeout(() => {
          setScreenState('READY');
        }, 4500);
      }
    },
    [isSubmitting, selectedActivity]
  );

  useNfcScanner({
    onScan: handleScan,
    enabled: screenState === 'READY' && !isSubmitting,
  });

  const isConfirmed = screenState === 'CONFIRMED';

  return (
    <div className="sk-kiosk min-h-screen flex flex-col bg-[#f4f6fa] text-slate-900">
      {/* Top Bar */}
      <header className="sk-kiosk-header bg-white border-b border-slate-200 px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            className="sk-kiosk-mark"
            src="/sk-logo.png"
            alt="SK Potrero logo"
          />
          <div>
            <div className="text-sm font-semibold text-slate-900 leading-tight">
              Sangguniang Kabataan ng Potrero
            </div>
            <div className="text-xs text-slate-500">Barangay Potrero, Malabon City</div>
          </div>
        </div>

        <Link
          to="/login"
          aria-label="Administrator login"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition"
        >
          <Lock className="w-3.5 h-3.5 text-slate-500" />
          <span className="sk-kiosk-admin-label">Administrator login</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="sk-kiosk-main flex-1 max-w-6xl w-full mx-auto px-8 py-7 flex flex-col justify-center">
        {/* Title & Live Clock Row */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div className="sk-kiosk-intro">
            <div className="sk-kiosk-kicker">
              <span aria-hidden="true" />
              Potrero · Official Attendance Station
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">NFC attendance</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Attendance for SK officials and Staffs.
            </p>
          </div>

          <div className="sk-kiosk-panel sk-kiosk-clock bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center gap-3 shadow-2xs">
            <Clock className="w-4 h-4 text-[#1d4ed8]" />
            <div>
              <div className="text-base font-bold text-slate-900 tabular-nums leading-tight">
                {formattedClock}
              </div>
              <div className="text-[11px] text-slate-500">{formattedDate} · PHT</div>
            </div>
          </div>
        </div>

        {/* Two-Column Kiosk Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left 8 Columns: Blue ready and confirmation cards */}
          <div className="lg:col-span-8">
            {screenState === 'READY' && (
              <div
                className="sk-kiosk-ready h-full min-h-[410px] rounded-2xl bg-[#1d4ed8] text-white p-10 flex flex-col items-center justify-center text-center shadow-sm"
              >
                <img
                  className="sk-kiosk-cover"
                  src={skCover}
                  alt="Sangguniang Kabataan ng Potrero members together"
                />
                <div className="sk-kiosk-ready-content">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-semibold tracking-wider uppercase mb-7">
                    <Wifi className="w-3.5 h-3.5" />
                    {selectedActivity ? 'Ready to scan' : 'Choose activity first'}
                  </span>

                  <div className="sk-scan-ring w-36 h-36 rounded-full border border-white/15 flex items-center justify-center mb-6">
                    <div className="sk-scan-orb w-24 h-24 rounded-full bg-white/10 flex items-center justify-center">
                      <CreditCard className="w-9 h-9 text-white" />
                    </div>
                  </div>

                  <h2 className="text-2xl font-bold mb-2">
                    {selectedActivity ? 'Tap your NFC card' : 'What are you here to do?'}
                  </h2>
                  <p className="text-sm text-blue-100 mb-5">
                    {selectedActivity
                      ? 'Hold your registered card near the reader to record attendance.'
                      : 'Select the activity for today before tapping your card.'}
                  </p>

                  <div className="sk-kiosk-activity-picker">
                    <div className="sk-kiosk-activity-select-head">
                      <span className="sk-kiosk-activity-icon">
                        <ClipboardCheck className="h-5 w-5" />
                      </span>
                      <span className="sk-kiosk-activity-label">
                        <span>ACTIVITY</span>
                        <strong>Choose your duty type</strong>
                      </span>
                      <span className="sk-kiosk-required-tag">REQUIRED</span>
                    </div>

                    <label className="sk-kiosk-select-field" htmlFor="kiosk-activity">
                      <select
                        id="kiosk-activity"
                        value={selectedActivity}
                        onChange={(event) => {
                          setSelectedActivity(event.target.value);
                          event.currentTarget.blur();
                        }}
                        aria-label="Select today's activity"
                      >
                        <option value="">Select an activity</option>
                        {attendanceActivities.map((activity) => (
                          <option key={activity} value={activity}>
                            {activity}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="sk-kiosk-select-chevron h-5 w-5" aria-hidden="true" />
                    </label>

                    <div className={`sk-kiosk-activity-preview${selectedActivity ? ' is-selected' : ''}`}>
                      <span className="sk-kiosk-activity-preview-dot" />
                      <span>{selectedActivity || 'No activity selected'}</span>
                      {selectedActivity && <Check className="ml-auto h-4 w-4" />}
                    </div>
                  </div>

                  {!selectedActivity && (
                    <p className="sk-kiosk-activity-warning" role="status">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      Choose an activity before tapping your NFC card.
                    </p>
                  )}

                  {selectedActivity && (
                    <div className="sk-kiosk-selected-activity">
                      <span className="sk-kiosk-selected-check">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span>
                        Selected: <strong>{selectedActivity}</strong>
                      </span>
                    </div>
                  )}

                  <p className="sk-kiosk-activity-note">
                    Late status applies only to Regular Duty: 8:00 AM start with a 15-minute grace period.
                  </p>

                  <span className="sk-kiosk-scan-hint">
                    {selectedActivity ? 'Tap in / Tap out' : 'Choose an activity to continue'}
                  </span>
                </div>
              </div>
            )}

            {isConfirmed && result && (
              <div className="sk-kiosk-confirmed h-full min-h-[410px] rounded-2xl bg-blue-50 border border-blue-200 p-10 flex flex-col items-center justify-center text-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-[11px] font-semibold tracking-wider uppercase mb-7">
                  <Check className="w-3.5 h-3.5" />
                  Attendance recorded
                </span>

                <div className="w-36 h-36 rounded-full bg-blue-100 flex items-center justify-center mb-6">
                  <div className="w-20 h-20 rounded-full bg-blue-200 flex items-center justify-center text-blue-800">
                    <Check className="w-9 h-9 stroke-[2.5]" />
                  </div>
                </div>

                <h2 className="text-2xl font-bold text-blue-900 mb-1.5">{result.headline}</h2>
                <p className="text-sm text-blue-800 mb-7">{result.subtext}</p>
                {result.activity && (
                  <span className="mb-4 px-4 py-1.5 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold">
                    {result.activity}
                  </span>
                )}
                {result.status && (
                  <span className="mb-4 px-4 py-1.5 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold">
                    {result.status}
                  </span>
                )}

                <span className="px-4 py-1.5 rounded-full bg-blue-100 text-blue-800 text-xs font-medium">
                  Returning to ready screen shortly
                </span>
              </div>
            )}

            {screenState === 'ERROR' && (
              <div className="h-full min-h-[410px] rounded-2xl bg-red-50 border border-red-200 p-10 flex flex-col items-center justify-center text-center">
                <span className="px-3 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-semibold uppercase tracking-wider mb-5">
                  {result?.activityRequired ? 'Activity required' : 'Scan notice'}
                </span>
                <h2 className="text-xl font-bold text-red-900 mb-2">
                  {result?.activityRequired ? 'Select an activity first' : 'Card not recognized'}
                </h2>
                <p className="text-sm text-red-700 mb-6">
                  {result?.message || 'Card not recognized? Ask the SK Secretary for help.'}
                </p>
                <span className="px-4 py-1.5 rounded-full bg-red-100 text-red-700 text-xs font-medium">
                  Returning to ready screen shortly
                </span>
              </div>
            )}
          </div>

          {/* Right 4 Columns: Reader Status + How to Record / Today's Attendance */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className="sk-kiosk-panel bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
              <div className="sk-kiosk-reader-heading flex items-center justify-between mb-1.5">
                <span className="text-sm font-semibold text-slate-900">NFC reader</span>
                <span className="sk-kiosk-status inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                  <Wifi className="w-3 h-3" />
                  Connected
                </span>
              </div>
              <div className="text-xs text-slate-500">Kabataan Center</div>
            </div>

            {!isConfirmed ? (
              <div className="sk-kiosk-panel sk-kiosk-instructions bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex-1">
                <h3 className="sk-kiosk-instructions-title text-sm font-semibold text-slate-900 mb-4">
                  How to record attendance
                </h3>

                <div className="space-y-4">
                  <div className="sk-kiosk-step flex items-start gap-3">
                    <span className="sk-kiosk-step-number w-6 h-6 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      01
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-slate-900">Arriving</div>
                      <div className="text-xs text-slate-500">Tap once to record your time-in.</div>
                    </div>
                  </div>

                  <div className="sk-kiosk-step flex items-start gap-3">
                    <span className="sk-kiosk-step-number w-6 h-6 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      02
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-slate-900">Leaving</div>
                      <div className="text-xs text-slate-500">Tap again to record your time-out.</div>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-400 mt-6">
                  Card not recognized? Ask the SK Secretary for help.
                </p>
              </div>
            ) : (
              <div className="sk-kiosk-panel bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-3">Today&apos;s attendance</div>
                  <div className="text-base font-bold text-slate-900">
                    {result?.personnel?.fullName}
                  </div>
                  <div className="text-xs text-slate-500 mb-4">
                    {result?.personnel?.position}
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3.5 py-2.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Time in
                      </span>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {result?.timeIn || '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3.5 py-2.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Time out
                      </span>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {result?.timeOut || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 mt-4">
                  This record clears from the public screen after confirmation.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="sk-kiosk-footer border-t border-slate-200/80 px-8 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div>SK Potrero · Malabon City</div>
        <div>Official attendance station / Philippine Time (UTC+08:00)</div>
      </footer>
    </div>
  );
}