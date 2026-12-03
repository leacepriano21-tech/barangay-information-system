import Link from 'next/link';

/** Previous / numbered / next links that keep the current filters in the URL. */
export default function Pagination({ basePath, params, page, totalPages }) {
  if (totalPages <= 1) return null;

  const hrefFor = (target) => {
    const query = new URLSearchParams(params);
    if (target > 1) query.set('page', String(target));
    const text = query.toString();
    return text ? `${basePath}?${text}` : basePath;
  };
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="muted">
        Page {page} of {totalPages}
      </span>
      <ul>
        <li>
          {page > 1 ? (
            <Link href={hrefFor(page - 1)}>Previous</Link>
          ) : (
            <span className="disabled">Previous</span>
          )}
        </li>
        {pages.map((number) => (
          <li key={number}>
            {number === page ? (
              <span aria-current="page">{number}</span>
            ) : (
              <Link href={hrefFor(number)} aria-label={`Page ${number}`}>
                {number}
              </Link>
            )}
          </li>
        ))}
        <li>
          {page < totalPages ? (
            <Link href={hrefFor(page + 1)}>Next</Link>
          ) : (
            <span className="disabled">Next</span>
          )}
        </li>
      </ul>
    </nav>
  );
}
