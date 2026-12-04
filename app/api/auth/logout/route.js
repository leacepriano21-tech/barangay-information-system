import { endSession } from '@/lib/auth';
import { rejectCrossSiteRequest } from '@/lib/http';

export async function POST(request) {
  const forged = rejectCrossSiteRequest(request, { hasBody: false });
  if (forged) return forged;

  await endSession();
  return new Response(null, { status: 204 });
}
