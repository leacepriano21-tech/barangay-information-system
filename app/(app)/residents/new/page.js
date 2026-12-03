import PageHeader from '@/components/PageHeader';
import ResidentForm from '@/components/ResidentForm';
import { todayISO } from '@/lib/age';
import { toHouseholdOptions } from '@/lib/households';
import { listHouseholdSummaries } from '@/lib/store/households';

export const metadata = { title: 'Add resident' };

export default async function NewResidentPage({ searchParams }) {
  const { householdId } = await searchParams;
  const households = await listHouseholdSummaries();

  // "Add member" on a household page links here with ?householdId=HH-001.
  const household = households.find((candidate) => candidate.id === householdId);
  const initialValues = {
    dateRegistered: todayISO(),
    ...(household && {
      householdId: household.id,
      purok: household.purok,
      address: household.address,
    }),
  };

  return (
    <>
      <PageHeader
        title="Add resident"
        description="Fields marked * are required."
        back={
          household
            ? { href: `/households/${household.id}`, label: `Household ${household.id}` }
            : { href: '/residents', label: 'Residents' }
        }
      />
      <div className="card">
        <ResidentForm
          initialValues={initialValues}
          households={toHouseholdOptions(households)}
          cancelHref={household ? `/households/${household.id}` : '/residents'}
        />
      </div>
    </>
  );
}
