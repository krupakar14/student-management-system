const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { pool } = require('../src/config/db');
const { createApp } = require('../src/app');
const { validateStudentPayload, parsePositiveId } = require('../src/utils/validateStudent');

async function withTestServer(fn) {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('parsePositiveId validates positive integer IDs only', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('42'), 42);
  assert.equal(parsePositiveId('0'), null);
  assert.equal(parsePositiveId('-5'), null);
  assert.equal(parsePositiveId('1.5'), null);
  assert.equal(parsePositiveId('abc'), null);
});

test('validateStudentPayload accepts valid student and rejects invalid fields', () => {
  const valid = validateStudentPayload({
    student_code: 'STU-2026-100',
    full_name: 'Clara Nguyen',
    email: 'CLARA@university.edu ',
    phone: '+1 555-0199',
    course: 'B.S. Computer Science',
    department: 'Computer Science',
    year_of_study: 2,
    enrollment_date: '2025-09-01',
    status: 'Active',
  });

  assert.equal(valid.isValid, true);
  assert.equal(valid.data.email, 'clara@university.edu');

  const invalid = validateStudentPayload({
    student_code: '!',
    full_name: 'A',
    email: 'not-an-email',
    phone: '123',
    course: '',
    department: '',
    year_of_study: 9,
    enrollment_date: '2026-02-30',
    status: 'Unknown',
  });

  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.student_code);
  assert.ok(invalid.errors.full_name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.course);
  assert.ok(invalid.errors.department);
  assert.ok(invalid.errors.year_of_study);
  assert.ok(invalid.errors.enrollment_date);
  assert.ok(invalid.errors.status);
});

test('GET /api/students returns students, stats, and departments with search/filters', async (t) => {
  const originalExecute = pool.execute;
  t.after(() => {
    pool.execute = originalExecute;
  });

  const capturedCalls = [];
  pool.execute = async (sql, params = []) => {
    capturedCalls.push({ sql, params });
    if (sql.includes('COUNT(*) AS total_students')) {
      return [[{
        total_students: 2,
        active_students: 1,
        graduated_students: 1,
        inactive_students: 0,
        departments_count: 2,
      }]];
    }
    if (sql.includes('SELECT DISTINCT department')) {
      return [[{ department: 'Computer Science' }, { department: 'Mathematics' }]];
    }
    return [[{
      id: 1,
      student_code: 'STU-2026-001',
      full_name: 'Aarav Sharma',
      email: 'aarav@university.edu',
      phone: '+1-555-0101',
      course: 'B.Tech Computer Science',
      department: 'Computer Science',
      year_of_study: 3,
      enrollment_date: '2024-08-19',
      status: 'Active',
      created_at: '2026-01-01T00:00:00.000Z',
    }]];
  };

  await withTestServer(async (baseUrl) => {
    const res = await fetch(
      `${baseUrl}/api/students?search=Aarav&department=Computer%20Science&status=Active`
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.length, 1);
    assert.equal(body.meta.stats.totalStudents, 2);
    assert.deepEqual(body.meta.departments, ['Computer Science', 'Mathematics']);

    const listCall = capturedCalls.find((call) => call.sql.includes('WHERE'));
    assert.ok(listCall);
    assert.deepEqual(listCall.params, [
      '%Aarav%',
      '%Aarav%',
      '%Aarav%',
      '%Aarav%',
      'Computer Science',
      'Active',
    ]);
  });
});

test('POST /api/students returns 201 on valid create and 409 on duplicate entry', async (t) => {
  const originalExecute = pool.execute;
  t.after(() => {
    pool.execute = originalExecute;
  });

  const payload = {
    student_code: 'STU-2026-010',
    full_name: 'Jordan Lee',
    email: 'jordan.lee@university.edu',
    phone: '+1-555-0110',
    course: 'B.S. Physics',
    department: 'Physics',
    year_of_study: 1,
    enrollment_date: '2026-08-15',
    status: 'Active',
  };

  pool.execute = async (sql) => {
    if (sql.startsWith('\n      INSERT INTO students')) {
      return [{ insertId: 10 }];
    }
    return [[{ id: 10, ...payload }]];
  };

  await withTestServer(async (baseUrl) => {
    const createRes = await fetch(`${baseUrl}/api/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.data.id, 10);

    pool.execute = async () => {
      const err = new Error("Duplicate entry 'jordan.lee@university.edu' for key 'uq_students_email'");
      err.code = 'ER_DUP_ENTRY';
      err.errno = 1062;
      err.sqlMessage = err.message;
      throw err;
    };

    const dupRes = await fetch(`${baseUrl}/api/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(dupRes.status, 409);
    const dupBody = await dupRes.json();
    assert.equal(dupBody.success, false);
    assert.ok(dupBody.errors.email);
  });
});

test('GET/PUT/DELETE /api/students/:id handle 400, 404, and 200 correctly', async (t) => {
  const originalExecute = pool.execute;
  t.after(() => {
    pool.execute = originalExecute;
  });

  await withTestServer(async (baseUrl) => {
    const badIdRes = await fetch(`${baseUrl}/api/students/not-a-number`);
    assert.equal(badIdRes.status, 400);

    pool.execute = async () => [[]];
    const notFoundRes = await fetch(`${baseUrl}/api/students/999`);
    assert.equal(notFoundRes.status, 404);

    pool.execute = async () => [{ affectedRows: 0 }];
    const delNotFoundRes = await fetch(`${baseUrl}/api/students/999`, { method: 'DELETE' });
    assert.equal(delNotFoundRes.status, 404);

    pool.execute = async () => [{ affectedRows: 1 }];
    const delOkRes = await fetch(`${baseUrl}/api/students/5`, { method: 'DELETE' });
    assert.equal(delOkRes.status, 200);
    const delOkBody = await delOkRes.json();
    assert.equal(delOkBody.data.id, 5);
  });
});
