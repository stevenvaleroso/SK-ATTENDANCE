import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attendanceActivities,
  getAttendanceStatus,
  isValidAttendanceActivity,
  parseTimeToMinutes,
} from '../attendanceRules.js';

test('Regular Duty uses the 8:15 AM grace-period cutoff', () => {
  assert.equal(getAttendanceStatus('Regular Duty', parseTimeToMinutes('08:15')), 'On time');
  assert.equal(getAttendanceStatus('Regular Duty', parseTimeToMinutes('08:16')), 'Late');
});

test('non-Regular Duty activities are Present regardless of tap-in time', () => {
  for (const activity of attendanceActivities.filter((item) => item !== 'Regular Duty')) {
    assert.equal(getAttendanceStatus(activity, parseTimeToMinutes('19:30')), 'Present');
  }
});

test('missing time-in is Absent', () => {
  assert.equal(getAttendanceStatus('Regular Duty', null), 'Absent');
});

test('only configured activities and valid 24-hour times are accepted', () => {
  assert.equal(isValidAttendanceActivity('Event Preparation'), true);
  assert.equal(isValidAttendanceActivity('Unknown activity'), false);
  assert.equal(parseTimeToMinutes('17:00'), 17 * 60);
  assert.equal(parseTimeToMinutes('24:00'), null);
});
