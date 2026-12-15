import {
  buildDigestEmailHtml,
  deleteCachedScoutPhotos,
  getAdminEmail,
  loadEnv,
  logAutomationRun,
  sendDigestEmail,
  supabaseFetch,
} from "./_lib.mjs";

async function main() {
  const startedAt = new Date().toISOString();
  const forceEmail = process.argv.includes("--force-email");
  const env = loadEnv();

  try {
    const [
      venues,
      pendingClaims,
      pendingSpots,
      dismissedSpots,
      activePitches,
      weeklyPicks,
      recentEmailRuns,
    ] = await Promise.all([
      supabaseFetch(
        env,
        "venues?select=id,name,spot_type,popup_end_date,google_place_id,opening_hours,current_opening_hours_text"
      ),
      supabaseFetch(env, "partner_claims?status=eq.pending&select=id"),
      supabaseFetch(
        env,
        "scout_candidates?status=eq.pending&select=id,name,neighborhood,category,google_rating,summary,photo_urls&order=created_at.desc"
      ),
      supabaseFetch(
        env,
        "scout_candidates?status=eq.dismissed&select=id,photo_urls,updated_at"
      ),
      supabaseFetch(
        env,
        "ad_pitches?status=in.(new,saved)&select=id,title&order=created_at.desc"
      ),
      supabaseFetch(
        env,
        "weekly_picks?is_active=eq.true&select=id,dish_name,created_at&order=created_at.desc&limit=1"
      ),
      supabaseFetch(
        env,
        "automation_runs?job_name=eq.review_digest_email&status=eq.ok&select=id,started_at&order=started_at.desc&limit=1"
      ),
    ]);

    const nowMs = Date.now();
    const FOURTEEN_DAYS_MS = 14 * 86400 * 1000;
    let cleanedStoragePhotosCount = 0;

    for (const dismissed of dismissedSpots || []) {
      const photos = Array.isArray(dismissed.photo_urls) ? dismissed.photo_urls : [];
      if (photos.length === 0) continue;
      const updatedMs = Date.parse(String(dismissed.updated_at || ""));
      if (!Number.isNaN(updatedMs) && nowMs - updatedMs > FOURTEEN_DAYS_MS) {
        const deletedCount = await deleteCachedScoutPhotos(env, photos);
        if (deletedCount > 0) cleanedStoragePhotosCount += deletedCount;
        await supabaseFetch(env, `scout_candidates?id=eq.${dismissed.id}`, {
          method: "PATCH",
          body: { photo_urls: [] },
        });
      }
    }
    let expiredPopupsCount = 0;
    let missingPlaceIdCount = 0;
    let missingHoursCount = 0;

    for (const v of venues || []) {
      const isPopup = v.spot_type === "popup" || Boolean(v.popup_end_date);
      if (isPopup && v.popup_end_date) {
        const endMs = Date.parse(String(v.popup_end_date));
        if (!Number.isNaN(endMs) && endMs < nowMs) expiredPopupsCount += 1;
      }
      if (!v.google_place_id) missingPlaceIdCount += 1;
      const hasHoursObj =
        v.opening_hours &&
        typeof v.opening_hours === "object" &&
        Object.keys(v.opening_hours).length > 0;
      const hasHoursText = Boolean(
        v.current_opening_hours_text && String(v.current_opening_hours_text).trim()
      );
      if (!hasHoursObj && !hasHoursText) missingHoursCount += 1;
    }

    const pendingSpotsCount = (pendingSpots || []).length;
    const newPitchesCount = (activePitches || []).length;
    const pendingClaimsCount = (pendingClaims || []).length;
    const activePick = Array.isArray(weeklyPicks) && weeklyPicks[0] ? weeklyPicks[0] : null;
    const pickAgeDays = activePick?.created_at
      ? Math.floor((nowMs - Date.parse(activePick.created_at)) / 86400000)
      : null;

    await logAutomationRun(env, {
      job_name: "upkeep_audit",
      status: "ok",
      summary: `Audit: ${expiredPopupsCount} expired pop-ups, ${missingPlaceIdCount} without Place ID, ${missingHoursCount} missing hours, ${pendingSpotsCount} pending spots, ${newPitchesCount} pitches.`,
      items_found: expiredPopupsCount + pendingSpotsCount + newPitchesCount + pendingClaimsCount,
      items_written: 1,
      details: {
        expiredPopupsCount,
        missingPlaceIdCount,
        missingHoursCount,
        pendingSpotsCount,
        newPitchesCount,
        pendingClaimsCount,
        cleanedStoragePhotosCount,
        activeWeeklyPickAgeDays: pickAgeDays,
      },
      started_at: startedAt,
      finished_at: new Date().toISOString(),
    });

    const reviewTotal =
      pendingSpotsCount + newPitchesCount + expiredPopupsCount + pendingClaimsCount;

    const lastEmailAt =
      Array.isArray(recentEmailRuns) && recentEmailRuns[0]?.started_at
        ? Date.parse(recentEmailRuns[0].started_at)
        : 0;
    const sentWithin18h = lastEmailAt > 0 && nowMs - lastEmailAt < 18 * 3600 * 1000;

    let emailStatus = "skipped_no_review_items";
    let emailId = null;
    let recipient = null;

    if (reviewTotal > 0 || forceEmail) {
      if (sentWithin18h && !forceEmail) {
        emailStatus = "skipped_cooldown_18h";
      } else {
        recipient = await getAdminEmail(env);
        const spots = Array.isArray(pendingSpots) ? pendingSpots : [];
        const preferred =
          spots.find((s) => Array.isArray(s.photo_urls) && s.photo_urls[0]) || spots[0] || null;
        const featuredSpot = preferred
          ? {
              name: preferred.name,
              neighborhood: preferred.neighborhood || "oslo",
              category: preferred.category || "cafe",
              rating: typeof preferred.google_rating === "number" ? preferred.google_rating : null,
              summary: preferred.summary || null,
              photoUrl:
                Array.isArray(preferred.photo_urls) && preferred.photo_urls[0]
                  ? preferred.photo_urls[0]
                  : null,
            }
          : null;

        const spotNames = spots.slice(0, 6).map((s) => s.name);
        const pitchTitles = (activePitches || []).slice(0, 5).map((p) => p.title);
        const html = buildDigestEmailHtml({
          pendingSpotsCount,
          newPitchesCount,
          expiredPopupsCount,
          missingPlaceIdCount,
          pendingClaimsCount,
          spotNames,
          pitchTitles,
          featuredSpot,
          hubUrl: "https://www.smakr.no/admin/automations",
        });
        const subject = `Smakr Review Digest: ${pendingSpotsCount} spots · ${newPitchesCount} pitches · ${expiredPopupsCount} pop-up alerts`;
        const sent = await sendDigestEmail(env, { to: recipient, subject, html });
        emailId = sent?.id || null;
        emailStatus = "sent";

        await logAutomationRun(env, {
          job_name: "review_digest_email",
          status: "ok",
          summary: `Sent daily digest to ${recipient}.`,
          items_found: reviewTotal,
          items_written: 1,
          details: { resend_id: emailId, forceEmail },
          started_at: startedAt,
          finished_at: new Date().toISOString(),
        });
      }
    }

    console.log(
      JSON.stringify(
        {
          job: "upkeep_audit",
          expiredPopupsCount,
          missingPlaceIdCount,
          missingHoursCount,
          pendingSpotsCount,
          newPitchesCount,
          pendingClaimsCount,
          cleanedStoragePhotosCount,
          activeWeeklyPickAgeDays: pickAgeDays,
          emailStatus,
          recipient,
          emailId,
        },
        null,
        2
      )
    );
  } catch (err) {
    try {
      await logAutomationRun(env, {
        job_name: "upkeep_audit",
        status: "error",
        summary: err instanceof Error ? err.message : "Upkeep audit failed",
        started_at: startedAt,
        finished_at: new Date().toISOString(),
      });
    } catch {
      // Ignore secondary logging error
    }
    console.error(err);
    process.exit(1);
  }
}

main();
