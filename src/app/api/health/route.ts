import { VENUE } from "@/lib/venue";

export function GET() {
  return Response.json({ ok: true, product: VENUE.product });
}
