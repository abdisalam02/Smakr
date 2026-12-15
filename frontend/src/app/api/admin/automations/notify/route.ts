import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/api/admin/_auth";
import { getAutomationsDigestEmailHtml } from "@/lib/emails/templates";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { adminClient, userId } = auth;

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (!resendApiKey) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is not configured in this environment." },
      { status: 503 }
    );
  }

  try {
    const { data: adminUserData, error: userErr } =
      await adminClient.auth.admin.getUserById(userId);

    const adminEmail = adminUserData?.user?.email?.trim();
    if (userErr || !adminEmail) {
      return NextResponse.json(
        { error: "Could not resolve signed-in admin email address." },
        { status: 400 }
      );
    }

    const [venuesRes, claimsRes, spotsRes, pitchesRes] = await Promise.all([
      adminClient
        .from("venues")
        .select("id, spot_type, popup_end_date, google_place_id"),
      adminClient.from("partner_claims").select("id").eq("status", "pending"),
      adminClient
        .from("scout_candidates")
        .select("id, name, neighborhood, category, google_rating, summary, photo_urls", {
          count: "exact",
        })
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(6),
      adminClient
        .from("ad_pitches")
        .select("id, title", { count: "exact" })
        .in("status", ["new", "saved"])
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    const nowMs = Date.now();
    const venues = venuesRes.data ?? [];
    let expiredPopupsCount = 0;
    let missingPlaceIdCount = 0;

    for (const v of venues) {
      const isPopup = v.spot_type === "popup" || Boolean(v.popup_end_date);
      if (isPopup && v.popup_end_date) {
        const endMs = Date.parse(String(v.popup_end_date));
        if (!Number.isNaN(endMs) && endMs < nowMs) expiredPopupsCount += 1;
      }
      if (!v.google_place_id) missingPlaceIdCount += 1;
    }

    const spots = spotsRes.data ?? [];
    const spotNames = spots.map((s) => String(s.name));
    const pitchTitles = (pitchesRes.data ?? []).map((p) => String(p.title));
    const pendingSpotsCount = spotsRes.count ?? spotNames.length;
    const newPitchesCount = pitchesRes.count ?? pitchTitles.length;
    const pendingClaimsCount = (claimsRes.data ?? []).length;

    const preferredSpot =
      spots.find((s) => Array.isArray(s.photo_urls) && s.photo_urls[0]) || spots[0] || null;
    const featuredSpot = preferredSpot
      ? {
          name: String(preferredSpot.name),
          neighborhood: String(preferredSpot.neighborhood || "oslo"),
          category: String(preferredSpot.category || "cafe"),
          rating: typeof preferredSpot.google_rating === "number" ? preferredSpot.google_rating : null,
          summary: preferredSpot.summary ? String(preferredSpot.summary) : null,
          photoUrl:
            Array.isArray(preferredSpot.photo_urls) && preferredSpot.photo_urls[0]
              ? String(preferredSpot.photo_urls[0])
              : null,
        }
      : null;

    const origin = req.nextUrl.origin || "https://www.smakr.no";
    const assetBase = origin.includes("localhost") ? "https://www.smakr.no" : origin;
    const hubUrl = `${origin}/admin/automations`;

    const html = getAutomationsDigestEmailHtml({
      pendingSpotsCount,
      newPitchesCount,
      expiredPopupsCount,
      missingPlaceIdCount,
      pendingClaimsCount,
      spotNames,
      pitchTitles,
      featuredSpot,
      hubUrl,
      assetBase,
    });

    const subject = `Smakr Review Digest: ${pendingSpotsCount} spots · ${newPitchesCount} pitches · ${expiredPopupsCount} pop-up alerts`;

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Smakr Oslo <noreply@smakr.no>",
        to: [adminEmail],
        subject,
        html,
      }),
    });

    const resendBody = (await resendRes.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      name?: string;
    };

    if (!resendRes.ok) {
      return NextResponse.json(
        {
          error: resendBody.message || `Resend failed (${resendRes.status})`,
        },
        { status: 502 }
      );
    }

    await adminClient.from("automation_runs").insert({
      job_name: "review_digest_email",
      status: "ok",
      summary: `Sent review digest to ${adminEmail}.`,
      items_found: pendingSpotsCount + newPitchesCount + expiredPopupsCount,
      items_written: 1,
      details: {
        resend_id: resendBody.id ?? null,
        pendingSpotsCount,
        newPitchesCount,
        expiredPopupsCount,
      },
      started_at: new Date().toISOString(),
      finished_at: new Date().toISOString(),
    });

    return NextResponse.json({
      sent: true,
      to: adminEmail,
      id: resendBody.id ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send review digest." },
      { status: 500 }
    );
  }
}
