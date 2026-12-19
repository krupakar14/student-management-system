import { useEffect } from 'react';

export default function DeleteConfirmModal({
  student,
  deleting,
  error,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    if (!student) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !deleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [student, deleting, onCancel]);

  if (!student) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={() => !deleting && onCancel()}>
      <div
        className="modal-card modal-card--compact"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="delete-modal-title">Delete Student Record</h2>
          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            disabled={deleting}
            aria-label="Close confirmation"
          >
            &times;
          </button>
        </div>

        <div className="modal-body">
          {error && (
            <div className="alert alert--error" role="alert">
              {error}
            </div>
          )}
          <p className="confirm-text">
            Are you sure you want to permanently remove{' '}
            <strong>{student.full_name}</strong> ({student.student_code})? This action cannot be
            undone.
          </p>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete Student'}
          </button>
        </div>
      </div>
    </div>
  );
}
