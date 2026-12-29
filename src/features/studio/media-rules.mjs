export function safeHttpUrl(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
  } catch (error) { return ""; }
}
export function embedUrl(url) {
  const safe = safeHttpUrl(url);
  if (!safe) return "";
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0] || "";
      if (/^[A-Za-z0-9_-]{6,15}$/.test(id)) return "https://www.youtube-nocookie.com/embed/" + id;
    }
    if (host === "youtube.com" || host.endsWith(".youtube.com")) {
      const parts = parsed.pathname.split("/").filter(Boolean);
      const id = parsed.searchParams.get("v") || ((parts[0] === "embed" || parts[0] === "shorts") ? parts[1] : "");
      if (id && /^[A-Za-z0-9_-]{6,15}$/.test(id)) return "https://www.youtube-nocookie.com/embed/" + id;
    }
    if (host === "vimeo.com" || host.endsWith(".vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean).pop() || "";
      if (/^\d+$/.test(id)) return "https://player.vimeo.com/video/" + id;
    }
  } catch (error) { return ""; }
  return "";
}
const VIDEO_EXTENSIONS={mp4:"video/mp4",m4v:"video/mp4",mov:"video/quicktime",webm:"video/webm","3gp":"video/3gpp","3g2":"video/3gpp2",ogv:"video/ogg",ogg:"video/ogg",mkv:"video/x-matroska",mpeg:"video/mpeg",mpg:"video/mpeg",avi:"video/x-msvideo",wmv:"video/x-ms-wmv"};
export function getVideoMimeType(file){
 const type=String(file?.type||"").toLowerCase().split(";")[0].trim(),alias={"video/x-m4v":"video/mp4","video/matroska":"video/x-matroska","video/avi":"video/x-msvideo","video/msvideo":"video/x-msvideo","video/x-mpeg":"video/mpeg"};
 const normalized=alias[type]||type;if(Object.values(VIDEO_EXTENSIONS).includes(normalized))return normalized;
 if(type&&type!=="application/octet-stream"&&type!=="binary/octet-stream"&&!type.startsWith("video/"))return "";
 return VIDEO_EXTENSIONS[String(file?.name||"").split(".").pop().toLowerCase()]||"";
}
export function getVideoExtension(file){
 const type=getVideoMimeType(file),ext=String(file?.name||"").split(".").pop().toLowerCase();
 return VIDEO_EXTENSIONS[ext]===type?ext:Object.keys(VIDEO_EXTENSIONS).find(k=>VIDEO_EXTENSIONS[k]===type)||"mp4";
}
