const VALID_STATUSES = ['Active', 'Graduated', 'Inactive'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_CODE_REGEX = /^[A-Za-z0-9_-]{2,32}$/;
const PHONE_REGEX = /^[+\d\s().-]{7,30}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateString) {
  if (!DATE_REGEX.test(dateString)) {
    return false;
  }
  const [year, month, day] = dateString.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function parsePositiveId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0 || String(id) !== String(rawId).trim()) {
    return null;
  }
  return id;
}

function validateStudentPayload(payload) {
  const errors = {};
  const body = payload && typeof payload === 'object' ? payload : {};

  const studentCode = typeof body.student_code === 'string' ? body.student_code.trim() : '';
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const course = typeof body.course === 'string' ? body.course.trim() : '';
  const department = typeof body.department === 'string' ? body.department.trim() : '';
  const enrollmentDate = typeof body.enrollment_date === 'string' ? body.enrollment_date.trim() : '';
  const status = typeof body.status === 'string' ? body.status.trim() : 'Active';
  const yearOfStudy = Number(body.year_of_study);

  if (!studentCode) {
    errors.student_code = 'Student ID / code is required.';
  } else if (!STUDENT_CODE_REGEX.test(studentCode)) {
    errors.student_code = 'Student ID must be 2-32 characters (letters, numbers, hyphens, underscores).';
  }

  if (!fullName) {
    errors.full_name = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 120) {
    errors.full_name = 'Full name must be between 2 and 120 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (email.length > 160 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const digitCount = phone.replace(/\D/g, '').length;
  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!PHONE_REGEX.test(phone) || digitCount < 7) {
    errors.phone = 'Phone number must be 7-30 characters and include at least 7 digits.';
  }

  if (!course) {
    errors.course = 'Course is required.';
  } else if (course.length < 2 || course.length > 120) {
    errors.course = 'Course must be between 2 and 120 characters.';
  }

  if (!department) {
    errors.department = 'Department is required.';
  } else if (department.length < 2 || department.length > 100) {
    errors.department = 'Department must be between 2 and 100 characters.';
  }

  if (!Number.isInteger(yearOfStudy) || yearOfStudy < 1 || yearOfStudy > 6) {
    errors.year_of_study = 'Year of study must be a whole number between 1 and 6.';
  }

  if (!enrollmentDate) {
    errors.enrollment_date = 'Enrollment date is required.';
  } else if (!isValidCalendarDate(enrollmentDate)) {
    errors.enrollment_date = 'Enrollment date must be a valid date in YYYY-MM-DD format.';
  }

  if (!VALID_STATUSES.includes(status)) {
    errors.status = `Status must be one of: ${VALID_STATUSES.join(', ')}.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      student_code: studentCode,
      full_name: fullName,
      email,
      phone,
      course,
      department,
      year_of_study: yearOfStudy,
      enrollment_date: enrollmentDate,
      status,
    },
  };
}

module.exports = {
  VALID_STATUSES,
  parsePositiveId,
  validateStudentPayload,
};
