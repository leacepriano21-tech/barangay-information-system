import { notFound } from 'next/navigation';
import PageHeader from '@/components/PageHeader';
import ResidentForm from '@/components/ResidentForm';
import { fullName } from '@/lib/format';
import { toHouseholdOptions } from '@/lib/households';
import { listHouseholdSummaries } from '@/lib/store/households';
import { getResident } from '@/lib/store/residents';

export const metadata = { title: 'Edit resident' };

export default async function EditResidentPage({ params }) {
  const { id } = await params;
  const [resident, households] = await Promise.all([getResident(id), listHouseholdSummaries()]);
  if (!resident) notFound();

  const household = households.find((candidate) => candidate.id === resident.householdId);
  const initialValues = { ...resident, isHead: household?.headId === resident.id };

  return (
    <>
      <PageHeader
        title={`Edit ${fullName(resident)}`}
        description={`Resident ID ${resident.id}. Fields marked * are required.`}
        back={{ href: `/residents/${resident.id}`, label: 'Resident profile' }}
      />
      <div className="card">
        <ResidentForm
          residentId={resident.id}
          initialValues={initialValues}
          households={toHouseholdOptions(households)}
          cancelHref={`/residents/${resident.id}`}
        />
      </div>
    </>
  );
}
