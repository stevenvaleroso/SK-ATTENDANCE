ALTER TABLE attendance_records
  ADD COLUMN activity VARCHAR(80) NOT NULL DEFAULT 'Regular Duty' AFTER source,
  MODIFY COLUMN status ENUM('On time', 'Late', 'Absent', 'Present') NOT NULL DEFAULT 'Absent';
