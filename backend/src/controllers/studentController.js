const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');
const {
  VALID_STATUSES,
  parsePositiveId,
  validateStudentPayload,
} = require('../utils/validateStudent');

const STUDENT_COLUMNS = `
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

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

async function getStudents(req, res, next) {
  try {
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

    if (search) {
      const pattern = `%${escapeLikePattern(search)}%`;
      conditions.push(
        `(full_name LIKE ? ESCAPE '\\\\' OR email LIKE ? ESCAPE '\\\\' OR student_code LIKE ? ESCAPE '\\\\' OR course LIKE ? ESCAPE '\\\\')`
      );
      params.push(pattern, pattern, pattern, pattern);
    }

    if (department) {
      conditions.push('department = ?');
      params.push(department);
    }

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const listQuery = `
      SELECT ${STUDENT_COLUMNS}
      FROM students
      ${whereClause}
      ORDER BY created_at DESC, id DESC
    `;

    const statsQuery = `
      SELECT
        COUNT(*) AS totalStudents,
        COALESCE(SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END), 0) AS activeStudents,
        COALESCE(SUM(CASE WHEN status = 'Graduated' THEN 1 ELSE 0 END), 0) AS graduatedStudents,
        COALESCE(SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END), 0) AS inactiveStudents,
        COUNT(DISTINCT department) AS departmentsCount
      FROM students
    `;

    const departmentsQuery = `
      SELECT DISTINCT department
      FROM students
      ORDER BY department ASC
    `;

    const [[students], [statsRows], [departmentRows]] = await Promise.all([
      pool.execute(listQuery, params),
      pool.execute(statsQuery),
      pool.execute(departmentsQuery),
    ]);

    const rawStats = statsRows[0] || {};
    const stats = {
      totalStudents: Number(rawStats.totalStudents || 0),
      activeStudents: Number(rawStats.activeStudents || 0),
      graduatedStudents: Number(rawStats.graduatedStudents || 0),
      inactiveStudents: Number(rawStats.inactiveStudents || 0),
      departmentsCount: Number(rawStats.departmentsCount || 0),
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

    const [rows] = await pool.execute(
      `SELECT ${STUDENT_COLUMNS} FROM students WHERE id = ?`,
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

    const insertSql = `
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
    `;

    const [result] = await pool.execute(insertSql, [
      data.student_code,
      data.full_name,
      data.email,
      data.phone,
      data.course,
      data.department,
      data.year_of_study,
      data.enrollment_date,
      data.status,
    ]);

    const [createdRows] = await pool.execute(
      `SELECT ${STUDENT_COLUMNS} FROM students WHERE id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: createdRows[0],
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

    const updateSql = `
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
    `;

    const [result] = await pool.execute(updateSql, [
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
    ]);

    if (result.affectedRows === 0) {
      throw new ApiError(404, 'Student not found.');
    }

    const [updatedRows] = await pool.execute(
      `SELECT ${STUDENT_COLUMNS} FROM students WHERE id = ?`,
      [id]
    );

    res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: updatedRows[0],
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

    const [result] = await pool.execute('DELETE FROM students WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      throw new ApiError(404, 'Student not found.');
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
