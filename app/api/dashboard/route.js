import { authorize } from '@/lib/auth';
import { computeDashboardStats } from '@/lib/stats';
import { listHouseholds } from '@/lib/store/households';
import { listResidents } from '@/lib/store/residents';

export async function GET() {
  const { response } = await authorize();
  if (response) return response;

  const [residents, households] = await Promise.all([listResidents(), listHouseholds()]);
  return Response.json(computeDashboardStats(residents, households));
}
