import { useCallback, useEffect, useState } from 'react';
import {
  ApiClientError,
  createStudent,
  deleteStudent,
  fetchStudents,
  updateStudent,
} from './api/studentsApi';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import FilterBar from './components/FilterBar';
import StatsCards from './components/StatsCards';
import StudentModal from './components/StudentModal';
import StudentTable from './components/StudentTable';

const DEFAULT_STATS = {
  totalStudents: 0,
  activeStudents: 0,
  graduatedStudents: 0,
  inactiveStudents: 0,
  departmentsCount: 0,
};

function getInitialTheme() {
  try {
    return localStorage.getItem('registrar_theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [departments, setDepartments] = useState([]);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalServerError, setModalServerError] = useState('');
  const [modalFieldErrors, setModalFieldErrors] = useState(null);

  const [studentToDelete, setStudentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('registrar_theme', theme);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [theme]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!feedback) return undefined;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const loadStudents = useCallback(
    async (signal) => {
      setLoading(true);
      setFetchError('');
      try {
        const result = await fetchStudents(
          {
            search: debouncedSearch,
            department: departmentFilter,
            status: statusFilter,
          },
          signal
        );
        setStudents(result.data || []);
        setStats(result.meta?.stats || DEFAULT_STATS);
        setDepartments(result.meta?.departments || []);
      } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError') return;
        setFetchError(error.message || 'Failed to load student records.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [debouncedSearch, departmentFilter, statusFilter]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadStudents(controller.signal);
    return () => controller.abort();
  }, [loadStudents]);

  const hasActiveFilters = Boolean(search.trim() || departmentFilter || statusFilter);

  function handleToggleTheme() {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }

  function handleResetFilters() {
    setSearch('');
    setDebouncedSearch('');
    setDepartmentFilter('');
    setStatusFilter('');
  }

  function handleOpenCreate() {
    setEditingStudent(null);
    setModalServerError('');
    setModalFieldErrors(null);
    setModalOpen(true);
  }

  function handleOpenEdit(student) {
    setEditingStudent(student);
    setModalServerError('');
    setModalFieldErrors(null);
    setModalOpen(true);
  }

  function handleCloseModal() {
    if (submitting) return;
    setModalOpen(false);
    setEditingStudent(null);
    setModalServerError('');
    setModalFieldErrors(null);
  }

  async function handleSaveStudent(payload) {
    setSubmitting(true);
    setModalServerError('');
    setModalFieldErrors(null);

    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, payload);
        setFeedback({ type: 'success', text: `Updated ${payload.full_name} successfully.` });
      } else {
        await createStudent(payload);
        setFeedback({ type: 'success', text: `Enrolled ${payload.full_name} successfully.` });
      }
      setModalOpen(false);
      setEditingStudent(null);
      await loadStudents();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setModalServerError(error.message);
        setModalFieldErrors(error.fieldErrors);
      } else {
        setModalServerError('Something went wrong while saving the student.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleRequestDelete(student) {
    setDeleteError('');
    setStudentToDelete(student);
  }

  function handleCancelDelete() {
    if (deleting) return;
    setStudentToDelete(null);
    setDeleteError('');
  }

  async function handleConfirmDelete() {
    if (!studentToDelete) return;
    setDeleting(true);
    setDeleteError('');

    try {
      const removedName = studentToDelete.full_name;
      await deleteStudent(studentToDelete.id);
      setStudentToDelete(null);
      setFeedback({ type: 'success', text: `Removed ${removedName} from records.` });
      await loadStudents();
    } catch (error) {
      setDeleteError(error.message || 'Failed to delete student.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar__inner">
          <div className="brand">
            <div className="brand__mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </div>
            <div>
              <div className="brand__title-row">
                <h1 className="brand__title">ScholarSync</h1>
                <span className="brand__env-pill">Tamil Nadu</span>
              </div>
              <p className="brand__subtitle">Student Enrollment &amp; Academic Records Portal</p>
            </div>
          </div>

          <div className="topbar__actions">
            <button
              type="button"
              className="theme-toggle"
              onClick={handleToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                  </svg>
                  <span>Dark</span>
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                  <span>Light</span>
                </>
              )}
            </button>

            <button type="button" className="btn btn--primary" onClick={handleOpenCreate}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>Enroll Student</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        <div className="page-intro">
          <div>
            <h2 className="page-intro__title">Student Directory &amp; Enrollment Roster</h2>
            <p className="page-intro__subtitle">
              Manage student records across Chennai, Coimbatore, Madurai, Trichy, Salem &amp; Vellore.
            </p>
          </div>
          <div className="live-indicator" title="Connected to Express & MySQL API">
            <span className="live-indicator__dot" />
            <span>Academic Year 2026–2027</span>
          </div>
        </div>

        {feedback && (
          <div className={`alert alert--${feedback.type} toast-banner`} role="status">
            <span>{feedback.text}</span>
            <button
              type="button"
              className="toast-banner__close"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
            >
              &times;
            </button>
          </div>
        )}

        <StatsCards
          stats={stats}
          filteredCount={students.length}
          hasActiveFilters={hasActiveFilters}
        />

        <section className="panel">
          <div className="panel__header">
            <div>
              <h3>Registered Students</h3>
              <p className="panel__caption">
                {loading
                  ? 'Synchronizing records with MySQL...'
                  : `Displaying ${students.length} ${students.length === 1 ? 'record' : 'records'}${hasActiveFilters ? ' matching active filters' : ''}`}
              </p>
            </div>
          </div>

          <FilterBar
            search={search}
            department={departmentFilter}
            status={statusFilter}
            departments={departments}
            hasActiveFilters={hasActiveFilters}
            onSearchChange={setSearch}
            onDepartmentChange={setDepartmentFilter}
            onStatusChange={setStatusFilter}
            onReset={handleResetFilters}
          />

          {fetchError && (
            <div className="alert alert--error error-banner" role="alert">
              <span>{fetchError}</span>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => loadStudents()}
              >
                Retry
              </button>
            </div>
          )}

          <StudentTable
            students={students}
            loading={loading}
            hasActiveFilters={hasActiveFilters}
            onEdit={handleOpenEdit}
            onDelete={handleRequestDelete}
            onResetFilters={handleResetFilters}
            onAddNew={handleOpenCreate}
          />
        </section>
      </main>

      <StudentModal
        isOpen={modalOpen}
        student={editingStudent}
        submitting={submitting}
        serverError={modalServerError}
        serverFieldErrors={modalFieldErrors}
        onClose={handleCloseModal}
        onSubmit={handleSaveStudent}
      />

      <DeleteConfirmModal
        student={studentToDelete}
        deleting={deleting}
        error={deleteError}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
