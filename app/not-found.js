import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main className="not-found">
      <div className="card empty-state">
        <h1 className="section-title">Page not found</h1>
        <p>The page you are looking for does not exist.</p>
        <p className="section">
          <Link href="/" className="btn btn-primary">
            Back to dashboard
          </Link>
        </p>
      </div>
    </main>
  );
}
