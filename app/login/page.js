import { Seal } from '@/components/Icons';
import { BARANGAY } from '@/lib/constants';
import { safeRedirectPath } from '@/lib/http';
import LoginForm from './LoginForm';
import styles from './login.module.css';

export const metadata = { title: 'Sign in' };

export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <section className={styles.intro}>
          <Seal size={56} />
          <h1>Barangay Information System</h1>
          <p className={styles.place}>
            {BARANGAY.name}, {BARANGAY.city}
          </p>
          <ul className={styles.features}>
            <li>Resident and household records</li>
            <li>Population dashboard by purok, sex and age</li>
            <li>Printable clearances and residency certificates</li>
          </ul>
        </section>

        <section className={styles.formSide} aria-labelledby="sign-in-title">
          <h2 id="sign-in-title">Sign in</h2>
          <p className="muted">For authorized barangay staff.</p>
          <LoginForm redirectTo={safeRedirectPath(next)} />
          <p className={styles.note}>Demo accounts are listed in the project README.</p>
        </section>
      </div>
    </main>
  );
}
