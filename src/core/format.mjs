export function richgoUUID(){
 if(typeof crypto.randomUUID==="function")return crypto.randomUUID();
 const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 const h=Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);
}
export const esc = function (value) {
  return String(value === null || value === undefined ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
};
export const money = function (value, currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: currency || "USD", maximumFractionDigits: 2
  }).format(Number(value || 0));
};
export function safeDate(value){
  if(value==null||value===""||(typeof value!=="string"&&typeof value!=="number"&&!(value instanceof Date)))return null;
  const date=new Date(value);
  return Number.isFinite(date.getTime())?date:null;
}
export const dateText = function (value) {
  const date=safeDate(value);
  if(!date)return "—";
  return new Intl.DateTimeFormat("en-BD",{day:"2-digit",month:"short",year:"numeric"}).format(date);
};
export function dateTimeText(value){
  const date=safeDate(value);
  return date?new Intl.DateTimeFormat("en-BD",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(date):"—";
}
export const shortId = function (value) {
  return value ? String(value).slice(0, 8) : "—";
};
export const sum = function (items, predicate) {
  return items.filter(predicate).reduce(function (total, item) {
    return total + Number(item.amount || 0);
  }, 0);
};
export function formatFileSize(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return (bytes / Math.pow(1024, index)).toFixed(index ? 1 : 0) + " " + units[index];
}
