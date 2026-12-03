'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

/** Delete button with a confirmation dialog. Rendered for administrators only; the API enforces it too. */
export default function DeleteResidentButton({ residentId, residentName }) {
  const router = useRouter();
  const dialogRef = useRef(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  function openDialog() {
    setError('');
    dialogRef.current.showModal();
  }

  function closeDialog() {
    dialogRef.current.close();
  }

  async function handleDelete() {
    setDeleting(true);
    setError('');
    try {
      const response = await fetch(`/api/residents/${residentId}`, { method: 'DELETE' });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? 'The resident could not be deleted.');
        setDeleting(false);
        return;
      }
      router.push('/residents');
      router.refresh();
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setDeleting(false);
    }
  }

  return (
    <>
      <button type="button" className="btn btn-danger" onClick={openDialog}>
        Delete
      </button>

      <dialog
        ref={dialogRef}
        className="dialog"
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
      >
        <h2 id="delete-title">Delete this resident?</h2>
        <p id="delete-description">
          The record of <strong>{residentName}</strong> will be removed permanently. Certificates
          already issued stay in the certificate log.
        </p>
        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={closeDialog} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete resident'}
          </button>
        </div>
      </dialog>
    </>
  );
}
