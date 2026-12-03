import Link from 'next/link';
import CertificateForm from '@/components/CertificateForm';
import PageHeader from '@/components/PageHeader';
import { CERTIFICATE_TYPES } from '@/lib/constants';
import { formatDateTime, listName } from '@/lib/format';
import { listCertificates } from '@/lib/store/certificates';
import { listResidents } from '@/lib/store/residents';

export const metadata = { title: 'Certificates' };

const RECENT_LIMIT = 15;

export default async function CertificatesPage({ searchParams }) {
  const { residentId, type } = await searchParams;
  const [residents, recent] = await Promise.all([
    listResidents(),
    listCertificates({ limit: RECENT_LIMIT }),
  ]);

  const residentOptions = residents
    .map((resident) => ({ id: resident.id, label: `${listName(resident)} (${resident.id})` }))
    .sort((a, b) => a.label.localeCompare(b.label, 'en'));

  return (
    <>
      <PageHeader
        title="Certificates"
        description="Issue a Barangay Clearance or Certificate of Residency, then print it."
      />

      <section className="card" aria-labelledby="issue-title">
        <h2 className="card-title" id="issue-title">
          Issue a certificate
        </h2>
        <CertificateForm
          residents={residentOptions}
          initialResidentId={typeof residentId === 'string' ? residentId : ''}
          initialType={typeof type === 'string' ? type : ''}
        />
      </section>

      <section className="section" aria-labelledby="recent-title">
        <h2 className="section-title" id="recent-title">
          Recently issued
        </h2>
        {recent.length === 0 ? (
          <p className="card muted">No certificates have been issued yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Control no.</th>
                  <th scope="col">Type</th>
                  <th scope="col">Resident</th>
                  <th scope="col">Purpose</th>
                  <th scope="col">Issued</th>
                  <th scope="col">Issued by</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((certificate) => (
                  <tr key={certificate.id}>
                    <td>
                      <Link href={`/certificates/${certificate.id}`}>{certificate.controlNo}</Link>
                    </td>
                    <td>{CERTIFICATE_TYPES[certificate.type].label}</td>
                    <td>
                      {certificate.residentId ? (
                        <Link href={`/residents/${certificate.residentId}`}>
                          {certificate.resident.name}
                        </Link>
                      ) : (
                        <>
                          {certificate.resident.name} <span className="muted">(record deleted)</span>
                        </>
                      )}
                    </td>
                    <td className="wrap">{certificate.purpose}</td>
                    <td>{formatDateTime(certificate.issuedAt)}</td>
                    <td>{certificate.issuedBy.name}</td>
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
