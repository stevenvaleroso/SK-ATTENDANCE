import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureAccomplishmentEntry } from '../accomplishments.js';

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
    'Volunteer Work',
  ]);
  assert.match(queries[1].sql, /'Draft'/);
});
