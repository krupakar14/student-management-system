import { STUDENT_STATUSES } from '../utils/validation';

export default function FilterBar({
  search,
  department,
  status,
  departments,
  hasActiveFilters,
  onSearchChange,
  onDepartmentChange,
  onStatusChange,
  onReset,
}) {
  return (
    <section className="filter-bar" aria-label="Search and filter students">
      <div className="filter-bar__field filter-bar__field--search">
        <label htmlFor="student-search" className="sr-only">
          Search students
        </label>
        <span className="search-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </span>
        <input
          id="student-search"
          type="search"
          className="input-control input-control--with-icon"
          placeholder="Search by student name, email, ID, or degree course..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-bar__field">
        <label htmlFor="department-filter" className="sr-only">
          Filter by department
        </label>
        <select
          id="department-filter"
          className="input-control"
          value={department}
          onChange={(e) => onDepartmentChange(e.target.value)}
        >
          <option value="">All Departments</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-bar__field">
        <label htmlFor="status-filter" className="sr-only">
          Filter by status
        </label>
        <select
          id="status-filter"
          className="input-control"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          {STUDENT_STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        className="btn btn--secondary"
        onClick={onReset}
        disabled={!hasActiveFilters}
      >
        Reset Filters
      </button>
    </section>
  );
}
