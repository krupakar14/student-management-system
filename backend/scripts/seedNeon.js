const fs = require('node:fs');
const path = require('node:path');
const { neon } = require('@neondatabase/serverless');

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envLocalPath = path.resolve(__dirname, '../../frontend/.env.local');
  if (fs.existsSync(envLocalPath)) {
    const content = fs.readFileSync(envLocalPath, 'utf8');
    const match = content.match(/^DATABASE_URL=(.+)$/m);
    if (match) {
      return match[1].trim().replace(/^["']|["']$/g, '');
    }
  }
  throw new Error('DATABASE_URL not found in environment or frontend/.env.local');
}

const SEED_STUDENTS = [
  ['TN-2024-101', 'Karthikeyan Subramanian', 'karthikeyan.s@tn-portal.example.in', '+91 98401 23456', 'B.E. Computer Science & Engineering (Chennai)', 'Computer Science', 3, '2024-08-12', 'Active'],
  ['TN-2025-204', 'Divyadharshini Natarajan', 'divya.natarajan@tn-portal.example.in', '+91 94432 87610', 'B.Tech Artificial Intelligence & Data Science (Coimbatore)', 'Artificial Intelligence', 2, '2025-08-18', 'Active'],
  ['TN-2023-088', 'Aravindhan Murugesan', 'aravindhan.m@tn-portal.example.in', '+91 98940 55123', 'B.E. Electronics & Communication (Madurai)', 'Electronics & Communication', 4, '2023-08-14', 'Active'],
  ['TN-2022-045', 'Meenakshi Sundaram', 'meenakshi.s@tn-portal.example.in', '+91 97899 41022', 'B.Com. Corporate Secretaryship (Trichy)', 'Commerce & Finance', 3, '2022-08-16', 'Graduated'],
  ['TN-2026-312', 'Vigneshwaran Selvam', 'vignesh.selvam@tn-portal.example.in', '+91 96001 77439', 'B.E. Mechanical Engineering (Salem)', 'Mechanical Engineering', 1, '2026-08-10', 'Active'],
  ['TN-2025-256', 'Harini Balasubramanian', 'harini.b@tn-portal.example.in', '+91 98422 60981', 'B.Tech Information Technology (Vellore)', 'Information Technology', 2, '2025-08-18', 'Active'],
  ['TN-2024-179', 'Praveen Kumar Rajendran', 'praveen.r@tn-portal.example.in', '+91 94861 33904', 'B.E. Civil Engineering (Thanjavur)', 'Civil Engineering', 3, '2024-08-12', 'Inactive'],
  ['TN-2023-097', 'Keerthana Venkatesh', 'keerthana.v@tn-portal.example.in', '+91 97901 88215', 'B.Sc. Biotechnology (Tirunelveli)', 'Biotechnology', 3, '2023-08-14', 'Active'],
  ['TN-2022-031', 'Senthilnathan Palanisamy', 'senthil.p@tn-portal.example.in', '+91 99440 19834', 'M.E. Structural Engineering (Erode)', 'Civil Engineering', 2, '2022-09-01', 'Graduated'],
  ['TN-2025-289', 'Ananya Ramaswamy', 'ananya.r@tn-portal.example.in', '+91 98410 74562', 'M.C.A. Computer Applications (Chennai)', 'Computer Applications', 2, '2025-08-20', 'Active'],
];

async function main() {
  const sql = neon(loadDatabaseUrl());

  await sql.query(`
    CREATE TABLE IF NOT EXISTS students (
      id SERIAL PRIMARY KEY,
      student_code VARCHAR(32) NOT NULL,
      full_name VARCHAR(120) NOT NULL,
      email VARCHAR(160) NOT NULL,
      phone VARCHAR(30) NOT NULL,
      course VARCHAR(120) NOT NULL,
      department VARCHAR(100) NOT NULL,
      year_of_study SMALLINT NOT NULL CHECK (year_of_study BETWEEN 1 AND 6),
      enrollment_date DATE NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Graduated', 'Inactive')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT uq_students_student_code UNIQUE (student_code),
      CONSTRAINT uq_students_email UNIQUE (email)
    )
  `);
  await sql.query('CREATE INDEX IF NOT EXISTS idx_students_department ON students (department)');
  await sql.query('CREATE INDEX IF NOT EXISTS idx_students_status ON students (status)');

  for (const row of SEED_STUDENTS) {
    await sql.query(
      `INSERT INTO students (
        student_code, full_name, email, phone, course, department, year_of_study, enrollment_date, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (student_code) DO NOTHING`,
      row
    );
  }

  const countRows = await sql.query('SELECT COUNT(*)::int AS total FROM students');
  console.log('Neon Postgres students count:', countRows[0].total);
}

main().catch((err) => {
  console.error('Failed to initialize Neon database:', err.message);
  process.exit(1);
});
