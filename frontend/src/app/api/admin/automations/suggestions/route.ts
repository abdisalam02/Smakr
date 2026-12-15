import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/api/admin/_auth";

export const dynamic = "force-dynamic";

const ALLOWED_SUGGESTION_STATUSES = new Set(["queued", "researched", "archived"]);
const ALLOWED_PITCH_STATUSES = new Set(["new", "saved", "produced", "dismissed"]);

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { adminClient, userId } = auth;

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    if (!topic) {
      return NextResponse.json({ error: "Topic is required." }, { status: 400 });
    }

    const neighborhood =
      typeof body.neighborhood === "string" && body.neighborhood.trim()
        ? body.neighborhood.trim()
        : null;
    const notes = typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : null;

    const { data, error } = await adminClient
      .from("ad_pitch_suggestions")
      .insert({
        topic,
        neighborhood,
        notes,
        status: "queued",
        created_by: userId,
      })
      .select("*")
      .single();

    if (error) {
      const status = error.code === "42P01" || error.code === "PGRST205" ? 503 : 500;
      return NextResponse.json({ error: error.message }, { status });
    }

    return NextResponse.json({ suggestion: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to queue suggestion." },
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
    const target = body.target === "pitch" ? "pitch" : "suggestion";
    const id = typeof body.id === "string" ? body.id.trim() : "";

    if (!id) {
      return NextResponse.json({ error: "Record id is required." }, { status: 400 });
    }

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (target === "pitch") {
      if (typeof body.status !== "string" || !ALLOWED_PITCH_STATUSES.has(body.status)) {
        return NextResponse.json({ error: "Invalid pitch status." }, { status: 400 });
      }
      patch.status = body.status;

      const { data, error } = await adminClient
        .from("ad_pitches")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ pitch: data });
    }

    if (typeof body.status === "string") {
      if (!ALLOWED_SUGGESTION_STATUSES.has(body.status)) {
        return NextResponse.json({ error: "Invalid suggestion status." }, { status: 400 });
      }
      patch.status = body.status;
    }
    if (typeof body.topic === "string" && body.topic.trim()) {
      patch.topic = body.topic.trim();
    }
    if (typeof body.neighborhood === "string") {
      patch.neighborhood = body.neighborhood.trim() || null;
    }
    if (typeof body.notes === "string") {
      patch.notes = body.notes.trim() || null;
    }

    const { data, error } = await adminClient
      .from("ad_pitch_suggestions")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ suggestion: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 500 }
    );
  }
}
