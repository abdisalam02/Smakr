import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/app/api/admin/_auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  const { adminClient } = auth;

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = typeof body.action === "string" ? body.action : "";

    if (action === "set_weekly_pick") {
      const postId = typeof body.postId === "string" ? body.postId.trim() : "";
      const weekLabel =
        typeof body.weekLabel === "string" && body.weekLabel.trim()
          ? body.weekLabel.trim()
          : "This Week's Drop";
      const speechBubble =
        typeof body.speechBubble === "string" && body.speechBubble.trim()
          ? body.speechBubble.trim()
          : "Oslo's warmest pick this week";

      if (!postId) {
        return NextResponse.json({ error: "Dish postId is required." }, { status: 400 });
      }

      const { data: post, error: postErr } = await adminClient
        .from("food_posts")
        .select(
          "id, venue_id, dish_name, dish_image, price_nok, venue:venues!food_posts_venue_id_fkey(id, latitude, longitude)"
        )
        .eq("id", postId)
        .single();

      if (postErr || !post) {
        return NextResponse.json({ error: "Selected dish could not be found." }, { status: 404 });
      }

      const venueObj = Array.isArray(post.venue) ? post.venue[0] : post.venue;
      const latitude = venueObj?.latitude ?? 59.9139;
      const longitude = venueObj?.longitude ?? 10.7522;

      await adminClient.from("weekly_picks").update({ is_active: false }).eq("is_active", true);

      const { data: created, error: insertErr } = await adminClient
        .from("weekly_picks")
        .insert({
          venue_id: post.venue_id,
          dish_name: post.dish_name,
          dish_image: post.dish_image || "",
          price_nok: post.price_nok ?? 0,
          speech_bubble: speechBubble,
          week_label: weekLabel,
          latitude,
          longitude,
          is_active: true,
        })
        .select("*")
        .single();

      if (insertErr) {
        return NextResponse.json({ error: insertErr.message }, { status: 500 });
      }

      revalidateTag("weekly_picks");
      revalidateTag("weekly_drop");
      revalidatePath("/");

      return NextResponse.json({ pick: created });
    }

    if (action === "toggle_shelf") {
      const shelfId = typeof body.shelfId === "string" ? body.shelfId.trim() : "";
      if (!shelfId) {
        return NextResponse.json({ error: "shelfId is required." }, { status: 400 });
      }

      const patch: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (typeof body.isActive === "boolean") patch.is_active = body.isActive;
      if (typeof body.title === "string" && body.title.trim()) patch.title = body.title.trim();
      if (typeof body.subtitle === "string") patch.subtitle = body.subtitle.trim() || null;
      if (typeof body.seasonTag === "string") patch.season_tag = body.seasonTag.trim() || null;

      const { data, error } = await adminClient
        .from("editorial_shelves")
        .update(patch)
        .eq("id", shelfId)
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      revalidateTag("editorial_shelves");
      revalidatePath("/");

      return NextResponse.json({ shelf: data });
    }

    return NextResponse.json({ error: "Unsupported upkeep action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upkeep action failed." },
      { status: 500 }
    );
  }
}
