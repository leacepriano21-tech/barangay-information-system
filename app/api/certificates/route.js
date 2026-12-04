import { authorize } from '@/lib/auth';
import { jsonError, readJsonBody, rejectCrossSiteRequest } from '@/lib/http';
import { issueCertificate, listCertificates } from '@/lib/store/certificates';

// GET /api/certificates?residentId=R-0001&limit=10
export async function GET(request) {
  const { response } = await authorize();
  if (response) return response;

  const params = request.nextUrl.searchParams;
  const limit = Number(params.get('limit'));
  const certificates = await listCertificates({
    residentId: params.get('residentId') || undefined,
    limit: Number.isInteger(limit) && limit > 0 ? limit : undefined,
  });
  return Response.json({ certificates });
}

export async function POST(request) {
  const forged = rejectCrossSiteRequest(request);
  if (forged) return forged;

  const { user, response } = await authorize();
  if (response) return response;

  const body = await readJsonBody(request);
  if (!body) return jsonError(400, 'Request body must be a JSON object.');

  const result = await issueCertificate(body, user);
  if (result.errors) return jsonError(422, 'Please correct the highlighted fields.', result.errors);

  return Response.json({ certificate: result.certificate }, { status: 201 });
}
