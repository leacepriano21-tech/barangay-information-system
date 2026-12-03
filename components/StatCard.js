import Link from 'next/link';

/** A dashboard number tile. Becomes a link when `href` is given. */
export default function StatCard({ label, value, note, href, accent }) {
  const style = accent ? { '--accent': accent } : undefined;
  const content = (
    <>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {note && <span className="stat-note">{note}</span>}
    </>
  );

  return href ? (
    <Link href={href} className="stat-card" style={style}>
      {content}
    </Link>
  ) : (
    <div className="stat-card" style={style}>
      {content}
    </div>
  );
}
