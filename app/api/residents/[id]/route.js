import { calculateAge } from '@/lib/age';
import { authorize } from '@/lib/auth';
import { ROLES } from '@/lib/constants';
import { jsonError, readJsonBody, rejectCrossSiteRequest } from '@/lib/http';
import { deleteResident, getResident, updateResident } from '@/lib/store/residents';

const NOT_FOUND = 'Resident not found.';

export async function GET(request, { params }) {
  const { response } = await authorize();
  if (response) return response;

  const { id } = await params;
  const resident = await getResident(id);
  if (!resident) return jsonError(404, NOT_FOUND);

  return Response.json({ resident: { ...resident, age: calculateAge(resident.birthdate) } });
}

export async function PUT(request, { params }) {
  const forged = rejectCrossSiteRequest(request);
  if (forged) return forged;

  const { response } = await authorize();
  if (response) return response;

  const body = await readJsonBody(request);
  if (!body) return jsonError(400, 'Request body must be a JSON object.');

  const { id } = await params;
  const result = await updateResident(id, body);
  if (result.notFound) return jsonError(404, NOT_FOUND);
  if (result.errors) return jsonError(422, 'Please correct the highlighted fields.', result.errors);

  return Response.json({ resident: result.resident });
}

// Only administrators may delete records.
export async function DELETE(request, { params }) {
  const forged = rejectCrossSiteRequest(request, { hasBody: false });
  if (forged) return forged;

  const { response } = await authorize(ROLES.ADMIN);
  if (response) return response;

  const { id } = await params;
  const deleted = await deleteResident(id);
  if (!deleted) return jsonError(404, NOT_FOUND);

  return new Response(null, { status: 204 });
}
