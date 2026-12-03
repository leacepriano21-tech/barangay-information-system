import { SENIOR_AGE } from '@/lib/constants';

/** Short labels for household head, senior citizen, PWD and 4Ps status. */
export default function ResidentBadges({ resident, age, isHead }) {
  const badges = [
    isHead && { label: 'Household head', className: 'badge' },
    age >= SENIOR_AGE && { label: 'Senior', className: 'badge badge-gold' },
    resident.pwd && { label: 'PWD', className: 'badge badge-blue' },
    resident.fourPs && { label: '4Ps', className: 'badge badge-green' },
  ].filter(Boolean);

  if (badges.length === 0) return <span className="muted">—</span>;

  return (
    <span className="badges">
      {badges.map((badge) => (
        <span key={badge.label} className={badge.className}>
          {badge.label}
        </span>
      ))}
    </span>
  );
}
