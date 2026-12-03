import AppShell from '@/components/AppShell';
import { requireUser } from '@/lib/auth';

// Every page in this group is for signed-in staff. proxy.js already redirects anonymous
// visitors; checking here as well keeps the pages safe if the proxy matcher ever changes.
export default async function AppLayout({ children }) {
  const user = await requireUser();
  return <AppShell user={user}>{children}</AppShell>;
}
