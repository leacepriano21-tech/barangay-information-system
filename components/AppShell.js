'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BARANGAY, ROLES } from '@/lib/constants';
import styles from './AppShell.module.css';
import {
  CertificateIcon,
  CloseIcon,
  DashboardIcon,
  HouseIcon,
  MenuIcon,
  Seal,
  SignOutIcon,
  UsersIcon,
} from './Icons';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', Icon: DashboardIcon },
  { href: '/residents', label: 'Residents', Icon: UsersIcon },
  { href: '/households', label: 'Households', Icon: HouseIcon },
  { href: '/certificates', label: 'Certificates', Icon: CertificateIcon },
];

function isActive(pathname, href) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Page frame: sidebar navigation on wide screens, a toggleable drawer on phones. */
export default function AppShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  useEffect(() => {
    if (!menuOpen) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  // The session cookie is only cleared when the server answers, so a failure must not look like success.
  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError('');
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setSignOutError(data.error ?? 'Sign-out failed. Please try again.');
        setSigningOut(false);
        return;
      }
    } catch {
      setSignOutError('Could not reach the server, so you are still signed in. Try again.');
      setSigningOut(false);
      return;
    }
    router.replace('/login');
    router.refresh();
  }

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>

      <header className={styles.topbar}>
        <button
          type="button"
          className={styles.menuButton}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
        <span className={styles.topbarTitle}>{BARANGAY.name}</span>
      </header>

      <aside id="sidebar" className={`${styles.sidebar} ${menuOpen ? styles.open : ''}`}>
        <div className={styles.brand}>
          <Seal size={40} />
          <span>
            <strong>{BARANGAY.name}</strong>
            <small>Information System</small>
          </span>
        </div>

        <nav aria-label="Main navigation">
          <ul className={styles.nav}>
            {NAV_ITEMS.map(({ href, label, Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={`${styles.navLink} ${active ? styles.active : ''}`}
                    aria-current={active ? 'page' : undefined}
                    onClick={closeMenu}
                  >
                    <Icon />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.account}>
          <span className={styles.accountName}>{user.name}</span>
          <span className={styles.role}>{user.role === ROLES.ADMIN ? 'Administrator' : 'Staff'}</span>
          <button
            type="button"
            className={styles.signOut}
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <SignOutIcon />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
          {signOutError && (
            <p className={`alert alert-error ${styles.signOutError}`} role="alert">
              {signOutError}
            </p>
          )}
        </div>
      </aside>

      {menuOpen && <div className={styles.backdrop} onClick={closeMenu} aria-hidden="true" />}

      <main id="main" className={styles.main} tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
