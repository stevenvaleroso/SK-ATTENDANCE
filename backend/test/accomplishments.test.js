import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ensureAccomplishmentEntry,
  getActivityAccomplishment,
} from '../accomplishments.js';

test('existing accomplishment data is preserved for the same person, date, and month', async () => {
  const queries = [];
  const conn = {
    async query(sql, params) {
      queries.push({ sql, params });
      return [[{ id: 17 }], []];
    },
  };

  const id = await ensureAccomplishmentEntry(conn, 4, '2026-12-11', 'Event Preparation');

  assert.equal(id, 17);
  assert.equal(queries.length, 1);
});

test('attendance creates a Draft accomplishment entry when no old entry exists', async () => {
  const queries = [];
  const conn = {
    async query(sql, params) {
      queries.push({ sql, params });
      if (sql.includes('SELECT id')) return [[], []];
      return [{ insertId: 29 }, []];
    },
  };

  const id = await ensureAccomplishmentEntry(conn, 4, '2026-12-11', 'Volunteer Work');

  assert.equal(id, 29);
  assert.deepEqual(queries[1].params, [
    4,
    '2026-12-11',
    '2026-12',
    'Participated in volunteer work.',
  ]);
  assert.match(queries[1].sql, /'Draft'/);
});

test('activity descriptions are concise and written in past tense', () => {
  const expectedDescriptions = [
    ['Regular Duty', 'Completed regular duties.'],
    ['General Cleaning', 'Completed general cleaning.'],
    ['Event Preparation', 'Prepared for an event.'],
    ['Event Facilitation', 'Facilitated event activities.'],
    ['Volunteer Work', 'Participated in volunteer work.'],
    ['Administrative Tasks', 'Completed administrative tasks.'],
  ];

  for (const [activity, description] of expectedDescriptions) {
    assert.equal(getActivityAccomplishment(activity), description);
  }
  assert.equal(getActivityAccomplishment('unknown'), 'Completed assigned duties.');
});
