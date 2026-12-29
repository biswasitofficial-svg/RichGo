import { supabase } from "./supabase-client.mjs";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "../../config.js";
import { state } from "../core/state.mjs";
import { getVideoMimeType } from "../features/studio/media-rules.mjs";

export function uploadProgress(form, percent, label) {
  const box = form.querySelector(".upload-progress");
  if (!box) return;
  box.hidden = false;box.classList.remove("rg-indeterminate");
  const title = box.querySelector(".progress-meta span");
  const value = box.querySelector(".progress-meta strong");
  const bar = box.querySelector(".progress-track span");
  if (title && label) title.textContent = percent>=100?"Finalizing…":label;
  if (value) value.textContent = percent.toFixed(0) + "%";
  if (bar) bar.style.width = percent + "%";
}
export async function uploadVideoFile(bucket, path, file, form, label, allowDirectFallback) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Your sign-in session has expired. Please sign in again.");
  const projectRef = new URL(SUPABASE_URL).hostname.split(".")[0];
  const endpoint = "https://" + projectRef + ".storage.supabase.co/storage/v1/upload/resumable";
  try {
    const tus = await import("https://cdn.jsdelivr.net/npm/tus-js-client@4.3.1/+esm");
    await new Promise(function (resolve, reject) {
      const upload = new tus.Upload(file, {
        endpoint: endpoint,
        retryDelays: [0, 1500, 3000, 6000, 10000],
        fingerprint:()=>Promise.resolve("richgo:"+bucket+":"+path+":"+file.size+":"+file.lastModified),
        headers: {
          authorization: "Bearer " + session.access_token,
          apikey: SUPABASE_PUBLISHABLE_KEY,
          "x-upsert": "false"
        },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        metadata: {
          bucketName: bucket,
          objectName: path,
          contentType: getVideoMimeType(file) || "video/mp4",
          cacheControl: "3600"
        },
        chunkSize: 6 * 1024 * 1024,
        onError: function (error) { reject(error); },
        onProgress: function (bytesUploaded, bytesTotal) {
          uploadProgress(form, bytesTotal ? (bytesUploaded / bytesTotal) * 100 : 0, label);
        },
        onSuccess: function () {
          uploadProgress(form, 100, label);
          resolve();
        }
      });
      upload.findPreviousUploads().then(function (previousUploads) {
        if (previousUploads.length) upload.resumeFromPreviousUpload(previousUploads[0]);
        upload.start();
      }).catch(reject);
    });
  } catch (tusError) {
    if (!allowDirectFallback || file.size > 50 * 1024 * 1024) throw tusError;
    const box=form.querySelector(".upload-progress");if(box){box.hidden=false;box.classList.add("rg-indeterminate");box.querySelector(".progress-meta span").textContent="Retrying upload…";box.querySelector(".progress-meta strong").textContent="";}
    const direct = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: "3600", upsert: false,
      contentType: getVideoMimeType(file) || file.type || "video/mp4"
    });
    if (direct.error) throw new Error("Resumable upload failed (" + (tusError.message || "network error") + "). Direct upload also failed: " + direct.error.message);
    uploadProgress(form, 100, label);
  }
}
export const signedMediaCache=new Map();
export async function signedMediaBatch(bucket,rows,pathKey){
  const owner=state.user?.id;if(!owner)return {};const cachePrefix=owner+":"+bucket+":";const paths=[...new Set(rows.map(row=>row[pathKey]).filter(Boolean))],now=Date.now(),urls=new Map(),missing=[];
  for(const path of paths){const cached=signedMediaCache.get(cachePrefix+path);if(cached&&cached.expires>now)urls.set(path,cached.url);else missing.push(path);}
  for(let i=0;i<missing.length;i+=50){
    const batch=missing.slice(i,i+50);try{
      const result=await supabase.storage.from(bucket).createSignedUrls(batch,3600);
      if(state.user?.id!==owner)return {};if(result.error)throw result.error;
      for(const item of result.data||[]){if(!item.path||!item.signedUrl||item.error)continue;urls.set(item.path,item.signedUrl);signedMediaCache.set(cachePrefix+item.path,{url:item.signedUrl,expires:now+50*60*1000});}
    }catch(error){console.warn("RichGo media batch failed:",error?.message||error);}
  }
  // Limit stale cached paths; never retain signed media across sign-out.
  for(const [key,val] of signedMediaCache){if(val.expires<=now)signedMediaCache.delete(key);}
  return Object.fromEntries(rows.map(row=>[row.id,urls.get(row[pathKey])]).filter(pair=>pair[1]));
}
