import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration is incomplete" }, 500);

    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "Sign in required" }, 401);

    const userClient = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: "Your session is invalid. Please sign in again." }, 401);

    const adminClient = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: profile, error: profileError } = await adminClient
      .from("profiles").select("role").eq("id", user.id).single();
    if (profileError || profile?.role !== "admin") return json({ error: "Admin access required" }, 403);

    const body = await req.json();
    const action = String(body.action || "");

    if (action === "review_submission") {
      const submissionId = String(body.submission_id || "");
      const status = String(body.status || "");
      const reviewerNote = String(body.reviewer_note || "").slice(0, 2000);
      if (!submissionId || !["approved", "rejected", "revision_requested"].includes(status)) {
        return json({ error: "Invalid review request" }, 400);
      }

      const { data: submission, error: readError } = await adminClient
        .from("submissions")
        .select("id,user_id,video_id,status")
        .eq("id", submissionId).single();
      if (readError || !submission) return json({ error: "Submission not found" }, 404);

      const { data: video, error: videoError } = await adminClient
        .from("reference_videos")
        .select("reward_amount,currency,title")
        .eq("id", submission.video_id).single();
      if (videoError || !video) return json({ error: "Reference video not found" }, 404);

      const { error: updateError } = await adminClient.from("submissions").update({
        status,
        reviewer_note: reviewerNote,
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      }).eq("id", submissionId);
      if (updateError) throw updateError;

      const { data: existingEarning, error: earningReadError } = await adminClient
        .from("earnings").select("id,status").eq("submission_id", submissionId).maybeSingle();
      if (earningReadError) throw earningReadError;

      if (status === "approved" && Number(video.reward_amount) > 0) {
        const earningPayload = {
          user_id: submission.user_id,
          submission_id: submission.id,
          amount: video.reward_amount,
          currency: video.currency || "USD",
          status: "available",
          description: "Approved: " + video.title,
          created_by: user.id,
        };
        if (!existingEarning) {
          const { error } = await adminClient.from("earnings").insert(earningPayload);
          if (error) throw error;
        } else if (existingEarning.status === "reversed") {
          const { error } = await adminClient.from("earnings").update({
            amount: video.reward_amount,
            currency: video.currency || "USD",
            status: "available",
            description: "Approved: " + video.title,
            created_by: user.id,
          }).eq("id", existingEarning.id);
          if (error) throw error;
        }
      } else if (existingEarning?.status === "available") {
        const { error } = await adminClient.from("earnings")
          .update({ status: "reversed" }).eq("id", existingEarning.id);
        if (error) throw error;
      }

      return json({ success: true, submission_id: submissionId, status });
    }

    if (action === "update_withdrawal") {
      const withdrawalId = String(body.withdrawal_id || "");
      const status = String(body.status || "");
      const adminNote = String(body.admin_note || "").slice(0, 2000);
      if (!withdrawalId || !["processing", "paid", "rejected"].includes(status)) {
        return json({ error: "Invalid withdrawal update" }, 400);
      }

      const { data: withdrawal, error: readError } = await adminClient
        .from("withdrawal_requests").select("id,status").eq("id", withdrawalId).single();
      if (readError || !withdrawal) return json({ error: "Withdrawal request not found" }, 404);
      if (["paid", "rejected"].includes(withdrawal.status)) {
        return json({ error: "This withdrawal request has already been closed" }, 409);
      }

      const { error } = await adminClient.from("withdrawal_requests").update({
        status,
        admin_note: adminNote,
        processed_by: user.id,
        processed_at: status === "paid" || status === "rejected" ? new Date().toISOString() : null,
      }).eq("id", withdrawalId);
      if (error) throw error;
      return json({ success: true, withdrawal_id: withdrawalId, status });
    }

    if (action === "admin_summary") {
      const [users, videos, pending, withdrawals] = await Promise.all([
        adminClient.from("profiles").select("id", { count: "exact", head: true }),
        adminClient.from("reference_videos").select("id", { count: "exact", head: true }),
        adminClient.from("submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
        adminClient.from("withdrawal_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
      ]);
      const failure = users.error || videos.error || pending.error || withdrawals.error;
      if (failure) throw failure;
      return json({
        success: true,
        users: users.count || 0,
        videos: videos.count || 0,
        pending_submissions: pending.count || 0,
        pending_withdrawals: withdrawals.count || 0,
      });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (error) {
    console.error("richgo-admin error:", error);
    return json({ error: "The request could not be completed. Please try again." }, 500);
  }
});
