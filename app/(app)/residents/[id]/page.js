import Link from 'next/link';
import { notFound } from 'next/navigation';
import DeleteResidentButton from '@/components/DeleteResidentButton';
import PageHeader from '@/components/PageHeader';
import { calculateAge } from '@/lib/age';
import { getSessionUser, isAdmin } from '@/lib/auth';
import { CERTIFICATE_TYPES } from '@/lib/constants';
import { formatDate, formatDateTime, fullName, yesNo } from '@/lib/format';
import { listCertificates } from '@/lib/store/certificates';
import { listHouseholds } from '@/lib/store/households';
import { getResident } from '@/lib/store/residents';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const resident = await getResident(id);
  return { title: resident ? fullName(resident) : 'Resident not found' };
}

export default async function ResidentPage({ params }) {
  const { id } = await params;
  const [resident, user, households, certificates] = await Promise.all([
    getResident(id),
    getSessionUser(),
    listHouseholds(),
    listCertificates({ residentId: id }),
  ]);
  if (!resident) notFound();

  const name = fullName(resident);
  const age = calculateAge(resident.birthdate);
  const isHead = households.some(
    (household) => household.id === resident.householdId && household.headId === resident.id,
  );

  return (
    <>
      <PageHeader
        title={name}
        description={`Resident ID ${resident.id} · ${resident.purok}`}
        back={{ href: '/residents', label: 'Residents' }}
        actions={
          <>
            <Link href={`/residents/${resident.id}/edit`} className="btn btn-secondary">
              Edit
            </Link>
            <Link href={`/certificates?residentId=${resident.id}`} className="btn btn-primary">
              Issue certificate
            </Link>
            {isAdmin(user) && <DeleteResidentButton residentId={resident.id} residentName={name} />}
          </>
        }
      />

      <div className="card-grid">
        <section className="card" aria-labelledby="personal-title">
          <h2 className="card-title" id="personal-title">
            Personal information
          </h2>
          <dl className="details">
            <dt>Full name</dt>
            <dd>
              {[resident.firstName, resident.middleName, resident.lastName, resident.suffix]
                .filter(Boolean)
                .join(' ')}
            </dd>
            <dt>Sex</dt>
            <dd>{resident.sex}</dd>
            <dt>Birthdate</dt>
            <dd>
              {formatDate(resident.birthdate, 'long')} ({age} years old)
            </dd>
            <dt>Civil status</dt>
            <dd>{resident.civilStatus}</dd>
            <dt>Occupation</dt>
            <dd>{resident.occupation || '—'}</dd>
            <dt>Contact number</dt>
            <dd>{resident.contactNumber || '—'}</dd>
          </dl>
        </section>

        <section className="card" aria-labelledby="residence-title">
          <h2 className="card-title" id="residence-title">
            Residence and status
          </h2>
          <dl className="details">
            <dt>Address</dt>
            <dd>{resident.address}</dd>
            <dt>Purok</dt>
            <dd>{resident.purok}</dd>
            <dt>Household</dt>
            <dd>
              <Link href={`/households/${resident.householdId}`}>{resident.householdId}</Link>
              {isHead && ' (head)'}
            </dd>
            <dt>Date registered</dt>
            <dd>{formatDate(resident.dateRegistered, 'long')}</dd>
            <dt>Registered voter</dt>
            <dd>{yesNo(resident.registeredVoter)}</dd>
            <dt>PWD</dt>
            <dd>{yesNo(resident.pwd)}</dd>
            <dt>4Ps member</dt>
            <dd>{yesNo(resident.fourPs)}</dd>
          </dl>
        </section>
      </div>

      <section className="section" aria-labelledby="certificates-title">
        <h2 className="section-title" id="certificates-title">
          Certificates issued
        </h2>
        {certificates.length === 0 ? (
          <p className="card muted">No certificates have been issued to this resident yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Control no.</th>
                  <th scope="col">Type</th>
                  <th scope="col">Purpose</th>
                  <th scope="col">Issued</th>
                </tr>
              </thead>
              <tbody>
                {certificates.map((certificate) => (
                  <tr key={certificate.id}>
                    <td>
                      <Link href={`/certificates/${certificate.id}`}>{certificate.controlNo}</Link>
                    </td>
                    <td>{CERTIFICATE_TYPES[certificate.type].label}</td>
                    <td className="wrap">{certificate.purpose}</td>
                    <td>{formatDateTime(certificate.issuedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
