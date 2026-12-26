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
      if (!/^[0-9a-f-]{36}$/i.test(submissionId) || !["approved","rejected","revision_requested"].includes(status)) return json({error:"Invalid review request"},400);
      const {data:submission,error:readError}=await adminClient.from("submissions").select("id,user_id,video_id,status,requested_reward_amount,submitted_path,note,media_type").eq("id",submissionId).single();
      if(readError||!submission)return json({error:"Submission not found"},404);
      if(submission.user_id===user.id)return json({error:"Cannot review your own recreation"},403);
      const {data:video,error:videoError}=await adminClient.from("reference_videos").select("reward_amount,currency,title,media_type").eq("id",submission.video_id).single();
      if(videoError||!video)return json({error:"Reference not found"},404);
      const approvedReward=Number(body.approved_reward_amount??submission.requested_reward_amount??video.reward_amount??0);
      if(!Number.isFinite(approvedReward)||approvedReward<0||approvedReward>1000||Math.abs(approvedReward*100-Math.round(approvedReward*100))>1e-6)return json({error:"Approved reward must be 0–1000, with up to two decimals"},400);
      let publishedPath:string|null=null;
      // Copy server-side. Do not load a user video into the Edge process memory.
      // The deterministic destination supports retries; the DB transaction checks it.
      if(status==="approved"&&submission.status!=="approved"&&submission.submitted_path){
        const extension=submission.submitted_path.split(".").pop()?.toLowerCase()||"";
        if(!["mp4","mov","webm","jpg","jpeg","png","webp"].includes(extension))return json({error:"Unsupported media extension"},400);
        const directory="community/"+submission.user_id;
        const filename=submission.id+"."+extension;
        publishedPath=directory+"/"+filename;
        const {error:copyError}=await adminClient.storage.from("submissions").copy(submission.submitted_path,publishedPath,{destinationBucket:"reference-videos"});
        if(copyError){
          const {data:files,error:listError}=await adminClient.storage.from("reference-videos").list(directory,{search:filename,limit:100});
          if(listError||!files?.some(file=>file.name===filename))throw copyError;
        }
      }
      const {data:review,error:reviewError}=await userClient.rpc("richgo_review_recreation",{p_submission_id:submissionId,p_status:status,p_note:reviewerNote,p_amount:approvedReward,p_published_path:publishedPath});
      if(reviewError)throw reviewError;
      return json(review||{success:false,error:"Review could not be confirmed"},review?200:500);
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