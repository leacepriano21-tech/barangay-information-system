import AppShell from '@/components/AppShell';
import { requireUser } from '@/lib/auth';

// Every page in this group is for signed-in staff. proxy.js already redirects anonymous visitors,
// and the pages read their data through lib/dal.js, which checks the session again. This check
// only loads the user for the sidebar: a layout is not rendered again on client-side navigation,
// so it must never be the only guard.
export default async function AppLayout({ children }) {
  const user = await requireUser();
  return <AppShell user={user}>{children}</AppShell>;
}
