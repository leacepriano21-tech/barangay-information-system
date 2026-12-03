import Link from 'next/link';

// Shown inside the app frame when a resident, household or certificate does not exist.
export default function RecordNotFound() {
  return (
    <div className="card empty-state">
      <h1 className="section-title">Record not found</h1>
      <p>It may have been deleted, or the link may be wrong.</p>
      <p className="section">
        <Link href="/" className="btn btn-primary">
          Back to dashboard
        </Link>
      </p>
    </div>
  );
}
