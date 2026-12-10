export const attendanceActivities = [
  'Regular Duty',
  'General Cleaning',
  'Event Preparation',
  'Event Facilitation',
  'Volunteer Work',
  'Administrative Tasks',
];

const attendanceActivitySet = new Set(attendanceActivities);

export function isValidAttendanceActivity(activity) {
  return attendanceActivitySet.has(activity);
}

export function parseTimeToMinutes(value) {
  if (!value) return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(String(value));
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function getAttendanceStatus(activity, minutesSinceMidnight) {
  if (minutesSinceMidnight === null) return 'Absent';
  if (activity !== 'Regular Duty') return 'Present';
  return minutesSinceMidnight <= 8 * 60 + 15 ? 'On time' : 'Late';
}
