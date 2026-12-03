import { authorize } from '@/lib/auth';
import { listHouseholdSummaries } from '@/lib/store/households';

export async function GET() {
  const { response } = await authorize();
  if (response) return response;

  const households = await listHouseholdSummaries();
  return Response.json({ households });
}
