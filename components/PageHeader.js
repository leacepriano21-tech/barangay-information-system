import Link from 'next/link';

/** Page title with an optional back link, description and action buttons. */
export default function PageHeader({ title, description, back, actions }) {
  return (
    <header className="page-header">
      <div>
        {back && (
          <Link href={back.href} className="breadcrumb">
            <span aria-hidden="true">←</span> {back.label}
          </Link>
        )}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}
