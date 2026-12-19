export default function StatsCards({ stats, filteredCount, hasActiveFilters }) {
  const activeShare =
    stats.totalStudents > 0
      ? Math.round((stats.activeStudents / stats.totalStudents) * 100)
      : 0;

  const cards = [
    {
      label: 'Total Enrollment',
      value: stats.totalStudents,
      sublabel: hasActiveFilters
        ? `${filteredCount} shown under current filter`
        : `${stats.graduatedStudents} graduated · ${stats.inactiveStudents} inactive`,
      tone: 'cobalt',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      label: 'Active Students',
      value: stats.activeStudents,
      sublabel:
        stats.totalStudents > 0
          ? `${activeShare}% currently enrolled full-time`
          : 'No students enrolled yet',
      tone: 'emerald',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ),
    },
    {
      label: 'Academic Departments',
      value: stats.departmentsCount,
      sublabel: 'Active faculties & degree programs',
      tone: 'amber',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21h18" />
          <path d="M5 21V7l8-4v18" />
          <path d="M19 21V11l-6-4" />
          <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" />
        </svg>
      ),
    },
  ];

  return (
    <section className="stats-grid" aria-label="Student summary statistics">
      {cards.map((card) => (
        <article key={card.label} className={`stat-card stat-card--${card.tone}`}>
          <div className="stat-card__top">
            <span className="stat-card__label">{card.label}</span>
            <span className={`stat-card__icon stat-card__icon--${card.tone}`} aria-hidden="true">
              {card.icon}
            </span>
          </div>
          <strong className="stat-card__value">{card.value}</strong>
          <span className="stat-card__sublabel">{card.sublabel}</span>
        </article>
      ))}
    </section>
  );
}
