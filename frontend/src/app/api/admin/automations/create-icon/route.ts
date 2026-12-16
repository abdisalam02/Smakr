import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/api/admin/_auth";
import { generateAndUploadCustomIcon } from "@/lib/admin/createCustomSpotIcon";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      spotName?: string;
      dishName?: string;
      referenceImageUrl?: string;
      slug?: string;
    };

    const spotName = typeof body.spotName === "string" ? body.spotName.trim() : "";
    if (!spotName) {
      return NextResponse.json({ error: "spotName is required." }, { status: 400 });
    }

    const { iconUrl, sizeBytes } = await generateAndUploadCustomIcon({
      spotName,
      dishName: typeof body.dishName === "string" ? body.dishName.trim() : undefined,
      referenceImageUrl:
        typeof body.referenceImageUrl === "string" ? body.referenceImageUrl.trim() : undefined,
      slug: typeof body.slug === "string" ? body.slug.trim() : undefined,
    });

    return NextResponse.json({ iconUrl, sizeBytes });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create custom icon." },
      { status: 500 }
    );
  }
}
