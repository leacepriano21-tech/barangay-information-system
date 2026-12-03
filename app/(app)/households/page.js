import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import { listName } from '@/lib/format';
import { listHouseholdSummaries } from '@/lib/store/households';

export const metadata = { title: 'Households' };

export default async function HouseholdsPage() {
  const households = await listHouseholdSummaries();

  return (
    <>
      <PageHeader
        title="Households"
        description="Families living together under one roof, with their head of family. New households are created from the resident form."
      />

      {households.length === 0 ? (
        <div className="card empty-state">
          <p>No households yet.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="visually-hidden">Households</caption>
            <thead>
              <tr>
                <th scope="col">Household</th>
                <th scope="col">Head of family</th>
                <th scope="col">Purok</th>
                <th scope="col">Address</th>
                <th scope="col" className="num">
                  Members
                </th>
              </tr>
            </thead>
            <tbody>
              {households.map((household) => (
                <tr key={household.id}>
                  <td>
                    <Link href={`/households/${household.id}`}>{household.id}</Link>
                  </td>
                  <td>
                    {household.head ? (
                      <Link href={`/residents/${household.head.id}`}>{listName(household.head)}</Link>
                    ) : (
                      <span className="muted">No head assigned</span>
                    )}
                  </td>
                  <td>{household.purok}</td>
                  <td>{household.address}</td>
                  <td className="num">{household.members.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
