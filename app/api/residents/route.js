import { calculateAge, todayISO } from '@/lib/age';
import { authorize } from '@/lib/auth';
import { jsonError, readJsonBody, rejectCrossSiteRequest } from '@/lib/http';
import { parseResidentFilters, queryResidents } from '@/lib/residents';
import { createResident, listResidents } from '@/lib/store/residents';

// GET /api/residents?q=&purok=&sex=&voter=yes|no&civilStatus=&page=&pageSize=
export async function GET(request) {
  const { response } = await authorize();
  if (response) return response;

  const filters = parseResidentFilters(Object.fromEntries(request.nextUrl.searchParams));
  const { items, ...pagination } = queryResidents(await listResidents(), filters);
  const today = todayISO();

  return Response.json({
    residents: items.map((resident) => ({ ...resident, age: calculateAge(resident.birthdate, today) })),
    ...pagination,
  });
}

export async function POST(request) {
  const forged = rejectCrossSiteRequest(request);
  if (forged) return forged;

  const { response } = await authorize();
  if (response) return response;

  const body = await readJsonBody(request);
  if (!body) return jsonError(400, 'Request body must be a JSON object.');

  const result = await createResident(body);
  if (result.errors) return jsonError(422, 'Please correct the highlighted fields.', result.errors);

  return Response.json({ resident: result.resident }, { status: 201 });
}
