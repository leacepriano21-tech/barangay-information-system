import { calculateAge, parseISODate, todayISO } from '@/lib/age';
import { BARANGAY, CERTIFICATE_TYPES } from '@/lib/constants';
import { formatDate, ordinal } from '@/lib/format';
import styles from './CertificateDocument.module.css';
import { Seal } from './Icons';

const monthName = new Intl.DateTimeFormat('en-PH', { month: 'long', timeZone: 'UTC' });

/**
 * The printable certificate. All personal details come from the snapshot saved when the
 * certificate was issued, so a reprint always matches the original.
 */
export default function CertificateDocument({ certificate }) {
  const { type, resident, purpose, controlNo, issuedBy } = certificate;
  const issuedOn = todayISO(new Date(certificate.issuedAt));
  const { year, day } = parseISODate(issuedOn);
  const month = monthName.format(new Date(`${issuedOn}T00:00:00Z`));

  const title = CERTIFICATE_TYPES[type].label;
  const name = resident.name.toUpperCase();
  const age = calculateAge(resident.birthdate, issuedOn);
  const pronoun = resident.sex === 'Female' ? 'she' : 'he';
  const civilStatus = resident.civilStatus.toLowerCase();
  const place = `${resident.address}, ${resident.purok}, ${BARANGAY.name}, ${BARANGAY.city}`;

  return (
    <article className={styles.paper} aria-label={`${title} for ${resident.name}`}>
      <header className={styles.letterhead}>
        <Seal size={76} />
        <div>
          <p>Republic of the Philippines</p>
          <p>{BARANGAY.cityFormal}</p>
          <p className={styles.barangay}>{BARANGAY.name}</p>
          <p className={styles.office}>Office of the Punong Barangay</p>
        </div>
        <span className={styles.spacer} aria-hidden="true" />
      </header>

      <h1 className={styles.title}>{title}</h1>

      <div className={styles.body}>
        <p className={styles.salutation}>TO WHOM IT MAY CONCERN:</p>

        {type === 'clearance' ? (
          <>
            <p>
              This is to certify that <strong>{name}</strong>, {age} years old, {civilStatus}, and a
              resident of {place}, is known to me to be of good moral character and a law-abiding
              member of this community.
            </p>
            <p>
              This further certifies that, as of this date, {pronoun} has no derogatory record or
              pending case filed in this office.
            </p>
          </>
        ) : (
          <>
            <p>
              This is to certify that <strong>{name}</strong>, {age} years old, {civilStatus}, is a
              bona fide resident of {place}.
            </p>
            <p>
              Based on the records of this office, {pronoun} has been a registered resident of this
              barangay since {formatDate(resident.dateRegistered, 'long')}.
            </p>
          </>
        )}

        <p>
          This certification is issued upon the request of the above-named person for the
          following purpose: <strong>{purpose}</strong>.
        </p>
        <p>
          Issued this {ordinal(day)} day of {month} {year} at {BARANGAY.name}, {BARANGAY.city},
          Philippines.
        </p>
      </div>

      <div className={styles.signatures}>
        {type === 'clearance' ? (
          <div className={styles.applicant}>
            <div className={styles.thumbmark}>Right thumbmark</div>
            <p className={styles.signatureLine}>Signature of applicant</p>
          </div>
        ) : (
          <span />
        )}
        <div className={styles.official}>
          <p className={styles.officialName}>{BARANGAY.punongBarangay}</p>
          <p>Punong Barangay</p>
        </div>
      </div>

      <footer className={styles.footer}>
        <dl>
          <div>
            <dt>Control no.</dt>
            <dd>{controlNo}</dd>
          </div>
          <div>
            <dt>Date issued</dt>
            <dd>{formatDate(issuedOn, 'long')}</dd>
          </div>
          <div>
            <dt>Prepared by</dt>
            <dd>{issuedBy.name}</dd>
          </div>
        </dl>
        <p>Not valid without the official barangay dry seal.</p>
      </footer>
    </article>
  );
}
