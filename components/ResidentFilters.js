'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CIVIL_STATUSES, PUROKS, SEXES } from '@/lib/constants';

/**
 * Search and filter bar for the resident list. The filters live in the URL, so results can be
 * bookmarked and shared. Empty fields are dropped to keep the URL short.
 */
export default function ResidentFilters({ filters }) {
  const router = useRouter();

  function handleSubmit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (String(value).trim()) params.set(key, String(value).trim());
    }
    const query = params.toString();
    router.push(query ? `/residents?${query}` : '/residents');
  }

  return (
    <form
      action="/residents"
      className="card filters"
      role="search"
      aria-label="Filter residents"
      onSubmit={handleSubmit}
    >
      <div className="field search">
        <label htmlFor="q">Search by name</label>
        <input
          id="q"
          name="q"
          type="search"
          className="input"
          defaultValue={filters.q}
          placeholder="First, middle or last name"
        />
      </div>

      <div className="field">
        <label htmlFor="purok">Purok</label>
        <select id="purok" name="purok" className="input" defaultValue={filters.purok}>
          <option value="">All puroks</option>
          {PUROKS.map((purok) => (
            <option key={purok}>{purok}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="sex">Sex</label>
        <select id="sex" name="sex" className="input" defaultValue={filters.sex}>
          <option value="">All</option>
          {SEXES.map((sex) => (
            <option key={sex}>{sex}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="civilStatus">Civil status</label>
        <select
          id="civilStatus"
          name="civilStatus"
          className="input"
          defaultValue={filters.civilStatus}
        >
          <option value="">All</option>
          {CIVIL_STATUSES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="voter">Voter status</label>
        <select id="voter" name="voter" className="input" defaultValue={filters.voter}>
          <option value="">All</option>
          <option value="yes">Registered</option>
          <option value="no">Not registered</option>
        </select>
      </div>

      <div className="filter-actions">
        <button type="submit" className="btn btn-primary">
          Apply
        </button>
        <Link href="/residents" className="btn btn-secondary">
          Reset
        </Link>
      </div>
    </form>
  );
}
