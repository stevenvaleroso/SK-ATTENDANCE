export async function ensureAccomplishmentEntry(conn, personnelId, attendanceDate, activity) {
  const [existing] = await conn.query(
    `SELECT id FROM accomplishments
     WHERE personnel_id = ? AND entry_date = ? AND report_month = ?
     LIMIT 1`,
    [personnelId, attendanceDate, attendanceDate.slice(0, 7)]
  );
  if (existing.length > 0) return existing[0].id;

  const [result] = await conn.query(
    `INSERT INTO accomplishments (personnel_id, entry_date, report_month, description, report_status)
     VALUES (?, ?, ?, ?, 'Draft')`,
    [personnelId, attendanceDate, attendanceDate.slice(0, 7), activity]
  );
  return result.insertId;
}
