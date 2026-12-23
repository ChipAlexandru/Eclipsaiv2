import results from "../../../public/homepage-live-results.json";

// Keep the existing public URL for consumers of the verified weekly snapshot.
export const dynamic = "force-static";

export function GET() {
  return Response.json(results);
}
