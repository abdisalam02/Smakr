import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/api/admin/_auth";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set(["pending", "approved", "seeded", "dismissed"]);

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { adminClient } = auth;

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const neighborhood =
      typeof body.neighborhood === "string" && body.neighborhood.trim()
        ? body.neighborhood.trim().toLowerCase()
        : "sentrum";

    if (!name) {
      return NextResponse.json({ error: "Spot name is required." }, { status: 400 });
    }

    const { count: existingInArea } = await adminClient
      .from("venues")
      .select("id", { count: "exact", head: true })
      .ilike("neighborhood", neighborhood);

    const gapScore = Math.max(0, 5 - (existingInArea ?? 0));

    const payload = {
      name,
      neighborhood,
      address: typeof body.address === "string" ? body.address.trim() || null : null,
      category: typeof body.category === "string" && body.category.trim() ? body.category.trim() : "cafe",
      is_popup: Boolean(body.is_popup),
      summary: typeof body.summary === "string" ? body.summary.trim() || null : null,
      why_smakr: typeof body.why_smakr === "string" ? body.why_smakr.trim() || null : null,
      source_url: typeof body.source_url === "string" ? body.source_url.trim() || null : null,
      source_label:
        typeof body.source_label === "string" && body.source_label.trim()
          ? body.source_label.trim()
          : "Ad Radar",
      google_maps_url:
        typeof body.google_maps_url === "string" ? body.google_maps_url.trim() || null : null,
      instagram_url: typeof body.instagram_url === "string" ? body.instagram_url.trim() || null : null,
      website_url: typeof body.website_url === "string" ? body.website_url.trim() || null : null,
      photo_urls: Array.isArray(body.photo_urls) ? body.photo_urls : [],
      suggested_dishes: Array.isArray(body.suggested_dishes) ? body.suggested_dishes : [],
      neighborhood_gap_score:
        typeof body.neighborhood_gap_score === "number" ? body.neighborhood_gap_score : gapScore,
      status: "pending",
    };

    const { data, error } = await adminClient
      .from("scout_candidates")
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      const status = error.code === "42P01" || error.code === "PGRST205" ? 503 : 500;
      return NextResponse.json({ error: error.message }, { status });
    }

    return NextResponse.json({ candidate: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to stage candidate." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { adminClient } = auth;

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "Candidate id is required." }, { status: 400 });
    }

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.status === "string") {
      if (!ALLOWED_STATUSES.has(body.status)) {
        return NextResponse.json({ error: "Invalid candidate status." }, { status: 400 });
      }
      patch.status = body.status;
    }
    if (typeof body.reviewer_note === "string") {
      patch.reviewer_note = body.reviewer_note.trim() || null;
    }
    if (typeof body.seeded_venue_id === "string") {
      patch.seeded_venue_id = body.seeded_venue_id.trim() || null;
    }

    const { data, error } = await adminClient
      .from("scout_candidates")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ candidate: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update candidate." },
      { status: 500 }
    );
  }
}
