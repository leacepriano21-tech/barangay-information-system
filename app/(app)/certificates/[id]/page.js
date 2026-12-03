import { notFound } from 'next/navigation';
import CertificateDocument from '@/components/CertificateDocument';
import PageHeader from '@/components/PageHeader';
import PrintButton from '@/components/PrintButton';
import { CERTIFICATE_TYPES } from '@/lib/constants';
import { formatDateTime } from '@/lib/format';
import { getCertificate } from '@/lib/store/certificates';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const certificate = await getCertificate(id);
  return { title: certificate ? certificate.controlNo : 'Certificate not found' };
}

export default async function CertificatePage({ params }) {
  const { id } = await params;
  const certificate = await getCertificate(id);
  if (!certificate) notFound();

  return (
    <>
      <div className="no-print">
        <PageHeader
          title={`${CERTIFICATE_TYPES[certificate.type].label} ${certificate.controlNo}`}
          description={`Issued ${formatDateTime(certificate.issuedAt)} by ${certificate.issuedBy.name}. Check the details, then print.`}
          back={{ href: '/certificates', label: 'Certificates' }}
          actions={<PrintButton />}
        />
      </div>
      <CertificateDocument certificate={certificate} />
    </>
  );
}
