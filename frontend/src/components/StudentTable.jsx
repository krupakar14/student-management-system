const AVATAR_TONES = ['blue', 'teal', 'violet', 'amber', 'rose', 'slate'];

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarTone(seed) {
  const str = String(seed || '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

function formatDate(dateValue) {
  if (!dateValue) return '—';
  const normalized = String(dateValue).slice(0, 10);
  const parts = normalized.split('-');
  if (parts.length !== 3) return normalized;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return normalized;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function StudentTable({
  students,
  loading,
  hasActiveFilters,
  onEdit,
  onDelete,
  onResetFilters,
  onAddNew,
}) {
  if (loading && students.length === 0) {
    return (
      <div className="table-state" role="status">
        <div className="spinner" aria-hidden="true" />
        <p>Loading student records...</p>
      </div>
    );
  }

  if (!loading && students.length === 0) {
    return (
      <div className="table-state">
        <h3>{hasActiveFilters ? 'No matching students found' : 'No students registered yet'}</h3>
        <p>
          {hasActiveFilters
            ? 'Try adjusting your search query or resetting the active filters.'
            : 'Enroll your first student record to start managing the academic roster.'}
        </p>
        {hasActiveFilters ? (
          <button type="button" className="btn btn--secondary" onClick={onResetFilters}>
            Reset Filters
          </button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onAddNew}>
            + Enroll Student
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="students-table">
        <thead>
          <tr>
            <th>Student ID</th>
            <th>Student</th>
            <th>Contact</th>
            <th>Degree Program &amp; Department</th>
            <th>Standing</th>
            <th>Enrolled</th>
            <th>Status</th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student, index) => (
            <tr key={student.id} style={{ '--row-index': index }}>
              <td>
                <span className="code-pill">{student.student_code}</span>
              </td>
              <td>
                <div className="student-identity">
                  <span
                    className={`avatar avatar--${getAvatarTone(student.full_name)}`}
                    aria-hidden="true"
                  >
                    {getInitials(student.full_name)}
                  </span>
                  <span className="student-name">{student.full_name}</span>
                </div>
              </td>
              <td>
                <div className="contact-cell">
                  <a href={`mailto:${student.email}`} className="contact-email">
                    {student.email}
                  </a>
                  <span className="contact-phone">{student.phone}</span>
                </div>
              </td>
              <td>
                <div className="program-cell">
                  <span className="program-course">{student.course}</span>
                  <span className="program-dept">{student.department}</span>
                </div>
              </td>
              <td className="tabular-nums">Year {student.year_of_study}</td>
              <td className="tabular-nums">{formatDate(student.enrollment_date)}</td>
              <td>
                <span className={`status-badge status-badge--${student.status.toLowerCase()}`}>
                  <span className="status-badge__dot" aria-hidden="true" />
                  {student.status}
                </span>
              </td>
              <td className="col-actions">
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => onEdit(student)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger-ghost btn--sm"
                    onClick={() => onDelete(student)}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
