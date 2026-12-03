import { authorize } from '@/lib/auth';
import { jsonError } from '@/lib/http';
import { getHouseholdSummary } from '@/lib/store/households';

export async function GET(request, { params }) {
  const { response } = await authorize();
  if (response) return response;

  const { id } = await params;
  const household = await getHouseholdSummary(id);
  if (!household) return jsonError(404, 'Household not found.');

  return Response.json({ household });
}
