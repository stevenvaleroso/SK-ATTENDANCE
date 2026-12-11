import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardCheck,
  CreditCard,
  FileText,
  History,
  LogOut,
  Plus,
  Search,
  RefreshCw,
  Monitor,
  CheckCircle2,
  Clock,
  AlertCircle,
  Edit3,
  KeyRound,
  Ban,
  X,
  Download,
  Trash2,
  FilePlus2,
  CalendarDays,
  MousePointerClick,
  Users,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Save,
  Menu,
} from 'lucide-react';
import skCover from '../assets/SKCOVER.jpg';
import './AdminWorkspace.css';
import { downloadAccomplishmentDocx } from '../utils/exportAccomplishmentDocx';

function getManilaToday() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function normalizeDateStr(val, fallback = '') {
  if (!val) return fallback;
  const s = String(val).trim();
  if (!s) return fallback;

  const exactDay = s.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (exactDay) return exactDay[1];

  if (/^\d{4}-\d{2}-\d{2}[T\s]/.test(s)) {
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime())) {
      try {
        return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(dt);
      } catch {
        return s.slice(0, 10);
      }
    }
    return s.slice(0, 10);
  }

  const prefixMatch = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (prefixMatch) return prefixMatch[1];

  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(parsed);
    } catch {
      return fallback;
    }
  }

  return fallback;
}

function formatYmdFromDateObj(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekRange(anchorDateStr) {
  const clean = normalizeDateStr(anchorDateStr, getManilaToday());
  const parts = clean.split('-').map(Number);
  const base = new Date(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1);
  const dayOfWeek = base.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const ymd = formatYmdFromDateObj(cur);
    days.push({
      ymd,
      dayName: cur.toLocaleDateString('en-US', { weekday: 'long' }),
      shortLabel: cur.toLocaleDateString('en-US', { weekday: 'short' }),
      dateLabel: cur.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      dayNum: cur.getDate(),
    });
  }

  const startYmd = formatYmdFromDateObj(monday);
  const endYmd = formatYmdFromDateObj(sunday);
  const label = `${monday.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })} – ${sunday.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;

  return { startYmd, endYmd, label, days };
}

function formatMonthHeading(yyyyMm) {
  if (!yyyyMm) return '';
  const [y, m] = String(yyyyMm).split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, 1);
  if (Number.isNaN(dt.getTime())) return String(yyyyMm);
  return `${dt.toLocaleString('en-US', { month: 'long' }).toUpperCase()} ${y || ''}`.trim();
}

function formatMonthDuration(yyyyMm) {
  if (!yyyyMm) return '';
  const [y, m] = String(yyyyMm).split('-').map(Number);
  if (!y || !m) return '';
  const monthName = new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long' });
  const lastDay = new Date(y, m, 0).getDate();
  return `${monthName} 1 - ${lastDay}, ${y}`;
}

function buildFileName(beneficiaryName, monthHeading) {
  const cleanName = String(beneficiaryName || 'OFFICIAL')
    .trim()
    .toUpperCase()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, ' ');
  const cleanMonth = String(monthHeading || 'REPORT')
    .trim()
    .toUpperCase()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, ' ');
  return `ACCOMPLISHMENT-REPORT-${cleanName}-${cleanMonth}.docx`;
}

function formatWeekAndDay(dateStr) {
  if (!dateStr) return 'WEEK: ';
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return `WEEK: ${dateStr}`;
  const dayOfMonth = dt.getDate();
  const weekNum = Math.min(4, Math.max(1, Math.ceil(dayOfMonth / 7)));
  const formattedDate = dt.toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
  });
  return `WEEK ${weekNum}: ${formattedDate}`;
}

function formatClockDisplay(val) {
  if (val === null || val === undefined || val === '') return '—';
  const clean = String(val).trim();
  if (!clean || clean === '—') return '—';
  if (/AM|PM|NN/i.test(clean)) return clean;
  const m24 = clean.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!m24) return clean;
  let hrs = Number(m24[1]);
  const mins = m24[2];
  const period = hrs >= 12 ? 'PM' : 'AM';
  if (hrs === 0) hrs = 12;
  else if (hrs > 12) hrs -= 12;
  return `${String(hrs).padStart(2, '0')}:${mins} ${period}`;
}

function parseClockToMinutes(timeStr) {
  if (!timeStr) return null;
  const clean = String(timeStr).trim();
  if (!clean || clean === '—') return null;

  const m24 = clean.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (m24) {
    const hrs = Number(m24[1]);
    const mins = Number(m24[2]);
    if (hrs >= 0 && hrs <= 23 && mins >= 0 && mins <= 59) {
      return hrs * 60 + mins;
    }
  }

  const m12 = clean.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM|NN)?$/i);
  if (m12) {
    let hrs = Number(m12[1]);
    const mins = Number(m12[2]);
    const period = (m12[3] || '').toUpperCase();
    if (period === 'PM' && hrs < 12) hrs += 12;
    if (period === 'AM' && hrs === 12) hrs = 0;
    if (period === 'NN') hrs = 12;
    return hrs * 60 + mins;
  }

  return null;
}

function calcHoursFromTimes(timeIn, timeOut) {
  const start = parseClockToMinutes(timeIn);
  const end = parseClockToMinutes(timeOut);
  if (start === null || end === null) return 0;
  let diffMins = end - start;
  if (diffMins < 0) diffMins += 24 * 60;
  return Math.round((diffMins / 60) * 10) / 10;
}

const attendanceActivities = [
  'Regular Duty',
  'General Cleaning',
  'Event Preparation',
  'Event Facilitation',
  'Volunteer Work',
  'Administrative Tasks',
];

const activityAccomplishmentDescriptions = {
  'Regular Duty': 'Completed regular duties.',
  'General Cleaning': 'Completed general cleaning.',
  'Event Preparation': 'Prepared for an event.',
  'Event Facilitation': 'Facilitated event activities.',
  'Volunteer Work': 'Participated in volunteer work.',
  'Administrative Tasks': 'Completed administrative tasks.',
};

function getActivityAccomplishment(value, activity) {
  const description = String(value || '').trim();
  return (
    activityAccomplishmentDescriptions[description] ||
    description ||
    activityAccomplishmentDescriptions[activity] ||
    activityAccomplishmentDescriptions['Regular Duty']
  );
}

function computeStatusFromTimeIn(timeIn, activity = 'Regular Duty') {
  const mins = parseClockToMinutes(timeIn);
  if (mins === null) return 'Absent';
  if (activity !== 'Regular Duty') return 'Present';
  return mins > 8 * 60 + 15 ? 'Late' : 'On time';
}

function canonicalPersonName(name) {
  return String(name || 'SK Official')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

const createBlankTapRow = (dateStr = '2026-12-01') => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  entryDate: dateStr,
  weekAndDate: formatWeekAndDay(dateStr),
  timeIn: '',
  timeOut: '',
  hoursAccumulated: 0,
  activity: 'Regular Duty',
  accomplishment: '',
});

export default function AdminWorkspace() {
  const navigate = useNavigate();
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  const todayStr = getManilaToday();

  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [dateFilter, setDateFilter] = useState(todayStr);
  const [weekAnchorDate, setWeekAnchorDate] = useState(todayStr);
  const [monthFilter, setMonthFilter] = useState(todayStr.slice(0, 7));
  const [attendanceScope, setAttendanceScope] = useState('week');
  const [weeklyShowAllDays, setWeeklyShowAllDays] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [overview, setOverview] = useState({
    kpis: {
      totalActive: 0,
      onTime: 0,
      late: 0,
      absent: 0,
      otherActivity: 0,
      reportsReady: 0,
    },
    trend: [],
    recentAttendance: [],
  });
  const [serverAttendance, setServerAttendance] = useState([]);
  const [monthAttendance, setMonthAttendance] = useState([]);
  const [extraAttendanceLogs, setExtraAttendanceLogs] = useState([]);
  const [personnel, setPersonnel] = useState([]);
  const [reports, setReports] = useState([]);
  const [savedAccomplishments, setSavedAccomplishments] = useState([]);
  const [logs, setLogs] = useState([]);

  const [newPerson, setNewPerson] = useState({ fullName: '', position: '', cardUid: '' });
  const [isSavingPerson, setIsSavingPerson] = useState(false);

  const [attModal, setAttModal] = useState({
    open: false,
    mode: 'add',
    personnelId: '',
    attendanceDate: '',
    activity: 'Regular Duty',
    timeIn: '',
    timeOut: '',
    reason: '',
    remarks: '',
  });
  const [isSavingAtt, setIsSavingAtt] = useState(false);

  const [cardModal, setCardModal] = useState({
    open: false,
    personnelId: null,
    fullName: '',
    cardUid: '',
  });
  const [isSavingCard, setIsSavingCard] = useState(false);

  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState(null);
  const [draftEntries, setDraftEntries] = useState([]);
  const [deletedAccomplishmentIds, setDeletedAccomplishmentIds] = useState([]);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  const token = useMemo(() => {
    try {
      return localStorage.getItem('sk_auth_token') || '';
    } catch {
      return '';
    }
  }, []);

  const adminUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('sk_admin_user') || '{}') || {};
    } catch {
      return {};
    }
  }, []);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const handleLogout = useCallback(() => {
    try {
      localStorage.removeItem('sk_auth_token');
      localStorage.removeItem('sk_admin_user');
    } catch {
      // ignore storage errors
    }
    navigate('/login');
  }, [navigate]);

  const weekRange = useMemo(() => getWeekRange(weekAnchorDate), [weekAnchorDate]);

  const extractRecordsArray = (payload) => {
    if (Array.isArray(payload)) return payload;
    return (
      payload?.records ||
      payload?.attendance ||
      payload?.logs ||
      payload?.entries ||
      payload?.data ||
      []
    );
  };

  const fetchAll = useCallback(async () => {
    if (!token) {
      navigate('/login');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      // Fetch both the active date/week view AND the full month logs (without date/week narrowing)
      // so Accomplishment Reports always receive every manual & tap-in log for the month.
      const [ovRes, attRes, monthAttRes, persRes, repRes, entryRes, logRes] = await Promise.all([
        fetch(`${apiBase}/api/admin/overview?date=${dateFilter}&month=${monthFilter}`, {
          headers: authHeaders(),
        }),
        fetch(
          `${apiBase}/api/admin/attendance?date=${encodeURIComponent(
            dateFilter
          )}&weekStart=${encodeURIComponent(weekRange.startYmd)}&weekEnd=${encodeURIComponent(
            weekRange.endYmd
          )}&month=${encodeURIComponent(monthFilter)}`,
          { headers: authHeaders() }
        ),
        fetch(
          `${apiBase}/api/admin/attendance?month=${encodeURIComponent(monthFilter)}&scope=month`,
          { headers: authHeaders() }
        ),
        fetch(`${apiBase}/api/admin/personnel`, { headers: authHeaders() }),
        fetch(`${apiBase}/api/admin/reports?month=${monthFilter}`, { headers: authHeaders() }),
        fetch(
          `${apiBase}/api/admin/reports/entries?month=${encodeURIComponent(monthFilter)}`,
          { headers: authHeaders() }
        ),
        fetch(`${apiBase}/api/admin/logs`, { headers: authHeaders() }),
      ]);

      if (
        [ovRes.status, attRes.status, persRes.status, repRes.status, entryRes.status, logRes.status].includes(401)
      ) {
        setErrorMsg(
          'Unauthorized (401). Please sign in again or check your auth token and middleware.'
        );
        setLoading(false);
        return;
      }
      if (monthAttRes.status === 401) {
        setErrorMsg(
          'Unauthorized (401). Please sign in again or check your auth token and middleware.'
        );
        setLoading(false);
        return;
      }

      if (ovRes.ok) {
        const ovData = await ovRes.json();
        const recentList =
          ovData?.recentAttendance ||
          ovData?.recent_attendance ||
          ovData?.recentCheckins ||
          ovData?.recent_checkins ||
          [];
        setOverview({
          kpis:           ovData?.kpis || {
            totalActive: 0,
            onTime: 0,
            late: 0,
            absent: 0,
            otherActivity: 0,
            reportsReady: 0,
          },
          trend: Array.isArray(ovData?.trend) ? ovData.trend : [],
          recentAttendance: Array.isArray(recentList) ? recentList : [],
        });
      }
      if (attRes.ok) {
        const d = await attRes.json();
        setServerAttendance(extractRecordsArray(d));
      }
      if (monthAttRes.ok) {
        const md = await monthAttRes.json();
        setMonthAttendance(extractRecordsArray(md));
      } else {
        setErrorMsg('Failed to load all attendance records for the selected month.');
      }
      if (persRes.ok) {
        const d = await persRes.json();
        setPersonnel(Array.isArray(d?.personnel) ? d.personnel : []);
      }
      if (repRes.ok) {
        const d = await repRes.json();
        setReports(Array.isArray(d?.reports) ? d.reports : []);
      }
      if (entryRes.ok) {
        const d = await entryRes.json();
        setSavedAccomplishments(Array.isArray(d?.entries) ? d.entries : []);
      } else {
        setErrorMsg('Failed to load saved accomplishment entries.');
      }
      if (logRes.ok) {
        const d = await logRes.json();
        setLogs(Array.isArray(d?.logs) ? d.logs : []);
      }
    } catch {
      setErrorMsg(`Unable to reach ${apiBase}. Make sure the backend server is running.`);
    } finally {
      setLoading(false);
    }
  }, [
    token,
    navigate,
    apiBase,
    dateFilter,
    weekRange.startYmd,
    weekRange.endYmd,
    monthFilter,
    authHeaders,
  ]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Unified, deduplicated list of ALL attendance records (Manual + NFC Tap-In/Out + Month logs)
  const allAttendanceRecords = useMemo(() => {
    const rawCombined = [...extraAttendanceLogs, ...monthAttendance, ...serverAttendance];
    const normalized = rawCombined.map((rec, idx) => {
      const tInRaw = rec?.rawTimeIn || rec?.timeIn || rec?.time_in || rec?.checkIn || '';
      const tOutRaw = rec?.rawTimeOut || rec?.timeOut || rec?.time_out || rec?.checkOut || '';
      const tInDisp =
        rec?.timeIn && rec.timeIn !== '—'
          ? formatClockDisplay(rec.timeIn)
          : tInRaw
          ? formatClockDisplay(tInRaw)
          : '—';
      const tOutDisp =
        rec?.timeOut && rec.timeOut !== '—'
          ? formatClockDisplay(rec.timeOut)
          : tOutRaw
          ? formatClockDisplay(tOutRaw)
          : '—';

      const recDate = normalizeDateStr(
        rec?.date ??
          rec?.attendanceDate ??
          rec?.attendance_date ??
          rec?.logDate ??
          rec?.log_date ??
          rec?.dutyDate ??
          rec?.duty_date ??
          rec?.tappedAt ??
          rec?.tapped_at ??
          rec?.createdAt ??
          rec?.created_at,
        ''
      );
      const hasAttendanceTime = tInDisp !== '—' || tOutDisp !== '—';
      const activity = rec?.activity || (hasAttendanceTime ? 'Regular Duty' : '—');

      const status =
        rec?.status && rec.status !== 'Absent'
          ? rec.status
          : tInDisp !== '—' || tOutDisp !== '—'
          ? computeStatusFromTimeIn(
              tInRaw || tInDisp,
              activity === '—' ? 'Regular Duty' : activity
            )
          : 'Absent';

      const tappedAt =
        rec?.tappedAt ||
        rec?.tapped_at ||
        rec?.createdAt ||
        rec?.created_at ||
        rec?.updatedAt ||
        rec?.timestamp ||
        '';

      const pId =
        rec?.personnelId ?? rec?.personnel_id ?? rec?.officialId ?? rec?.official_id ?? null;

      const matchedPerson =
        pId !== null ? personnel.find((p) => String(p.id) === String(pId)) : null;

      const cleanName = String(
        matchedPerson?.fullName ||
          rec?.fullName ||
          rec?.full_name ||
          rec?.officialName ||
          rec?.official_name ||
          'SK Official'
      )
        .trim()
        .replace(/\s+/g, ' ');

      const position = String(matchedPerson?.position || rec?.position || 'SK Staff').trim() || 'SK Staff';

      const isManual =
        Boolean(rec?.isManual) ||
        String(rec?.source || '')
          .toLowerCase()
          .includes('manual');

      return {
        ...rec,
        logKey:
          rec?.logKey ||
          `rec-${rec?.id ?? 'row'}-${pId ?? canonicalPersonName(cleanName)}-${recDate}-${idx}`,
        personnelId: pId,
        fullName: cleanName,
        position,
        date: recDate,
        tappedAt,
        timeIn: tInDisp,
        timeOut: tOutDisp,
        activity,
        rawTimeIn: tInRaw,
        rawTimeOut: tOutRaw,
        hoursAccumulated:
          typeof rec?.hoursAccumulated === 'number' && rec.hoursAccumulated > 0
            ? rec.hoursAccumulated
            : calcHoursFromTimes(tInRaw || tInDisp, tOutRaw || tOutDisp),
        status,
        source: isManual
          ? 'Manual entry'
          : rec?.source || (tInDisp !== '—' || tOutDisp !== '—' ? 'NFC kiosk' : '—'),
      };
    });

    // Deduplicate identical person+date records while merging split Time-In and Time-Out taps
    const dedupMap = new Map();
    for (const item of normalized) {
      const personKey = item.personnelId
        ? `id-${item.personnelId}`
        : `name-${canonicalPersonName(item.fullName)}`;
      const uniqueKey = item.id
        ? `db-${item.id}`
        : `${personKey}|${item.date}|${item.timeIn}|${item.timeOut}`;

      if (!dedupMap.has(uniqueKey)) {
        dedupMap.set(uniqueKey, { ...item });
      } else {
        const existing = dedupMap.get(uniqueKey);
        if (existing.timeIn === '—' && item.timeIn !== '—') {
          existing.timeIn = item.timeIn;
          existing.rawTimeIn = item.rawTimeIn;
          existing.status = item.status;
        }
        if (existing.timeOut === '—' && item.timeOut !== '—') {
          existing.timeOut = item.timeOut;
          existing.rawTimeOut = item.rawTimeOut;
        }
        existing.hoursAccumulated = calcHoursFromTimes(
          existing.rawTimeIn || existing.timeIn,
          existing.rawTimeOut || existing.timeOut
        );
      }
    }

    return Array.from(dedupMap.values()).sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || ''))
    );
  }, [serverAttendance, monthAttendance, extraAttendanceLogs, personnel]);

  const visibleAttendance = useMemo(() => {
    const selectedDay = normalizeDateStr(dateFilter, '');
    return allAttendanceRecords.filter((row) => {
      const rowDay = normalizeDateStr(row.date, '');
      const matchesPeriod =
        attendanceScope === 'all'
          ? true
          : attendanceScope === 'day'
          ? Boolean(selectedDay) && rowDay === selectedDay
          : attendanceScope === 'week'
          ? Boolean(rowDay) && rowDay >= weekRange.startYmd && rowDay <= weekRange.endYmd
          : !monthFilter || rowDay.startsWith(monthFilter);
      const matchesStatus = statusFilter === 'ALL' || row.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (row.fullName || '').toLowerCase().includes(q) ||
        (row.position || '').toLowerCase().includes(q) ||
        (row.activity || '').toLowerCase().includes(q) ||
        (row.source || '').toLowerCase().includes(q) ||
        rowDay.toLowerCase().includes(q);
      return matchesPeriod && matchesStatus && matchesSearch;
    });
  }, [
    allAttendanceRecords,
    attendanceScope,
    dateFilter,
    weekRange.startYmd,
    weekRange.endYmd,
    monthFilter,
    statusFilter,
    searchQuery,
  ]);

  // Weekly Duty Breakdown: combines all present tap-in & manual entries per day across the 7-day week
  const weeklyDutyDays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const mapped = weekRange.days.map((dayInfo) => {
      const dayRows = allAttendanceRecords.filter((rec) => {
        if (rec.date !== dayInfo.ymd) return false;
        const isPresent = rec.status !== 'Absent' && (rec.timeIn !== '—' || rec.timeOut !== '—');
        if (!isPresent) return false;
        if (statusFilter !== 'ALL' && rec.status !== statusFilter) return false;
        if (!q) return true;
        return (
          (rec.fullName || '').toLowerCase().includes(q) ||
          (rec.position || '').toLowerCase().includes(q) ||
          (rec.activity || '').toLowerCase().includes(q) ||
          (rec.source || '').toLowerCase().includes(q)
        );
      });

      const perPerson = new Map();
      for (const rec of dayRows) {
        const key = rec.personnelId
          ? `id-${rec.personnelId}`
          : `name-${canonicalPersonName(rec.fullName)}`;
        const existing = perPerson.get(key);
        if (!existing) {
          perPerson.set(key, { ...rec });
        } else {
          if (existing.timeIn === '—' && rec.timeIn !== '—') {
            existing.timeIn = rec.timeIn;
            existing.rawTimeIn = rec.rawTimeIn;
            existing.status = rec.status;
          }
          if (existing.timeOut === '—' && rec.timeOut !== '—') {
            existing.timeOut = rec.timeOut;
            existing.rawTimeOut = rec.rawTimeOut;
          }
          if (rec.source === 'Manual entry') {
            existing.source = 'Manual entry';
          }
        }
      }

      return {
        ...dayInfo,
        duties: Array.from(perPerson.values()),
      };
    });

    return weeklyShowAllDays ? mapped : mapped.filter((d) => d.duties.length > 0);
  }, [weekRange.days, allAttendanceRecords, statusFilter, searchQuery, weeklyShowAllDays]);

  const liveRecentCheckins = useMemo(() => {
    const getTapScore = (rec, idx, groupBoost) => {
      const parsedTs = Date.parse(rec?.tappedAt || '');
      if (!Number.isNaN(parsedTs) && parsedTs > 0) {
        return groupBoost * 1e15 + parsedTs;
      }
      const dateNum = Number(String(rec?.date || '').replace(/\D/g, '')) || 0;
      const minsOut = parseClockToMinutes(rec?.rawTimeOut || rec?.timeOut || '') ?? -1;
      const minsIn = parseClockToMinutes(rec?.rawTimeIn || rec?.timeIn || '') ?? 0;
      const latestMins = Math.max(minsIn, minsOut);
      return groupBoost * 1e15 + dateNum * 1e6 + latestMins * 100 + idx;
    };

    const normalizeCandidate = (rec, idx, groupBoost, defaultSource) => {
      const rawIn = rec?.rawTimeIn || rec?.timeIn || rec?.time_in || rec?.checkIn || '';
      const rawOut = rec?.rawTimeOut || rec?.timeOut || rec?.time_out || rec?.checkOut || '';
      const dispIn = rawIn && rawIn !== '—' ? formatClockDisplay(rawIn) : '—';
      const dispOut = rawOut && rawOut !== '—' ? formatClockDisplay(rawOut) : '—';
      const recDate = normalizeDateStr(
        rec?.date ??
          rec?.attendanceDate ??
          rec?.attendance_date ??
          rec?.logDate ??
          rec?.log_date ??
          rec?.createdAt ??
          rec?.created_at,
        dateFilter
      );
      const tappedAt =
        rec?.tappedAt ||
        rec?.tapped_at ||
        rec?.createdAt ||
        rec?.created_at ||
        rec?.updatedAt ||
        rec?.timestamp ||
        '';
      const pId =
        rec?.personnelId ?? rec?.personnel_id ?? rec?.officialId ?? rec?.official_id ?? null;
      const matchedPerson =
        pId !== null ? personnel.find((p) => String(p.id) === String(pId)) : null;
      const fullName = String(
        matchedPerson?.fullName ||
          rec?.fullName ||
          rec?.full_name ||
          rec?.officialName ||
          rec?.official_name ||
          'SK Official'
      )
        .trim()
        .replace(/\s+/g, ' ');
      const position =
        String(matchedPerson?.position || rec?.position || 'SK Staff').trim() || 'SK Staff';
      const nameKey = `name-${canonicalPersonName(fullName)}`;

      return {
        id: `${nameKey}-${idx}`,
        personnelId: pId,
        personKey: nameKey,
        fullName,
        position,
        timeIn: dispIn,
        timeOut: dispOut,
        activity: rec?.activity || (dispIn !== '—' || dispOut !== '—' ? 'Regular Duty' : '—'),
        status:
          rec?.status && rec.status !== 'Absent'
            ? rec.status
            : dispIn !== '—'
            ? computeStatusFromTimeIn(
                rawIn,
                rec?.activity || 'Regular Duty'
              )
            : 'Absent',
        date: recDate,
        source: rec?.source || defaultSource,
        score: getTapScore({ ...rec, date: recDate, tappedAt }, idx, groupBoost),
      };
    };

    const manualItems = extraAttendanceLogs.map((rec, idx) =>
      normalizeCandidate(rec, extraAttendanceLogs.length - idx, 3, 'Manual entry')
    );
    const tapItems = allAttendanceRecords.map((rec, idx) =>
      normalizeCandidate(rec, allAttendanceRecords.length - idx, 2, 'NFC kiosk')
    );
    const overviewItems = (overview.recentAttendance || []).map((rec, idx) =>
      normalizeCandidate(rec, (overview.recentAttendance || []).length - idx, 1, 'NFC kiosk')
    );

    const sorted = [...manualItems, ...tapItems, ...overviewItems]
      .filter((item) => item.timeIn !== '—' || item.timeOut !== '—')
      .sort((a, b) => b.score - a.score);

    const byOfficer = new Map();
    for (const item of sorted) {
      const existing = byOfficer.get(item.personKey);
      if (!existing) {
        byOfficer.set(item.personKey, { ...item });
      } else {
        if (existing.timeIn === '—' && item.timeIn !== '—') {
          existing.timeIn = item.timeIn;
          existing.status = item.status;
        }
        if (existing.timeOut === '—' && item.timeOut !== '—') {
          existing.timeOut = item.timeOut;
        }
        if (existing.position === 'SK Staff' && item.position !== 'SK Staff') {
          existing.position = item.position;
        }
      }
    }

    return Array.from(byOfficer.values()).slice(0, 12);
  }, [overview.recentAttendance, extraAttendanceLogs, allAttendanceRecords, personnel, dateFilter]);

  // Helper that matches an official's attendance records (manual + tap-in) for a given month
  const getOfficerMonthlyRecords = useCallback(
    (officerId, officerName, ym) => {
      const targetName = canonicalPersonName(officerName);
      return allAttendanceRecords
        .filter((rec) => {
          const idMatches =
            officerId !== null &&
            officerId !== undefined &&
            rec.personnelId !== null &&
            rec.personnelId !== undefined &&
            String(rec.personnelId) === String(officerId);
          const nameMatches =
            Boolean(targetName) && canonicalPersonName(rec.fullName) === targetName;
          const matchesPerson = idMatches || nameMatches;
          const matchesMonth = !ym || String(rec.date || '').startsWith(ym);
          const hasDuty = rec.status !== 'Absent' || rec.timeIn !== '—' || rec.timeOut !== '—';
          return matchesPerson && matchesMonth && hasDuty;
        })
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
    },
    [allAttendanceRecords]
  );

  // Merge personnel list + backend summary rows so every officer appears in Reports
  const summaryRows = useMemo(() => {
    const mergedOfficers = new Map();

    for (const p of personnel) {
      mergedOfficers.set(String(p.id), {
        personnel_id: p.id,
        full_name: p.fullName,
        position: p.position,
        backendCount: 0,
        backendStatus: 'Pending',
        activityCounts: {},
      });
    }

    for (const rep of reports || []) {
      const key = String(rep.personnel_id);
      const existing = mergedOfficers.get(key);
      if (existing) {
        existing.backendCount = Number(rep.entry_count || 0);
        existing.backendStatus = rep.status || 'Pending';
        existing.activityCounts = rep.activityCounts || {};
        if (rep.full_name) existing.full_name = rep.full_name;
        if (rep.position) existing.position = rep.position;
      } else {
        mergedOfficers.set(key, {
          personnel_id: rep.personnel_id,
          full_name: rep.full_name,
          position: rep.position,
          backendCount: Number(rep.entry_count || 0),
          backendStatus: rep.status || 'Pending',
          activityCounts: rep.activityCounts || {},
        });
      }
    }

    return Array.from(mergedOfficers.values()).map((item) => {
      const liveMonthRecords = getOfficerMonthlyRecords(
        item.personnel_id,
        item.full_name,
        monthFilter
      );
      const finalCount = Math.max(item.backendCount, liveMonthRecords.length);
      return {
        personnel_id: item.personnel_id,
        full_name: item.full_name,
        position: item.position,
        entry_count: finalCount,
        status: finalCount > 0 || item.backendStatus === 'Ready' ? 'Ready' : 'Pending',
        activityCounts: item.activityCounts,
      };
    });
  }, [reports, personnel, getOfficerMonthlyRecords, monthFilter]);

  const selectedOfficer = useMemo(() => {
    if (!selectedBeneficiaryId) return null;
    const fromPersonnel = personnel.find((p) => String(p.id) === String(selectedBeneficiaryId));
    if (fromPersonnel) return fromPersonnel;
    const fromSummary = summaryRows.find(
      (r) => String(r.personnel_id) === String(selectedBeneficiaryId)
    );
    if (fromSummary) {
      return {
        id: fromSummary.personnel_id,
        fullName: fromSummary.full_name,
        position: fromSummary.position,
      };
    }
    return null;
  }, [selectedBeneficiaryId, personnel, summaryRows]);

  const derivedBeneficiaryName = selectedOfficer?.fullName || '';
  const derivedDurationText = formatMonthDuration(monthFilter);
  const derivedMonthHeading = formatMonthHeading(monthFilter);
  const derivedOfficeName = 'SK Potrero, Kabataan Center';
  const derivedReportTitle = 'Accomplishment Report on SK Summer Job Employment';
  const derivedFileName = buildFileName(derivedBeneficiaryName, derivedMonthHeading);

  const buildRowsForOfficerAndMonth = useCallback(
    (officerId, officerName, ym) => {
      const personRecords = getOfficerMonthlyRecords(officerId, officerName, ym);
      const savedRows = savedAccomplishments.filter(
        (entry) =>
          String(entry.personnelId) === String(officerId) &&
          (!ym || entry.reportMonth === ym)
      );
      const usedSavedRows = new Set();

      const attendanceRows = personRecords.map((rec, idx) => {
        const tIn = rec.timeIn && rec.timeIn !== '—' ? rec.timeIn : '';
        const tOut = rec.timeOut && rec.timeOut !== '—' ? rec.timeOut : '';
        const hrs =
          typeof rec.hoursAccumulated === 'number' && rec.hoursAccumulated > 0
            ? rec.hoursAccumulated
            : calcHoursFromTimes(tIn || rec.rawTimeIn, tOut || rec.rawTimeOut);
        const activity = rec.activity || 'Regular Duty';
        const savedIndex = savedRows.findIndex(
          (entry, index) =>
            !usedSavedRows.has(index) && String(entry.entryDate) === String(rec.date)
        );
        const saved = savedIndex >= 0 ? savedRows[savedIndex] : null;
        if (savedIndex >= 0) usedSavedRows.add(savedIndex);

        return {
          id: saved ? `accomplishment-${saved.id}` : `attendance-${rec.logKey || idx}`,
          accomplishmentId: saved?.id || null,
          reportStatus: saved?.reportStatus || 'Draft',
          entryDate: rec.date,
          weekAndDate: formatWeekAndDay(rec.date),
          timeIn: tIn,
          timeOut: tOut,
          activity,
          hoursAccumulated: hrs,
          accomplishment: getActivityAccomplishment(
            saved?.description || rec.accomplishment,
            activity
          ),
        };
      });

      const savedOnlyRows = savedRows
        .map((entry, index) => ({ entry, index }))
        .filter(({ index }) => !usedSavedRows.has(index))
        .map(({ entry }) => ({
          id: `accomplishment-${entry.id}`,
          accomplishmentId: entry.id,
          reportStatus: entry.reportStatus || 'Draft',
          entryDate: entry.entryDate,
          weekAndDate: formatWeekAndDay(entry.entryDate),
          timeIn: '',
          timeOut: '',
          activity: attendanceActivities.includes(entry.description) ? entry.description : '',
          hoursAccumulated: 0,
          accomplishment: getActivityAccomplishment(entry.description),
        }));

      const rows = [...attendanceRows, ...savedOnlyRows].sort((a, b) =>
        String(a.entryDate || '').localeCompare(String(b.entryDate || ''))
      );
      return rows.length > 0
        ? rows
        : [createBlankTapRow(`${ym || '2026-12'}-01`)];
    },
    [getOfficerMonthlyRecords, savedAccomplishments]
  );

  // Automatically refresh the selected officer's report rows whenever monthFilter or new logs update
  useEffect(() => {
    if (!selectedOfficer) return;
    const rows = buildRowsForOfficerAndMonth(
      selectedOfficer.id,
      selectedOfficer.fullName,
      monthFilter
    );
    setDraftEntries(rows);
  }, [selectedOfficer, monthFilter, buildRowsForOfficerAndMonth]);

  const handleSelectSummaryOfficer = (row) => {
    const idStr = String(row.personnel_id);
    setSelectedBeneficiaryId(idStr);
    setDeletedAccomplishmentIds([]);
    setErrorMsg('');
    const rows = buildRowsForOfficerAndMonth(row.personnel_id, row.full_name, monthFilter);
    setDraftEntries(rows);
    const actualCount = getOfficerMonthlyRecords(
      row.personnel_id,
      row.full_name,
      monthFilter
    ).length;
    setSuccessMsg(
      actualCount > 0
        ? `Loaded ${actualCount} attendance record(s) (manual & tap-in) for ${row.full_name} in ${
            derivedMonthHeading || monthFilter
          }.`
        : `No recorded logs yet for ${row.full_name} in ${
            derivedMonthHeading || monthFilter
          } — blank row prepared.`
    );
  };

  const handleLoadTapInLogs = () => {
    if (!selectedOfficer) {
      setErrorMsg('Select an official in the Saved Monthly Summary first.');
      return;
    }
    setErrorMsg('');
    setDeletedAccomplishmentIds([]);
    const rows = buildRowsForOfficerAndMonth(
      selectedOfficer.id,
      selectedOfficer.fullName,
      monthFilter
    );
    setDraftEntries(rows);
    const actualCount = getOfficerMonthlyRecords(
      selectedOfficer.id,
      selectedOfficer.fullName,
      monthFilter
    ).length;
    setSuccessMsg(
      `Synced ${actualCount} attendance record(s) (manual & tap-in) for ${selectedOfficer.fullName} in ${
        derivedMonthHeading || monthFilter
      }.`
    );
  };

  const handleAddRow = () => {
    setDraftEntries((prev) => [...prev, createBlankTapRow(`${monthFilter}-01`)]);
  };

  const handleUpdateRow = (id, field, value) => {
    setDraftEntries((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const updated = {
          ...row,
          [field]: field === 'hoursAccumulated' ? Number(value) || 0 : value,
        };
        if (field === 'entryDate') {
          updated.weekAndDate = value ? formatWeekAndDay(value) : '';
        }
        if (
          field === 'activity' &&
          (!row.accomplishment || row.accomplishment === row.activity)
        ) {
          updated.accomplishment = value;
        }
        if (field === 'timeIn' || field === 'timeOut') {
          updated.hoursAccumulated = calcHoursFromTimes(updated.timeIn, updated.timeOut);
        }
        return updated;
      })
    );
  };

  const handleSaveAccomplishments = async () => {
    if (!selectedOfficer) {
      setErrorMsg('Select an official before saving accomplishments.');
      return;
    }

    const invalidEntry = draftEntries.find(
      (entry) => !entry.entryDate || !String(entry.accomplishment || '').trim()
    );
    if (invalidEntry) {
      setErrorMsg('Every report row needs a date and an accomplishment before saving.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setIsSavingReport(true);
    const deletedIdsForMonth = deletedAccomplishmentIds.filter((id) =>
      savedAccomplishments.some(
        (entry) => String(entry.id) === String(id) && entry.reportMonth === monthFilter
      )
    );

    try {
      const response = await fetch(`${apiBase}/api/admin/reports/entries`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          personnelId: selectedOfficer.id,
          month: monthFilter,
          deletedIds: deletedIdsForMonth,
          entries: draftEntries.map((entry) => ({
            clientId: entry.id,
            id: entry.accomplishmentId || null,
            entryDate: entry.entryDate,
            description: String(entry.accomplishment).trim(),
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to save accomplishment entries.');
      }

      const savedByClientId = new Map(
        (data.entries || []).map((entry) => [String(entry.clientId), entry])
      );
      setDraftEntries((previous) =>
        previous.map((entry) => {
          const saved = savedByClientId.get(String(entry.id));
          return saved
            ? {
                ...entry,
                accomplishmentId: saved.id,
                reportStatus: saved.reportStatus,
              }
            : entry;
        })
      );
      setSavedAccomplishments((previous) => {
        const deletedIds = new Set(deletedIdsForMonth.map(String));
        const byId = new Map(
          previous
            .filter((entry) => !deletedIds.has(String(entry.id)))
            .map((entry) => [String(entry.id), entry])
        );
        for (const saved of data.entries || []) {
          byId.set(String(saved.id), {
            id: saved.id,
            personnelId: selectedOfficer.id,
            entryDate: saved.entryDate,
            reportMonth: saved.reportMonth,
            description: saved.description,
            reportStatus: saved.reportStatus,
          });
        }
        return Array.from(byId.values());
      });
      setDeletedAccomplishmentIds([]);
      setSuccessMsg('Accomplishment entries saved to the database.');
      await fetchAll();
    } catch (error) {
      setErrorMsg(error.message || 'Unable to save accomplishment entries.');
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleRemoveRow = (id) => {
    const removed = draftEntries.find((entry) => entry.id === id);
    if (removed?.accomplishmentId) {
      setDeletedAccomplishmentIds((previous) => [
        ...previous,
        removed.accomplishmentId,
      ]);
    }
    setDraftEntries((prev) => prev.filter((row) => row.id !== id));
  };

  const totalHours = draftEntries.reduce(
    (sum, item) => sum + (Number(item.hoursAccumulated) || 0),
    0
  );

  const handleDownloadDocx = async () => {
    if (!selectedOfficer) {
      setErrorMsg('Select an official in the Saved Monthly Summary first.');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setIsExportingDocx(true);
    try {
      await downloadAccomplishmentDocx({
        fileName: derivedFileName,
        monthLabel: derivedMonthHeading,
        reportTitle: derivedReportTitle,
        beneficiaryName: derivedBeneficiaryName,
        durationText: derivedDurationText,
        officeName: derivedOfficeName,
        submissionDate: '',
        entries: draftEntries,
        totalHours,
        preparedByName: derivedBeneficiaryName,
        preparedByRole: '',
        certifiedByName: '',
        certifiedByRole: '',
      });

      setSuccessMsg(`Downloaded ${derivedFileName}`);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to generate .docx file.');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const openAttendanceModal = (row = null) => {
    setErrorMsg('');
    setSuccessMsg('');
    if (row) {
      setAttModal({
        open: true,
        mode: 'edit',
        personnelId: row.personnelId || '',
        attendanceDate: row.date || dateFilter,
        activity: row.activity && row.activity !== '—' ? row.activity : 'Regular Duty',
        timeIn: row.rawTimeIn || '',
        timeOut: row.rawTimeOut || '',
        reason: '',
        remarks: '',
      });
    } else {
      setAttModal({
        open: true,
        mode: 'add',
        personnelId: personnel[0]?.id || '',
        attendanceDate: dateFilter,
        activity: 'Regular Duty',
        timeIn: '08:00',
        timeOut: '17:00',
        reason: '',
        remarks: '',
      });
    }
  };

  const handleSaveAttendance = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!attModal.personnelId || !attModal.attendanceDate || !attModal.reason.trim()) {
      setErrorMsg('Personnel, date, and reason for change are required.');
      return;
    }

    setIsSavingAtt(true);
    const targetPerson = personnel.find((p) => String(p.id) === String(attModal.personnelId));
    const computedStatus = attModal.timeIn
      ? computeStatusFromTimeIn(attModal.timeIn, attModal.activity)
      : 'Absent';
    const nowIso = new Date().toISOString();
    const cleanDate = normalizeDateStr(attModal.attendanceDate, dateFilter);

    const newManualRecord = {
      logKey: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      personnelId: Number(attModal.personnelId),
      fullName: targetPerson?.fullName || 'SK Official',
      position: targetPerson?.position || 'SK Staff',
      date: cleanDate,
      tappedAt: nowIso,
      timeIn: attModal.timeIn ? formatClockDisplay(attModal.timeIn) : '—',
      timeOut: attModal.timeOut ? formatClockDisplay(attModal.timeOut) : '—',
      activity: attModal.activity,
      rawTimeIn: attModal.timeIn || '',
      rawTimeOut: attModal.timeOut || '',
      hoursAccumulated: calcHoursFromTimes(attModal.timeIn, attModal.timeOut),
      status: computedStatus,
      source: 'Manual entry',
      isManual: true,
      reason: attModal.reason.trim(),
      remarks: attModal.remarks.trim(),
    };

    try {
      const response = await fetch(`${apiBase}/api/admin/attendance/upsert`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          personnelId: Number(attModal.personnelId),
          attendanceDate: cleanDate,
          timeIn: attModal.timeIn || null,
          timeOut: attModal.timeOut || null,
          activity: attModal.activity,
          reason: attModal.reason.trim(),
          remarks: attModal.remarks.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to save attendance record.');
      }
    } catch (error) {
      setErrorMsg(error.message || 'Unable to save attendance record.');
      setIsSavingAtt(false);
      return;
    }

    setExtraAttendanceLogs((prev) => [newManualRecord, ...prev]);
    void fetchAll();

    setLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        action: 'MANUAL ATTENDANCE',
        summary: `Added manual attendance for ${newManualRecord.fullName} on ${newManualRecord.date}`,
        details: `Time in: ${newManualRecord.timeIn} · Time out: ${newManualRecord.timeOut} · Reason: ${attModal.reason.trim()}`,
        timestamp: new Date().toLocaleString('en-PH', { timeZone: 'Asia/Manila' }),
        administrator: adminUser.full_name || adminUser.role || 'SK Secretary',
      },
      ...prev,
    ]);

    const savedYm = String(cleanDate || '').slice(0, 7);
    if (savedYm) setMonthFilter(savedYm);
    setDateFilter(cleanDate);
    setWeekAnchorDate(cleanDate);
    setAttendanceScope('day');

    setAttModal((prev) => ({ ...prev, open: false }));
    setSuccessMsg(
      `Manual attendance saved for ${newManualRecord.fullName} on ${newManualRecord.date} (${newManualRecord.activity}; Time in: ${newManualRecord.timeIn}, Time out: ${newManualRecord.timeOut}).`
    );
    setIsSavingAtt(false);
  };

  const handleAddPersonnel = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!newPerson.fullName.trim() || !newPerson.position.trim()) {
      setErrorMsg('Full name and position are required.');
      return;
    }

    setIsSavingPerson(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/personnel`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          fullName: newPerson.fullName.trim(),
          position: newPerson.position.trim(),
          cardUid: newPerson.cardUid.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Failed to register official.');
        return;
      }
      setNewPerson({ fullName: '', position: '', cardUid: '' });
      setSuccessMsg('Official and NFC card registered.');
      fetchAll();
    } catch {
      setErrorMsg('Network error while registering official.');
    } finally {
      setIsSavingPerson(false);
    }
  };

  const handleAssignCard = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!cardModal.cardUid.trim()) {
      setErrorMsg('New NFC card UID is required.');
      return;
    }

    setIsSavingCard(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/personnel/${cardModal.personnelId}/card`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ cardUid: cardModal.cardUid.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Failed to assign card.');
        return;
      }
      setCardModal({ open: false, personnelId: null, fullName: '', cardUid: '' });
      setSuccessMsg('NFC card assigned.');
      fetchAll();
    } catch {
      setErrorMsg('Network error while assigning card.');
    } finally {
      setIsSavingCard(false);
    }
  };

  const handleDeactivateCard = async (cardId, fullName) => {
    if (!cardId) return;
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch(`${apiBase}/api/admin/cards/${cardId}/deactivate`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ reason: `Deactivated card for ${fullName}` }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Failed to deactivate card.');
        return;
      }
      setSuccessMsg(`Card deactivated for ${fullName}.`);
      fetchAll();
    } catch {
      setErrorMsg('Network error while deactivating card.');
    }
  };

  const filteredPersonnel = personnel.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      (p.fullName || '').toLowerCase().includes(q) ||
      (p.position || '').toLowerCase().includes(q) ||
      (p.last4 || '').toLowerCase().includes(q)
    );
  });

  const { kpis, trend } = overview;

  const navItems = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'attendance', label: 'Duty Attendance', icon: ClipboardCheck },
    { id: 'reports', label: 'Accomplishment Reports', icon: FileText },
    { id: 'personnel', label: 'Officials & NFC Cards', icon: CreditCard },
    { id: 'logs', label: 'Activity Logs', icon: History },
  ];

  const showDateFilter = activeTab === 'overview' || activeTab === 'attendance';
  const showMonthFilter =
    activeTab === 'overview' || activeTab === 'reports' ||
    (activeTab === 'attendance' && attendanceScope === 'month');
  const welcomeName = adminUser.full_name?.trim().split(/\s+/)[0] || 'SK Secretary';
  const currentGreeting =
    new Date().getHours() < 12
      ? 'Good morning'
      : new Date().getHours() < 18
      ? 'Good afternoon'
      : 'Good evening';
  const selectedDateLabel = new Date(`${dateFilter}T00:00:00`).toLocaleDateString('en-PH', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="admin-workspace min-h-screen flex bg-[#f5f6fc] text-slate-900">
      {/* Left Sidebar Navigation */}
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="sk-mobile-nav-backdrop fixed inset-0 z-40 bg-slate-950/50 md:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <aside className={`sk-sidebar hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-white text-slate-700 border-r border-slate-200 z-30${mobileNavOpen ? ' sk-mobile-sidebar-open' : ''}`}>
        <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 ring-1 ring-blue-200 flex items-center justify-center font-extrabold text-sm text-white shadow-sm">
            SK
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold tracking-tight text-slate-900">SK Potrero</div>
            <div className="text-[11px] text-slate-500">Duty & Report Console</div>
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="sk-mobile-nav-close md:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-5 flex-1 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Workspace
          </div>
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-200'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-300 shrink-0" />
              <span className="truncate">{adminUser.full_name || adminUser.role || 'SK Secretary'}</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Barangay Potrero, Malabon</div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-blue-50 text-[11px] font-semibold text-slate-700 transition"
            >
              <Monitor className="w-3.5 h-3.5 text-blue-600" />
              Kiosk
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sk-topbar sticky top-0 z-20 bg-[#f5f6fc]/95 backdrop-blur-md border-b border-slate-200/80 px-5 sm:px-8 py-3.5">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="sk-topbar-heading flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={mobileNavOpen}
                className="sk-mobile-menu-button md:hidden"
                onClick={() => setMobileNavOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Sangguniang Kabataan ng Potrero
                </div>
                <h1 className="truncate text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">
                  {navItems.find((n) => n.id === activeTab)?.label || 'Duty Attendance & Roster'}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {showMonthFilter && (
                <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
                  <CalendarDays className="w-3.5 h-3.5 text-blue-600" />
                  <span className="sr-only">Select report month</span>
                  <input
                    type="month"
                    value={monthFilter}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setMonthFilter(e.target.value);
                    }}
                    className="min-w-0 bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </label>
              )}
              {activeTab === 'attendance' && (
                <select
                  value={attendanceScope}
                  onChange={(e) => {
                    setAttendanceScope(e.target.value);
                    if (e.target.value === 'month') setWeekAnchorDate(`${monthFilter}-01`);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#1d4ed8]"
                >
                  <option value="week">Week ({weekRange.label})</option>
                  <option value="day">Specific Day ({dateFilter})</option>
                  <option value="month">Month ({derivedMonthHeading || monthFilter})</option>
                  <option value="all">All Records ({allAttendanceRecords.length})</option>
                </select>
              )}
              {showDateFilter && (
                <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
                  <CalendarDays className="w-3.5 h-3.5 text-blue-600" />
                  <span className="sr-only">Select attendance date</span>
                  <input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => {
                      const picked = e.target.value;
                      if (!picked) return;
                      setDateFilter(picked);
                      setWeekAnchorDate(picked);
                      setMonthFilter(picked.slice(0, 7));
                      if (activeTab === 'attendance') setAttendanceScope('day');
                    }}
                    className="min-w-0 bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </label>
              )}
              <button
                type="button"
                onClick={fetchAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-6 space-y-6">
          {activeTab === 'overview' && (
            <section
              className="sk-hero relative isolate overflow-hidden rounded-3xl bg-gradient-to-r from-blue-900 via-blue-800 to-blue-600 px-6 py-7 text-white shadow-xl shadow-blue-200/60 sm:px-8 sm:py-8"
              style={{ '--sk-cover': `url("${skCover}")` }}
            >
              <div
                aria-hidden="true"
                className="absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full bg-blue-300/25 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="absolute bottom-[-7rem] right-1/3 -z-10 h-56 w-56 rounded-full bg-sky-200/20 blur-3xl"
              />
              <div className="relative flex flex-wrap items-end justify-between gap-6">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-100">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {selectedDateLabel}
                  </div>
                  <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {currentGreeting}, {welcomeName}
                    <span className="ml-2" role="img" aria-label="wave">
                      👋
                    </span>
                  </h2>
                  <p className="mt-2 text-sm font-medium text-blue-100">
                    Sangguniang Kabataan ng Potrero · Duty &amp; Attendance
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs backdrop-blur-sm">
                      <Users className="h-4 w-4 text-blue-200" />
                      <strong className="text-sm">{kpis?.totalActive ?? personnel.length}</strong>
                      <span className="text-blue-100">Active officials</span>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs backdrop-blur-sm">
                      <Clock className="h-4 w-4 text-blue-200" />
                      <strong className="text-sm">
                        {(kpis?.onTime ?? 0) + (kpis?.late ?? 0)}
                      </strong>
                      <span className="text-blue-100">Present on selected day</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('attendance')}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-blue-800 shadow-lg transition hover:bg-blue-50"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  View attendance
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>
          )}

          {/* Compact KPI Strip */}
          {activeTab === 'overview' && (
            <div className="sk-kpi-grid grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div className="sk-kpi-card bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-slate-500">On Time (Regular Duty)</div>
                <div className="text-2xl font-extrabold text-[#0b1f3a] tabular-nums mt-0.5">
                  {kpis?.onTime ?? 0}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
              </div>
            </div>

            <div className="sk-kpi-card bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Late (Regular Duty only)</div>
                <div className="text-2xl font-extrabold text-[#0b1f3a] tabular-nums mt-0.5">
                  {kpis?.late ?? 0}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <Clock className="w-4 h-4 text-blue-600" />
              </div>
            </div>

            <div className="sk-kpi-card bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Absent</div>
                <div className="text-2xl font-extrabold text-[#0b1f3a] tabular-nums mt-0.5">
                  {kpis?.absent ?? 0}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center">
                <AlertCircle className="w-4 h-4 text-rose-600" />
              </div>
            </div>

            <div className="sk-kpi-card bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Other Activity</div>
                <div className="text-2xl font-extrabold text-[#0b1f3a] tabular-nums mt-0.5">
                  {kpis?.otherActivity ?? 0}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
              </div>
            </div>

            <div className="sk-kpi-card bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Active Roster</div>
                <div className="text-2xl font-extrabold text-[#0b1f3a] tabular-nums mt-0.5">
                  {kpis?.totalActive ?? personnel.length}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <CreditCard className="w-4 h-4 text-[#1d4ed8]" />
              </div>
            </div>

            <div className="sk-kpi-card bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between col-span-2 sm:col-span-1">
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Reports Ready</div>
                <div className="text-2xl font-extrabold text-[#0b1f3a] tabular-nums mt-0.5">
                  {summaryRows.filter((r) => r.status === 'Ready').length || (kpis?.reportsReady ?? 0)}
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <FileText className="w-4 h-4 text-blue-600" />
              </div>
            </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-center justify-between gap-2 text-xs text-rose-800 font-medium">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="underline font-semibold cursor-pointer"
              >
                Go to login
              </button>
            </div>
          )}
          {successMsg && (
            <div className="rounded-2xl bg-blue-50 border border-blue-200 px-4 py-3 flex items-center gap-2 text-xs text-blue-800 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-blue-700" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Contextual Action & Filter Toolbar */}
          {(activeTab === 'attendance' || activeTab === 'personnel') && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {activeTab === 'attendance' && (
                  <>
                    {attendanceScope !== 'week' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAttendanceScope('week');
                          setWeekAnchorDate(dateFilter || todayStr);
                        }}
                        className="sk-back-button inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] text-xs font-semibold transition cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Back to Weekly
                      </button>
                    )}
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#1d4ed8]"
                    >
                      <option value="ALL">All statuses</option>
                      <option value="On time">On time</option>
                      <option value="Late">Late</option>
                      <option value="Present">Present (other activity)</option>
                      <option value="Absent">Absent</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => openAttendanceModal(null)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-semibold shadow-2xs transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Manual entry
                    </button>
                  </>
                )}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search official, position, or date..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#1d4ed8]"
                />
              </div>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-[#0b1f3a]">
                    Recent Check-ins (Manual & Tap-In)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('attendance')}
                    className="text-xs font-semibold text-[#1d4ed8] hover:underline cursor-pointer"
                  >
                    Open Attendance →
                  </button>
                </div>
                {liveRecentCheckins.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    No check-ins recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {liveRecentCheckins.map((item) => (
                      <div key={item.id} className="py-3 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slate-900">{item.fullName}</div>
                          <div className="text-slate-500">
                            {item.position} · {item.activity} · {item.source} ·{' '}
                            <span className="tabular-nums">{item.date}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold tabular-nums text-slate-900">
                            In: {item.timeIn || '—'} · Out: {item.timeOut || '—'}
                          </div>
                          <span
                            className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              item.status === 'Late'
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
                <h2 className="text-sm font-bold text-[#0b1f3a] mb-3">5-Day Attendance Trend</h2>
                {trend.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">No trend data available.</p>
                ) : (
                  <div className="space-y-3 text-xs">
                    {trend.map((t) => (
                      <div
                        key={t.day}
                        className="flex items-center justify-between bg-slate-50/90 border border-slate-100 rounded-xl px-3.5 py-2.5"
                      >
                        <span className="font-semibold text-slate-700 tabular-nums">{t.day}</span>
                        <div className="flex items-center gap-3 tabular-nums">
                          <span className="text-blue-700 font-semibold">
                            On time: {t.onTime ?? 0}
                          </span>
                          <span className="text-blue-700 font-semibold">Late: {t.late ?? 0}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ATTENDANCE TAB */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              {attendanceScope === 'week' && (
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1d4ed8]">
                        <Users className="w-3.5 h-3.5" />
                        Weekly Duty Roster
                      </div>
                      <h2 className="text-base font-bold text-[#0b1f3a] mt-0.5">
                        Attendance by Day ({weekRange.label})
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setWeeklyShowAllDays((v) => !v)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
                      >
                        {weeklyShowAllDays ? 'Present Days Only' : 'Show All 7 Days'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const dt = new Date(`${weekRange.startYmd}T00:00:00`);
                          dt.setDate(dt.getDate() - 7);
                          const prev = formatYmdFromDateObj(dt);
                          setWeekAnchorDate(prev);
                          setDateFilter(prev);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        Prev
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWeekAnchorDate(todayStr);
                          setDateFilter(todayStr);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 font-semibold text-[#1d4ed8] cursor-pointer"
                      >
                        This Week
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const dt = new Date(`${weekRange.startYmd}T00:00:00`);
                          dt.setDate(dt.getDate() + 7);
                          const next = formatYmdFromDateObj(dt);
                          setWeekAnchorDate(next);
                          setDateFilter(next);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                      >
                        Next
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {weeklyDutyDays.length === 0 ? (
                    <div className="border border-dashed border-slate-200 rounded-xl py-8 px-4 text-center text-xs text-slate-400">
                      No present duty attendance recorded for this week ({weekRange.label}).
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden text-xs">
                      {weeklyDutyDays.map((dayGroup) => (
                        <div
                          key={dayGroup.ymd}
                          className="p-3.5 bg-white hover:bg-blue-50/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition"
                        >
                          <div className="min-w-[165px]">
                            <div className="font-bold text-[#0b1f3a]">{dayGroup.dayName}</div>
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              {dayGroup.dateLabel} ·{' '}
                              <span
                                className={`font-semibold ${
                                  dayGroup.duties.length > 0 ? 'text-[#1d4ed8]' : 'text-slate-400'
                                }`}
                              >
                                {dayGroup.duties.length} present
                              </span>
                            </div>
                          </div>

                          <div className="flex-1 flex flex-wrap items-center gap-2">
                            {dayGroup.duties.length === 0 ? (
                              <span className="text-[11px] text-slate-400 italic">
                                No duty logs recorded
                              </span>
                            ) : (
                              dayGroup.duties.map((personDuty) => {
                                const hrs = calcHoursFromTimes(
                                  personDuty.rawTimeIn || personDuty.timeIn,
                                  personDuty.rawTimeOut || personDuty.timeOut
                                );
                                return (
                                  <div
                                    key={`${dayGroup.ymd}-${personDuty.fullName}`}
                                    className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center gap-2"
                                  >
                                    <span className="font-semibold text-[#0b1f3a]">
                                      {personDuty.fullName}
                                    </span>
                                    <span className="text-[11px] text-slate-500">
                                      ({personDuty.position})
                                    </span>
                                    <span className="text-[11px] font-medium text-blue-700">
                                      {personDuty.activity}
                                    </span>
                                    <span className="text-[11px] font-medium text-slate-700 tabular-nums">
                                      In: {personDuty.timeIn} · Out: {personDuty.timeOut}
                                    </span>
                                    {hrs > 0 && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-100 text-[#1d4ed8] tabular-nums">
                                        {hrs}h
                                      </span>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setDateFilter(dayGroup.ymd);
                              setAttendanceScope('day');
                            }}
                            className="self-start sm:self-center px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-[11px] font-semibold text-[#1d4ed8] shrink-0 cursor-pointer"
                          >
                            Day Logs →
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
                <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {attendanceScope === 'day' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAttendanceScope('week');
                          setWeekAnchorDate(dateFilter || todayStr);
                        }}
                        className="sk-back-button inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-[11px] font-semibold text-[#1d4ed8] cursor-pointer"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        Back to Weekly
                      </button>
                    )}
                    <span>
                      Showing{' '}
                      <strong className="text-[#0b1f3a]">
                        {attendanceScope === 'week'
                          ? `all records for week (${weekRange.label})`
                          : attendanceScope === 'day'
                          ? `manual & tap-in records on ${dateFilter}`
                          : attendanceScope === 'month'
                          ? `records in ${derivedMonthHeading || monthFilter}`
                          : 'all individual tap-in, tap-out & manual records'}
                      </strong>
                    </span>
                  </div>
                  <span className="tabular-nums font-medium text-slate-500">
                    {visibleAttendance.length} record(s)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-5">Official / Staff</th>
                        <th className="py-3.5 px-4">Date</th>
                        <th className="py-3.5 px-4">Position</th>
                        <th className="py-3.5 px-4">Activity</th>
                        <th className="py-3.5 px-4">Time In</th>
                        <th className="py-3.5 px-4">Time Out</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Source</th>
                        <th className="py-3.5 px-5 text-right">Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {visibleAttendance.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-10 text-center text-slate-400">
                            No attendance records match your filter.
                          </td>
                        </tr>
                      ) : (
                        visibleAttendance.map((row) => (
                          <tr key={row.logKey} className="hover:bg-blue-50/25 transition">
                            <td className="py-3.5 px-5 font-semibold text-[#0b1f3a]">
                              {row.fullName}
                            </td>
                            <td className="py-3.5 px-4 font-medium tabular-nums text-slate-700">
                              {row.date}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600">{row.position}</td>
                            <td className="py-3.5 px-4 text-slate-600">{row.activity}</td>
                            <td className="py-3.5 px-4 font-semibold tabular-nums text-slate-800">
                              {row.timeIn}
                            </td>
                            <td className="py-3.5 px-4 font-semibold tabular-nums text-slate-800">
                              {row.timeOut}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                  row.status === 'Late'
                                    ? 'bg-blue-50 text-blue-700'
                                    : row.status === 'On time'
                                    ? 'bg-blue-50 text-blue-700'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {row.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-500">{row.source}</td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={() => openAttendanceModal(row)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ACCOMPLISHMENT REPORTS TAB */}
          {activeTab === 'reports' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Officer Roster Selector */}
              <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs h-fit">
                <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
                  <div className="text-xs font-bold text-[#0b1f3a]">
                    Monthly Roster ({derivedMonthHeading || monthFilter})
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                    <MousePointerClick className="w-3 h-3 text-[#1d4ed8]" />
                    Select an official to load all manual & tap-in logs
                  </div>
                </div>

                <div className="divide-y divide-slate-100 text-xs max-h-[540px] overflow-y-auto">
                  {summaryRows.length === 0 ? (
                    <div className="py-8 text-center text-slate-400">
                      No officials found for {monthFilter}.
                    </div>
                  ) : (
                    summaryRows.map((rep) => {
                      const isSelected =
                        String(selectedBeneficiaryId) === String(rep.personnel_id);
                      const activitySummary = Object.entries(rep.activityCounts || {})
                        .filter(([, count]) => Number(count) > 0)
                        .map(([activity, count]) => `${activity}: ${count}`)
                        .join(' · ');
                      return (
                        <button
                          key={rep.personnel_id}
                          type="button"
                          onClick={() => handleSelectSummaryOfficer(rep)}
                          className={`w-full text-left px-4 py-3 flex items-center justify-between gap-2 transition cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50/90 border-l-4 border-l-[#1d4ed8]'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-[#0b1f3a] truncate">{rep.full_name}</div>
                            <div className="text-[11px] text-slate-500">{rep.position}</div>
                            {activitySummary && (
                              <div className="text-[10px] text-blue-700 mt-1">
                                {activitySummary}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold tabular-nums text-[11px]">
                              {rep.entry_count} logs
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                rep.status === 'Ready'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {rep.status}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Column: Accomplishment Report Editor */}
              <div className="lg:col-span-8">
                {!selectedOfficer ? (
                  <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-xs text-slate-500">
                    Select an official from the <strong className="text-[#0b1f3a]">Monthly Roster</strong> on the left to automatically load all of their tap-in, tap-out, and manual attendance entries for{' '}
                    <strong className="text-[#0b1f3a]">{derivedMonthHeading || monthFilter}</strong>.
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-6 shadow-2xs">
                    <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
                      <div>
                        <h2 className="text-base font-bold text-[#0b1f3a]">
                          Accomplishment Report (.DOCX · Century Gothic)
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Loaded all tap-in, tap-out, and manual entries for{' '}
                          <strong className="text-slate-700">{derivedBeneficiaryName}</strong> in{' '}
                          <strong className="text-slate-700">
                            {derivedMonthHeading || monthFilter}
                          </strong>
                          .
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Each entry starts with a short, past-tense summary. Edit it to add details before saving.
                        </p>
                        {selectedOfficer && (
                          <p className="text-[11px] text-blue-700 mt-2">
                            Monthly activities:{' '}
                            {Object.entries(
                              summaryRows.find(
                                (row) => String(row.personnel_id) === String(selectedOfficer.id)
                              )?.activityCounts || {}
                            )
                              .filter(([, count]) => Number(count) > 0)
                              .map(([activity, count]) => `${activity}: ${count}`)
                              .join(' · ') || 'No activity logs'}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isSavingReport}
                          onClick={handleSaveAccomplishments}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold shadow-2xs cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {isSavingReport ? 'Saving...' : 'Save Accomplishments'}
                        </button>
                        <button
                          type="button"
                          onClick={handleLoadTapInLogs}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          <FilePlus2 className="w-3.5 h-3.5 text-[#1d4ed8]" />
                          Re-sync All Logs
                        </button>
                        <button
                          type="button"
                          onClick={handleAddRow}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Row
                        </button>
                        <button
                          type="button"
                          disabled={isExportingDocx}
                          onClick={handleDownloadDocx}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-60 text-white text-xs font-semibold shadow-2xs cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {isExportingDocx ? 'Generating .docx...' : 'Download .docx'}
                        </button>
                      </div>
                    </div>

                    <div className="mb-5 rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <span className="font-semibold text-slate-600">Beneficiary:</span>{' '}
                        <span className="text-[#0b1f3a] font-bold">
                          {derivedBeneficiaryName || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-600">Month & Duration:</span>{' '}
                        <span className="text-[#0b1f3a] font-medium">
                          {derivedMonthHeading} ({derivedDurationText || '—'})
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-600">Office:</span>{' '}
                        <span className="text-[#0b1f3a] font-medium">{derivedOfficeName}</span>
                      </div>
                      <div className="truncate">
                        <span className="font-semibold text-slate-600">File:</span>{' '}
                        <span className="font-mono text-[11px] text-[#1d4ed8]">{derivedFileName}</span>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="grid grid-cols-1 sm:grid-cols-12 bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        <div className="sm:col-span-5 py-2.5 px-4 text-center sm:border-r border-b sm:border-b-0 border-slate-200">
                          WEEK (Tap-In, Tap-Out & Manual Logs)
                        </div>
                        <div className="sm:col-span-7 py-2.5 px-4 text-center">
                          ACCOMPLISHMENT/S
                        </div>
                      </div>

                      <div className="divide-y divide-slate-200 text-xs">
                        {draftEntries.map((entry) => (
                          <div key={entry.id} className="grid grid-cols-1 sm:grid-cols-12">
                            <div className="min-w-0 sm:col-span-5 p-3.5 sm:border-r border-slate-200 space-y-2 bg-slate-50/40">
                              <select
                                value={entry.activity || 'Regular Duty'}
                                onChange={(e) =>
                                  handleUpdateRow(entry.id, 'activity', e.target.value)
                                }
                                className="min-w-0 w-full max-w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium"
                              >
                                <option value="">No attendance activity</option>
                                {attendanceActivities.map((activity) => (
                                  <option key={activity} value={activity}>
                                    {activity}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="date"
                                value={entry.entryDate || ''}
                                onChange={(e) =>
                                  handleUpdateRow(entry.id, 'entryDate', e.target.value)
                                }
                                aria-label="Accomplishment date"
                                className="min-w-0 w-full max-w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium"
                              />
                              <div className="break-words text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                {entry.weekAndDate}
                              </div>
                              <div className="grid grid-cols-3 gap-1.5">
                                <input
                                  type="text"
                                  value={entry.timeIn}
                                  onChange={(e) => handleUpdateRow(entry.id, 'timeIn', e.target.value)}
                                  placeholder="Time in"
                                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                                />
                                <input
                                  type="text"
                                  value={entry.timeOut}
                                  onChange={(e) => handleUpdateRow(entry.id, 'timeOut', e.target.value)}
                                  placeholder="Time out"
                                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                                />
                                <input
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  value={entry.hoursAccumulated}
                                  onChange={(e) =>
                                    handleUpdateRow(entry.id, 'hoursAccumulated', e.target.value)
                                  }
                                  placeholder="Hours"
                                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 tabular-nums"
                                />
                              </div>
                            </div>

                            <div className="min-w-0 sm:col-span-7 p-3.5 flex flex-col justify-between gap-2">
                              <textarea
                                rows={3}
                                value={entry.accomplishment}
                                onChange={(e) =>
                                  handleUpdateRow(entry.id, 'accomplishment', e.target.value)
                                }
                                placeholder="Enter the accomplishment for this date..."
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 resize-y focus:outline-none focus:border-[#1d4ed8]"
                              />
                              <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span>
                                  Hours:{' '}
                                  <strong className="text-slate-800">{entry.hoursAccumulated}</strong>
                                </span>
                                {draftEntries.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveRow(entry.id)}
                                    className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Remove row
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                      <div className="font-bold text-[#0b1f3a] tabular-nums">
                        TOTAL NO. OF HOURS: {totalHours} HOURS
                      </div>
                      <div className="text-slate-500">
                        Prepared by:{' '}
                        <span className="font-semibold text-slate-800">
                          {derivedBeneficiaryName || '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PERSONNEL & CARDS TAB */}
          {activeTab === 'personnel' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs h-fit">
                <h2 className="text-sm font-bold text-[#0b1f3a] mb-1">Register Official & Card</h2>
                <p className="text-xs text-slate-500 mb-4">
                  Click the UID input and tap a 13.56 MHz card on the reader.
                </p>

                <form onSubmit={handleAddPersonnel} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={newPerson.fullName}
                      onChange={(e) => setNewPerson((p) => ({ ...p, fullName: e.target.value }))}
                      placeholder="e.g. Maria Santos"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-[#1d4ed8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Position
                    </label>
                    <input
                      type="text"
                      value={newPerson.position}
                      onChange={(e) => setNewPerson((p) => ({ ...p, position: e.target.value }))}
                      placeholder="e.g. SK Kagawad"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-[#1d4ed8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      NFC Card UID (Optional)
                    </label>
                    <input
                      type="text"
                      value={newPerson.cardUid}
                      onChange={(e) => setNewPerson((p) => ({ ...p, cardUid: e.target.value }))}
                      placeholder="e.g. 2611856411"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#1d4ed8]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSavingPerson}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-60 text-white text-xs font-semibold py-2.5 px-4 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isSavingPerson ? 'Saving...' : 'Save Official'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-5">Official</th>
                        <th className="py-3.5 px-4">Position</th>
                        <th className="py-3.5 px-4">Card (Last 4)</th>
                        <th className="py-3.5 px-4">Card Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredPersonnel.map((person) => (
                        <tr key={person.id} className="hover:bg-blue-50/25 transition">
                          <td className="py-3.5 px-5 font-semibold text-[#0b1f3a]">
                            {person.fullName}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">{person.position}</td>
                          <td className="py-3.5 px-4 font-mono">
                            {person.last4 ? `•••• ${person.last4}` : '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                person.cardStatus === 'Active'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {person.cardStatus}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setCardModal({
                                  open: true,
                                  personnelId: person.id,
                                  fullName: person.fullName,
                                  cardUid: '',
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                            >
                              <KeyRound className="w-3 h-3" />
                              Assign UID
                            </button>
                            {person.cardStatus === 'Active' && person.cardId && (
                              <button
                                type="button"
                                onClick={() => handleDeactivateCard(person.cardId, person.fullName)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium cursor-pointer"
                              >
                                <Ban className="w-3 h-3" />
                                Deactivate
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ACTIVITY LOGS TAB */}
          {activeTab === 'logs' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
              <div className="divide-y divide-slate-100 text-xs">
                {logs.length === 0 ? (
                  <div className="py-10 text-center text-slate-400">No activity logs recorded yet.</div>
                ) : (
                  logs.map((log) => (
                    <div
                      key={log.id}
                      className="p-4 flex flex-wrap items-start justify-between gap-3 hover:bg-slate-50/60"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1d4ed8] font-semibold text-[11px]">
                            {log.action}
                          </span>
                          <span className="font-semibold text-slate-900">{log.summary}</span>
                        </div>
                        {log.details && <div className="text-slate-500">{log.details}</div>}
                      </div>
                      <div className="text-right text-[11px] text-slate-400 tabular-nums">
                        <div>{log.timestamp}</div>
                        <div>{log.administrator}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>

        {/* Manual Attendance Modal */}
        {attModal.open && (
          <div className="fixed inset-0 z-50 bg-[#0b1f3a]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-[#0b1f3a]">Manual Attendance Entry</h3>
                <button
                  type="button"
                  onClick={() => setAttModal((m) => ({ ...m, open: false }))}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveAttendance} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Official / Staff</label>
                  <select
                    value={attModal.personnelId}
                    onChange={(e) => setAttModal((m) => ({ ...m, personnelId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                  >
                    {personnel.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName} ({p.position})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Attendance Date (Supports Previous Days)
                  </label>
                  <input
                    type="date"
                    value={attModal.attendanceDate}
                    onChange={(e) => setAttModal((m) => ({ ...m, attendanceDate: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Activity</label>
                  <select
                    value={attModal.activity}
                    onChange={(e) => setAttModal((m) => ({ ...m, activity: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                  >
                    {attendanceActivities.map((activity) => (
                      <option key={activity} value={activity}>
                        {activity}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Time In (24h)</label>
                    <input
                      type="time"
                      value={attModal.timeIn}
                      onChange={(e) => setAttModal((m) => ({ ...m, timeIn: e.target.value }))}
                      className="min-w-0 w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Time Out (24h)</label>
                    <input
                      type="time"
                      value={attModal.timeOut}
                      onChange={(e) => setAttModal((m) => ({ ...m, timeOut: e.target.value }))}
                      className="min-w-0 w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reason for Change (Required)
                  </label>
                  <input
                    type="text"
                    required
                    value={attModal.reason}
                    onChange={(e) => setAttModal((m) => ({ ...m, reason: e.target.value }))}
                    placeholder="e.g. Missed tap-in/out on previous duty date"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Remarks (Optional)</label>
                  <input
                    type="text"
                    value={attModal.remarks}
                    onChange={(e) => setAttModal((m) => ({ ...m, remarks: e.target.value }))}
                    placeholder="Additional notes..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAttModal((m) => ({ ...m, open: false }))}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingAtt}
                    className="px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-semibold cursor-pointer"
                  >
                    {isSavingAtt ? 'Saving...' : 'Save Record'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Assign Card Modal */}
        {cardModal.open && (
          <div className="fixed inset-0 z-50 bg-[#0b1f3a]/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-[#0b1f3a]">Assign NFC Card</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCardModal({ open: false, personnelId: null, fullName: '', cardUid: '' })
                  }
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Official: <span className="font-semibold text-slate-800">{cardModal.fullName}</span>.
                Click the box below and tap the card on the reader.
              </p>

              <form onSubmit={handleAssignCard} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">New Card UID</label>
                  <input
                    type="text"
                    autoFocus
                    required
                    value={cardModal.cardUid}
                    onChange={(e) => setCardModal((c) => ({ ...c, cardUid: e.target.value }))}
                    placeholder="Tap card or type UID"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCardModal({ open: false, personnelId: null, fullName: '', cardUid: '' })
                    }
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingCard}
                    className="px-4 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-semibold cursor-pointer"
                  >
                    {isSavingCard ? 'Assigning...' : 'Save Card'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <footer className="border-t border-slate-200/80 bg-white px-5 sm:px-8 py-3.5 text-xs text-slate-500">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div>SK Potrero · Malabon City</div>
            <div>Administrative Console · Philippine Time (UTC+08:00)</div>
          </div>
        </footer>
      </div>
    </div>
  );
}