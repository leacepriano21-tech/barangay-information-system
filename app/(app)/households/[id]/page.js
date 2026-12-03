import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHeader from '@/components/PageHeader';
import ResidentBadges from '@/components/ResidentBadges';
import { calculateAge, todayISO } from '@/lib/age';
import { formatDate, fullName, listName } from '@/lib/format';
import { getHouseholdSummary } from '@/lib/store/households';

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Household ${id}` };
}

export default async function HouseholdPage({ params }) {
  const { id } = await params;
  const household = await getHouseholdSummary(id);
  if (!household) notFound();

  const today = todayISO();
  const headName = household.head ? fullName(household.head) : null;

  return (
    <>
      <PageHeader
        title={`Household ${household.id}`}
        description={
          headName
            ? `${household.head.lastName} family · ${household.purok}`
            : `${household.purok} · no head of family assigned`
        }
        back={{ href: '/households', label: 'Households' }}
        actions={
          <Link href={`/residents/new?householdId=${household.id}`} className="btn btn-primary">
            Add member
          </Link>
        }
      />

      <section className="card" aria-labelledby="household-details-title">
        <h2 className="card-title" id="household-details-title">
          Household details
        </h2>
        <dl className="details">
          <dt>Head of family</dt>
          <dd>
            {household.head ? (
              <Link href={`/residents/${household.head.id}`}>{headName}</Link>
            ) : (
              'No head assigned'
            )}
          </dd>
          <dt>Address</dt>
          <dd>
            {household.address}, {household.purok}
          </dd>
          <dt>Members</dt>
          <dd>{household.members.length}</dd>
          <dt>Date registered</dt>
          <dd>{formatDate(household.dateRegistered, 'long')}</dd>
        </dl>
      </section>

      <section className="section" aria-labelledby="members-title">
        <h2 className="section-title" id="members-title">
          Members
        </h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col" className="num">
                  Age
                </th>
                <th scope="col">Sex</th>
                <th scope="col">Civil status</th>
                <th scope="col">Occupation</th>
                <th scope="col">Tags</th>
              </tr>
            </thead>
            <tbody>
              {household.members.map((member) => {
                const age = calculateAge(member.birthdate, today);
                return (
                  <tr key={member.id}>
                    <td>
                      <Link href={`/residents/${member.id}`}>{listName(member)}</Link>
                    </td>
                    <td className="num">{age ?? '—'}</td>
                    <td>{member.sex}</td>
                    <td>{member.civilStatus}</td>
                    <td>{member.occupation || '—'}</td>
                    <td>
                      <ResidentBadges
                        resident={member}
                        age={age}
                        isHead={member.id === household.headId}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
