import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "../../config.js";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

export async function signedUrl(bucket, path) {
  if (!path) return "";
  const result = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (result.error) return "";
  return result.data.signedUrl;
}
export async function callAdmin(payload, accessToken) {
  const response = await fetch(SUPABASE_URL + "/functions/v1/richgo-admin", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_PUBLISHABLE_KEY,
      "Authorization": "Bearer " + accessToken
    },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(function () { return {}; });
  if (!response.ok) throw new Error(data.error || "Admin action failed.");
  return data;
}
