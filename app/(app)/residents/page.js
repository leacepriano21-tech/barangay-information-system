import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import Pagination from '@/components/Pagination';
import ResidentBadges from '@/components/ResidentBadges';
import ResidentFilters from '@/components/ResidentFilters';
import { calculateAge, todayISO } from '@/lib/age';
import { PAGE_SIZE } from '@/lib/constants';
import { fullName, listName, yesNo } from '@/lib/format';
import { parseResidentFilters, queryResidents } from '@/lib/residents';
import { listHouseholds } from '@/lib/store/households';
import { listResidents } from '@/lib/store/residents';

export const metadata = { title: 'Residents' };

const FILTER_KEYS = ['q', 'purok', 'sex', 'civilStatus', 'voter'];

export default async function ResidentsPage({ searchParams }) {
  const filters = parseResidentFilters(await searchParams);
  const [residents, households] = await Promise.all([listResidents(), listHouseholds()]);
  const { items, total, page, pageSize, totalPages } = queryResidents(residents, filters);

  const headIds = new Set(households.map((household) => household.headId));
  const today = todayISO();

  // Active filters, carried over into the pagination links.
  const linkParams = Object.fromEntries(
    FILTER_KEYS.filter((key) => filters[key]).map((key) => [key, filters[key]]),
  );
  if (pageSize !== PAGE_SIZE) linkParams.pageSize = String(pageSize);

  const first = (page - 1) * pageSize + 1;
  const last = first + items.length - 1;

  return (
    <>
      <PageHeader
        title="Residents"
        description="Search, filter and manage resident records."
        actions={
          <Link href="/residents/new" className="btn btn-primary">
            Add resident
          </Link>
        }
      />

      {/* The key resets the form fields whenever the filters in the URL change. */}
      <ResidentFilters key={JSON.stringify(linkParams)} filters={filters} />

      <p className="list-summary" role="status">
        {total === 0
          ? 'No residents found.'
          : `Showing ${first}–${last} of ${total} resident${total === 1 ? '' : 's'}.`}
      </p>

      {items.length > 0 ? (
        <div className="table-wrap">
          <table className="table">
            <caption className="visually-hidden">Residents</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col" className="num">
                  Age
                </th>
                <th scope="col">Sex</th>
                <th scope="col">Purok</th>
                <th scope="col">Household</th>
                <th scope="col">Civil status</th>
                <th scope="col">Voter</th>
                <th scope="col">Tags</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((resident) => {
                const age = calculateAge(resident.birthdate, today);
                return (
                  <tr key={resident.id}>
                    <td>
                      <Link href={`/residents/${resident.id}`}>{listName(resident)}</Link>
                    </td>
                    <td className="num">{age ?? '—'}</td>
                    <td>{resident.sex}</td>
                    <td>{resident.purok}</td>
                    <td>
                      <Link href={`/households/${resident.householdId}`}>{resident.householdId}</Link>
                    </td>
                    <td>{resident.civilStatus}</td>
                    <td>{yesNo(resident.registeredVoter)}</td>
                    <td>
                      <ResidentBadges
                        resident={resident}
                        age={age}
                        isHead={headIds.has(resident.id)}
                      />
                    </td>
                    <td>
                      <Link
                        href={`/residents/${resident.id}/edit`}
                        className="btn btn-secondary btn-sm"
                        aria-label={`Edit ${fullName(resident)}`}
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card empty-state">
          <p>No residents match these filters.</p>
          <p>
            <Link href="/residents">Clear the filters</Link> or{' '}
            <Link href="/residents/new">add a resident</Link>.
          </p>
        </div>
      )}

      <Pagination basePath="/residents" params={linkParams} page={page} totalPages={totalPages} />
    </>
  );
}
