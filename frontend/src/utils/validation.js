export const STUDENT_STATUSES = ['Active', 'Graduated', 'Inactive'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STUDENT_CODE_REGEX = /^[A-Za-z0-9_-]{2,32}$/;
const PHONE_REGEX = /^[+\d\s().-]{7,30}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateString) {
  if (!DATE_REGEX.test(dateString)) return false;
  const [year, month, day] = dateString.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function validateStudentForm(values) {
  const errors = {};

  const studentCode = (values.student_code || '').trim();
  const fullName = (values.full_name || '').trim();
  const email = (values.email || '').trim().toLowerCase();
  const phone = (values.phone || '').trim();
  const course = (values.course || '').trim();
  const department = (values.department || '').trim();
  const yearOfStudy = Number(values.year_of_study);
  const enrollmentDate = (values.enrollment_date || '').trim();
  const status = (values.status || '').trim();

  if (!studentCode) {
    errors.student_code = 'Student ID is required.';
  } else if (!STUDENT_CODE_REGEX.test(studentCode)) {
    errors.student_code = 'Use 2-32 characters (letters, numbers, hyphens, underscores).';
  }

  if (!fullName) {
    errors.full_name = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 120) {
    errors.full_name = 'Full name must be between 2 and 120 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (email.length > 160 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  const digitCount = phone.replace(/\D/g, '').length;
  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!PHONE_REGEX.test(phone) || digitCount < 7) {
    errors.phone = 'Enter a valid phone number (at least 7 digits).';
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
    errors.year_of_study = 'Year of study must be between 1 and 6.';
  }

  if (!enrollmentDate) {
    errors.enrollment_date = 'Enrollment date is required.';
  } else if (!isValidCalendarDate(enrollmentDate)) {
    errors.enrollment_date = 'Enter a valid date (YYYY-MM-DD).';
  }

  if (!STUDENT_STATUSES.includes(status)) {
    errors.status = 'Select a valid status.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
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
