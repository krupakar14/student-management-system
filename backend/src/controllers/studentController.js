const { pool, isPostgres, getNeonSql } = require('../config/db');
const ApiError = require('../utils/ApiError');
const {
  VALID_STATUSES,
  parsePositiveId,
  validateStudentPayload,
} = require('../utils/validateStudent');

const MYSQL_STUDENT_COLUMNS = `
  id,
  student_code,
  full_name,
  email,
  phone,
  course,
  department,
  year_of_study,
  enrollment_date,
  status,
  created_at
`;

const PG_STUDENT_COLUMNS = `
  id,
  student_code,
  full_name,
  email,
  phone,
  course,
  department,
  year_of_study,
  TO_CHAR(enrollment_date, 'YYYY-MM-DD') AS enrollment_date,
  status,
  created_at
`;

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

async function runSelect(sql, params = []) {
  if (isPostgres()) {
    return getNeonSql().query(sql, params);
  }
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function getStudents(req, res, next) {
  try {
    const pg = isPostgres();
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const department =
      typeof req.query.department === 'string' ? req.query.department.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    if (status && !VALID_STATUSES.includes(status)) {
      throw new ApiError(
        400,
        `Invalid status filter. Expected one of: ${VALID_STATUSES.join(', ')}.`
      );
    }

    const conditions = [];
    const params = [];
    const ph = (index) => (pg ? `$${index}` : '?');

    if (search) {
      const pattern = `%${escapeLikePattern(search)}%`;
      const p1 = ph(params.length + 1);
      const p2 = ph(params.length + 2);
      const p3 = ph(params.length + 3);
      const p4 = ph(params.length + 4);
      if (pg) {
        conditions.push(
          `(full_name ILIKE ${p1} ESCAPE '\\' OR email ILIKE ${p2} ESCAPE '\\' OR student_code ILIKE ${p3} ESCAPE '\\' OR course ILIKE ${p4} ESCAPE '\\')`
        );
      } else {
        conditions.push(
          `(full_name LIKE ${p1} ESCAPE '\\\\' OR email LIKE ${p2} ESCAPE '\\\\' OR student_code LIKE ${p3} ESCAPE '\\\\' OR course LIKE ${p4} ESCAPE '\\\\')`
        );
      }
      params.push(pattern, pattern, pattern, pattern);
    }

    if (department) {
      conditions.push(`department = ${ph(params.length + 1)}`);
      params.push(department);
    }

    if (status) {
      conditions.push(`status = ${ph(params.length + 1)}`);
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const columns = pg ? PG_STUDENT_COLUMNS : MYSQL_STUDENT_COLUMNS;

    const listQuery = `
      SELECT ${columns}
      FROM students
      ${whereClause}
      ORDER BY created_at DESC, id DESC
    `;

    const statsQuery = `
      SELECT
        COUNT(*) AS total_students,
        COALESCE(SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END), 0) AS active_students,
        COALESCE(SUM(CASE WHEN status = 'Graduated' THEN 1 ELSE 0 END), 0) AS graduated_students,
        COALESCE(SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END), 0) AS inactive_students,
        COUNT(DISTINCT department) AS departments_count
      FROM students
    `;

    const departmentsQuery = `
      SELECT DISTINCT department
      FROM students
      ORDER BY department ASC
    `;

    const [students, statsRows, departmentRows] = await Promise.all([
      runSelect(listQuery, params),
      runSelect(statsQuery),
      runSelect(departmentsQuery),
    ]);

    const rawStats = statsRows[0] || {};
    const stats = {
      totalStudents: Number(rawStats.total_students ?? rawStats.totalStudents ?? 0),
      activeStudents: Number(rawStats.active_students ?? rawStats.activeStudents ?? 0),
      graduatedStudents: Number(rawStats.graduated_students ?? rawStats.graduatedStudents ?? 0),
      inactiveStudents: Number(rawStats.inactive_students ?? rawStats.inactiveStudents ?? 0),
      departmentsCount: Number(rawStats.departments_count ?? rawStats.departmentsCount ?? 0),
    };

    const departments = departmentRows.map((row) => row.department);

    res.status(200).json({
      success: true,
      data: students,
      meta: {
        count: students.length,
        stats,
        departments,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getStudentById(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      throw new ApiError(400, 'Invalid student ID. Expected a positive integer.');
    }

    const pg = isPostgres();
    const columns = pg ? PG_STUDENT_COLUMNS : MYSQL_STUDENT_COLUMNS;
    const rows = await runSelect(
      `SELECT ${columns} FROM students WHERE id = ${pg ? '$1' : '?'}`,
      [id]
    );

    if (rows.length === 0) {
      throw new ApiError(404, 'Student not found.');
    }

    res.status(200).json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
}

async function createStudent(req, res, next) {
  try {
    const { isValid, errors, data } = validateStudentPayload(req.body);
    if (!isValid) {
      throw new ApiError(400, 'Please fix the validation errors.', errors);
    }

    const values = [
      data.student_code,
      data.full_name,
      data.email,
      data.phone,
      data.course,
      data.department,
      data.year_of_study,
      data.enrollment_date,
      data.status,
    ];

    let createdStudent;
    if (isPostgres()) {
      const rows = await getNeonSql().query(
        `
          INSERT INTO students (
            student_code,
            full_name,
            email,
            phone,
            course,
            department,
            year_of_study,
            enrollment_date,
            status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          RETURNING ${PG_STUDENT_COLUMNS}
        `,
        values
      );
      createdStudent = rows[0];
    } else {
      const [result] = await pool.execute(
        `
          INSERT INTO students (
            student_code,
            full_name,
            email,
            phone,
            course,
            department,
            year_of_study,
            enrollment_date,
            status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        values
      );

      const [createdRows] = await pool.execute(
        `SELECT ${MYSQL_STUDENT_COLUMNS} FROM students WHERE id = ?`,
        [result.insertId]
      );
      createdStudent = createdRows[0];
    }

    res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: createdStudent,
    });
  } catch (error) {
    next(error);
  }
}

async function updateStudent(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      throw new ApiError(400, 'Invalid student ID. Expected a positive integer.');
    }

    const { isValid, errors, data } = validateStudentPayload(req.body);
    if (!isValid) {
      throw new ApiError(400, 'Please fix the validation errors.', errors);
    }

    const values = [
      data.student_code,
      data.full_name,
      data.email,
      data.phone,
      data.course,
      data.department,
      data.year_of_study,
      data.enrollment_date,
      data.status,
      id,
    ];

    let updatedStudent;
    if (isPostgres()) {
      const rows = await getNeonSql().query(
        `
          UPDATE students
          SET
            student_code = $1,
            full_name = $2,
            email = $3,
            phone = $4,
            course = $5,
            department = $6,
            year_of_study = $7,
            enrollment_date = $8,
            status = $9
          WHERE id = $10
          RETURNING ${PG_STUDENT_COLUMNS}
        `,
        values
      );
      if (rows.length === 0) {
        throw new ApiError(404, 'Student not found.');
      }
      updatedStudent = rows[0];
    } else {
      const [result] = await pool.execute(
        `
          UPDATE students
          SET
            student_code = ?,
            full_name = ?,
            email = ?,
            phone = ?,
            course = ?,
            department = ?,
            year_of_study = ?,
            enrollment_date = ?,
            status = ?
          WHERE id = ?
        `,
        values
      );

      if (result.affectedRows === 0) {
        throw new ApiError(404, 'Student not found.');
      }

      const [updatedRows] = await pool.execute(
        `SELECT ${MYSQL_STUDENT_COLUMNS} FROM students WHERE id = ?`,
        [id]
      );
      updatedStudent = updatedRows[0];
    }

    res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: updatedStudent,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteStudent(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      throw new ApiError(400, 'Invalid student ID. Expected a positive integer.');
    }

    if (isPostgres()) {
      const rows = await getNeonSql().query(
        'DELETE FROM students WHERE id = $1 RETURNING id',
        [id]
      );
      if (rows.length === 0) {
        throw new ApiError(404, 'Student not found.');
      }
    } else {
      const [result] = await pool.execute('DELETE FROM students WHERE id = ?', [id]);
      if (result.affectedRows === 0) {
        throw new ApiError(404, 'Student not found.');
      }
    }

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully.',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
};
