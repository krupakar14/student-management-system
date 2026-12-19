import { useEffect, useState } from 'react';
import { STUDENT_STATUSES, validateStudentForm } from '../utils/validation';

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

function getInitialValues(student) {
  if (!student) {
    return {
      student_code: '',
      full_name: '',
      email: '',
      phone: '',
      course: '',
      department: '',
      year_of_study: '1',
      enrollment_date: getTodayDate(),
      status: 'Active',
    };
  }

  return {
    student_code: student.student_code || '',
    full_name: student.full_name || '',
    email: student.email || '',
    phone: student.phone || '',
    course: student.course || '',
    department: student.department || '',
    year_of_study: String(student.year_of_study ?? 1),
    enrollment_date: String(student.enrollment_date || '').slice(0, 10),
    status: student.status || 'Active',
  };
}

export default function StudentModal({
  isOpen,
  student,
  submitting,
  serverError,
  serverFieldErrors,
  onClose,
  onSubmit,
}) {
  const [values, setValues] = useState(() => getInitialValues(student));
  const [errors, setErrors] = useState({});

  const isEditMode = Boolean(student);

  useEffect(() => {
    if (isOpen) {
      setValues(getInitialValues(student));
      setErrors({});
    }
  }, [isOpen, student]);

  useEffect(() => {
    if (serverFieldErrors) {
      setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  function handleChange(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const result = validateStudentForm(values);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    onSubmit(result.sanitized);
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={() => !submitting && onClose()}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="student-modal-title">
              {isEditMode ? 'Edit Student Record' : 'Add New Student'}
            </h2>
            <p className="modal-subtitle">
              {isEditMode
                ? `Updating profile for ${student.full_name}`
                : 'Fill in the enrollment details below.'}
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleFormSubmit} noValidate>
          <div className="modal-body">
            {serverError && (
              <div className="alert alert--error" role="alert">
                {serverError}
              </div>
            )}

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="student_code">Student ID *</label>
                <input
                  id="student_code"
                  type="text"
                  className={`input-control ${errors.student_code ? 'input-control--error' : ''}`}
                  placeholder="e.g., TN-2026-315"
                  value={values.student_code}
                  onChange={(e) => handleChange('student_code', e.target.value)}
                  disabled={submitting}
                />
                {errors.student_code && <span className="field-error">{errors.student_code}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="full_name">Full Name *</label>
                <input
                  id="full_name"
                  type="text"
                  className={`input-control ${errors.full_name ? 'input-control--error' : ''}`}
                  placeholder="e.g., Sundararajan Krishnan"
                  value={values.full_name}
                  onChange={(e) => handleChange('full_name', e.target.value)}
                  disabled={submitting}
                />
                {errors.full_name && <span className="field-error">{errors.full_name}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="email">Email Address *</label>
                <input
                  id="email"
                  type="email"
                  className={`input-control ${errors.email ? 'input-control--error' : ''}`}
                  placeholder="sundar.k@tn-portal.example.in"
                  value={values.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  disabled={submitting}
                />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="phone">Phone Number *</label>
                <input
                  id="phone"
                  type="tel"
                  className={`input-control ${errors.phone ? 'input-control--error' : ''}`}
                  placeholder="+91 98405 11223"
                  value={values.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  disabled={submitting}
                />
                {errors.phone && <span className="field-error">{errors.phone}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="course">Course / Program *</label>
                <input
                  id="course"
                  type="text"
                  className={`input-control ${errors.course ? 'input-control--error' : ''}`}
                  placeholder="B.E. Computer Science & Engineering (Chennai)"
                  value={values.course}
                  onChange={(e) => handleChange('course', e.target.value)}
                  disabled={submitting}
                />
                {errors.course && <span className="field-error">{errors.course}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="department">Department *</label>
                <input
                  id="department"
                  type="text"
                  className={`input-control ${errors.department ? 'input-control--error' : ''}`}
                  placeholder="Computer Science"
                  value={values.department}
                  onChange={(e) => handleChange('department', e.target.value)}
                  disabled={submitting}
                />
                {errors.department && <span className="field-error">{errors.department}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="year_of_study">Year of Study *</label>
                <select
                  id="year_of_study"
                  className={`input-control ${errors.year_of_study ? 'input-control--error' : ''}`}
                  value={values.year_of_study}
                  onChange={(e) => handleChange('year_of_study', e.target.value)}
                  disabled={submitting}
                >
                  {[1, 2, 3, 4, 5, 6].map((yr) => (
                    <option key={yr} value={String(yr)}>
                      Year {yr}
                    </option>
                  ))}
                </select>
                {errors.year_of_study && <span className="field-error">{errors.year_of_study}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="enrollment_date">Enrollment Date *</label>
                <input
                  id="enrollment_date"
                  type="date"
                  className={`input-control ${errors.enrollment_date ? 'input-control--error' : ''}`}
                  value={values.enrollment_date}
                  onChange={(e) => handleChange('enrollment_date', e.target.value)}
                  disabled={submitting}
                />
                {errors.enrollment_date && (
                  <span className="field-error">{errors.enrollment_date}</span>
                )}
              </div>

              <div className="form-field form-field--full">
                <label htmlFor="status">Enrollment Status *</label>
                <select
                  id="status"
                  className={`input-control ${errors.status ? 'input-control--error' : ''}`}
                  value={values.status}
                  onChange={(e) => handleChange('status', e.target.value)}
                  disabled={submitting}
                >
                  {STUDENT_STATUSES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                {errors.status && <span className="field-error">{errors.status}</span>}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEditMode ? 'Save Changes' : 'Create Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
