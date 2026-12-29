import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

function richgoUUID(){
 if(typeof crypto.randomUUID==="function")return crypto.randomUUID();
 const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 const h=Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);
}
const root = document.getElementById("app");
document.addEventListener("loadedmetadata", function(event) {
  const video = event.target;
  if (!video || !video.classList || !video.classList.contains("video-frame-thumbnail") || video.dataset.frameReady) return;
  video.dataset.frameReady = "1";
  try {
    if (Number.isFinite(video.duration) && video.duration > 0.08) video.currentTime = Math.min(0.25, video.duration / 12);
  } catch (error) { console.warn("Could not seek to the video thumbnail frame:", error); }
}, true);
const deletedPostIds=new Set(),archivedPostIds=new Set();
const state = {
  session: null,
  user: null,
  profile: null,
  isAdmin: false,
  isAdminAccount: false,
  adminViewAsUser: false,
  adminAllSubmissions: null,
  adminAllEarnings: null,
  adminAllWithdrawals: null,
  page: "videos",
  detailVideoId: "",
  detailReturnPage: "videos",
  guideHelpDraft: null,
  homeLive:null,homeLiveError:false,homeGuideOpen:false,quickSearchOpen:false,quickSearchReturn:null,historyLimit:50,historyHasMore:false,
  originalReviewFilter: "pending_review",
  authMode: "signin",
  authEmail: "",
  authNotice: "",
  authNoticeKind: "info",
  videos: [],
  submissions: [],
  earnings: [],
  withdrawals: [],
  profiles: [],
  leaderboard: [],
  publicCreatorId: "",
  history: [],
  historyReady: false,
  savedVideos: [],
  bonusClaims: [],walletAdjustments:[],walletAdjustmentsReady:false,creatorAdminTargets:[],adminPublishedTab:"all",adminLibraryTab:"uploads",memberSearch:"",photoShapes:{},taskMetrics:{},
  creatorHighlights: [],
  highlightsReady:false,
  inboxFilter:"priority",
  memberAvatars:{},
  bonusReady: false,
  savedReady: false,
  profileMediaReady: false,
  profileAvatarUrl: "",
  profileCoverUrl: "",
  profileRank: null,
  profileRankLoaded: false,
  profileCounts: {},
  followingIds: [],
  socialStats: { followers: 0, following: 0 },
  profileTab: "videos",
  videoUrls: {},
  thumbnailUrls: {},
  submissionUrls: {},
  submissionPreviewUrl: "",
  search: "",
  loading: false,feedStatus:"idle",pageLoads:{},profileLoadStatus:"idle",partnerCreators:[],partnerMedia:{},partnersReady:false,walletReturnPage:"videos",
  usdWalletReady: false,
  walletCurrency: "USD",
  feedFilter: "all",
  feedMedia: "all",
  inboxThreads: [],
  inboxMessages: [],
  notifications: [],
  activeThreadId: "",
  inboxListOnly: false,
  preferences: { showWalletBalance: true, reduceMotion: false, compactFeed: false, createSoundEnabled: true }
};

const RICHGO_ROUTE_KEY = "richgo-current-route-v1";
function getAppRoute() {
  return {userId:state.user?.id||"",page:state.page||(state.isAdmin?"overview":"videos"),detailVideoId:state.detailVideoId||state.pendingDetailRoute||"",profileTab:state.profileTab||"videos",publicCreatorId:state.publicCreatorId||"",activeThreadId:state.activeThreadId||"",inboxListOnly:!!state.inboxListOnly,walletReturnPage:state.walletReturnPage||"videos"};
}
function saveAppRoute() {
  if(!state.user||state.authMode==="reset")return;
  const route=getAppRoute();
  try{sessionStorage.setItem(RICHGO_ROUTE_KEY,JSON.stringify(route));}catch(error){}
  try{history.replaceState(Object.assign({},history.state||{},{richgoRoute:route}),"",location.href);}catch(error){}
}
function pushAppRoute(route) {
  try{history.replaceState(Object.assign({},history.state||{},{richgoRoute:getAppRoute(),richgoScrollY:window.scrollY||0}),"",location.href);history.pushState({richgoRoute:route,richgoNavigation:true},"",location.href);}catch(error){}
  try{sessionStorage.setItem(RICHGO_ROUTE_KEY,JSON.stringify(route));}catch(error){}
}
function restoreAppRoute(route) {
  if(!route||typeof route!=="object"||(route.userId&&state.user&&route.userId!==state.user.id))return;
  const allowed=["videos","leaderboard","inbox","profile","wallet","notifications","settings","overview","submissions","withdrawals","public-creator","creator-studio","create","members","earnings","original-reviews"];
  if(allowed.includes(route.page))state.page=state.isAdmin&&route.page==="overview"?"profile":route.page;
  state.profileTab=route.profileTab||state.profileTab;
  state.publicCreatorId=route.publicCreatorId||"";
  state.activeThreadId=route.activeThreadId||"";
  state.inboxListOnly=!!route.inboxListOnly;state.walletReturnPage=route.walletReturnPage||"videos";
  state.detailVideoId=route.detailVideoId&&state.videos.some(function(v){return v.id===route.detailVideoId;})?route.detailVideoId:"";state.pendingDetailRoute=route.detailVideoId&&!state.detailVideoId&&["idle","loading"].includes(state.feedStatus)?route.detailVideoId:"";
}
function restoreSavedAppRoute() {
  let route=history.state&&history.state.richgoRoute;
  if(!route){try{route=JSON.parse(sessionStorage.getItem(RICHGO_ROUTE_KEY)||"null");}catch(error){}}
  if(route)restoreAppRoute(route);
}
window.addEventListener("popstate",function(event){
  if(!state.user)return;
  if(state.quickSearchOpen&&!state.detailVideoId){state.quickSearchOpen=false;state.quickSearchReturn=null;state.search="";clearTimeout(quickSearchTimer);}
  if(state.detailVideoId&&root.querySelector("form.rg-upload-busy")){try{history.pushState({richgoRoute:getAppRoute(),richgoNavigation:true},"",location.href);}catch(error){}return;}
  if(state.detailVideoId)clearSubmissionPreview();
  let route=event.state&&event.state.richgoRoute;
  if(!route){try{route=JSON.parse(sessionStorage.getItem(RICHGO_ROUTE_KEY)||"null");}catch(error){}}
  if(route){restoreAppRoute(route);render();if(!state.detailVideoId)requestAnimationFrame(()=>window.scrollTo({top:Number(event.state?.richgoScrollY)||0,behavior:"instant"}));}
  else{state.detailVideoId="";state.page=state.isAdmin?"overview":"videos";render();}
  if(event.state&&event.state.richgoBackGuard){try{history.pushState({richgoRoute:getAppRoute(),richgoBackGuard:true},"",location.href);}catch(error){}}
});


const esc = function (value) {
  return String(value === null || value === undefined ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
};
const money = function (value, currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: currency || "USD", maximumFractionDigits: 2
  }).format(Number(value || 0));
};
const dateText = function (value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit", month: "short", year: "numeric"
  }).format(new Date(value));
};
const shortId = function (value) {
  return value ? String(value).slice(0, 8) : "—";
};
const sum = function (items, predicate) {
  return items.filter(predicate).reduce(function (total, item) {
    return total + Number(item.amount || 0);
  }, 0);
};
const balance = function () {return myWalletBalance();};
const toast = function (message, kind) {
  const region = root.querySelector(".toast-region");
  if (!region) return;
  const item = document.createElement("div");
  item.className = "toast " + (kind || "info");
  item.textContent = message;
  region.appendChild(item);
  window.setTimeout(function () { item.remove(); }, 3800);
};
function formSubmitButton(form){return form.querySelector('button[type="submit"]')||Array.from(form.elements||[]).find(el=>el.type==="submit");}
const busyMediaForms=new Set();
let uploadScreenLock=null,uploadScreenLockPending=false;
async function reconcileUploadScreenLock(){
  if(!busyMediaForms.size||document.hidden){const lock=uploadScreenLock;uploadScreenLock=null;if(lock&&!lock.released)try{await lock.release();}catch(e){}return;}
  if(!navigator.wakeLock||uploadScreenLock||uploadScreenLockPending)return;
  uploadScreenLockPending=true;
  try{const lock=await navigator.wakeLock.request("screen");if(!busyMediaForms.size||document.hidden){await lock.release();return;}uploadScreenLock=lock;lock.addEventListener("release",()=>{if(uploadScreenLock===lock)uploadScreenLock=null;},{once:true});}catch(error){}finally{uploadScreenLockPending=false;}
}
document.addEventListener("visibilitychange",()=>{reconcileUploadScreenLock();});
const setBusy = function (form, busy, label) {
 const isMedia=["video-form","image-task-form","own-video-form","own-image-form","submission-form"].includes(form.id);if(isMedia){if(busy)busyMediaForms.add(form);else busyMediaForms.delete(form);reconcileUploadScreenLock();form.classList.toggle("rg-upload-busy",busy);form.setAttribute("aria-busy",String(busy));let p=form.querySelector(".upload-progress");if(busy){if(!p){p=document.createElement("div");p.className="upload-progress";p.innerHTML='<div class="progress-meta"><span></span><strong></strong></div><div class="progress-track"><span></span></div>';form.append(p);}p.hidden=false;p.classList.add("rg-indeterminate");p.setAttribute("role","status");p.querySelector(".progress-meta span").textContent=label||"Uploading…";p.querySelector(".progress-meta strong").textContent="";}else if(p){p.hidden=true;p.classList.remove("rg-indeterminate");}}
 const button = formSubmitButton(form);
  if (button) {
    if (button.classList.contains("inbox-send-button")) {
      button.disabled = busy;
      button.setAttribute("aria-busy", String(busy));
    } else if (busy) {
      button.dataset.originalText = button.textContent;
      button.disabled = true;
      button.textContent = label || "Please wait…";
    } else {
      button.disabled = false;
      button.textContent = button.dataset.originalText || "Submit";
    }
  }
  form.querySelectorAll('[data-action="choose-camera"], [data-action="choose-upload"], [data-action="remove-submission-video"]').forEach(function (choice) {
    choice.disabled = busy;
  });
};
const icon = function (name) {
  const outline = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    camera: '<path d="M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    play: '<path d="m8 5 11 7-11 7z"/>',
    video: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    logout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/>',
    house: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/>',
    "plus-circle": '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    "user-round": '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    medal: '<circle cx="12" cy="8" r="5"/><path d="m8.5 12-1 9 4.5-2.5 4.5 2.5-1-9"/>',
    wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18M16 14h2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    settings: '<path d="M10 2h4l.6 2.6 2 .9 2.3-1.4 2.8 2.8-1.4 2.3.9 2 2.6.6v4l-2.6.6-.9 2 1.4 2.3-2.8 2.8-2.3-1.4-2 .9-.6 2.6h-4l-.6-2.6-2-.9-2.3 1.4-2.8-2.8 1.4-2.3-.9-2-2.6-.6v-4l2.6-.6.9-2L2.3 6.9l2.8-2.8 2.3 1.4 2-.9z" transform="translate(12 12) scale(.78) translate(-12 -14)"/><circle cx="12" cy="12" r="3.2"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    "message-circle": '<path d="M21 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.7A8.5 8.5 0 1 1 21 11.5Z"/>',
    edit: '<path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    "shield-check": '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    edit: '<path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    "shield-check": '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>'
  };
  const filled = {
    grid: '<rect x="3" y="3" width="8" height="8" rx="1.6"/><rect x="13" y="3" width="8" height="8" rx="1.6"/><rect x="3" y="13" width="8" height="8" rx="1.6"/><rect x="13" y="13" width="8" height="8" rx="1.6"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    play: '<path d="M7 4.8a1 1 0 0 1 1.5-.86l12 7.2a1 1 0 0 1 0 1.72l-12 7.2A1 1 0 0 1 7 19.2z"/>',
    video: '<path d="M3 7a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m16 9 5-3v12l-5-3z"/>',
    users: '<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-7 10v-2a6 6 0 0 1 12 0v2zm15-10a3.5 3.5 0 1 0-1.4-6.7 5.8 5.8 0 0 1 0 7.4c.5-.4 1-.7 1.4-.7m-1 3a5.8 5.8 0 0 1 4 5.5V21h-5v-2a7.8 7.8 0 0 0-1.2-4.2z"/>',
    logout: '<path d="M10 17l5-5-5-5v3H3v4h7z"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6v-3h6V6h-6z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M3 21a9 9 0 0 1 18 0z"/>',
    list: '<path d="M9 5h12v2H9zm0 6h12v2H9zm0 6h12v2H9zM3 5h3v2H3zm0 6h3v2H3zm0 6h3v2H3z"/>',
    plus: '<path d="M10.5 3h3v7.5H21v3h-7.5V21h-3v-7.5H3v-3h7.5z"/>',
    refresh: '<path d="M20 4v7h-7l2.8-2.8A7 7 0 0 0 4.5 11H2a9.5 9.5 0 0 1 16.1-5.9zM4 20v-7h7l-2.8 2.8A7 7 0 0 0 19.5 13H22a9.5 9.5 0 0 1-16.1 5.9z"/>',
    house: '<path d="m12 2 10 8v12h-7v-7H9v7H2V10z"/>',
    trophy: '<path d="M7 3h10v3h5v3a6 6 0 0 1-5.2 5.9A6 6 0 0 1 13 17v3h5v2H6v-2h5v-3a6 6 0 0 1-3.8-2.1A6 6 0 0 1 2 9V6h5zm-3 5v1a4 4 0 0 0 3 3.9V8zm16 0h-3v3.9A4 4 0 0 0 20 9z"/>',
    "plus-circle": '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1.5 5v3.5H17v3h-3.5V17h-3v-3.5H7v-3h3.5V7z"/>',
    "user-round": '<circle cx="12" cy="8" r="4.5"/><path d="M3 21a9 9 0 0 1 18 0z"/>',
    medal: '<path d="M12 2a6 6 0 0 0-3.4 10.9L7 22l5-2.8 5 2.8-1.6-9.1A6 6 0 0 0 12 2"/>',
    wallet: '<path d="M4 4h16a2 2 0 0 1 2 2v2H4a2 2 0 0 0-2 2v8a3 3 0 0 0 3 3h15a2 2 0 0 0 2-2V9H5a1 1 0 0 1-1-1z"/><path d="M16 13h5v4h-5a2 2 0 0 1 0-4"/>',
    search: '<path d="M10.8 2a8.8 8.8 0 1 0 5.4 15.7l5.1 5.1 1.4-1.4-5.1-5.1A8.8 8.8 0 0 0 10.8 2m0 2a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6"/>',
    settings: '<path d="M10 2.8h4l.7 2.4c.7.2 1.3.6 1.9 1l2.4-.6 2 3.5-1.7 1.8a7 7 0 0 1 0 2.2l1.7 1.8-2 3.5-2.4-.6a8 8 0 0 1-1.9 1l-.7 2.4h-4l-.7-2.4a8 8 0 0 1-1.9-1l-2.4.6-2-3.5 1.7-1.8a7 7 0 0 1 0-2.2L3 9.1l2-3.5 2.4.6a8 8 0 0 1 1.9-1z"/><circle cx="12" cy="12" r="3.2"/>',
    bell: '<path d="M12 2a6 6 0 0 0-6 6c0 7-3 7-3 9h18c0-2-3-2-3-9a6 6 0 0 0-6-6m-2 18h4a2 2 0 0 1-4 0"/>',
    "message-circle": '<path d="M21 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.7A8.5 8.5 0 1 1 21 11.5Z"/>'
  };
  const editIconPath = '<path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>';
  const lockIconPath = '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>';
  const shieldCheckPath = '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>';
  filled.settings = outline.settings;
  outline.edit = editIconPath; filled.edit = editIconPath;
  outline.lock = lockIconPath; filled.lock = lockIconPath;
  outline["shield-check"] = shieldCheckPath; filled["shield-check"] = shieldCheckPath;
  outline["sliders-horizontal"] = '<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/>';
  filled["sliders-horizontal"] = '<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/>';
  const normalMarkup = outline[name] || outline.grid;
  const filledMarkup = filled[name] || normalMarkup;
  return '<svg class="icon icon-dual" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="icon-outline">' + normalMarkup + '</g><g class="icon-filled" fill="currentColor" stroke="none">' + filledMarkup + '</g></svg>';
};

function authNoticeMarkup() {
  if (!state.authNotice) return "";
  return '<div class="auth-alert auth-alert-' + esc(state.authNoticeKind || "info") + '" role="status">' +
    esc(state.authNotice) + '</div>';
}
function passwordEyeMarkup(visible){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(visible?'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.6"/>':'<path d="m3 3 18 18M10.6 6.1c.5-.1.9-.1 1.4-.1 6.5 0 10 6 10 6a17 17 0 0 1-3.1 3.8M6.5 6.5C3.5 8.4 2 12 2 12s3.5 6 10 6c1.2 0 2.4-.2 3.4-.6M10.1 10.1a2.7 2.7 0 0 0 3.8 3.8"/>')+'</svg>';}
function authPasswordField(name, label, id, autocomplete, placeholder) {
  return '<label class="auth-field">' + label +
    '<span class="auth-input-wrap"><input id="' + id + '" name="' + name + '" type="password" autocomplete="' + autocomplete +
    '" placeholder="' + placeholder + '" '+(autocomplete==="new-password"?'minlength="6"':"")+' required>' +
    '<button class="password-toggle" type="button" data-action="toggle-password" data-target="' + id + '" aria-label="Show password" aria-pressed="false">'+passwordEyeMarkup(false)+'</button></span></label>';
}
function authMarkup() {
  const mode = state.authMode;
  const signup = mode === "signup";
  const forgot = mode === "forgot";
  const reset = mode === "reset";
  const verify = mode === "verify" || mode === "reset-sent";
  const emailValue = esc(state.authEmail || "");
  let content = "";

  if (mode==="confirm-email") {
    content='<div class="auth-state-view"><div class="auth-state-icon">✉</div><span class="eyebrow">RICHGO ACCOUNT</span><h2>Verify your email</h2><p>Confirm your email to securely activate and sign in to your RichGo account.</p>'+authNoticeMarkup()+'<div class="auth-state-actions"><button class="btn btn-primary btn-full" type="button" data-action="verify-email-link">Verify & sign in</button><button class="btn btn-quiet btn-full" type="button" data-action="back-to-signin">Back to sign in</button></div></div>';
  } else if (verify) {
    const isReset = mode === "reset-sent";
    content = '<div class="auth-state-view"><div class="auth-state-icon">' + (isReset ? '↗' : '✉') + '</div>' +
      '<span class="eyebrow">' + (isReset ? "PASSWORD RECOVERY" : "EMAIL VERIFICATION") + '</span>' +
      '<h2>' + (isReset ? "Check your inbox" : "Verify your email") + '</h2>' +
      '<p>' + (isReset
        ? "If an account exists for this address, a secure password reset link is on its way to:"
        : "We sent a confirmation link to:") + '</p>' +
      '<strong class="auth-email-display">' + emailValue + '</strong>' +
      '<p class="auth-state-help">' + (isReset
        ? "Open the link on this device, then choose a new password. Check your spam folder if it does not arrive."
        : "Confirm your email address to activate your RichGo account. Check your spam folder if you cannot find it.") + '</p>' +
      authNoticeMarkup() +
      '<div class="auth-state-actions">' +
        (isReset
          ? '<button class="btn btn-primary btn-full" type="button" data-action="resend-reset">Send another reset link</button>'
          : '<button class="btn btn-primary btn-full" type="button" data-action="resend-confirmation">Resend confirmation email</button>') +
        '<button class="btn btn-quiet btn-full" type="button" data-action="back-to-signin">Back to sign in</button>' +
      '</div></div>';
  } else if (reset) {
    content = '<div class="auth-card-heading"><span class="eyebrow">SECURE YOUR ACCOUNT</span>' +
      '<h2>Set a new password</h2><p>Choose a strong password you have not used before.</p></div>' +
      authNoticeMarkup() +
      '<form id="reset-form" class="form-stack">' +
        authPasswordField("new_password", "New password", "reset-new-password", "new-password", "6+ characters, letters & numbers") +
        authPasswordField("confirm_password", "Confirm new password", "reset-confirm-password", "new-password", "Re-enter your password") +
        '<button class="btn btn-primary btn-full auth-submit" type="submit">Update password</button>' +
      '</form>' +
      '<div class="auth-switch"><button class="text-button" type="button" data-action="back-to-signin">Back to sign in</button></div>';
  } else {
    const title = signup ? "Create your account" : (forgot ? "Reset your password" : "Welcome back");
    const description = signup
      ? "Join RichGo and turn your creativity into rewards."
      : (forgot ? "We will email you a secure link to reset your password." : "Sign in to continue to your RichGo workspace.");
    content = '<div class="auth-card-heading"><span class="eyebrow">' +
      (signup ? "JOIN RICHGO" : (forgot ? "ACCOUNT RECOVERY" : "RICHGO ACCOUNT")) +
      '</span><h2>' + title + '</h2><p>' + description + '</p></div>' +
      authNoticeMarkup();



    content += '<form id="auth-form" class="form-stack">';
    if (signup) {
      content += '<label class="auth-field">Full name<input name="full_name" type="text" autocomplete="name" placeholder="Your full name" required maxlength="80"></label>';
    }
    content += '<label class="auth-field">Email address<input name="email" type="email" autocomplete="email" placeholder="you@example.com" value="' + emailValue + '" required></label>';

    if (signup) {
      content += authPasswordField("password", "Password", "signup-password", "new-password", "6+ characters, letters & numbers");
      content += authPasswordField("confirm_password", "Confirm password", "signup-confirm-password", "new-password", "Re-enter your password");
    } else if (!forgot) {
      content += authPasswordField("password", "Password", "signin-password", "current-password", "Enter your password");
    }

    content += '<button class="btn btn-primary btn-full auth-submit" type="submit">' +
      (signup ? "Create account" : (forgot ? "Send reset link" : "Sign in")) + '</button></form>';

    if (!signup && !forgot) {
      content += '<button class="text-button forgot-button" type="button" data-action="forgot-password">Forgot password?</button><div class="auth-separate-switch">New to RichGo? <button class="text-button" type="button" data-action="set-auth-mode" data-mode="signup">Create account</button></div>';
    } else if (signup) {
      content += '<div class="auth-separate-switch">Already have an account? <button class="text-button" type="button" data-action="set-auth-mode" data-mode="signin">Sign in</button></div>';
    }
    if (forgot) {
      content += '<div class="auth-switch"><button class="text-button" type="button" data-action="back-to-signin">Back to sign in</button></div>';
    }
  }

  return '<div class="auth-shell auth-shell-mobile'+(mode==="signin"?' rg-auth-signin':'')+'">' +
    '<section class="auth-story">' +
      '<a class="brand brand-large" href="/"><img class="brand-mark" src="/assets/mark.svg" alt=""><span>' + (state.page==="leaderboard"?"Rewards":"R!CHGO") + '</span></a>' +
      '<div class="story-copy"><span class="eyebrow">THE CREATOR REWARD PLATFORM</span>' +
        '<h1>Make your creativity <em>count.</em></h1>' +
        '<p>Watch a reference. Recreate it your way. Submit your work and earn when it gets approved.</p>' +
        '<div class="story-points"><div><span class="point-check">✓</span><span>Clear video tasks and instructions</span></div>' +
        '<div><span class="point-check">✓</span><span>Rewards set transparently by admins</span></div>' +
        '<div><span class="point-check">✓</span><span>Track reviews, earnings and withdrawals</span></div></div>' +
      '</div>' +
      '<div class="story-foot">Create with purpose. Grow with RichGo.</div>' +
    '</section>' +
    '<section class="auth-panel"><div class="auth-card">' +
      '<a class="brand auth-card-brand" href="/"><img class="brand-mark" src="/assets/mark.svg" alt=""><span>R!CHGO</span></a>' +
      content +
      '<div class="auth-note">A secure RichGo account experience.</div>' +
    '</div><div class="auth-copyright">© ' + new Date().getFullYear() + ' RichGo</div></section>' +
    '<div class="toast-region"></div></div>';
}

function dockIcon(name) {
  const paths = {
    house: ['<path d="M3.5 10.3c0-1.9 1.1-3.4 3-4.6l3.7-2.3a3.4 3.4 0 0 1 3.6 0l3.7 2.3c1.9 1.2 3 2.7 3 4.6v5.9a4.5 4.5 0 0 1-4.5 4.5H8a4.5 4.5 0 0 1-4.5-4.5z"/><path d="M9.3 17.6h5.4"/>','<path fill-rule="evenodd" d="M2.5192 7.82274C2 8.77128 2 9.91549 2 12.2039V13.725C2 17.6258 2 19.5763 3.17157 20.7881C4.34315 22 6.22876 22 10 22H14C17.7712 22 19.6569 22 20.8284 20.7881C22 19.5763 22 17.6258 22 13.725V12.2039C22 9.91549 22 8.77128 21.4808 7.82274C20.9616 6.87421 20.0131 6.28551 18.116 5.10812L16.116 3.86687C14.1106 2.62229 13.1079 2 12 2C10.8921 2 9.88939 2.62229 7.88403 3.86687L5.88403 5.10813C3.98695 6.28551 3.0384 6.87421 2.5192 7.82274ZM9 17.25C8.58579 17.25 8.25 17.5858 8.25 18C8.25 18.4142 8.58579 18.75 9 18.75H15C15.4142 18.75 15.75 18.4142 15.75 18C15.75 17.5858 15.4142 17.25 15 17.25H9Z"/>'],
    crown: ['<path d="m3 7 5 4 4-7 4 7 5-4-2 12H5z"/><path d="M5.5 19h13"/>','<path d="M2.5 6.4a1 1 0 0 1 1.6-.5L8 9.1l3.1-5.5a1 1 0 0 1 1.8 0L16 9.1l3.9-3.2a1 1 0 0 1 1.6.9l-2.1 12A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.4-1.2z"/>'],
    chat: ['<path d="M7 3.8h10a3 3 0 0 1 3 3v8.6a3 3 0 0 1-3 3h-3.1l-4 3v-3H7a3 3 0 0 1-3-3V6.8a3 3 0 0 1 3-3z"/><path d="M8 8.5v4M12 7v7M16 9.5v2"/>','<path fill-rule="evenodd" d="M7 3h10a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-3l-4.5 3v-3H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm.1 5v5h1.8V8Zm4-1.5v8h1.8v-8Zm4 2.5v3h1.8V9Z"/>'],
    profile: ['<circle cx="12" cy="7.3" r="3.7"/><path d="M20 18.3c0 2-3.6 3.1-8 3.1s-8-1.1-8-3.1 3.6-4.6 8-4.6 8 2.6 8 4.6z"/>','<circle cx="12" cy="7" r="4.3"/><path d="M21 18.4c0 2.6-4 3.6-9 3.6s-9-1-9-3.6c0-3.3 4-5.4 9-5.4s9 2.1 9 5.4z"/>'],
    plus: ['<path d="M12 5v14M5 12h14"/>','<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.5"/>']
  };
  const shapes=paths[name]||paths.house;
  return '<svg class="icon icon-dual rich-dock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="icon-outline">'+shapes[0]+'</g><g class="icon-filled" fill="currentColor" stroke="none">'+shapes[1]+'</g></svg>';
}
function navItem(page, label, glyph) {
  const iconMarkup = dockIcon(glyph);
  return '<button class="nav-item ' + (state.page === page ? "active" : "") + '" data-action="navigate" data-page="' + page + '" aria-label="' + label + '"' + (state.page === page ? ' aria-current="page"' : '') + '>' +
    iconMarkup + '</button>';
}
function pageHeading(title, subtitle, action) {
  if(state.page!=="videos"&&state.page!=="settings"&&state.page!=="wallet"&&state.page!=="public-creator"&&String(title).toLowerCase()===shellPageTitle().toLowerCase())return action?'<div class="page-heading rg-page-actions">'+action+'</div>':"";
  return '<div class="page-heading"><div><h1>' + title + '</h1></div>' + (action || '') + '</div>';
}
function shellPageTitle(page=state.page){
 const names={videos:"R!CHGO",leaderboard:"Rewards",inbox:state.isAdmin?"Chats":"RichGo Support",profile:state.isAdmin?"Dashboard":"Profile",overview:"Dashboard",create:"Creator Studio","creator-studio":"Creator Studio",notifications:"Notifications",members:"Members",submissions:"Submissions",withdrawals:"Withdrawals",earnings:"Earnings","original-reviews":"Member uploads"};
 return names[page]||"RichGo";
}
function quickSearchMarkup(){return '<form id="quick-search-form" class="rg-search-composer inbox-reply-form" role="search"><label class="rg-search-field">'+icon("search")+'<input type="search" id="video-search" name="query" autocomplete="off" enterkeyhint="search" aria-label="Search photos and videos" placeholder="Search photos &amp; videos" value="'+esc(state.search||"")+'"></label><button type="button" class="rg-search-close" data-action="close-quick-search" aria-label="Close search">×</button></form>';}
function openQuickSearch(){
 if(state.quickSearchOpen)return;
 state.quickSearchReturn={page:state.page,feedMedia:state.feedMedia,feedFilter:state.feedFilter,search:state.search};
 closeModal();state.page="videos";state.feedMedia="all";state.feedFilter="all";state.search="";state.quickSearchOpen=true;render();
 const input=root.querySelector("#video-search");if(input){input.focus({preventScroll:true});syncChatViewport();}
}
function closeQuickSearch(){
 if(!state.quickSearchOpen)return;
 const prior=state.quickSearchReturn||{page:"videos",feedMedia:"all",feedFilter:"all",search:""};state.quickSearchOpen=false;state.quickSearchReturn=null;clearTimeout(quickSearchTimer);Object.assign(state,prior);render();syncChatViewport();
}
let quickSearchTimer;
function updateQuickSearch(value){
 state.search=String(value||"").trim();clearTimeout(quickSearchTimer);
 quickSearchTimer=setTimeout(()=>{if(!state.quickSearchOpen)return;const grid=root.querySelector("#video-grid");if(grid)grid.innerHTML=renderVideoGrid();refreshLiveCardDom();},110);
}
function shellMarkup() {
  if(state.page==="wallet")return '<div class="app-frame rg-wallet-frame'+(state.isAdmin?' rg-admin-frame':'')+'"><main class="rg-wallet-main">'+renderWalletPage()+'</main><div id="modal-root"></div><div class="toast-region"></div></div>';
  if(state.page==="public-creator")return '<div class="app-frame rg-public-frame'+(state.isAdmin?' rg-admin-frame':'')+'"><main class="main-container">'+renderPublicCreatorPage()+'</main><div id="modal-root"></div><div class="toast-region"></div></div>';
  const nav=navItem("videos","Home","house")+navItem("leaderboard","Discover","crown")+'<button class="nav-item nav-plus-item" data-action="open-create-menu" aria-label="Create" title="Create">'+dockIcon("plus")+'</button>'+navItem("inbox","Chat","chat")+navItem("profile",state.isAdmin?"Dashboard":"Profile","profile");
  if(state.page==="settings")return '<div class="app-frame rg-settings-frame'+(state.isAdmin?' rg-admin-frame':'')+'"><main class="main-container">'+renderSettingsPage()+'</main><nav class="bottom-nav" aria-label="Main navigation">'+nav+'</nav><div id="modal-root"></div><div class="toast-region"></div></div>';
  const brand='<a class="brand rg-current-page-brand" href="#" data-action="navigate" data-page="'+(state.isAdmin?"profile":"videos")+'" aria-label="'+esc(shellPageTitle())+'"><img class="brand-mark" src="/assets/mark.svg" width="28" height="28" alt="RichGo"><span>'+esc(shellPageTitle())+'</span></a>';
  let actions="";
  if(state.page==="profile"){
    if(!state.isAdmin)actions='<button type="button" class="rich-profile-wallet-pill" data-action="navigate" data-page="wallet" aria-label="Open wallet">'+icon("wallet")+(state.preferences.showWalletBalance?'<strong>'+(state.usdWalletReady?esc(money(myWalletBalance(),state.walletCurrency||"USD")):pendingBalanceMarkup())+'</strong>':'')+'</button>';
    actions+='<button class="header-icon-btn" data-action="open-profile-settings" aria-label="Profile settings">'+icon("settings")+'</button>';
  }else if(state.page!=="inbox"){
    if(state.page==="leaderboard"&&state.isAdmin&&state.partnersReady)actions+='<button class="header-icon-btn" data-action="edit-partner-creator" aria-label="Add network creator" title="Add network creator">'+dockIcon("plus")+'</button>';
    if(state.preferences.showWalletBalance)actions+='<button type="button" class="header-total-earned" data-action="navigate" data-page="wallet" aria-label="Open wallet"><strong>'+(state.usdWalletReady?money(sum(state.earnings,item=>["available","paid"].includes(item.status)&&(item.currency||"USD")===(state.walletCurrency||"USD")),state.walletCurrency||"USD"):pendingBalanceMarkup())+'</strong></button>';
    if(state.page!=="videos")actions+='<button class="header-icon-btn header-wallet-btn" data-action="navigate" data-page="wallet" aria-label="Wallet" title="Wallet">'+icon("wallet")+'</button>';
    if(state.page!=="leaderboard")actions+='<button class="header-icon-btn header-search-btn" data-action="focus-search" aria-label="Search videos" title="Search">'+icon("search")+'</button><button class="header-icon-btn header-notification-btn" data-action="navigate" data-page="notifications" aria-label="Notifications" title="Notifications">'+icon("bell")+'</button>';
  }
  const frame=state.page==="inbox"?"inbox-app-frame":state.page==="videos"?"rich-home-frame":state.page==="profile"?"rich-profile-frame":state.page==="leaderboard"?"rich-rewards-frame":"";
  return '<div class="app-frame '+(state.isAdmin?'rg-admin-frame ':'')+frame+(state.quickSearchOpen?' rg-quick-search-open':'')+'"><header class="topbar"><div class="topbar-inner">'+brand+(actions?'<div class="topbar-actions">'+actions+'</div>':'')+'</div></header><main class="main-container"><div id="page-content">'+renderPageContent()+'</div></main><nav class="bottom-nav" aria-label="Main navigation">'+nav+'</nav>'+(state.quickSearchOpen?quickSearchMarkup():'')+'<div id="modal-root"></div><div class="toast-region"></div></div>';
}

function statCard(label, value, detail, glyph) {
  return '<article class="stat-card"><div class="stat-top"><span>' + label + '</span><span class="stat-icon">' + icon(glyph || "grid") + '</span></div>' +
    '<strong>' + value + '</strong><small>' + detail + '</small></article>';
}
function emptyState(title, description, action, glyph="video") {
 return '<div class="empty-state rg-empty-state"><span class="empty-symbol rg-empty-icon">'+icon(glyph)+'</span><h3>'+esc(title)+'</h3><p>'+esc(description)+'</p>'+(action||"")+'</div>';
}
function paidTaskCTA(label="Explore paid tasks"){return '<button type="button" class="btn btn-primary rg-empty-cta" data-action="explore-paid-tasks">'+esc(label)+'</button>';}
function rewardOpportunity(media){
 const items=(state.videos||[]).filter(v=>v.status==="published"&&v.created_by!==state.user?.id&&hasPositiveReward(v)&&(!media||(v.media_type||"video")===media)&&!getVideoSubmission(v.id));
 const preferred=items.filter(v=>(v.currency||"USD")===(state.walletCurrency||"USD"));
 const top=(preferred.length?preferred:items).slice().sort((a,b)=>Number(b.reward_amount)-Number(a.reward_amount))[0];
 if(top)return "Try a "+money(top.reward_amount,top.currency||"USD")+" "+(top.media_type==="image"?"photo":"video")+" task today. Earn after admin approval and claim your reward.";
 const earned=(state.leaderboard||[]).filter(m=>!m.isDemo&&Number(m.total_earned)>0).sort((a,b)=>Number(b.total_earned)-Number(a.total_earned))[0];
 if(earned)return "A RichGo creator has earned "+money(earned.total_earned,"USD")+" in approved rewards. Explore available tasks to start your journey.";
 return "Choose a paid photo or video task when available, recreate it and claim your reward after approval.";
}
function profileMediaThumb(kind,image,video,fallback=""){
 const glyph=kind==="image"?"image":"video";
 if(kind==="image"&&image)return '<img class="rg-profile-thumb" src="'+esc(image)+'" alt="" loading="lazy" decoding="async" data-fallback-image="'+esc(fallback)+'" data-kind="'+glyph+'">';
 if(kind!=="image"&&video)return '<video class="video-frame-thumbnail rg-profile-thumb" src="'+esc(video)+'" muted playsinline preload="metadata" aria-hidden="true" data-fallback-image="'+esc(fallback||image)+'" data-kind="'+glyph+'"></video>';
 if(image)return '<img class="rg-profile-thumb" src="'+esc(image)+'" alt="" loading="lazy" decoding="async" data-kind="'+glyph+'">';
 return groupStatus("media")==="loading"||groupStatus("submissionMedia")==="loading"?'<span class="rg-sk-media rg-inline-media" role="status" aria-label="Loading media"></span>':'<span class="rg-profile-thumb-icon">'+icon(glyph)+'</span>';
}
function referenceProfileThumb(v){
 const kind=v.media_type||"video",source=state.videoUrls[v.id],thumb=state.thumbnailUrls[v.id];
 if(kind==="image")return profileMediaThumb(kind,source||thumb,"",source&&thumb&&source!==thumb?thumb:"");
 if(thumb)return '<img class="rg-profile-thumb" src="'+esc(thumb)+'" alt="" loading="lazy" decoding="async" data-fallback-video="'+esc(source||"")+'" data-kind="video">';
 return profileMediaThumb(kind,"",source||"");
}
document.addEventListener("error",function(event){
 const el=event.target;if(!el?.classList?.contains("rg-profile-thumb")||!el.parentNode)return;
 const image=el.dataset.fallbackImage,video=el.dataset.fallbackVideo,kind=el.dataset.kind||"video";
 if(image){const img=document.createElement("img");img.className="rg-profile-thumb";img.alt="";img.loading="lazy";img.dataset.kind=kind;img.src=image;el.replaceWith(img);}
 else if(video){const v=document.createElement("video");v.className="video-frame-thumbnail rg-profile-thumb";v.muted=true;v.playsInline=true;v.preload="metadata";v.setAttribute("aria-hidden","true");v.dataset.kind=kind;v.src=video;el.replaceWith(v);}
 else {const span=document.createElement("span");span.className="rg-profile-thumb-icon";span.innerHTML=icon(kind);el.replaceWith(span);}
},true);
function statusBadge(status) {
  const safe = String(status || "pending").toLowerCase();
  return '<span class="status-badge status-' + esc(safe) + '">' + esc(safe==="pending_review"?"Pending review":safe.replace(/_/g, " ")) + '</span>';
}
function getVideoSubmission(videoId) {
  return state.submissions.find(function (item) { return item.video_id === videoId && item.user_id === state.user.id; });
}
function videoCard(video) {
  const submitted = !state.isAdmin && getVideoSubmission(video.id);
  const isImage = video.media_type === "image";
  const imageUrl = state.thumbnailUrls[video.id];
  const status = state.isAdmin ? statusBadge(video.status) : (submitted ? statusBadge(submitted.status) : '<span class="status-badge status-open">Open task</span>');
  const cover = isImage
    ? (state.videoUrls[video.id] ? '<img src="' + esc(state.videoUrls[video.id]) + '" alt="' + esc(video.title) + '" loading="lazy">' : (imageUrl ? '<img src="' + esc(imageUrl) + '" alt="' + esc(video.title) + '" loading="lazy">' : '<div class="video-placeholder image-placeholder"><span>IMAGE PREVIEW</span></div>'))
    : (imageUrl ? '<img src="' + esc(imageUrl) + '" alt="' + esc(video.title) + '" loading="lazy">' : (state.videoUrls[video.id] ? '<video class="video-frame-thumbnail" src="' + esc(state.videoUrls[video.id]) + '" muted playsinline preload="metadata" aria-label="' + esc(video.title) + '"></video>' : '<div class="video-placeholder video-frame-fallback"></div>'));
  const actionLabel = state.isAdmin ? (video.storage_path?"Download":"Preview") : (submitted ? "View status" : (isImage ? "View photo" : "Watch video"));
  const actionType=state.isAdmin&&video.storage_path?"admin-download-media":"open-video";
  return '<article class="video-card ' + (isImage ? 'photo-card' : 'video-task-card') + '"><button class="video-cover ' + (isImage ? 'image-cover' : '') + '" data-action="open-video" data-id="' + esc(video.id) + '" aria-label="' + (isImage ? 'View photo ' : 'Watch video ') + esc(video.title) + '">' + cover + '<span class="card-media-kind">' + (isImage ? 'PHOTO' : 'VIDEO') + '</span></button>' +
    '<div class="video-card-body"><div class="card-meta">' + status + '<span class="reward-label"><span class="reward-caption">REWARD</span> ' + money(video.reward_amount, video.currency || "USD") + '</span></div>' +
      '<h3>' + esc(video.title) + '</h3><p>' + esc(video.description || (isImage ? "View this image task and follow the instructions." : "Watch the reference and follow the task instructions.")) + '</p>' +
      '<div class="video-card-footer"><span>' + esc(dateText(video.created_at)) + '</span><button class="btn btn-soft btn-small" data-action="'+actionType+'" data-id="' + esc(video.id) + '">' + actionLabel + '</button></div>' +
      (state.isAdmin ? '<div class="admin-card-actions"><button class="text-button rg-admin-compact-action" data-action="toggle-video-status" data-id="' + esc(video.id) + '" data-status="' + esc(video.status) + '" aria-label="' + (video.status === "published" ? "Archive" : "Publish") + '" title="' + (video.status === "published" ? "Archive" : "Publish") + '">' + adminActionGlyph(video.status === "published" ? "Archive" : "Publish") + '</button></div>' : '') +
    '</div></article>';
}
function homeCreatorIdentity(video){const member=(state.leaderboard||[]).find(m=>m.creator_id===video.created_by&&!m.isDemo),p=(state.profiles||[]).find(p=>p.id===video.created_by),own=state.user?.id===video.created_by;const name=member?.display_name||p?.full_name||(own?state.profile?.full_name:"")||"RichGo creator";const photo=(own?state.profileAvatarUrl:"")||state.memberAvatars?.[video.created_by]||member?.avatar_url||p?.avatar_url;const avatar='<span class="rg-feed-avatar">'+(photo?'<img src="'+esc(photo)+'" alt="" loading="lazy">':'<span>'+esc(name.trim().charAt(0).toUpperCase()||"R")+'</span>')+'</span><span class="rg-feed-creator-name">'+esc(name)+'</span>';return member?'<button class="rg-feed-creator" data-action="open-creator-profile" data-creator-id="'+esc(member.creator_id)+'" aria-label="View '+esc(name)+' profile">'+avatar+'</button>':'<span class="rg-feed-creator">'+avatar+'</span>';}
function photoShape(video){const ratio=Number(state.photoShapes?.[video.id]||1);return{ratio,wide:ratio>1.3};}
let photoReflowQueued=false;document.addEventListener("load",event=>{const img=event.target,id=img?.dataset?.rgPhotoId;if(!id||!img.naturalWidth||!img.naturalHeight||state.photoShapes[id])return;const ratio=img.naturalWidth/img.naturalHeight;state.photoShapes[id]=ratio;if(ratio<=1.3)return;if(!photoReflowQueued&&state.page==="videos"){photoReflowQueued=true;requestAnimationFrame(()=>{photoReflowQueued=false;const grid=root.querySelector("#video-grid");if(!grid||state.page!=="videos")return;const y=scrollY;grid.innerHTML=renderVideoGrid();scrollTo(0,y);});}},true);
function compactStat(value){return new Intl.NumberFormat("en-US",{notation:"compact",maximumFractionDigits:1}).format(Math.max(0,Number(value)||0));}
function compactDollars(value){return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:2,minimumFractionDigits:0}).format(Math.max(0,Number(value)||0));}
function homeTaskStats(video){
 const m=state.taskMetrics?.[video.id];let real="";
 if(m&&Number(m.recreation_count)>0)real='<span title="Verified recreations">'+icon("users")+' '+compactStat(m.recreation_count)+'</span><span title="Claimed earnings">'+compactDollars(m.total_earned_usd||0)+' earned</span>';
 else if(m&&hasPositiveReward(video))real='<span>Be the first to recreate</span>';
 const reported=[];
 if(state.isAdmin){if(video.reported_download_count!=null)reported.push(compactStat(video.reported_download_count)+" downloads");if(video.reported_earner_count!=null)reported.push(compactStat(video.reported_earner_count)+" earners");if(video.reported_total_earned_usd!=null)reported.push(compactDollars(video.reported_total_earned_usd)+" earned");}
 return (real?'<div class="rg-home-task-stats">'+real+'</div>':"")+(reported.length?'<span class="rg-home-task-reported">Reported · '+esc(reported.join(" · "))+'</span>':"");
}
function homeFeedCard(video) {
  const submitted = !state.isAdmin && getVideoSubmission(video.id);
  const isImage = video.media_type === "image";const shape=isImage?photoShape(video):{wide:false,ratio:1};
  const imageUrl = state.thumbnailUrls[video.id];
  const videoUrl = state.videoUrls[video.id];
  const cover = (!videoUrl&&!imageUrl&&groupStatus("media")==="loading")?'<div class="rg-sk-media rg-inline-media" role="status" aria-label="Loading media"></div>':isImage
    ? ((videoUrl || imageUrl) ? '<img src="' + esc(videoUrl || imageUrl) + '" data-rg-photo-id="'+esc(video.id)+'" alt="" loading="lazy" decoding="async">' : '<div class="rich-home-placeholder">' + icon("image") + '</div>')
    : (imageUrl ? '<img src="' + esc(imageUrl) + '" alt="" loading="lazy" decoding="async">' : (videoUrl ? '<video class="video-frame-thumbnail" src="' + esc(videoUrl) + '" muted playsinline preload="metadata" aria-hidden="true"></video>' : '<div class="rich-home-placeholder">' + icon("video") + '</div>'));
  const reward = hasPositiveReward(video);
  const title = esc(video.title || (isImage ? "Photo task" : "Video task"));
  const published = esc(dateText(video.created_at));
  const own=video.created_by===state.user?.id;const isOpen = reward && video.status === "published" && !submitted && !state.isAdmin && !own && groupStatus("submissions")==="ready";
  const action = state.isAdmin ? (video.storage_path?"Download":"Preview") : (submitted ? "View status" : (groupStatus("submissions")==="ready"&&!own?"Recreate":"View"));
  const actionType = state.isAdmin&&video.storage_path?"admin-download-media":isOpen?"recreate-swipe-earn":"open-video";
  const price = reward ? esc(money(video.reward_amount, video.currency || "USD")) : "Free";
  const status = state.isAdmin ? statusBadge(video.status) : (submitted ? statusBadge(submitted.status) : "");
  const controls = (state.isAdmin||(!reward && !submitted)) ? "" : '<button class="rich-home-action" data-action="' + actionType + '" data-id="' + esc(video.id) + '" aria-label="' + action + ' ' + title + '">' + esc(action) + '</button>';
  const admin = state.isAdmin ? '<button type="button" class="rg-home-manage" data-action="admin-manage-post" data-id="'+esc(video.id)+'" aria-label="Manage '+title+'" title="Manage post"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18" cy="12" r="1.8"/></svg></button>' : '';
  return '<article class="home-video-card rich-home-card ' + (isImage ? 'home-photo-card'+(shape.wide?' rg-wide-photo':'') : 'home-video-task-card') + '"' + (shape.wide?' style="--rg-photo-aspect:'+Math.max(.68,Math.min(2.8,shape.ratio)).toFixed(4)+'"':'') + '>' +
    '<div class="rg-home-media-wrap"><button class="home-video-cover ' + (isImage ? 'home-image-cover' : '') + '" data-action="open-video" data-id="' + esc(video.id) + '" aria-label="' + (isImage ? 'View photo ' : 'Watch video ') + title + '">' + cover +
    (isImage ? '' : '<span class="home-video-play">' + icon("play") + '</span>') +
    '</button>'+(!state.isAdmin?bookmarkButton(video,"rich-home-save rg-save-overlay"):admin)+'</div>' +
    '<div class="home-video-info rich-home-info">' +
    '<button class="rich-home-title" data-action="open-video" data-id="' + esc(video.id) + '">' + title + '</button>' +
    '<div class="rich-home-meta-row"><div class="rich-home-meta">'+homeCreatorIdentity(video)+(video.app_exclusive?'<span class="rg-feed-app-tag">App only</span>':'')+status+'</div></div>'+homeTaskStats(video)+
    '<div class="rich-home-controls rg-home-action-row"><strong class="rich-home-reward' + (reward ? '' : ' is-no-reward') + '">' + price + '</strong>' + controls + '</div></div></article>';
}
function renderForYouFeed(items) {
  const videos = items.filter(function(item){ return (item.media_type || "video") !== "image"; });
  const images = items.filter(function(item){ return item.media_type === "image"; });
  const sections = [];
  let videoIndex = 0, imageIndex = 0;
  while (videoIndex < videos.length || imageIndex < images.length) {
    if (videoIndex < videos.length) {
      const videoBatch = videos.slice(videoIndex, videoIndex + 2);
      sections.push('<section class="for-you-video-section" aria-label="Videos">' + videoBatch.map(homeFeedCard).join("") + '</section>');
      videoIndex += videoBatch.length;
    }
    if (imageIndex < images.length) {
      const first=images[imageIndex],next=images[imageIndex+1];const single=photoShape(first).wide||!next||photoShape(next).wide;const imageBatch=images.slice(imageIndex,imageIndex+(single?1:2));sections.push('<section class="for-you-image-section'+(single?' rg-one-image-row':'')+'" aria-label="Images">' + imageBatch.map(homeFeedCard).join("") + '</section>');
      imageIndex += imageBatch.length;
    }
  }
  return '<div class="for-you-feed">' + sections.join("") + '</div>';
}
function renderFeedLoading(){return pageSkeleton("videos");}
const pageLoadNames={videos:"Feed",wallet:"Wallet",leaderboard:"Rewards",profile:"Profile",inbox:"Messages",notifications:"Notifications",overview:"Dashboard",members:"Members",submissions:"Submissions",withdrawals:"Withdrawals",earnings:"Earnings","original-reviews":"Member uploads",create:"Creator Studio","creator-studio":"Creator Studio","public-creator":"Creator profile",detail:"Post",account:"Account"};
function skLine(size="long"){return '<span class="rg-sk-line rg-sk-'+size+'"></span>';}
function skRow(){return '<div class="rg-sk-row"><span class="rg-sk-avatar"></span><div>'+skLine()+skLine("short")+'</div><span class="rg-sk-pill"></span></div>';}
function skMedia(){return '<article class="rg-sk-card"><div class="rg-sk-media"></div><div class="rg-sk-card-copy">'+skLine()+skLine("medium")+'<div class="rg-sk-foot">'+skLine("short")+'<span class="rg-sk-pill"></span></div></div></article>';}
function pageSkeleton(page){
 const label=pageLoadNames[page]||"Page";
 return '<section class="rg-page-skeleton rg-skeleton-'+esc(page)+' rg-center-loading" role="status" aria-label="Loading '+esc(label)+'"><span class="rg-loading-spinner" aria-hidden="true"></span></section>';
}
function pageLoadError(page){const label=pageLoadNames[page]||"Page";return '<section class="rg-load-error" role="alert"><span class="rg-load-error-symbol" aria-hidden="true">!</span><h2>Could not load '+esc(label.toLowerCase())+'</h2><p>Check your connection and try again.</p><button type="button" class="btn btn-primary" data-action="'+(page==="account"?"retry-account":"refresh")+'">Try again</button></section>';}
function pageDependencies(page){
 if(page==="profile"&&state.isAdmin)page="overview";
 const deps={wallet:["wallet"],leaderboard:["ranking","social"],"public-creator":["ranking","social"],inbox:["inbox"],notifications:state.isAdmin?["notifications","members"]:["notifications"],profile:["feed","submissions","wallet","profile","social","ranking"],overview:state.isAdmin?["feed","members","submissions","wallet","bonus"]:["feed","submissions","wallet"],members:["members","wallet","ranking","targets"],"original-reviews":["feed","members","media"],submissions:["submissions","feed","wallet"],withdrawals:["wallet","members"],earnings:["wallet","members"],create:["feed","submissions"],"creator-studio":["feed","submissions"],detail:["feed","media","submissions"]};
 return deps[page]||[];
}
function groupStatus(key){return state.pageLoads[key]||"idle";}
function pageDataStatus(page){if(page==="profile"&&!state.isAdmin)return "ready";const keys=pageDependencies(page);if(keys.some(k=>groupStatus(k)==="error"))return "error";return keys.some(k=>["idle","loading"].includes(groupStatus(k)))?"loading":"ready";}
function pageLoadGate(page){const status=pageDataStatus(page);return status==="loading"?pageSkeleton(page==="profile"&&state.isAdmin?"overview":page):status==="error"?pageLoadError(page):"";}
function pendingBalanceMarkup(){return groupStatus("wallet")==="error"?'<span class="rg-balance-unavailable" aria-label="Balance unavailable">—</span>':'<span class="rg-sk-line rg-balance-skeleton" role="status" aria-label="Loading balance"></span>';}
function renderVideoGrid() {
 if(["idle","loading"].includes(state.feedStatus))return renderFeedLoading();
 if(state.feedFilter==="submitted"&&groupStatus("submissions")!=="ready")return groupStatus("submissions")==="error"?pageLoadError("submissions"):renderFeedLoading();
 if(state.feedStatus==="error")return pageLoadError("videos");
 const query = state.search.trim().toLowerCase();
  let items = state.videos.filter(function (video) {
    return (video.status === "published" && !video.content_deleted_at && !deletedPostIds.has(video.id) && !archivedPostIds.has(video.id)) && (state.feedMedia === "all" || (video.media_type || "video") === state.feedMedia) && (!query || (video.title + " " + (video.description || "")).toLowerCase().includes(query));
  });
  if (state.feedFilter === "new") items = items.slice().sort(function(a,b){return new Date(b.created_at)-new Date(a.created_at);});
  if (state.feedFilter === "reward") items = items.filter(hasPositiveReward).sort(function(a,b){return Number(b.reward_amount)-Number(a.reward_amount);});
  if (state.feedFilter === "submitted") items = items.filter(function(video){return hasPositiveReward(video) && video.created_by!==state.user?.id && !getVideoSubmission(video.id);});
  if (!items.length) return emptyState(query?"Try another search":state.isAdmin?"Publish your next post":"Find your next creative opportunity",query?"Try another search term or clear your filters.":state.isAdmin?"Upload a video or photo and set its reward.":rewardOpportunity(state.feedMedia==="all"?null:state.feedMedia),query?'<button class="btn btn-soft" data-action="clear-home-search">Clear search</button>':state.isAdmin?'<button class="btn btn-primary" data-action="open-create-menu">Upload media</button>':paidTaskCTA("Explore rewards"),state.feedMedia==="image"?"image":"video");
  if (state.feedMedia === "all" && state.feedFilter === "all") return renderForYouFeed(items);
  return '<div class="rich-filtered-feed ' + (state.feedMedia === 'image' ? 'rich-filtered-photos' : '') + '">' + items.map(homeFeedCard).join("") + '</div>';
}
function adminStat(label,value,detail,glyph,page,filter=""){return '<button type="button" class="stat-card rg-click-stat" data-action="admin-dashboard-link" data-page="'+page+'" data-filter="'+filter+'"><div class="stat-top"><span>'+esc(label)+'</span><span class="stat-icon">'+icon(glyph)+'</span></div><strong>'+esc(value)+'</strong><small>'+esc(detail)+'</small></button>';}
function adminActionGlyph(name){const paths={Share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4M8.7 13.5l6.6 4"/>',Publish:'<path d="M12 21V9m-5 5 5-5 5 5M4 8V3h16v5"/>',Download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',Edit:'<path d="m15 5 4 4M4 20l4-1 12-12-4-4L4 15z"/>',Archive:'<path d="M4 4h16v4H4zM6 8v12h12V8M9 12h6"/>',Delete:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>'};return '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';}
function renderAdminPublished(){const all=state.videos.filter(v=>v.status==="published"&&!v.content_deleted_at&&!deletedPostIds.has(v.id)&&!archivedPostIds.has(v.id)),kind=state.adminPublishedTab||"all",photos=all.filter(v=>v.media_type==="image"),videos=all.filter(v=>(v.media_type||"video")==="video"),items=(kind==="image"?photos:kind==="video"?videos:all).slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));return '<section id="rg-admin-published" class="section-block rg-admin-published"><div class="section-heading"><h2>Published posts</h2><button class="text-button" data-action="open-create-menu">Publish new</button></div><div class="rg-filter-line"><span>'+({all:"All media",video:"Videos",image:"Photos"}[kind]||"All media")+' · '+items.length+'</span>'+filterTrigger("open-published-filters",kind==="all"?0:1,"Published media filter")+'</div>'+(items.length?'<div class="rg-admin-published-list">'+items.map(v=>'<article class="rg-admin-post-row rg-admin-media-card"><button class="rg-admin-post-thumb rg-admin-media-thumb" data-action="open-video" data-id="'+esc(v.id)+'" aria-label="Preview '+esc(v.title)+'">'+referenceProfileThumb(v)+'<span class="rg-admin-media-badge">'+icon(v.media_type==="image"?"image":"play")+'</span></button><div class="rg-admin-post-info rg-admin-media-copy"><strong>'+esc(v.title)+'</strong><span>'+(hasPositiveReward(v)?money(v.reward_amount,v.currency||"USD"):"Free")+'</span><div class="rg-admin-post-actions rg-admin-media-actions">'+(v.storage_path?'<button type="button" data-action="admin-download-media" data-id="'+esc(v.id)+'" class="rg-admin-download" aria-label="Download" title="Download">'+adminActionGlyph("Download")+'</button>':'')+'<button type="button" data-action="edit-reference" data-id="'+esc(v.id)+'"  aria-label="Edit" title="Edit">'+adminActionGlyph("Edit")+'</button><button type="button" data-action="toggle-video-status" data-id="'+esc(v.id)+'" data-status="published" aria-label="Archive" title="Archive">'+adminActionGlyph("Archive")+'</button><button type="button" data-action="admin-delete-post" data-id="'+esc(v.id)+'"  aria-label="Delete" title="Delete">'+adminActionGlyph("Delete")+'</button></div></div></article>').join("")+'</div>':emptyState("Publish your next post","Upload an original photo or video.",'<button data-action="open-create-menu" class="btn btn-primary">Publish media</button>'))+'</section>';}
function openAdminManagePost(id){
 if(!state.isAdmin)return;
 const v=state.videos.find(x=>x.id===id);if(!v)return;
 const item=(label,action,glyph,extra="")=>'<button type="button" class="rg-admin-manage-option" data-action="'+action+'" data-id="'+esc(id)+'" '+extra+'>'+adminActionGlyph(glyph)+'<span>'+label+'</span></button>';
 const published=v.status==="published";
 modal('<h2>Manage post</h2><p class="panel-intro">'+esc(v.title||"Post")+'</p><div class="rg-admin-manage-menu">'+(v.storage_path?item("Download","admin-download-media","Download"):"")+item("Edit","edit-reference","Edit")+(v.status==="pending_review"||v.status==="rejected"?"":item(published?"Archive":"Publish","toggle-video-status",published?"Archive":"Publish",'data-status="'+esc(v.status)+'"'))+item("Delete","admin-delete-post","Delete")+'</div>',false,true);
}
function renderAdminArchived(){
 if(!state.isAdmin)return "";
 const rows=state.videos.filter(v=>v.status==="archived"&&!v.content_deleted_at&&!deletedPostIds.has(v.id)).slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
 return '<section class="section-block rg-admin-published" id="rg-admin-archived"><div class="section-heading"><h2>Archive</h2><span>'+rows.length+' posts</span></div>'+(rows.length?'<div class="rg-admin-published-list">'+rows.map(v=>'<article class="rg-admin-post-row rg-admin-media-card"><button class="rg-admin-post-thumb rg-admin-media-thumb" data-action="open-video" data-id="'+esc(v.id)+'" aria-label="Preview '+esc(v.title)+'">'+referenceProfileThumb(v)+'</button><div class="rg-admin-post-info rg-admin-media-copy"><strong>'+esc(v.title)+'</strong><span>Archived · not in feed</span><div class="rg-admin-post-actions rg-admin-media-actions"><button data-action="toggle-video-status" data-id="'+esc(v.id)+'" data-status="archived" aria-label="Restore to feed" title="Restore to feed">'+adminActionGlyph("Publish")+'</button><button data-action="edit-reference" data-id="'+esc(v.id)+'" aria-label="Edit" title="Edit">'+adminActionGlyph("Edit")+'</button><button data-action="admin-delete-post" data-id="'+esc(v.id)+'" aria-label="Delete" title="Delete">'+adminActionGlyph("Delete")+'</button></div></div></article>').join("")+'</div>':'<div class="rg-profile-section-state"><small>No archived posts yet.</small></div>')+'</section>';
}
function renderAdminProfileLibrary(){
 const options=[["uploads","Uploads",state.videos.filter(v=>v.status==="pending_review").length],["recreations","Recreations",state.submissions.filter(v=>v.status==="pending").length],["published","Published",null],["archive","Archive",null],["withdrawals","Withdrawals",state.withdrawals.filter(v=>v.status==="pending").length]];
 const tab=options.some(o=>o[0]===state.adminLibraryTab)?state.adminLibraryTab:"uploads";
 const chosen=tab==="archive"?renderAdminArchived():tab==="uploads"?renderOriginalReviewsPage():tab==="recreations"?'<section class="section-block"><div class="section-heading"><h2>Recreation review</h2><button class="text-button" data-action="navigate" data-page="submissions">Review all</button></div>'+renderAdminSubmissions(state.submissions,{filters:true,limit:12})+'</section>':tab==="withdrawals"?renderAdminWithdrawals():renderAdminPublished();
 return '<section class="rg-admin-profile-library"><div class="section-heading"><h2>Library &amp; reviews</h2></div><nav class="rg-admin-library-tabs" aria-label="Profile library">'+options.map(([id,label,count])=>'<button type="button" data-action="admin-library-tab" data-tab="'+id+'" class="'+(tab===id?'active':'')+'" aria-pressed="'+(tab===id)+'">'+label+(count===null?'':' <span class="rg-library-count">'+count+'</span>')+'</button>').join("")+'</nav>'+chosen+'</section>';
}
async function cleanupDeletedMedia(bucket,path,table,column){
 if(!path)return "none";
 const count=await supabase.from(table).select("id",{count:"exact",head:true}).eq(column,path);
 if(count.error||typeof count.count!=="number")throw count.error||new Error("Asset usage could not be checked.");
 if(count.count>0)return "shared";
 const store=supabase.storage.from(bucket);
 const remove=await store.remove([path]);if(remove.error)throw remove.error;
 const slash=path.lastIndexOf("/"),folder=slash<0?"":path.slice(0,slash),name=path.slice(slash+1);
 const checked=await store.list(folder,{search:name,limit:100});
 if(checked.error||!Array.isArray(checked.data)||checked.data.some(x=>x.name===name))throw checked.error||new Error("Storage removal was not confirmed.");
 return "removed";
}
async function finishDeletedMedia(assets){
 let failed=false,shared=false;
 for(const [bucket,path,table,column] of assets){if(!path)continue;
  try{const result=await cleanupDeletedMedia(bucket,path,table,column);if(result==="shared")shared=true;}
  catch(e){try{const result=await cleanupDeletedMedia(bucket,path,table,column);if(result==="shared")shared=true;}catch{failed=true;}}
 }
 return {failed,shared};
}
async function adminDeletePost(button){
 if(!state.isAdmin)return;const v=state.videos.find(v=>v.id===button.dataset.id);if(!v||v.content_deleted_at)return;
 const uid=state.user?.id;button.disabled=true;
 try{
  const check=await supabase.from("submissions").select("id",{count:"exact",head:true}).eq("video_id",v.id);
  if(!state.isAdmin||state.user?.id!==uid)return;
  if(check.error||typeof check.count!=="number")throw check.error||new Error("Could not verify recreation history. Try again.");
  const linked=!!v.source_submission_id||check.count>0;
  // Preserve the private referenced row only where an existing submission depends on it.
  // Remove every content pointer before deleting the corresponding object.
  const tombstone={status:"archived",content_deleted_at:new Date().toISOString(),storage_path:null,thumbnail_path:null,external_video_url:null};
  const r=linked?await supabase.from("reference_videos").update(tombstone).eq("id",v.id).select("id,content_deleted_at").single():await supabase.from("reference_videos").delete().eq("id",v.id).select("id").single();
  if(r.error||!r.data||(linked&&!r.data.content_deleted_at))throw r.error||new Error("Deletion not confirmed.");
  if(state.user?.id!==uid||!state.isAdmin)return;
  deletedPostIds.add(v.id);archivedPostIds.delete(v.id);state.videos=state.videos.filter(x=>x.id!==v.id);closeModal();render();
  const clean=await finishDeletedMedia([["reference-videos",v.storage_path,"reference_videos","storage_path"],["thumbnails",v.thumbnail_path,"reference_videos","thumbnail_path"]]);
  if(state.user?.id!==uid||!state.isAdmin)return;
  toast(clean.failed?"Post removed; storage cleanup could not be confirmed.":clean.shared?"Post removed; a shared asset is still used elsewhere.":"Post and stored media deleted.",clean.failed?"error":"success");await loadData();
 }catch(e){toast(e.message||"Delete failed. Try again.","error");}finally{button.disabled=false;}
}

async function adminDeleteRecreation(button){
 if(!state.isAdmin)return;
 const item=state.submissions.find(x=>x.id===button.dataset.id);if(!item)return;
 if(!["pending","rejected","revision_requested"].includes(item.status)){toast("Approved recreations are retained for reward history.","info");return;}
 const uid=state.user?.id;button.disabled=true;
 try{
  const r=await supabase.from("submissions").delete().eq("id",item.id).select("id").single();
  if(r.error||!r.data)throw r.error||new Error("Could not delete this recreation. It may be linked to a reward.");
  if(!state.isAdmin||state.user?.id!==uid)return;
  state.submissions=state.submissions.filter(x=>x.id!==item.id);closeModal();render();
  const clean=await finishDeletedMedia([["submissions",item.submitted_path,"submissions","submitted_path"]]);
  if(state.user?.id!==uid||!state.isAdmin)return;
  toast(clean.failed?"Recreation removed; storage cleanup could not be confirmed.":clean.shared?"Recreation removed; shared asset retained.":"Recreation and stored media deleted.",clean.failed?"error":"success");await loadData();
 }catch(e){toast(e.message||"Recreation could not be deleted.","error");}finally{button.disabled=false;}
}
function originalReviewRows(){
 return state.videos.filter(v=>!v.content_deleted_at&&!deletedPostIds.has(v.id)&&v.source_submission_id==null&&(v.status==="pending_review"||v.original_reviewed_at));
}
function renderOriginalReviewsPage(){
 const filter=state.originalReviewFilter||"pending_review",all=originalReviewRows(),counts={pending_review:all.filter(v=>v.status==="pending_review").length,published:all.filter(v=>["published","archived"].includes(v.status)&&v.original_reviewed_at).length,rejected:all.filter(v=>v.status==="rejected").length};
 const rows=all.filter(v=>filter==="published"?["published","archived"].includes(v.status)&&v.original_reviewed_at:v.status===filter).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
 const tabs=[["pending_review","Pending"],["published","Approved"],["rejected","Rejected"]].map(([key,label])=>'<button type="button" data-action="original-review-filter" data-filter="'+key+'" class="'+(filter===key?"active":"")+'" aria-pressed="'+(filter===key)+'">'+label+' <span>'+counts[key]+'</span></button>').join("");
 const list=rows.map(v=>{const creator=state.profiles.find(p=>p.id===v.created_by),pending=v.status==="pending_review";return '<article class="rg-original-review-row rg-admin-media-card"><button class="rg-original-review-thumb rg-admin-media-thumb" data-action="'+(pending?"review-original":"open-video")+'" data-id="'+esc(v.id)+'" aria-label="Preview '+esc(v.title)+'">'+referenceProfileThumb(v)+'</button><div class="rg-original-review-copy rg-admin-media-copy"><strong>'+esc(v.title||"Creator upload")+'</strong><span>'+esc(creator?.full_name||"Creator")+' · '+(v.media_type==="image"?"Photo":"Video")+'</span>'+statusBadge(v.status)+(v.original_review_note?'<small>'+esc(v.original_review_note)+'</small>':'')+'</div><div class="rg-original-review-actions rg-admin-media-actions">'+(pending?'<button class="btn btn-primary btn-small rg-admin-review-cta" data-action="review-original" data-id="'+esc(v.id)+'">Review</button>':v.status==="rejected"?'':'<strong>'+money(v.reward_amount,"USD")+'</strong><button class="btn btn-soft btn-small rg-admin-compact-action" data-action="edit-reference" data-id="'+esc(v.id)+'" aria-label="Edit" title="Edit">'+adminActionGlyph("Edit")+'</button>')+'</div></article>';}).join("");
 return pageHeading("Member uploads","")+'<section class="section-block rg-original-review-page"><p class="rg-review-intro">Review creator uploads before they appear in the feed. Only administrators set the recreation reward.</p><div class="rg-filter-line"><span>'+({'pending_review':'Pending','published':'Approved','rejected':'Rejected'}[filter]||'Pending')+' · '+(counts[filter]||0)+'</span>'+filterTrigger("open-original-filters",filter==="pending_review"?0:1,"Upload status")+'</div>'+(list?'<div class="rg-original-review-list">'+list+'</div>':emptyState("No "+(filter==="pending_review"?"pending uploads":filter==="published"?"approved uploads":"rejected uploads"),"New creator uploads will appear here.","","list"))+'</section>';
}
async function openOriginalReview(id){
 if(!state.isAdmin)return;const v=state.videos.find(x=>x.id===id&&x.status==="pending_review");if(!v)return;
 const uid=state.user?.id;let url=state.videoUrls[id]||"";
 if(!url){try{url=await signedUrl("reference-videos",v.storage_path);}catch{}}
 if(!state.isAdmin||state.user?.id!==uid)return;
 if(!url){toast("Could not load the original media. Try again before reviewing.","error");return;}
 const creator=state.profiles.find(p=>p.id===v.created_by),media=playerMarkup(v,url,true);
 modal('<section class="rg-original-review-modal"><h2>Review '+(v.media_type==="image"?"photo":"video")+'</h2><p class="rg-original-byline">'+esc(creator?.full_name||"Creator")+' · '+esc(dateText(v.created_at))+'</p><div class="modal-player">'+media+'</div><h3>'+esc(v.title)+'</h3>'+(v.description?'<p>'+esc(v.description)+'</p>':'')+'<form id="original-review-form" class="form-stack" data-id="'+esc(v.id)+'"><label>Recreation reward (USD)<input name="reward_amount" type="number" min="0" max="1000" step="0.01" inputmode="decimal" value="0" required><small>0 = Free. For eligible paid tasks, a separate 20% creator commission is added when another creator claims their reward.</small></label><label>Review note (optional)<textarea name="review_note" rows="2" maxlength="2000" placeholder="Add feedback"></textarea></label><button type="submit" class="btn btn-primary btn-full" name="decision" value="published">'+(v.created_by===uid?"Publish as admin":"Approve &amp; publish")+'</button>'+(v.created_by===uid?'':'<button type="submit" class="btn btn-soft btn-full rg-original-reject" name="decision" value="rejected">Reject</button>')+'</form></section>',true,true);
}
async function reviewOriginal(form,submitter){
 if(!state.isAdmin)throw new Error("Admin access required.");
 const v=state.videos.find(x=>x.id===form.dataset.id&&x.status==="pending_review");if(!v)throw new Error("Original upload is no longer awaiting review.");
 const d=new FormData(form),decision=submitter?.value||"published",amount=decision==="published"?Number(d.get("reward_amount")):0,note=String(d.get("review_note")||"").trim();
 if(!["published","rejected"].includes(decision)||!Number.isFinite(amount)||amount<0||amount>1000||Math.abs(amount*100-Math.round(amount*100))>1e-6)throw new Error("Enter a reward between $0 and $1,000 with up to two decimals.");
 if(decision==="rejected"&&!confirm("Reject this upload? It will not appear in the feed."))return;
 if(form.dataset.busy==="1")return;form.dataset.busy="1";setBusy(form,true,"Saving…");form.querySelectorAll("button[type=submit]").forEach(x=>x.disabled=true);
 try{
  const r=await supabase.rpc("richgo_review_original",{p_video_id:v.id,p_decision:decision,p_reward:amount,p_note:note});if(r.error||!r.data)throw r.error||new Error("Review was not confirmed.");
  const saved=Array.isArray(r.data)?r.data[0]:r.data;if(saved?.status!==decision)throw new Error("Review status was not confirmed.");
  Object.assign(v,saved);closeModal();await loadData();state.page="original-reviews";render();toast(decision==="published"?"Upload approved and published.":"Upload rejected.","success");
 }finally{delete form.dataset.busy;setBusy(form,false);form.querySelectorAll("button[type=submit]").forEach(x=>x.disabled=false);}
}
function renderOverview() {
  if (state.isAdmin) {
    const pending = state.submissions.filter(function (item) { return item.status === "pending"; }).length;
    const pendingWithdrawals = state.withdrawals.filter(function (item) { return item.status === "pending"; }).length;
    const published = state.videos.filter(function (item) { return item.status === "published"; }).length;
    const members = state.profiles.length;
    const photos=state.submissions.filter(s=>adminSubmissionMedia(s)==="image").length;
    const videos=state.submissions.length-photos;
    const totalCredited=sum(state.earnings,e=>["available","paid"].includes(e.status)&&(e.currency||"USD")==="USD");
    return '<section class="rg-admin-dashboard"><div class="rg-admin-dashboard-heading"><h1>Dashboard</h1><button class="btn btn-soft btn-small" data-action="edit-home-update">Home update</button><button class="btn btn-soft btn-small" data-action="edit-account">Edit profile</button><button class="btn btn-soft btn-small" data-action="toggle-admin-view">User preview</button></div>'+
      '<section class="stats-grid">' +
        adminStat("Members",String(members),"Manage creators","users","members")+
 adminStat("Member uploads",String(state.videos.filter(v=>v.status==="pending_review").length),"Review originals","image","original-reviews")+
 adminStat("Published videos",String(state.videos.filter(v=>v.status==="published"&&(v.media_type||"video")==="video").length),"Manage videos","video","published","video")+
 adminStat("Published photos",String(state.videos.filter(v=>v.status==="published"&&v.media_type==="image").length),"Manage photos","image","published","image")+
 adminStat("Video recreations",String(videos),"Review videos","video","submissions","video")+
 adminStat("Photo recreations",String(photos),"Review photos","image","submissions","image")+
 adminStat("Total credited",money(totalCredited,"USD"),"Reward ledger","wallet","earnings")+
 adminStat("Install bonuses",String((state.bonusClaims||[]).filter(c=>c.status==="pending").length),"Verify in Chat","wallet","inbox","bonus")+
 adminStat("Pending submissions",String(pending),"Waiting for review","list","submissions","pending")+
 adminStat("Withdrawals",String(pendingWithdrawals),"Awaiting action","wallet","withdrawals")+
       '</section><section class="section-block"><div class="section-heading"><div><h2>Needs your attention</h2><p>Keep the review and payment queue moving.</p></div></div>' +
        '<div class="quick-actions rg-admin-quick-rows"><button class="quick-action" data-action="navigate" data-page="submissions"><span class="quick-icon">' + icon("list") + '</span><strong>Review submissions</strong><small>' + pending + ' pending</small></button>' +
        '<button class="quick-action" data-action="navigate" data-page="withdrawals"><span class="quick-icon">' + icon("wallet") + '</span><strong>Process withdrawals</strong><small>' + pendingWithdrawals + ' pending</small></button>' +
        '<button class="quick-action" data-action="open-create-menu"><span class="quick-icon">' + icon("plus") + '</span><strong>Publish photo or video</strong><small>Upload a photo or video</small></button></div></section>'+(state.page==="profile"?renderAdminProfileLibrary():'<section class="section-block"><div class="section-heading"><h2>Recent recreations</h2><button class="text-button" data-action="navigate" data-page="submissions">View all</button></div>'+renderAdminSubmissions(state.submissions,{filters:false,limit:8})+'</section>'+renderAdminPublished())+'</section>';
  }
  const pending = state.submissions.filter(function (item) { return item.status === "pending"; }).length;
  const completed = state.submissions.filter(function (item) { return item.status === "approved"; }).length;
  return pageHeading("Welcome, " + esc(state.profile && state.profile.full_name || "creator"), "") +
    '<section class="hero-panel"><div><span class="eyebrow">YOUR CREATOR JOURNEY</span><h2>Make it yours.<br><em>Earn for your effort.</em></h2><p>Choose a task, study the reference, upload your recreation and follow its review progress.</p><button class="btn btn-light" data-action="navigate" data-page="videos">Explore video tasks <span>→</span></button></div>' +
    '<div class="hero-art"><div class="hero-ring ring-one"></div><div class="hero-ring ring-two"></div><div class="hero-play">' + icon("play") + '</div><span class="hero-caption">CREATE<br>REPEAT<br>GROW</span></div></section>' +
    '<section class="stats-grid">' +
      statCard("Available balance", money(balance(), "USD"), "Ready to request", "wallet") +
      statCard("My submissions", String(state.submissions.length), "All submitted tasks", "video") +
      statCard("Awaiting review", String(pending), "In the review queue", "list") +
      statCard("Approved tasks", String(completed), "Successfully completed", "grid") +
    '</section><section class="section-block"><div class="section-heading"><div><h2>Latest reference tasks</h2><p>Fresh opportunities to create and earn.</p></div><button class="text-button" data-action="navigate" data-page="videos">View all tasks →</button></div>' +
      (state.videos.some(v=>v.status==="published") ? '<div class="video-grid compact-grid">' + state.videos.filter(v=>v.status==="published").slice(0, 3).map(videoCard).join("") + '</div>' : emptyState("Find your next reward", rewardOpportunity(),paidTaskCTA())) +
    '</section>';
}
function renderVideosPage() {
  if(state.feedFilter==="submitted")state.feedFilter="all";
  const tabs = [
    { label: "For you", action: "feed-filter", filter: "all", active: state.feedMedia === "all" && (state.isAdmin||state.feedFilter==="all") },
    ...(!state.isAdmin?[{label:"Latest",action:"feed-filter",filter:"new",active:state.feedMedia==="all"&&state.feedFilter==="new"},{label:"Top rewards",action:"feed-filter",filter:"reward",active:state.feedMedia==="all"&&state.feedFilter==="reward"}]:[]),
    { label: "Videos", action: "feed-media", media: "video", active: state.feedMedia === "video" },
    { label: "Images", action: "feed-media", media: "image", active: state.feedMedia === "image" }
  ];
  return '<section class="feed-section rich-home-feed"><div class="feed-toolbar"><div class="feed-categories feed-unified-tabs" role="tablist" aria-label="Explore videos and images">' +
    tabs.map(function (item) {
      return '<button class="feed-chip ' + (item.active ? 'active' : '') + '" role="tab" aria-selected="' + (item.active ? 'true' : 'false') + '" data-action="' + item.action + '" ' + (item.filter ? 'data-filter="' + item.filter + '"' : 'data-media="' + item.media + '"') + '>' + item.label + '</button>';
    }).join('') +
    '</div>'+(state.isAdmin?filterTrigger("open-feed-filters",state.feedFilter!=="all"?1:0,"Feed filters"):"")+'</div><div id="rg-home-promos">' + renderHomePromos() + '</div>' + (state.search ? '<div class="rich-search-state"><span>Search: ' + esc(state.search) + '</span><button type="button" data-action="clear-home-search">Clear</button></div>' : '') + '<div id="video-grid">' + renderVideoGrid() + '</div></section>';
}
function renderCreatePage() {
  if (state.isAdmin) return '<section class="create-landing"><div class="create-glass"><span class="create-icon">' + icon("plus") + '</span><span class="eyebrow">CREATOR STUDIO</span><h1>Publish a new task</h1><p>Upload a reference video, write clear instructions and set the USD reward.</p><button class="btn btn-primary btn-full" data-action="open-upload">Create video task</button></div></section>';
  const items = state.videos.filter(function (video) { return video.status === "published" && video.created_by!==state.user?.id && hasPositiveReward(video) && !getVideoSubmission(video.id); });
  return '<section class="create-page-head"><span class="eyebrow">CREATE STUDIO</span><h1>Ready to recreate?</h1><p>Choose a reference below, then record with your camera or upload your video.</p></section>' +
    (items.length ? '<div class="create-task-list">' + items.map(function(video){ return '<article class="create-task-row">' + videoCard(video) + '<button class="btn btn-primary btn-full" data-action="open-video" data-id="' + esc(video.id) + '">Create this video</button></article>'; }).join('') + '</div>' : emptyState("Keep creating", "Check back for paid tasks, or share your original media meanwhile.", '<button class="btn btn-soft" data-action="navigate" data-page="videos">Explore feed</button>'));
}
function recreationRewardMarkup(item){
 const video=state.videos.find(v=>v.id===item.video_id),earn=state.earnings.find(e=>e.submission_id===item.id&&e.user_id===state.user.id);
 const amount=Number(earn?.amount??item.requested_reward_amount??video?.reward_amount??0),currency=earn?.currency||video?.currency||"USD";
 if(item.status==="pending")return '<div class="rg-recreation-reward"><small>Wait for admin approval</small><strong>'+(earn||item.requested_reward_amount!=null||video?money(amount,currency):"—")+'</strong></div>';
 if(item.status==="approved"&&!state.usdWalletReady)return '<div class="rg-recreation-reward"><small>Reward status unavailable · refresh</small></div>';
 if(item.status==="approved"&&earn?.claim_required&&earn.status==="pending")return '<div class="rg-recreation-reward is-ready"><small>Approved · ready to claim</small><button type="button" data-action="claim-recreation" data-id="'+esc(item.id)+'">Claim '+money(amount,currency)+'</button></div>';
 if(item.status==="approved"&&earn&&["available","paid"].includes(earn.status))return '<div class="rg-recreation-reward"><small>Credited to wallet</small><strong>'+money(earn.amount,currency)+'</strong></div>';
 if(item.status==="approved")return '<div class="rg-recreation-reward"><small>Approved</small><strong>'+(!earn?"No reward":money(amount,currency))+'</strong></div>';
 return "";
}
async function claimRecreation(button){
 if(state.isAdminAccount||state.isAdmin||!state.user)return;
 const item=state.submissions.find(s=>s.id===button.dataset.id&&s.user_id===state.user.id);
 const earning=state.earnings.find(e=>e.submission_id===item?.id&&e.user_id===state.user.id&&e.claim_required&&e.status==="pending");
 if(!item||item.status!=="approved"||!earning)return;
 button.disabled=true;
 try{const r=await supabase.rpc("richgo_claim_recreation",{p_submission_id:item.id});if(r.error)throw r.error;const confirmed=Array.isArray(r.data)?r.data[0]:r.data;if(!confirmed||!["available","paid"].includes(confirmed.status))throw new Error("Claim not confirmed.");Object.assign(earning,confirmed);await loadData();render();toast(money(confirmed.amount,confirmed.currency)+" added to your wallet.","success");}catch(e){toast(e.message||"Claim failed.","error");button.disabled=false;}
}
function renderUserSubmissions() {
  if (!state.submissions.length) return emptyState("Your first reward starts here", rewardOpportunity(), paidTaskCTA("Find a task"),"video");
  return '<div class="submission-list">' + state.submissions.map(function (item) {
    const video = state.videos.find(function (v) { return v.id === item.video_id; });
    return '<article class="submission-card"><div class="submission-icon">' + icon("video") + '</div><div class="submission-info"><strong>' + esc(submissionDisplayTitle(item,video,state.profile?.full_name)) + '</strong><span>Submitted ' + esc(dateText(item.created_at)) + '</span>' + recreationRewardMarkup(item) +
      (item.reviewer_note ? '<p class="reviewer-note">' + esc(item.reviewer_note) + '</p>' : '') + '</div><div class="submission-status">' + statusBadge(item.status) + '<button class="text-button" data-action="view-submission" data-id="' + esc(item.id) + '">View details</button></div></article>';
  }).join("") + '</div>';
}
function adminSubmissionAmount(item) {
  const ref=state.videos.find(v=>v.id===item.video_id);
  // Approved amount is historical; a new reference price never changes it.
  const paid=state.earnings.filter(e=>e.submission_id===item.id&&["available","paid","pending"].includes(e.status));
  if(paid.length)return paid.reduce((n,e)=>n+Number(e.amount||0),0);
  if(item.status==="approved"&&item.approved_reward_amount!=null)return Number(item.approved_reward_amount)||0;
  return Number(item.requested_reward_amount??ref?.reward_amount??0)||0;
}
function adminSubmissionMedia(item) {return item.media_type==="image"||(state.videos.find(v=>v.id===item.video_id)?.media_type==="image")?"image":"video";}
function filterAdminSubmissions(items,filters={}) {
  const f=filters;const dateKey=x=>{const t=new Date(x.created_at);return Number.isFinite(t.getTime())?t.toISOString().slice(0,10):"";};
  return items.filter(x=>(!f.media||f.media==="all"||adminSubmissionMedia(x)===f.media)&&(!f.status||f.status==="all"||x.status===f.status)&&(!f.from||dateKey(x)>=f.from)&&(!f.to||dateKey(x)<=f.to)&&(f.min==null||f.min===""||adminSubmissionAmount(x)>=Number(f.min))&&(f.max==null||f.max===""||adminSubmissionAmount(x)<=Number(f.max))).sort((a,b)=>{
    const recent=new Date(b.created_at)-new Date(a.created_at);
    if(f.sort==="oldest")return -recent;
    if(f.sort==="high")return adminSubmissionAmount(b)-adminSubmissionAmount(a)||recent;
    if(f.sort==="low")return adminSubmissionAmount(a)-adminSubmissionAmount(b)||recent;
    return recent;
  });
}
function filterIcon(){return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="2" fill="currentColor" stroke="none"/></svg>';}
function filterTrigger(action,count=0,label="Filters"){return '<button type="button" class="rg-filter-trigger" data-action="'+action+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+filterIcon()+(count?'<span class="rg-filter-count">'+count+'</span>':'')+'</button>';}
function filterSheet(title,body){modal('<section class="rg-filter-sheet"><h2>'+title+'</h2>'+body+'</section>',false,true);root.querySelector("#modal-root .modal")?.classList.add("rg-filter-dialog");}
function filterChoice(name,label,values,selected){return '<fieldset class="rg-choice-group rg-filter-choice"><legend>'+label+'</legend><div class="rg-choice-grid">'+values.map(([value,title])=>'<label><input type="radio" name="'+name+'" value="'+value+'" '+(value===selected?'checked':'')+'><span>'+title+'</span></label>').join("")+'</div></fieldset>';}
function openFeedFilters(){if(!state.isAdmin)return;filterSheet("Filters",'<form id="feed-filter-form" class="form-stack">'+filterChoice("media","Media",[["all","All"],["video","Videos"],["image","Images"]],state.feedMedia||"all")+filterChoice("sort","Sort by",[["all","For you"],["new","Latest"],["reward","Top rewards"]],state.feedFilter||"all")+'<div class="rg-filter-sheet-actions"><button type="button" class="btn btn-soft" data-action="reset-feed-filters">Reset</button><button type="submit" class="btn btn-primary">Apply</button></div></form>');}
function adminFilterCount(){const f=state.adminReviewFilters||{};return Number(!!f.media&&f.media!=="all")+Number(!!f.sort&&f.sort!=="recent")+Number(!!f.status&&f.status!=="all")+Number(!!f.from)+Number(!!f.to)+Number(!!f.min)+Number(!!f.max);}
function openAdminReviewFilters(){if(state.isAdmin)filterSheet("Review filters",renderAdminFilter());}
function openOriginalFilters(){if(!state.isAdmin)return;filterSheet("Upload status",'<form id="original-filter-form" class="form-stack">'+filterChoice("status","Status",[["pending_review","Pending"],["published","Approved"],["rejected","Rejected"]],state.originalReviewFilter||"pending_review")+'<div class="rg-filter-sheet-actions"><button type="button" class="btn btn-soft" data-action="reset-original-filters">Reset</button><button type="submit" class="btn btn-primary">Apply</button></div></form>');}
function openPublishedFilters(){if(!state.isAdmin)return;filterSheet("Media filter",'<form id="published-filter-form" class="form-stack">'+filterChoice("media","Media",[["all","All media"],["video","Videos"],["image","Photos"]],state.adminPublishedTab||"all")+'<div class="rg-filter-sheet-actions"><button type="button" class="btn btn-soft" data-action="reset-published-filters">Reset</button><button type="submit" class="btn btn-primary">Apply</button></div></form>');}
function renderAdminFilter(){
  const f=state.adminReviewFilters||{};function choice(name,label,values,selected){return '<fieldset class="rg-choice-group"><legend>'+label+'</legend><div class="rg-choice-grid rg-review-choices">'+values.map(([value,text])=>'<label><input type="radio" name="'+name+'" value="'+value+'" '+(value===selected?'checked':'')+'><span>'+text+'</span></label>').join("")+'</div></fieldset>';}
  return '<form id="admin-review-filter" class="rg-admin-filter"><div class="rg-filter-grid">'+choice("media","Media",[["all","All"],["video","Videos"],["image","Photos"]],f.media||"all")+choice("sort","Sort by",[["recent","Newest"],["oldest","Oldest"],["high","High reward"],["low","Low reward"]],f.sort||"recent")+'</div>'+
    '<div class="rg-filter-advanced">'+choice("status","Status",[["all","All"],["pending","Pending"],["approved","Approved"],["rejected","Rejected"]],f.status||"all")+
    '<div class="rg-filter-grid"><label>From<input name="from" type="date" value="'+esc(f.from||"")+'"></label><label>To<input name="to" type="date" value="'+esc(f.to||"")+'"></label><label>Min reward ($)<input name="min" type="number" min="0" step="0.01" value="'+esc(f.min||"")+'"></label><label>Max reward ($)<input name="max" type="number" min="0" step="0.01" value="'+esc(f.max||"")+'"></label></div></div><div class="rg-filter-actions rg-filter-sheet-actions"><button type="submit" class="btn btn-primary">Apply</button><button type="button" class="btn btn-soft" data-action="reset-review-filters">Reset</button></div></form>';
}
function renderAdminSubmissions(sourceItems,options={}) {
  const list=filterAdminSubmissions(sourceItems||state.submissions,options.filters===false?{}:state.adminReviewFilters);
  const visible=options.limit?list.slice(0,options.limit):list;
  const rows=visible.map(item=>{
    const v=state.videos.find(x=>x.id===item.video_id),p=state.profiles.find(x=>x.id===item.user_id);
    return '<article class="rg-admin-review-row rg-admin-media-card"><button type="button" class="rg-review-kind rg-admin-submission-preview rg-admin-media-thumb" data-action="view-submission" data-id="'+esc(item.id)+'" aria-label="Preview '+esc(submissionDisplayTitle(item,v,p?.full_name))+'">'+profileMediaThumb(adminSubmissionMedia(item),adminSubmissionMedia(item)==="image"?state.submissionUrls[item.id]:"",adminSubmissionMedia(item)==="video"?state.submissionUrls[item.id]:"")+'</button><div class="rg-review-copy rg-admin-media-copy"><strong>'+esc(submissionDisplayTitle(item,v,p?.full_name))+'</strong><span>'+esc(p?.full_name||"Creator")+' · '+esc(dateText(item.created_at))+'</span><small>'+esc(adminSubmissionMedia(item)==="image"?"Photo":"Video")+' · '+esc(item.status||"pending")+'</small></div><div class="rg-review-actions rg-admin-media-actions"><strong>'+money(adminSubmissionAmount(item),v?.currency||"USD")+'</strong>'+(item.submitted_path?'<button class="btn btn-soft btn-small rg-admin-download rg-admin-compact-action" data-action="admin-download-submission" data-id="'+esc(item.id)+'" aria-label="Download" title="Download">'+adminActionGlyph("Download")+'</button>':'')+(!["approved","paid"].includes(item.status)?'<button type="button" class="btn btn-soft btn-small rg-admin-compact-action" data-action="admin-delete-recreation" data-id="'+esc(item.id)+'" aria-label="Delete recreation" title="Delete recreation">'+adminActionGlyph("Delete")+'</button>':'')+'<button class="btn btn-primary btn-small rg-admin-review-cta" data-action="review-submission" data-id="'+esc(item.id)+'">Review</button></div></article>';
  }).join("");
  return (options.filters===false?"":'<div class="rg-filter-line"><span>'+list.length+' submissions</span>'+filterTrigger("open-admin-review-filters",adminFilterCount(),"Review filters")+'</div>')+(rows?'<div class="rg-admin-review-list">'+rows+'</div>':emptyState("Review queue is clear","New recreation submissions will appear here, or choose a different filter.",'',"list"));
}
function renderSubmissionsPage() {
  return pageHeading(state.isAdmin ? "Submission review" : "My submissions", "") +
    '<section class="section-block">' + (state.isAdmin ? renderAdminSubmissions() : renderUserSubmissions()) + '</section>';
}
function threadAttention(t){
 const ms=state.inboxMessages.filter(m=>m.thread_id===t.id).slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
 const last=ms[0],unread=ms.filter(m=>m.sender_id===t.user_id&&!m.read_at).length,needsReply=!!last&&last.sender_id===t.user_id;
 const bonus=(state.bonusClaims||[]).some(c=>c.thread_id===t.id&&c.status==="pending");
 return {last,unread,needsReply,bonus,score:(unread?4:0)+(needsReply?2:0)+(bonus?1:0)};
}
function adminInboxThreads(threads){
 const f=state.inboxFilter||"priority";
 return threads.filter(t=>{const m=threadAttention(t);return f==="unread"?m.unread>0:f==="reply"?m.needsReply:f==="bonus"?m.bonus:true;}).sort((a,b)=>{
  return (f==="priority"?threadAttention(b).score-threadAttention(a).score:0)||new Date(b.updated_at||b.created_at)-new Date(a.updated_at||a.created_at);
 });
}
function adminThreadFilters(){
 const f=state.inboxFilter||"priority";
 return '<div class="rg-inbox-filters" aria-label="Chat filters">'+[["priority","Priority"],["all","All"],["unread","Unread"],["reply","Needs reply"],["bonus","Bonuses"]].map(([value,label])=>'<button type="button" data-action="inbox-filter" data-filter="'+value+'" aria-pressed="'+(f===value)+'" class="'+(f===value?'active':'')+'">'+label+'</button>').join("")+'</div>';
}
function adminThreadAvatar(profile){
 const url=state.memberAvatars?.[profile?.id]||profile?.avatar_url;
 return '<span class="inbox-thread-avatar">'+(url?'<img src="'+esc(url)+'" alt="" loading="lazy">':'<span>'+esc((profile?.full_name||"C").trim().charAt(0).toUpperCase()||"C")+'</span>')+'</span>';
}
function renderInboxPage() {
  const threads = state.inboxThreads.filter(function(t){return state.isAdmin || t.user_id===state.user.id;}).sort(function(a,b){return new Date(b.updated_at || b.created_at)-new Date(a.updated_at || a.created_at);});
  const active=state.isAdmin?(threads.find(t=>t.id===state.activeThreadId)||threads[0]||null):(threads.find(t=>t.id===state.activeThreadId)||threads.find(t=>t.thread_type==="support")||null);
  const visibleThreads=state.isAdmin||active?.thread_type==="order"?(active?[active.id]:[]):threads.map(t=>t.id);
  const messages = state.inboxMessages.filter(function(m){return visibleThreads.includes(m.thread_id);}).sort(function(a,b){return new Date(a.created_at)-new Date(b.created_at);});
  if(!state.isAdmin&&!state.isAdminAccount&&state.welcomeGuideAt&&active?.thread_type!=="order")messages.push({sender_id:null,body:WELCOME_GUIDE,created_at:state.welcomeGuideAt,richgoGuide:true});messages.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
  const activeProfile = active ? state.profiles.find(function(p){return p.id===active.user_id;}) : null;
  const title = state.isAdmin ? (activeProfile&&activeProfile.full_name||"Creator conversation") : "RichGo Support";
  const filteredThreads=state.isAdmin?adminInboxThreads(threads):threads;
  const threadList = state.isAdmin ? adminThreadFilters()+(filteredThreads.length ? filteredThreads.map(function(t){
    const attention=threadAttention(t),last=attention.last;
    const profile=state.profiles.find(function(p){return p.id===t.user_id;});
    return '<button class="inbox-thread-row '+(active&&active.id===t.id?'is-active ':'')+(attention.unread?'rg-inbox-unread ':'')+(attention.needsReply?'rg-inbox-needs-reply':'')+'" data-action="select-inbox-thread" data-id="'+esc(t.id)+'">'+adminThreadAvatar(profile)+'<span class="inbox-thread-copy"><strong>'+esc(profile?.full_name||"Creator")+'</strong><small>'+esc(attention.bonus?'Install bonus · app mode reported':(last?last.body:t.subject))+'</small></span><span class="rg-inbox-right"><span class="inbox-thread-date">'+esc(dateText(last?.created_at||t.created_at))+'</span>'+(attention.unread?'<span class="rg-inbox-unread-badge">'+attention.unread+' new</span>':attention.needsReply?'<span class="rg-inbox-reply-badge">Reply</span>':attention.bonus?'<span class="rg-inbox-reply-badge">Bonus</span>':'')+'</span></button>';
  }).join("") : '<div class="inbox-empty"><div class="empty-symbol">'+icon("message-circle")+'</div><h3>All clear</h3><p>No conversations match this filter. Switch to All to see your inbox.</p></div>') : "";
  const bubbles = messages.map(function(m){
    const mine=m.sender_id===state.user.id;
    const visualRight=mine;
    const senderLabel = m.richgoGuide ? "RichGo Guide · Automated" : mine ? "You" : (state.isAdmin ? (activeProfile && activeProfile.full_name || "Creator") : "RichGo Support");
    return '<div class="chat-message-item '+(visualRight?'from-user':'from-richgo')+(m.richgoGuide?' rg-welcome-guide':'')+'"><strong class="chat-sender-label">'+esc(senderLabel)+'</strong><article class="chat-bubble '+(visualRight?'user-message user-message-black':'admin-message user-message-blue')+'"><p>'+esc(m.body)+'</p></article><time class="chat-message-time" datetime="'+esc(m.created_at)+'">'+esc(new Intl.DateTimeFormat("en-BD",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(m.created_at)))+'</time></div>';
  }).join("");
  const conversation = (active || !state.isAdmin)
    ? '<section class="inbox-conversation">'+(state.isAdmin?'<header class="inbox-mobile-conversation-head"><button type="button" data-action="inbox-thread-back" aria-label="Back to conversations">'+icon("arrow-left")+'</button><strong>'+esc(title)+'</strong>'+adminThreadAvatar(activeProfile)+'</header>':'')+adminInstallClaimPanel(active?.id)+'<div class="inbox-message-list">'+(!state.isAdmin?'<div id="rg-inbox-upload-status">'+renderInboxUploadStatus()+'</div>' :'')+(bubbles||'<div class="inbox-empty"><p>Ask RichGo about recreating, claiming rewards or your account.</p></div>')+'</div>'+'<form id="inbox-reply-form" class="inbox-reply-form"><input type="hidden" name="thread_id" value="'+esc(active ? active.id : '')+'"><textarea name="body" rows="1" maxlength="5000" placeholder="'+(state.isAdmin?'Message creator…':'Message RichGo Support…')+'" required>'+esc(!state.isAdmin?state.guideHelpDraft||"":"")+'</textarea><button class="inbox-send-button" type="submit" aria-label="Send message"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m22 2-7 20-4-9-9-4 20-7zM22 2 11 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>'+'</section>'
    : '<section class="inbox-conversation inbox-no-selection"><div class="inbox-brand-avatar">'+icon("message-circle")+'</div><h2>RichGo Inbox</h2><p>'+(state.isAdmin?'Select a creator conversation to reply.':'Start a conversation with the RichGo admin team.')+'</p>'+(state.isAdmin?'':'<button class="btn btn-primary" data-action="new-support-message">Start conversation</button>')+'</section>';
  return '<section class="inbox-dock inbox-fullscreen '+(state.isAdmin?'inbox-admin':'inbox-member')+(state.inboxListOnly?' inbox-list-only':'')+'"><div class="inbox-dock-body">'+(state.isAdmin?'<aside class="inbox-thread-list">'+threadList+'</aside>':'')+conversation+'</div></section>';
}
function renderNotificationsPage() {
  const rows=state.notifications.slice().sort(function(a,b){return new Date(b.created_at)-new Date(a.created_at);});
  const adminForm=state.isAdmin?'<section class="panel notification-compose-panel"><div class="section-heading"><div><h2>Send notification</h2><p>Publish an alert to one creator or everyone.</p></div></div><form id="notification-form" class="form-stack"><label>Recipient<select name="recipient" required><option value="all">All users</option>'+state.profiles.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.full_name||p.email||shortId(p.id))+'</option>';}).join("")+'</select></label><label>Title<input name="title" maxlength="140" required placeholder="Notification title"></label><label>Message<textarea name="body" rows="3" maxlength="1200" required placeholder="Write your notification"></textarea></label><label>Open destination<select name="target_page"><option value="inbox">Inbox</option><option value="wallet">Wallet</option><option value="submissions">My orders</option><option value="videos">Home</option></select></label><button class="btn btn-primary" type="submit">Publish notification</button></form></section>':'';
  const list=rows.length?'<div class="notification-list">'+rows.map(function(n){return '<article class="notification-card '+(n.read_at?'':'unread')+'"><span class="notification-symbol">'+icon(n.notification_type==='promotion'?'tag':'bell')+'</span><div><strong>'+esc(n.title)+'</strong><p>'+esc(n.body)+'</p><small>'+esc(dateText(n.created_at))+'</small>'+(n.target_page?'<button class="text-button" data-action="open-notification-target" data-id="'+esc(n.id)+'">View details →</button>':'')+'</div>'+(n.read_at?'<span class="status-badge">Read</span>':'<span class="status-badge status-open">New</span>')+'</article>';}).join("")+'</div>':emptyState("Stay ready for your next reward","New task updates and approval notifications arrive here.",state.isAdmin?"":paidTaskCTA(),"bell");
  return pageHeading("Notifications","")+adminForm+(!state.isAdmin?'<div id="rg-notification-live">'+renderNotificationLive()+'</div>':"")+'<section class="section-block">'+list+'</section>';
}

function roundBack(action,page=""){return '<button class="rg-round-back" type="button" data-action="'+action+'" '+(page?'data-page="'+page+'"':'')+' aria-label="Back"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg></button>';}
function walletBottom(disabled){return '<footer class="rg-wallet-bottom"><button type="submit" form="withdrawal-amount-form" class="btn btn-primary btn-full" '+(disabled?'disabled':'')+'>Withdraw</button></footer>';}
function renderWalletPage(){
 const currency=state.walletCurrency||"USD",ready=state.usdWalletReady&&state.walletAdjustmentsReady;
 if(!ready)return '<div class="wallet-page"><header class="rg-wallet-toolbar">'+roundBack("wallet-back")+'</header>'+(groupStatus("wallet")==="error"?pageLoadError("wallet"):pageSkeleton("wallet"))+walletBottom(true)+'</div>';
 const rows=ownRows(state.earnings,"user_id").map(x=>'<article class="wallet-earning-row"><span class="wallet-earning-copy"><strong>'+esc(x.description||"Creator reward")+'</strong><small>'+esc(dateText(x.created_at))+' · '+esc(x.status==="available"?"Added to wallet":x.status)+'</small></span><strong class="wallet-earning-amount">'+money(x.amount,x.currency||currency)+'</strong></article>').join("");
 const debits=ownRows(state.walletAdjustments||[],"user_id").filter(x=>x.kind==="debit").map(x=>'<article class="wallet-earning-row"><span class="wallet-earning-copy"><strong>'+esc(x.reason||"Wallet adjustment")+'</strong></span><strong class="wallet-earning-amount">−'+money(x.amount,"USD")+'</strong></article>').join("");
 return '<div class="wallet-page"><header class="rg-wallet-toolbar">'+roundBack("wallet-back")+'</header><section class="rg-modern-wallet-card"><div class="rg-wallet-card-brand"><img src="/assets/mark.svg" alt=""><span>RichGo</span><span class="rg-wallet-currency">'+esc(currency)+'</span></div><div class="rg-wallet-amount"><span>Total available balance</span><strong>'+money(balance(),currency)+'</strong></div><span class="rg-wallet-card-caption">Creator wallet</span></section><section class="rg-wallet-amount-entry"><form id="withdrawal-amount-form" class="form-stack"><label>Amount (USD)<div class="rg-wallet-amount-field"><span>$</span><input name="amount" type="number" inputmode="decimal" min=".01" max="'+balance().toFixed(2)+'" step=".01" placeholder="0.00" required></div></label></form><p>Claim approved rewards to build your available balance. Manual review usually takes up to 24 hours.</p></section><section class="wallet-history"><h2>Wallet history</h2>'+(rows||debits?'<div class="wallet-earning-list">'+debits+rows+'</div>':'<p class="rg-wallet-empty-copy">No wallet transactions yet.</p>')+'</section>'+walletWithdrawalHistory()+walletBottom(true)+'</div>';
}

function renderAdminWithdrawals() {
  if (!state.withdrawals.length) return emptyState("Withdrawal queue is clear", "New creator withdrawal requests appear here.",'',"wallet");
  const rows = state.withdrawals.map(function (item) {
    const profile = state.profiles.find(function (p) { return p.id === item.user_id; });
    const actions = item.status === "pending"
      ? '<button class="btn btn-soft btn-small" data-action="withdrawal-status" data-id="' + esc(item.id) + '" data-status="processing">Process</button> <button class="btn btn-primary btn-small" data-action="withdrawal-status" data-id="' + esc(item.id) + '" data-status="paid">Mark paid</button> <button class="text-button danger-text" data-action="withdrawal-status" data-id="' + esc(item.id) + '" data-status="rejected">Reject</button>'
      : item.status === "processing"
        ? '<button class="btn btn-primary btn-small" data-action="withdrawal-status" data-id="' + esc(item.id) + '" data-status="paid">Mark paid</button> <button class="text-button danger-text" data-action="withdrawal-status" data-id="' + esc(item.id) + '" data-status="rejected">Reject</button>'
        : '<span class="muted-text">Closed</span>';
    return '<tr><td><strong>' + esc(profile && profile.full_name || "Member") + '</strong><small>' + esc(shortId(item.user_id)) + '</small></td>' +
      '<td><strong>' + money(item.amount, item.currency || "USD") + '</strong><small>Fee '+money(item.processing_fee||0,"USD")+' · payout '+money(item.payout_amount??item.amount,item.payout_currency||"USD")+'</small></td><td>' + esc(item.payment_method.toUpperCase()) + '<small>' + esc(item.account_number)+(item.account_type?' · '+esc(item.account_type):'')+'</small></td>' +
      '<td>' + statusBadge(item.status) + '</td><td>' + esc(dateText(item.created_at)) + '</td><td>' + actions + '</td></tr>';
  }).join("");
  return '<div class="table-wrap"><table><thead><tr><th>Member</th><th>Amount</th><th>Payment details</th><th>Status</th><th>Requested</th><th>Action</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}
function renderWithdrawalsPage() {
  const pending = state.withdrawals.filter(function (item) { return item.status === "pending"; }).length;
  return pageHeading("Withdrawals", "") +
    '<section class="stats-grid stats-grid-three">' +
      statCard("Pending", String(pending), "New requests", "wallet") +
      statCard("Processing", String(state.withdrawals.filter(function (item) { return item.status === "processing"; }).length), "Being handled", "list") +
      statCard("Paid", String(state.withdrawals.filter(function (item) { return item.status === "paid"; }).length), "Completed requests", "grid") +
    '</section><section class="section-block">' + renderAdminWithdrawals() + '</section>';
}
function renderEarningsPage() {
  const rows = state.earnings.map(function (item) {
    const profile = state.profiles.find(function (p) { return p.id === item.user_id; });
    return '<tr><td><strong>' + esc(profile && profile.full_name || "Member") + '</strong><small>' + esc(shortId(item.user_id)) + '</small></td>' +
      '<td>' + esc(item.description || "Creator reward") + '</td><td>' + money(item.amount, item.currency || "USD") + '</td><td>' + statusBadge(item.status) + '</td><td>' + esc(dateText(item.created_at)) + '</td></tr>';
  }).join("");
  return pageHeading("Earnings", "") +
    '<section class="section-block">' + (rows ? '<div class="table-wrap"><table><thead><tr><th>Member</th><th>Description</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : emptyState("Reward records are ready", "Approved and claimed creator rewards will be recorded here.",'',"wallet")) + '</section>';
}
function creatorAvailableBalance(id){return Math.max(0,sum(state.earnings||[],e=>e.user_id===id&&e.status==="available"&&(e.currency||"USD")==="USD")-sum(state.withdrawals||[],w=>w.user_id===id&&["pending","processing","paid"].includes(w.status)&&(w.currency||"USD")==="USD")-sum(state.walletAdjustments||[],d=>d.user_id===id&&d.kind==="debit"));}
function renderMemberCards(){const q=(state.memberSearch||"").toLowerCase().trim();const people=(state.profiles||[]).filter(p=>p.role==="user"&&(!q||(p.full_name||"").toLowerCase().includes(q)||p.id.toLowerCase().includes(q)));return people.length?'<div class="rg-admin-member-list">'+people.map(p=>{const m=(state.leaderboard||[]).find(m=>m.creator_id===p.id),target=state.creatorAdminTargets.find(x=>x.user_id===p.id);return '<article class="rg-admin-member"><div class="rg-member-person">'+adminThreadAvatar(p)+'<div><strong>'+esc(p.full_name||"Creator")+'</strong><small>'+Number(m?.follower_count||0).toLocaleString("en-US")+' actual followers</small></div></div><div class="rg-member-metrics"><span><small>Available wallet</small><strong>'+(state.walletAdjustmentsReady?money(creatorAvailableBalance(p.id),"USD"):"—")+'</strong></span><span><small>Private follower target</small><strong>'+(target?Number(target.follower_target).toLocaleString("en-US"):"—")+'</strong></span></div><div class="rg-member-actions"><button class="btn btn-primary btn-small" data-action="manage-member-wallet" data-id="'+esc(p.id)+'" '+(!state.walletAdjustmentsReady?'disabled':'')+'>Wallet / Bonus</button><button class="btn btn-soft btn-small" data-action="edit-creator-target" data-id="'+esc(p.id)+'">Follower target</button><button class="btn btn-soft btn-small" data-action="edit-creator-highlight" data-id="'+esc(p.id)+'">Featured</button><button class="btn btn-soft btn-small" data-action="member-contact" data-id="'+esc(p.id)+'">Contact</button></div></article>';}).join("")+'</div>':emptyState("Build your creator community","No creators match this search.",'',"users");}
function renderMembersPage(){if(!state.isAdmin)return "";return pageHeading("Members","")+'<section class="section-block"><label class="rg-member-search"><input type="search" data-role="member-search" placeholder="Search creators" value="'+esc(state.memberSearch||"")+'"></label><div id="rg-admin-members">'+renderMemberCards()+'</div></section>';}
function openMemberWallet(id){if(!state.isAdmin||!state.walletAdjustmentsReady)return;const p=state.profiles.find(p=>p.id===id&&p.role==="user");if(!p)return;modal('<h2>'+esc(p.full_name||"Creator")+' · Wallet</h2><p class="panel-intro">Available '+money(creatorAvailableBalance(id),"USD")+'. Adjustments create an auditable record.</p><form id="member-adjustment-form" class="form-stack" data-id="'+esc(id)+'" data-operation-id="'+richgoUUID()+'"><fieldset class="rg-choice-group"><legend>Action</legend><div class="rg-choice-grid"><label><input type="radio" name="kind" value="bonus" checked><span>Bonus</span></label><label><input type="radio" name="kind" value="credit"><span>Credit</span></label><label><input type="radio" name="kind" value="debit"><span>Deduct</span></label></div></fieldset><label>Amount (USD)<input name="amount" type="number" min=".01" max="1000" step=".01" required></label><label>Reason<textarea name="reason" rows="2" minlength="3" maxlength="200" required></textarea></label><button type="submit" class="btn btn-primary btn-full">Confirm adjustment</button></form>',true,true);}
async function saveMemberAdjustment(form){if(!state.isAdmin||!state.walletAdjustmentsReady)throw new Error("Admin access required.");const d=new FormData(form),uid=form.dataset.id,kind=String(d.get("kind")),amount=Number(d.get("amount")),reason=String(d.get("reason")||"").trim();if(!state.profiles.some(p=>p.id===uid&&p.role==="user")||!["bonus","credit","debit"].includes(kind)||!Number.isFinite(amount)||amount<=0||amount>1000||Math.abs(amount*100-Math.round(amount*100))>1e-6||reason.length<3||reason.length>200)throw new Error("Enter valid adjustment details.");if(!confirm((kind==="debit"?"Deduct ":"Add ")+money(amount,"USD")+" "+(kind==="debit"?"from":"to")+" this wallet?"))return;setBusy(form,true,"Saving…");try{const r=await supabase.rpc("richgo_admin_adjust_wallet",{p_operation_id:form.dataset.operationId,p_user_id:uid,p_kind:kind,p_amount:amount,p_reason:reason});if(r.error)throw r.error;const c=Array.isArray(r.data)?r.data[0]:r.data;if(!c?.id)throw new Error("Adjustment not confirmed.");closeModal();await loadData();toast("Wallet adjustment recorded.","success");}finally{setBusy(form,false);}}
function openCreatorTarget(id){if(!state.isAdmin)return;const p=state.profiles.find(p=>p.id===id&&p.role==="user");if(!p)return;const target=state.creatorAdminTargets.find(t=>t.user_id===id);modal('<h2>Private follower target</h2><p>Growth target only; real followers do not change.</p><form id="creator-target-form" class="form-stack" data-id="'+esc(id)+'"><label>Target followers<input name="follower_target" type="number" min="0" max="1000000000" step="1" required value="'+(target?.follower_target??0)+'"></label><button class="btn btn-primary btn-full" type="submit">Save target</button></form>',false,true);}
async function saveCreatorTarget(form){if(!state.isAdmin||!state.profiles.some(p=>p.id===form.dataset.id&&p.role==="user"))throw new Error("Admin access required.");const n=Number(new FormData(form).get("follower_target"));if(!Number.isInteger(n)||n<0||n>1e9)throw new Error("Enter a valid target.");const r=await supabase.from("richgo_creator_admin_targets").upsert({user_id:form.dataset.id,follower_target:n},{onConflict:"user_id"}).select("user_id").single();if(r.error||!r.data)throw r.error||new Error("Target not confirmed.");closeModal();await loadData();toast("Private follower target saved.","success");}
async function openMemberContact(id){if(!state.isAdmin)return;const p=state.profiles.find(p=>p.id===id&&p.role==="user");if(!p)return;const r=await supabase.rpc("richgo_admin_member_contact",{p_user_id:id});if(r.error){toast(r.error.message,"error");return;}const c=Array.isArray(r.data)?r.data[0]:r.data;modal('<h2>'+esc(p.full_name||"Creator")+'</h2><div class="rg-member-contact"><p>Email: '+esc(c?.email||"Not provided")+'</p><p>Phone: '+esc(c?.phone||"Not provided")+'</p><p>Password: Protected</p></div>'+(c?.email?'<button class="btn btn-primary btn-full" data-action="member-password-reset" data-id="'+esc(id)+'">Send password reset</button>':''),false,true);}
async function sendMemberPasswordReset(id){if(!state.isAdmin)return;const r=await supabase.rpc("richgo_admin_member_contact",{p_user_id:id});const c=Array.isArray(r.data)?r.data[0]:r.data;if(r.error||!c?.email)return;if(!confirm("Send a secure password reset email to this creator?"))return;const r2=await supabase.auth.resetPasswordForEmail(c.email,{redirectTo:authRedirectUrl("reset")});toast(r2.error?r2.error.message:"Password reset email requested.",r2.error?"error":"success");}
function ownRows(rows, key) { return (rows||[]).filter(item=>item[key]===state.user?.id); }
function myRank() {
  if(groupStatus("ranking")==="ready"){const rank=unitedLeaderboard().findIndex(x=>x.creator_id===state.user?.id);return rank<0?null:rank+1;}
  if (state.profileRankLoaded) return state.profileRank;
  const real=(state.leaderboard||[]).filter(x=>!x.isDemo&&x.creator_id);
  const me=real.find(x=>x.creator_id===state.user?.id);
  return me ? 1+real.filter(x=>Number(x.total_earned)>Number(me.total_earned)).length : null;
}
function myEarnings() {
  const currency=state.walletCurrency||"USD";
  return sum(ownRows(state.earnings,"user_id"),item=>["available","paid"].includes(item.status)&&(item.currency||"USD")===currency);
}
function myWalletBalance() {
  const currency=state.walletCurrency||"USD";
  return Math.max(0,sum(ownRows(state.earnings,"user_id"),item=>item.status==="available"&&(item.currency||"USD")===currency)-
    sum(ownRows(state.withdrawals,"user_id"),item=>["pending","processing","paid"].includes(item.status)&&(item.currency||"USD")===currency)-(currency==="USD"?sum(ownRows(state.walletAdjustments,"user_id"),item=>item.kind==="debit"):0));
}
function bookmarkButton(video, extra) {
  const saved=(state.savedVideos||[]).some(x=>x.video_id===video.id);
  return '<button class="rich-save-button '+(extra||"")+'" data-action="toggle-saved-video" data-id="'+esc(video.id)+'" aria-pressed="'+String(saved)+'" aria-label="'+(saved?'Remove saved ':'Save ')+esc(video.title)+'" title="'+(state.savedReady?(saved?'Remove saved':'Save for later'):'Saving requires profile storage setup')+'" '+(!state.savedReady?'disabled':'')+'><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="'+(saved?'currentColor':'none')+'"><path d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4.5L6 21z"/></svg></button>';
}
async function loadMoreProfileHistory(button){
 if(!state.user||state.isAdmin||!state.historyHasMore)return;const uid=state.user.id,limit=state.historyLimit+50;button.disabled=true;
 try{const r=await supabase.from("video_history").select("video_id,last_viewed_at,created_at").eq("user_id",uid).order("last_viewed_at",{ascending:false}).order("video_id",{ascending:true}).range(0,limit);if(r.error)throw r.error;if(state.user?.id!==uid)return;state.historyLimit=limit;state.history=(r.data||[]).slice(0,limit);state.historyHasMore=(r.data||[]).length>limit;state.historyReady=true;render();}catch(e){toast(e.message||"Could not load older history.","error");button.disabled=false;}
}
function renderProfilePage() {
  const ownSubmissions=ownRows(state.submissions,"user_id");
  const approved=ownSubmissions.filter(function(item){return item.status==="approved";});
  const ownPosts=ownRows(state.videos,"created_by").filter(item=>["published","pending_review","rejected"].includes(item.status));
  const rank=groupStatus("ranking")==="ready"||groupStatus("profile")==="ready"&&state.profileRankLoaded?myRank():null;
  const profileVerified=groupStatus("profile")==="ready",submissionVerified=groupStatus("submissions")==="ready",feedVerified=groupStatus("feed")==="ready",socialVerified=groupStatus("social")==="ready";
  const recreated=profileVerified&&state.profileCounts.recreated!=null?state.profileCounts.recreated:submissionVerified?ownSubmissions.length:"—";
  const created=profileVerified&&state.profileCounts.created!=null?state.profileCounts.created:feedVerified?ownPosts.filter(item=>item.status==="published").length:"—";
  const approvedCount=profileVerified&&state.profileCounts.approved!=null?state.profileCounts.approved:submissionVerified?approved.length:"—";
  const sectionUnavailable=(key)=>'<div class="rg-profile-section-state" role="status">'+(groupStatus(key)==="loading"||groupStatus(key)==="idle"?'<span class="rg-loading-spinner" aria-label="Loading"></span>':'<small>Temporarily unavailable</small><button class="text-button" data-action="refresh">Retry</button>')+'</div>';
  const walletValue=fn=>state.usdWalletReady?esc(money(fn(),state.walletCurrency||"USD")):pendingBalanceMarkup();
  const tab=["videos","recent","stories","created","saved"].includes(state.profileTab)?state.profileTab:"videos";
  const profile=state.profile||{};
  const name=profile.full_name||"RichGo Creator";
  const viewSwitcher=state.isAdminAccount?'<section class="admin-view-switcher"><div><span class="eyebrow">PREVIEW MODE</span><strong>'+(state.adminViewAsUser?"User view is active":"Admin view is active")+'</strong><small>'+(state.adminViewAsUser?"You are seeing the app as a regular creator.":"Switch to see exactly what creators see.")+'</small></div><button class="btn '+(state.adminViewAsUser?"btn-primary":"btn-soft")+'" data-action="toggle-admin-view" aria-pressed="'+(state.adminViewAsUser?"true":"false")+'">'+(state.adminViewAsUser?"Switch to Admin":"Switch to User")+'</button></section>':'';
  const avatarSource=state.profileAvatarUrl||profile.avatar_url;
  const avatar=avatarSource?'<img src="'+esc(avatarSource)+'" alt="">':'<span aria-hidden="true">'+esc(name.trim().charAt(0).toUpperCase()||"R")+'</span>';
  const uploads=ownSubmissions.slice().sort(function(a,b){return new Date(b.created_at)-new Date(a.created_at);});
  function card(item) {
    const video=state.videos.find(function(v){return v.id===item.video_id;});
    const source=state.submissionUrls[item.id],poster=video&&state.thumbnailUrls[video.id],kind=item.media_type||video?.media_type||"video";
    const thumb=profileMediaThumb(kind,kind==="image"?(source||poster):poster,kind==="video"?source:"",source&&poster&&source!==poster?poster:"");
    const title=esc(submissionDisplayTitle(item,video,state.profile?.full_name));
    return '<article class="creator-library-card rich-library-row"><button class="creator-library-cover" data-action="view-submission" data-id="'+esc(item.id)+'" aria-label="View '+title+'">'+thumb+'</button><div class="creator-library-meta"><button class="rich-library-title" data-action="view-submission" data-id="'+esc(item.id)+'">'+title+'</button>'+'<div class="rg-library-facts">'+statusBadge(item.status)+'<small>'+esc(dateText(item.created_at))+'</small></div><div class="rg-library-actions">'+recreationRewardMarkup(item)+'</div>'+'</div></article>';
  }
  // Only show history for references the active account can still access.
  const seen=new Set();
  const historyRows=(state.history||[]).filter(function(item){if(seen.has(item.video_id))return false;seen.add(item.video_id);return state.videos.some(function(v){return v.id===item.video_id&&v.status==="published";});});
  const historyCards=historyRows.map(function(item){
    const video=state.videos.find(function(v){return v.id===item.video_id;});
    const thumb=referenceProfileThumb(video);
    return '<button class="rich-history-card" data-action="open-video" data-id="'+esc(video.id)+'" aria-label="Open '+esc(video.title)+'"><span class="rich-history-cover">'+thumb+'<span class="rich-history-kind">'+icon(video.media_type==="image"?"image":"play")+'</span></span><strong>'+esc(video.title)+'</strong><small>'+esc(dateText(item.last_viewed_at||item.created_at))+'</small></button>';
  }).join("");
  const historyContent=!feedVerified?sectionUnavailable("feed"):!profileVerified||!state.historyReady?sectionUnavailable("profile"):historyCards?'<div class="rich-history-track" tabindex="0" aria-label="Recently viewed posts">'+historyCards+'</div>':emptyState("Discover your next idea",rewardOpportunity(),paidTaskCTA("Find tasks"),"video");
  const videos=!submissionVerified?sectionUnavailable("submissions"):uploads.length?'<div class="creator-library-grid rich-library-grid">'+uploads.map(card).join("")+'</div>':emptyState("Start your first recreation",rewardOpportunity(),paidTaskCTA("Recreate & earn"),"video");
  const recent=!submissionVerified?sectionUnavailable("submissions"):uploads.length?'<div class="creator-library-grid rich-library-grid">'+uploads.slice(0,6).map(card).join("")+'</div>':emptyState("Make today your next creation",rewardOpportunity(),paidTaskCTA("Explore tasks"),"video");
  const stories=emptyState("Share your creativity","Publish your original photo or video in Created. To earn, choose a paid task and recreate it.",'<button class="btn btn-primary rg-empty-cta" data-action="open-upload-menu">Create a post</button>',"image");
  function referenceCard(video, saved) {
    const thumb=referenceProfileThumb(video);
    return '<article class="creator-library-card rich-library-row"><button class="creator-library-cover" data-action="open-video" data-id="'+esc(video.id)+'" aria-label="Open '+esc(video.title)+'">'+thumb+'</button><div class="creator-library-meta"><button class="rich-library-title" data-action="open-video" data-id="'+esc(video.id)+'">'+esc(video.title)+'</button><div class="rg-library-facts">'+(saved?"":statusBadge(video.status))+'<small>'+esc(dateText(video.created_at))+'</small></div><div class="rg-library-actions">'+(saved?bookmarkButton(video):"")+(saved?"":video.status==="pending_review"?'<button class="text-button rg-request-reward" data-action="request-original-reward" data-id="'+esc(video.id)+'">Request reward</button>':video.status==="rejected"&&video.original_review_note?'<small>'+esc(video.original_review_note)+'</small>':video.status==="published"&&!state.isAdminAccount?'<small>20% on eligible recreations</small><button class="text-button rg-request-reward" data-action="request-original-reward" data-id="'+esc(video.id)+'">Request reward change</button>':"")+'</div></div></article>';
  }
  const createdPosts=!feedVerified?sectionUnavailable("feed"):ownPosts.length?'<div class="creator-library-grid rich-library-grid">'+ownPosts.map(v=>referenceCard(v,false)).join("")+'</div>':emptyState("Give your profile a creative start","Upload original media to grow your profile, or recreate a paid task to earn after approval.",'<button class="btn btn-primary rg-empty-cta" data-action="open-upload-menu">Upload photo or video</button>',"image");
  const savedPosts=(state.savedVideos||[]).map(row=>state.videos.find(v=>v.id===row.video_id)).filter(Boolean);
  const savedContent=!feedVerified?sectionUnavailable("feed"):!profileVerified||!state.savedReady?sectionUnavailable("profile"):savedPosts.length?'<div class="creator-library-grid rich-library-grid">'+savedPosts.map(v=>referenceCard(v,true)).join("")+'</div>':emptyState("Save an idea for your next recreation","Bookmark paid tasks and inspiring posts to come back to them when ready.",paidTaskCTA("Discover posts"),"bookmark");
  const tabs=[["videos","Recreated"],["created","Created"],["saved","Saved"],["recent","Recent"],["stories","Stories"]];
  const tabBar='<nav class="creator-profile-tabs rich-library-tabs" aria-label="Library filters">'+tabs.map(function(t){return '<button class="creator-profile-tab '+(tab===t[0]?'active':'')+'" data-action="profile-tab" data-tab="'+t[0]+'" aria-pressed="'+(tab===t[0]?'true':'false')+'">'+t[1]+'</button>';}).join("")+'</nav>';
  const content=tab==="stories"?stories:tab==="recent"?recent:tab==="created"?createdPosts:tab==="saved"?savedContent:videos;
  return '<section class="creator-profile-page rich-profile-page">'+viewSwitcher+
    '<section class="rich-profile-hero">'+(state.profileCoverUrl?'<div class="rich-profile-cover"><img src="'+esc(state.profileCoverUrl)+'" alt="Your cover photo"></div>':'')+'<div class="rich-profile-person"><div class="rich-profile-avatar">'+avatar+'</div><div class="rich-profile-identity"><h1>'+esc(name)+'</h1>'+(profile.username?'<p>@'+esc(profile.username)+'</p>':'')+'<div class="rich-profile-social"><span><strong>'+(socialVerified?Number(state.socialStats.followers||0).toLocaleString("en-US"):"—")+'</strong> followers</span><span><strong>'+(socialVerified?Number(state.socialStats.following||0).toLocaleString("en-US"):"—")+'</strong> following</span><span><strong>'+created+'</strong> uploads</span></div></div></div>'+
    '<div class="rich-profile-buttons"><button class="rich-profile-primary" data-action="edit-account">Edit profile</button><button class="rich-profile-secondary" data-action="navigate" data-page="wallet">'+icon("wallet")+' Wallet</button></div>'+
    '<div class="rich-profile-metrics rich-profile-metrics-six"><button class="rich-profile-metric" data-action="navigate" data-page="wallet" aria-label="Open wallet"><strong>'+walletValue(myWalletBalance)+'</strong><small>Wallet balance</small></button><div class="rich-profile-metric"><strong>'+walletValue(myEarnings)+'</strong><small>Total earned</small></div><button class="rich-profile-metric" data-action="navigate" data-page="leaderboard"><strong>'+(rank?'#'+rank:'—')+'</strong><small>'+(rank?'Rank':(groupStatus("ranking")==="ready"||profileVerified&&state.profileRankLoaded)?'Not ranked':'Rank unavailable')+'</small></button><div class="rich-profile-metric"><strong>'+recreated+'</strong><small>Recreated</small></div><div class="rich-profile-metric"><strong>'+created+'</strong><small>Created</small></div><div class="rich-profile-metric"><strong>'+approvedCount+'</strong><small>Approved</small></div></div></section>'+
    '<section class="rich-profile-history"><h2>History <span aria-hidden="true">›</span></h2>'+historyContent+(state.historyReady&&state.historyHasMore?'<button class="text-button rg-history-more" data-action="load-more-profile-history">Load older history</button>':'')+'</section>'+
    '<section class="creator-profile-content rich-profile-library"><h2>Library</h2>'+tabBar+'<div class="creator-profile-tab-content">'+content+'</div></section></section>';
}
let installPrompt=null;
function isRichGoInstalled(){return window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;}
function knownInstalled(){if(isRichGoInstalled())return true;try{return localStorage.getItem("richgo-install-completed")==="1";}catch(e){return false;}}
function myInstallClaim(){return (state.bonusClaims||[]).find(c=>c.user_id===state.user?.id);}
function homeJourneyModel(d,{installed=false,skip=false,bonusReady=false,day=0}={}){
 const safe=d||{};
 if(!installed&&!skip&&!safe.bonus_status)return {title:bonusReady?"Get $1 install bonus":"Get the app",body:bonusReady?"Step 1 · Install RichGo":"RichGo on your phone",action:"install-richgo",cta:"Download",secondary:"home-skip-install",secondaryLabel:"Skip"};
 if(!d)return {title:"Start earning",body:"Pick an eligible paid task",action:"explore-paid-tasks",cta:"Explore"};
 if(safe.claim?.submission_id&&Number(safe.claim.amount)>0)return {title:"Claim "+money(safe.claim.amount,"USD"),body:"Approved reward",action:"home-claim",id:safe.claim.submission_id,cta:"Claim reward"};
 if(Number(safe.pending)>0||Number(safe.original_pending)>0)return {title:"Under review",body:(Number(safe.pending)+Number(safe.original_pending))+" awaiting admin",action:"home-review",id:Number(safe.pending)>0?"videos":"created",cta:"View status"};
 const taskOffer=(task,kind)=>task&&task.id&&Number(task.reward)>0?{title:(safe.earned_recreation?"Earn ":"First reward ")+money(task.reward,"USD"),body:"Recreate a "+kind+" · after approval",action:"home-task",id:task.id,cta:"Choose "+kind}:null;
 const video=taskOffer(safe.video,"video"),photo=taskOffer(safe.photo,"photo"),wallet=Number(safe.balance)>0?{title:money(safe.balance,"USD")+" available",body:"Your wallet balance",action:"home-wallet",cta:"Wallet"}:null;
 let model;
 if(!safe.earned_recreation)model=video||photo||wallet;
 else if(!safe.earned_photo&&photo)model=photo;
 else{const choices=[photo,video,wallet].filter(Boolean);model=choices.length?choices[day%choices.length]:null;}
 if(!model&&Number(safe.withdraw_pending)>0)model={title:"Payout pending",body:"Check withdrawal status",action:"home-wallet",cta:"Wallet"};
 model=model||{title:"Keep creating",body:"Explore available paid tasks",action:"explore-paid-tasks",cta:"Explore"};
 if(wallet&&model.action!=="home-wallet"){model.secondary="home-wallet";model.secondaryLabel="Wallet";}
 return model;
}
function homeInstallSkipped(){try{return localStorage.getItem("richgo-skip-install:"+state.user?.id)==="1";}catch{return false}}
function homeDay(){const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)}
function currentHomeJourney(){return homeJourneyModel(state.homeLive,{installed:knownInstalled(),skip:homeInstallSkipped(),bonusReady:!!state.homeLive||state.bonusReady,day:homeDay()});}
function homeMark(){return '<span class="rg-install-mark"><img src="/assets/mark.svg" width="48" height="48" alt="RichGo"></span>';}
function homeTile(model,kind,mark){
 const action=esc(model.action||"home-guide"),id=model.id?' data-id="'+esc(model.id)+'"':"";
 return '<article class="rg-promo-tile '+kind+'">'+mark+'<div class="rg-promo-copy"><strong title="'+esc(model.title)+'">'+esc(model.title)+'</strong><small title="'+esc(model.body)+'">'+esc(model.body)+'</small></div><button type="button" class="rg-install-cta" data-action="'+action+'"'+id+'>'+esc(model.cta)+'</button>'+(model.secondary?'<button type="button" class="rg-home-secondary" data-action="'+esc(model.secondary)+'">'+esc(model.secondaryLabel)+'</button>':'')+'</article>';
}
function renderInstallBanner(){if(state.isAdminAccount||state.isAdmin)return "";return homeTile(currentHomeJourney(),"rg-install-banner",homeMark());}
function updateCardModel(){
 const a=state.homeLive?.update,bonus=state.homeLive?.bonus_status||myInstallClaim()?.status;
 if(a){const routes={inbox:"home-guide",tasks:"explore-paid-tasks",wallet:"home-wallet",none:"home-update-details"};return {title:a.title,body:a.body,action:routes[a.action]||"home-update-details",cta:a.action==="tasks"?"Explore":a.action==="wallet"?"Wallet":a.action==="inbox"?"Inbox":"Read more",secondary:"home-guide",secondaryLabel:"Need help?"};}
 if(isRichGoInstalled()&&(state.bonusReady||state.homeLive)&&bonus!=="approved")return {title:bonus==="pending"?"Bonus under review":bonus==="rejected"?"Install support":"Claim $1 bonus",body:"Verify with RichGo",action:"claim-install-bonus",cta:bonus?"Chat":"Claim $1",secondary:"home-guide",secondaryLabel:"Need help?"};
 return {title:"How to earn with RichGo",body:"Your step-by-step guide",action:"home-guide",cta:"Open Inbox"};
}
function renderEarnGuideCard(){if(state.isAdminAccount||state.isAdmin)return "";return homeTile(updateCardModel(),"rg-earn-guide-card",'<span class="rg-guide-mark">'+icon("bell")+'</span>');}
function renderHomePromos(){
 if(state.feedMedia!=="all"||state.feedFilter!=="all"||state.search||state.quickSearchOpen)return "";
 const cards=[renderInstallBanner(),renderEarnGuideCard()].filter(Boolean);
 return cards.length?'<div class="rg-home-promo-grid rg-live-cards" data-count="'+cards.length+'">'+cards.join("")+'</div>':"";
}
function renderNotificationLive(){if(state.isAdminAccount||state.isAdmin)return "";const m=currentHomeJourney(),a=state.homeLive?.update;return '<section class="rg-notification-live"><article><span>YOUR NEXT STEP</span><strong>'+esc(m.title)+'</strong><p>'+esc(m.body)+'</p><button type="button" class="text-button" data-action="'+esc(m.action)+'"'+(m.id?' data-id="'+esc(m.id)+'"':'')+'>'+esc(m.cta)+'</button></article>'+(a?'<article><span>RICHGO UPDATE</span><strong>'+esc(a.title)+'</strong><p>'+esc(a.body)+'</p><button type="button" class="text-button" data-action="home-update-details">Read more</button></article>':'')+'</section>';}
let homeLiveBusy=false,homeLiveAt=0,homeLiveUser="";
function homeLiveVisible(){return !!state.user&&!state.isAdminAccount&&!state.isAdmin&&!document.hidden&&((state.page==="videos"&&state.feedFilter==="all"&&state.feedMedia==="all"&&!state.search&&!state.quickSearchOpen)||state.page==="notifications"||state.page==="inbox");}
function refreshLiveCardDom(){for(const [selector,markup] of [["#rg-home-promos",renderHomePromos],["#rg-notification-live",renderNotificationLive],["#rg-inbox-upload-status",renderInboxUploadStatus]]){const el=root.querySelector(selector);if(!el)continue;const next=markup();if(el.dataset.rgLiveMarkup===next)continue;const focused=el.contains(document.activeElement)?document.activeElement?.dataset.action:null;el.innerHTML=next;el.dataset.rgLiveMarkup=next;if(focused){const same=Array.from(el.querySelectorAll("[data-action]")).find(b=>b.dataset.action===focused);same?.focus({preventScroll:true});}}}
async function refreshHomeLive(force=false){
 if(!state.user||state.isAdminAccount||state.isAdmin)return;
 const uid=state.user.id;if(homeLiveUser!==uid){homeLiveUser=uid;homeLiveAt=0;state.homeLive=null;}
 if(homeLiveBusy||(!force&&!homeLiveVisible())||(!force&&Date.now()-homeLiveAt<12000))return;
 if(!force&&activeInteraction())return;
 homeLiveBusy=true;homeLiveAt=Date.now();
 try{const r=await timedRead(()=>supabase.rpc("richgo_home_live_cards"),10000);if(state.user?.id!==uid)return;if(r.error||!r.data)throw r.error||new Error("Live cards unavailable");state.homeLive=Array.isArray(r.data)?r.data[0]:r.data;state.homeLiveError=false;if(state.homeLive?.last_upload&&state.lastUploadReceipt&&(state.homeLive.last_upload.id===state.lastUploadReceipt.id||Date.parse(state.homeLive.last_upload.created_at)>=Date.parse(state.lastUploadReceipt.created_at)))state.lastUploadReceipt=null;if(!activeInteraction())refreshLiveCardDom();}
 catch(e){if(state.user?.id===uid){state.homeLive=null;state.homeLiveError=true;if(!activeInteraction())refreshLiveCardDom();}}
 finally{homeLiveBusy=false;}
}
function openHomeGuide(){
 if(!state.user||state.isAdmin)return;
 closeModal();void ensureWelcomeGuide();state.homeGuideOpen=true;const thread=state.inboxThreads.find(t=>t.user_id===state.user.id&&t.thread_type==="support");state.page="inbox";state.activeThreadId=thread?.id||"";state.inboxListOnly=false;state.detailVideoId="";render();
}
function renderInboxUploadStatus(){
 if(state.isAdmin||state.isAdminAccount)return "";
 const a=state.lastUploadReceipt||state.homeLive?.last_upload;if(!a)return "";
 const pending=["pending","pending_review"].includes(a.status),approved=["approved","published"].includes(a.status),label=pending?"Waiting for admin review":approved?(a.mode==="original"?"Approved · published":"Approved · check reward"):a.status==="rejected"?"Not approved":a.status==="archived"?"Archived":"Status updated";
 return '<article class="rg-inbox-upload-status" role="status"><span class="rg-inbox-upload-mark">'+icon(pending?"list":approved?"check":"bell")+'</span><div><strong>'+esc(a.title||((a.media_type==="image"?"Photo":"Video")+" upload"))+'</strong><small>'+esc(label)+'</small></div><button type="button" class="text-button" data-action="home-review" data-id="'+(a.mode==="original"?"created":"videos")+'">View</button></article>';
}
const WELCOME_GUIDE="Welcome to RichGo! Here’s how to start earning:\n1. Install RichGo (optional) and request your $1 install bonus for review.\n2. Choose a paid video or photo to recreate.\n3. Upload your recreation for admin review.\n4. Claim approved rewards in Profile.\n5. Open Wallet to request a withdrawal.\nNeed help? Ask RichGo Support in this Inbox.";
let guideBusyFor="";
async function ensureWelcomeGuide(){
 const uid=state.user?.id;if(!uid||state.isAdminAccount||state.isAdmin||state.welcomeGuideAt||guideBusyFor===uid)return;
 guideBusyFor=uid;
 try{const r=await timedRead(()=>supabase.rpc("richgo_ensure_welcome_guide"),10000);if(state.user?.id!==uid||r.error||!r.data)return;state.welcomeGuideAt=r.data;if(state.page==="inbox"&&!activeInteraction())render();}
 catch{}finally{if(guideBusyFor===uid)guideBusyFor="";}
}

async function openHomeTask(id){if(!id||!state.user||state.isAdmin)return;closeModal();if(!state.videos.some(v=>v.id===id)||groupStatus("submissions")!=="ready")await loadData();const v=state.videos.find(x=>x.id===id&&x.status==="published"&&x.created_by!==state.user?.id&&!getVideoSubmission(x.id)&&hasPositiveReward(x));if(!v){toast("This task has changed. Choose another paid task.","info");await refreshHomeLive(true);return;}await openVideoModal(v.id,false);}
async function claimHomeReward(button){if(!state.user||state.isAdminAccount||state.isAdmin||state.homeLive?.claim?.submission_id!==button.dataset.id)return;button.disabled=true;try{const r=await supabase.rpc("richgo_claim_recreation",{p_submission_id:button.dataset.id});if(r.error)throw r.error;const e=Array.isArray(r.data)?r.data[0]:r.data;if(!e||!["available","paid"].includes(e.status))throw new Error("Claim not confirmed.");state.homeLive=null;await refreshHomeLive(true);await loadData();toast(money(e.amount,e.currency)+" added to your wallet.","success");}catch(e){toast(e.message||"Claim failed.","error");await refreshHomeLive(true);}finally{button.disabled=false;}}
async function openHomeUpdateEditor(){if(!state.isAdmin)return;const r=await supabase.from("richgo_home_update").select("title,body,action,enabled").eq("id",true).single();if(r.error||!r.data){toast(r.error?.message||"Home updates unavailable.","error");return;}const a=r.data;modal('<h2>Home update</h2><p class="panel-intro">Publish one current, accurate announcement for creators.</p><form id="home-update-form" class="form-stack"><label>Title<input name="title" maxlength="48" value="'+esc(a.title)+'" required></label><label>Message<textarea name="body" rows="3" maxlength="120" required>'+esc(a.body)+'</textarea></label><label>Action<select name="action">'+[["inbox","Inbox"],["tasks","Paid tasks"],["wallet","Wallet"],["none","Read more"]].map(([k,t])=>'<option value="'+k+'" '+(a.action===k?"selected":"")+'>'+t+'</option>').join("")+'</select></label><label class="rg-exclusive-checkbox"><input type="checkbox" name="enabled" value="1" '+(a.enabled?"checked":"")+'><span>Show announcement</span></label><button type="submit" class="btn btn-primary btn-full">Save update</button></form>',false,true);}
async function saveHomeUpdate(form){if(!state.isAdmin)throw new Error("Admin access required.");const d=new FormData(form),title=String(d.get("title")||"").trim(),body=String(d.get("body")||"").trim(),action=String(d.get("action")||"none");if(!title||title.length>48||!body||body.length>120||!["inbox","tasks","wallet","none"].includes(action))throw new Error("Enter a valid announcement.");setBusy(form,true,"Saving…");try{const r=await supabase.from("richgo_home_update").update({title,body,action,enabled:d.get("enabled")==="1",updated_at:new Date().toISOString()}).eq("id",true).select("id").single();if(r.error||!r.data)throw r.error||new Error("Save not confirmed.");closeModal();toast("Home and Notifications update saved.","success");}finally{setBusy(form,false);}}
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;});
window.addEventListener("appinstalled",()=>{installPrompt=null;try{localStorage.setItem("richgo-install-completed","1");}catch(e){}if(state.user&&["settings","videos"].includes(state.page)&&!root.querySelector(".modal"))render();});
if(isRichGoInstalled())try{localStorage.setItem("richgo-install-completed","1");}catch(e){}
async function installRichGo(){if(isRichGoInstalled()){toast("RichGo is already installed.","info");return;}if(installPrompt){const p=installPrompt;installPrompt=null;await p.prompt();await p.userChoice;return;}modal('<h2>Install RichGo</h2><p>Android: browser menu → Install app or Add to Home screen. iPhone: Share → Add to Home Screen.</p><p>Then open the installed app and chat with RichGo to verify your $1 bonus.</p><button class="btn btn-primary btn-full" data-action="close-modal">Got it</button>',false,true);}
async function claimInstallBonus(){if(!state.user||state.isAdminAccount||!isRichGoInstalled()){toast("Open the installed RichGo app to request your bonus.","info");return;}if(!state.bonusReady){toast("Install rewards are temporarily unavailable.","info");return;}let c=myInstallClaim();if(!c){const r=await supabase.rpc("richgo_request_install_bonus");if(r.error){toast(r.error.message||"Could not send claim.","error");return;}c=Array.isArray(r.data)?r.data[0]:r.data;if(!c?.thread_id){toast("Bonus request not confirmed.","error");return;}}state.activeThreadId=c.thread_id;state.page="inbox";state.inboxListOnly=false;await loadData();render();}
function adminInstallClaimPanel(threadId){if(!state.isAdmin)return "";const c=(state.bonusClaims||[]).find(c=>c.thread_id===threadId);if(!c)return "";return '<section class="rg-bonus-review"><div><strong>Install bonus · $1</strong><small>Installed app mode (reported; verify manually)</small>'+statusBadge(c.status)+'</div>'+(c.status==="pending"?'<div class="rg-bonus-review-actions"><button class="btn btn-primary btn-small" data-action="review-install-bonus" data-id="'+esc(c.user_id)+'" data-approve="true">Approve $1</button><button class="btn btn-soft btn-small" data-action="review-install-bonus" data-id="'+esc(c.user_id)+'" data-approve="false">Reject</button></div>':'')+'</section>';}
async function reviewInstallBonus(button){if(!state.isAdmin)return;const approve=button.dataset.approve==="true";if(!confirm(approve?"Verify this creator and credit the one-time $1 bonus?":"Reject this bonus request?"))return;button.disabled=true;try{const r=await supabase.rpc("richgo_review_install_bonus",{p_user_id:button.dataset.id,p_approve:approve});if(r.error)throw r.error;const c=Array.isArray(r.data)?r.data[0]:r.data;if(!c||c.status!==(approve?"approved":"rejected"))throw new Error("Review not confirmed.");await loadData();render();toast(approve?"$1 bonus credited.":"Bonus rejected.","success");}catch(e){toast(e.message||"Review failed.","error");button.disabled=false;}}
function openEarnGuide(){modal('<h2>How to earn with RichGo</h2><p class="panel-intro">Create your own version. Earn when approved.</p><div class="rg-earn-steps">'+[["1","Pick a paid task","Choose a video or photo with a reward. Free posts are not paid tasks."],["2","Recreate it","Read the instructions. Create your own photo or video using content you have rights to."],["3","Submit for review","Tap Recreate, upload matching media and submit. Track progress in your profile."],["4","Claim your reward","After approval, tap Claim in your profile. The reward is added to your wallet."]].map(([n,t,d])=>'<article><b>'+n+'</b><div><strong>'+t+'</strong><p>'+d+'</p></div></article>').join("")+'</div><button class="btn btn-primary btn-full" data-action="finish-earn-guide">Explore paid tasks</button>',false,true);}
function renderSettingsPage() {
  const profile = state.profile || {};
  const avatar = (state.profileAvatarUrl||profile.avatar_url) ? '<img src="'+esc(state.profileAvatarUrl||profile.avatar_url)+'" alt="Profile avatar">' : '<span>'+esc((profile.full_name||"R").trim().charAt(0).toUpperCase())+'</span>';
  function settingRow(key,title,description,enabled) {
    return '<div class="settings-toggle-row"><span><strong>'+title+'</strong><small>'+description+'</small></span><button type="button" class="settings-switch '+(enabled?'is-on':'')+'" role="switch" aria-checked="'+(enabled?'true':'false')+'" aria-label="'+title+'" data-action="toggle-preference" data-setting="'+key+'"><i></i></button></div>';
  }
  const adminLinks=state.isAdmin?'<section class="rich-settings-card rg-admin-settings-tools"><div class="rich-settings-section-head"><h2>Administration</h2></div>'+[
    ["bell","Home update","Announcements & offers","edit-home-update",""],
    ["grid","Media library","Videos and photos","admin-dashboard-link","published"],
    ["list","Member uploads","Review original posts","navigate","original-reviews"],
    ["users","User preview","View the creator experience","toggle-admin-view",""]
  ].map(([glyph,title,sub,action,page])=>'<button type="button" class="rg-admin-settings-row" data-action="'+action+'"'+(page?' data-page="'+page+'"':'')+'><span class="rich-settings-link-icon">'+icon(glyph)+'</span><span><strong>'+title+'</strong><small>'+sub+'</small></span><span aria-hidden="true">›</span></button>').join("")+'</section>':"";
  return '<section class="rich-settings-page'+(state.isAdmin?' rg-admin-settings-page':'')+'"><div class="rich-settings-head"><button class="rg-settings-back" data-action="navigate" data-page="profile" aria-label="Back to profile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><h1>Settings</h1></div>'+
    '<section class="rich-settings-card rich-account-card"><div class="rich-settings-section-head"><div><h2>Personal information</h2></div><button class="settings-edit-btn rg-settings-pencil" data-action="edit-account" aria-label="Edit profile">'+icon("edit")+'</button></div><div class="rich-account-summary"><button class="rg-account-avatar-button" type="button" data-action="edit-account" aria-label="Change profile picture"><span class="rg-account-avatar-circle">'+avatar+'</span><span class="rg-avatar-camera" aria-hidden="true">'+icon("camera")+'</span></button><div><strong>'+esc(profile.full_name||"RichGo Creator")+'</strong><small>'+esc(state.user.email||"")+'</small><small>Member since '+esc(dateText(profile.created_at||state.user.created_at))+'</small></div></div></section>'+
    adminLinks+
    '<section class="rich-settings-card"><div class="rich-settings-section-head"><div><h2>App experience</h2></div></div>'+
      settingRow("showWalletBalance","Show wallet balance","Display your balance in the top header.",state.preferences.showWalletBalance)+
      settingRow("compactFeed","Compact feed","Reduce spacing in the Home feed.",state.preferences.compactFeed)+
      settingRow("reduceMotion","Reduce motion","Minimize interface animations.",state.preferences.reduceMotion)+
    '</section>'+
    '<section class="rich-settings-card rich-settings-link-row"><span class="rich-settings-link-icon">'+icon("wallet")+'</span><span><strong>Wallet & withdrawals</strong><small>Available balance: '+(state.usdWalletReady?money(balance(),state.walletCurrency||"USD"):pendingBalanceMarkup())+'</small></span><button data-action="navigate" data-page="wallet" aria-label="Open wallet">›</button></section>'+
    '<section class="rich-settings-card rich-settings-link-row"><span class="rich-settings-link-icon">'+icon("lock")+'</span><span><strong>Password & security</strong><small>Receive a secure password reset link by email.</small></span><button data-action="change-password" aria-label="Change password">›</button></section>'+
    (!knownInstalled()?'<section class="rich-settings-card rich-settings-link-row"><span class="rich-settings-link-icon rg-settings-brand-icon"><img src="/assets/mark.svg" width="32" height="32" alt="RichGo"></span><span><strong>Download app</strong><small>Install RichGo on your phone</small></span><button data-action="install-richgo" aria-label="Download RichGo app">›</button></section>':'')+
    '<section class="rich-settings-card rich-settings-link-row"><span class="rich-settings-link-icon">'+icon("video")+'</span><span><strong>How to earn</strong><small>Learn about paid recreation and review.</small></span><button data-action="open-earn-guide" aria-label="How to earn">›</button></section>'+
    '<section class="rich-settings-card rich-settings-link-row signout-row"><span class="rich-settings-link-icon">'+icon("logout")+'</span><span><strong>Sign out</strong><small>Sign out of RichGo on this device.</small></span><button data-action="logout" aria-label="Sign out">›</button></section></section>';
}
function creatorAvatarMarkup(member, className) {
  const name = member.display_name || "Creator";
  const photo = member.avatar_url
    ? '<img src="' + esc(member.avatar_url) + '" alt="' + esc(name) + '" loading="lazy">'
    : '<span aria-hidden="true">' + esc(name.trim().charAt(0).toUpperCase()) + '</span>';
  return '<span class="' + className + '">' + photo + '</span>';
}
function renderCreatorHighlights(){
 const all=(state.leaderboard||[]).filter(m=>!m.isDemo);
 const items=(state.creatorHighlights||[]).map(h=>({h,m:all.find(m=>m.creator_id===h.user_id)})).filter(x=>x.m);
 if(!items.length)return "";
 return '<section class="rg-reward-section rg-featured-section"><div class="rg-reward-heading"><h2>Featured creators</h2><span>Admin-reported</span></div><p class="rg-featured-note">Admin-entered figures, separate from verified RichGo earnings and rank.</p><div class="rg-rank-list">'+items.map(({h,m})=>'<article class="rg-rank-row rg-featured-row"><span class="rg-rank-position" aria-label="Featured position '+h.featured_position+'">#'+h.featured_position+'</span>'+creatorAvatarMarkup(m,"rg-rank-avatar")+'<div class="rg-rank-person"><button class="rg-rank-profile" data-action="open-creator-profile" data-creator-id="'+esc(m.creator_id)+'"><strong>'+esc(m.display_name||"Creator")+'</strong></button><small>'+Number(h.reported_followers).toLocaleString("en-US")+' reported followers</small></div><div class="rg-rank-actions"><strong class="rg-rank-amount">'+money(h.reported_earnings_usd,"USD")+'</strong><small class="rg-featured-note">Reported</small>'+(state.isAdmin?'<button class="rg-rank-follow rg-admin-compact-action" data-action="edit-creator-highlight" data-id="'+esc(h.user_id)+'" aria-label="Edit" title="Edit">'+adminActionGlyph("Edit")+'</button>':'')+'</div></article>').join("")+'</div></section>';
}
function openCreatorHighlight(id=""){
 if(!state.isAdmin||!state.highlightsReady)return;
 const people=(state.profiles||[]).filter(p=>p.role==="user");
 if(!people.length){toast("No creator accounts yet.","info");return;}
 const existing=state.creatorHighlights.find(h=>h.user_id===id);
 const choices=people.map(p=>'<label class="rg-creator-choice" data-search="'+esc((p.full_name||"Creator").toLowerCase())+'"><input type="radio" name="user_id" required value="'+esc(p.id)+'" '+(p.id===id?"checked":"")+'><span>'+esc(p.full_name||"Creator")+'</span></label>').join("");
 modal('<h2>'+(existing?"Edit":"Add")+' creator highlight</h2><p class="panel-intro">Enter factually supported figures. They will be labeled Admin-reported and never alter the real wallet or ranking.</p><form id="creator-highlight-form" class="form-stack"><label>Find creator<input type="search" data-role="highlight-search" placeholder="Search by name"></label><div class="rg-creator-choice-list">'+choices+'</div><div class="form-two"><label>Featured position<input name="featured_position" type="number" min="1" max="1000000" step="1" required value="'+(existing?.featured_position||1)+'"></label><label>Reported followers<input name="reported_followers" type="number" min="0" max="1000000000" step="1" required value="'+(existing?.reported_followers??0)+'"></label></div><label>Reported earnings (USD)<input name="reported_earnings_usd" type="number" min="0" max="1000000000" step=".01" required value="'+(existing?.reported_earnings_usd??0)+'"></label><label class="rg-exclusive-checkbox"><input type="checkbox" name="confirmed" value="yes" required><span>I confirm the figures are accurate and supported.</span></label><button type="submit" class="btn btn-primary btn-full">Save highlight</button>'+(existing?'<button type="button" class="btn btn-soft" data-action="remove-creator-highlight" data-id="'+esc(id)+'">Remove highlight</button>':'')+'</form>',true,true);
}
async function saveCreatorHighlight(form){
 if(!state.isAdmin)throw new Error("Admin access required.");
 const d=new FormData(form),uid=String(d.get("user_id")||""),position=Number(d.get("featured_position")),followers=Number(d.get("reported_followers")),earned=Number(d.get("reported_earnings_usd"));
 if(d.get("confirmed")!=="yes"||!state.profiles.some(p=>p.id===uid&&p.role==="user"))throw new Error("Choose a real creator and confirm the figures.");
 if(!Number.isInteger(position)||position<1||position>1000000||!Number.isInteger(followers)||followers<0||followers>1e9||!Number.isFinite(earned)||earned<0||earned>1e9||Math.abs(earned*100-Math.round(earned*100))>1e-6)throw new Error("Enter valid reported figures.");
 const data={featured_position:position,reported_followers:followers,reported_earnings_usd:earned},exists=state.creatorHighlights.some(h=>h.user_id===uid);
 setBusy(form,true,"Saving…");try{const r=exists?await supabase.from("richgo_creator_highlights").update(data).eq("user_id",uid).select("user_id").single():await supabase.from("richgo_creator_highlights").insert({user_id:uid,...data}).select("user_id").single();if(r.error||!r.data)throw r.error||new Error("Save not confirmed.");closeModal();await loadData();toast("Creator highlight saved.","success");}finally{setBusy(form,false);}
}
function rankedRichGoCreators(){return (state.leaderboard||[]).filter(x=>!x.isDemo&&x.creator_id).slice().sort((x,y)=>Number(y.total_earned||0)-Number(x.total_earned||0)||Number(y.follower_count||0)-Number(x.follower_count||0)||String(x.joined_at||"").localeCompare(String(y.joined_at||""))||String(x.creator_id).localeCompare(String(y.creator_id)));}
function unitedLeaderboard(){
 const real=rankedRichGoCreators().map(x=>({...x,partner:false})),network=(state.partnerCreators||[]).map(p=>({...p,partner:true,creator_id:"partner:"+p.id,avatar_url:state.partnerMedia?.[p.id]?.avatar||"",cover_url:state.partnerMedia?.[p.id]?.cover||"",joined_at:p.created_at}));
 return [...real,...network].sort((x,y)=>Number(y.total_earned||0)-Number(x.total_earned||0)||Number(y.follower_count||0)-Number(x.follower_count||0)||String(x.joined_at||"9999").localeCompare(String(y.joined_at||"9999"))||String(x.creator_id).localeCompare(String(y.creator_id)));
}
const NETWORK_BUCKET="richgo-network-media";
async function networkMediaFor(rows){
 const [avatars,covers]=await Promise.all([signedMediaBatch(NETWORK_BUCKET,rows,"avatar_path"),signedMediaBatch(NETWORK_BUCKET,rows,"cover_path")]);
 return Object.fromEntries(rows.map(p=>[p.id,{avatar:avatars[p.id]||"",cover:covers[p.id]||""}]));
}
function networkPhotoPicker(kind,current){
 return '<label class="rg-network-picker rg-network-avatar-picker"><div class="rg-network-preview avatar" data-existing="'+esc(current||"")+'">'+(current?'<img src="'+esc(current)+'" alt="Profile picture">':'<span>'+icon("user")+'</span>')+'<span class="rg-network-camera">'+icon("camera")+'</span></div><input type="file" name="avatar_file" accept="image/jpeg,image/png,image/webp" aria-label="Select profile picture" class="rg-visually-hidden-file"><strong>Profile picture</strong><small>Tap to change · optional</small></label>';
}
function openPartnerCreator(id=""){
 if(!state.isAdmin||!state.partnersReady)return;
 const p=state.partnerCreators.find(x=>x.id===id),media=state.partnerMedia?.[id]||{};
 modal('<h2>'+(p?"Edit network creator":"Add network creator")+'</h2><form id="partner-creator-form" class="form-stack" data-id="'+esc(id)+'"><div class="rg-network-image-grid">'+networkPhotoPicker("avatar",media.avatar)+'</div><label>Pick a name<input name="display_name" maxlength="80" required placeholder="Creator name" value="'+esc(p?.display_name||"")+'"></label><label>Source application<input name="source_app" maxlength="80" required placeholder="Creator network source" value="'+esc(p?.source_app||"")+'"></label><div class="form-two"><label>Earnings (USD)<input name="total_earned" type="number" min="0" max="1000000000" step=".01" required value="'+(p?.total_earned||0)+'"></label><label>Followers<input name="follower_count" type="number" min="0" max="1000000000" step="1" required value="'+(p?.follower_count||0)+'"></label></div><small>Rank is calculated automatically by earnings, then followers.</small><label class="rg-exclusive-checkbox"><input type="checkbox" name="confirmed" required><span>These figures match actual network records. I have permission to use the selected images.</span></label><button type="submit" class="btn btn-primary btn-full">Save</button>'+(p?'<button type="button" class="btn btn-soft" data-action="remove-partner-creator" data-id="'+esc(id)+'">Remove</button>':'')+'</form>',true,true);
}
function validNetworkPhoto(file){return !file||!file.size||(["image/jpeg","image/png","image/webp"].includes(file.type)&&file.size<=5*1024*1024);}
async function savePartnerCreator(form){
 if(!state.isAdmin||!state.partnersReady)throw Error("Admin access required.");
 const uid=state.user.id,d=new FormData(form),old=state.partnerCreators.find(x=>x.id===form.dataset.id),id=old?.id||richgoUUID(),p={display_name:String(d.get("display_name")||"").trim(),source_app:String(d.get("source_app")||"").trim(),follower_count:Number(d.get("follower_count")),total_earned:Number(d.get("total_earned")),updated_at:new Date().toISOString()};
 if(!p.display_name||!p.source_app||!d.get("confirmed")||!Number.isInteger(p.follower_count)||p.follower_count<0||p.follower_count>1e9||!Number.isFinite(p.total_earned)||p.total_earned<0||p.total_earned>1e9||Math.abs(p.total_earned*100-Math.round(p.total_earned*100))>1e-6)throw Error("Enter valid, supported network figures.");
 const files=[["avatar",d.get("avatar_file")]];
 if(files.some(([,f])=>!validNetworkPhoto(f)))throw Error("Choose JPG, PNG or WebP images up to 5 MB.");
 const created=[],replaced=[];let saved=false;setBusy(form,true,"Saving…");
 try{
   for(const [kind,file] of files){if(!file?.size)continue;const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[file.type],path=id+"/"+kind+"/"+richgoUUID()+"."+ext;
    const r=await supabase.storage.from(NETWORK_BUCKET).upload(path,file,{contentType:file.type,upsert:false});if(r.error)throw r.error;created.push(path);p[kind+"_path"]=path;if(old?.[kind+"_path"])replaced.push(old[kind+"_path"]);
   }
   const r=old?await supabase.from("richgo_partner_creators").update(p).eq("id",id).select("*").single():await supabase.from("richgo_partner_creators").insert({...p,id,position:1,created_by:uid}).select("*").single();
   if(r.error||!r.data)throw r.error||Error("Save failed.");saved=true;
   if(replaced.length)try{await supabase.storage.from(NETWORK_BUCKET).remove(replaced);}catch{}
   if(state.user?.id!==uid)return;
   state.partnerCreators=[...state.partnerCreators.filter(x=>x.id!==id),r.data];
   const media=await networkMediaFor([r.data]);if(state.user?.id!==uid)return;state.partnerMedia={...state.partnerMedia,...media};closeModal();render();toast("Network creator saved.","success");
 }catch(e){if(!saved&&created.length)try{await supabase.storage.from(NETWORK_BUCKET).remove(created);}catch{}throw e;}finally{setBusy(form,false);}
}
async function refreshRewardBoard(){
 if(!state.user||state.loading||state.page!=="leaderboard"||activeInteraction()||document.hidden)return;const uid=state.user.id;
 const [real,partner]=await Promise.all([supabase.rpc("richgo_public_creators"),supabase.from("richgo_partner_creators").select("*")]);if(state.user?.id!==uid||state.page!=="leaderboard"||activeInteraction())return;
 if(real.error||partner.error)return;
 let changed=JSON.stringify(state.leaderboard)!==JSON.stringify(real.data||[])||JSON.stringify(state.partnerCreators)!==JSON.stringify(partner.data||[]);
 state.leaderboard=real.data||[];state.partnerCreators=partner.data||[];state.partnersReady=true;state.pageLoads.ranking="ready";
 const media=await networkMediaFor(state.partnerCreators);if(state.user?.id!==uid||state.page!=="leaderboard"||activeInteraction())return;
 if(JSON.stringify(state.partnerMedia)!==JSON.stringify(media))changed=true;state.partnerMedia=media;if(changed||root.querySelector(".rg-load-error,.rg-page-skeleton"))render();
}
function leaderboardAdminEdit(m,extra=""){
 if(!state.isAdmin)return "";
 return '<button type="button" class="rg-rank-admin-edit '+extra+'" data-action="manage-leaderboard-creator" data-creator-id="'+esc(m.creator_id)+'" aria-label="Manage '+esc(m.display_name||"creator")+'" title="Manage creator">'+adminActionGlyph("Edit")+'</button>';
}
function manageLeaderboardCreator(id){
 if(!state.isAdmin)return;
 const m=unitedLeaderboard().find(x=>x.creator_id===id);if(!m)return;
 if(m.partner){openPartnerCreator(m.id);return;}
 if(id===state.user?.id){dispatchAction({dataset:{action:"edit-account"}});return;}
 const p=state.profiles.find(x=>x.id===id&&x.role==="user");
 if(!p){toast("Creator details are loading. Open Members and try again.","info");return;}
 const row=(action,title,detail,glyph,disabled=false)=>'<button type="button" class="rg-admin-settings-row" data-action="'+action+'" data-id="'+esc(id)+'" '+(disabled?'disabled':'')+'><span class="rich-settings-link-icon">'+icon(glyph)+'</span><span><strong>'+title+'</strong><small>'+detail+'</small></span><span aria-hidden="true">›</span></button>';
 modal('<h2>'+esc(m.display_name||"Creator")+'</h2><p class="panel-intro">Verified earnings and actual followers remain tied to real account activity.</p><div class="rg-admin-settings-tools">'+row("manage-member-wallet","Wallet & bonus","Record an audited adjustment","wallet",!state.walletAdjustmentsReady)+row("edit-creator-target","Follower target","Set a private growth target","users")+row("edit-creator-highlight","Featured creator","Manage creator highlights","medal")+'</div>',false,true);
}
function publicCreatorPromo(){return '<article class="rg-profile-promo rg-creator-promo"><span class="rg-creator-promo-mark">'+dockIcon("crown")+'</span><h3>You could be No. 1.</h3><p>You can do it too. Start today, recreate a paid task and earn after approval.</p><div class="rg-creator-promo-actions"><button class="btn btn-primary" data-action="explore-paid-tasks">Start today</button><button class="btn btn-soft" data-action="open-earn-guide">How to start</button></div></article>';}
function renderLeaderboardPage(){
 const list=unitedLeaderboard(),selfId=state.user?.id,rank=new Map(list.map((x,i)=>[x.creator_id,i+1])),own=list.find(x=>x.creator_id===selfId),top=list.slice(0,3);
 function profile(m,html){return '<button class="rg-rank-profile" data-action="open-creator-profile" data-creator-id="'+esc(m.creator_id)+'" aria-label="View '+esc(m.display_name)+' profile">'+html+'</button>';}
 function source(m){return m.partner?'<small class="rg-partner-label">'+esc(m.source_app)+' · Creator network</small>':'';}
 function follow(m){if(state.isAdmin)return leaderboardAdminEdit(m)+(m.partner?'<button class="rg-mini-remove" data-action="remove-partner-creator" data-id="'+esc(m.id)+'" aria-label="Remove partner creator">×</button>':'');if(m.partner)return "";if(m.creator_id===selfId)return '<span class="rg-rank-you">You</span>';const yes=(state.followingIds||[]).includes(m.creator_id);return '<button class="rg-rank-follow '+(yes?'is-following':'')+'" data-action="toggle-follow" data-creator-id="'+esc(m.creator_id)+'" aria-pressed="'+yes+'">'+(yes?'Following':'Follow')+'</button>';}
 const podium=top.map((m,i)=>'<article class="rg-podium-card place-'+(i+1)+(m.cover_url?' has-network-cover':'')+'">'+(m.cover_url?'<img class="rg-network-card-cover" src="'+esc(m.cover_url)+'" alt="" loading="lazy">':'')+'<span class="rg-podium-medal">#'+(i+1)+'</span>'+leaderboardAdminEdit(m,"rg-podium-edit")+profile(m,creatorAvatarMarkup(m,"rg-podium-avatar"))+'<strong>'+esc(m.display_name||"Creator")+'</strong>'+source(m)+'<span class="rg-rank-amount">'+money(m.total_earned,"USD")+'</span></article>').join("");
 const rows=list.map((m,i)=>'<article class="rg-rank-row '+(m.creator_id===selfId?'is-self':'')+'"><span class="rg-rank-position">#'+(i+1)+'</span>'+profile(m,creatorAvatarMarkup(m,"rg-rank-avatar"))+'<div class="rg-rank-person">'+profile(m,'<strong>'+esc(m.display_name||"Creator")+'</strong>')+'<small>'+Number(m.follower_count||0).toLocaleString("en-US")+' followers</small>'+source(m)+'</div><div class="rg-rank-actions"><strong class="rg-rank-amount">'+money(m.total_earned,"USD")+'</strong>'+follow(m)+'</div></article>').join("");
 return '<section class="rg-rewards-page"><section class="rg-your-rank"><div class="rg-rank-icon">'+dockIcon("crown")+'</div><div class="rg-your-rank-copy"><small>Your rank</small><strong>'+(own?'#'+rank.get(selfId):'Not ranked yet')+'</strong></div>'+(own?'<strong class="rg-rank-amount">'+money(own.total_earned,"USD")+'</strong>':'')+'</section>'+(top.length?'<section class="rg-reward-section"><div class="rg-reward-heading"><h2>Top creators</h2><span>Top '+top.length+'</span></div><div class="rg-podium count-'+top.length+'">'+podium+'</div></section><section class="rg-reward-section"><div class="rg-reward-heading"><h2>Leaderboard</h2><span>'+list.length+' creators</span></div><div class="rg-rank-list">'+rows+'</div></section>':emptyState("No creator rankings yet","Rankings will appear when creators earn rewards.","","crown"))+'</section>';
}

function renderPublicCreatorPage() {
  const gate=pageLoadGate("public-creator");if(gate)return '<section class="public-creator-page"><header class="rg-wallet-toolbar">'+roundBack("navigate","leaderboard")+'</header>'+gate+'</section>';
  const member=unitedLeaderboard().find(item=>item.creator_id===state.publicCreatorId);
  if(member?.partner)return '<section class="public-creator-page"><header class="rg-wallet-toolbar">'+roundBack("navigate","leaderboard")+'</header><div class="rg-network-public-card">'+(member.cover_url?'<img class="rg-network-profile-cover" src="'+esc(member.cover_url)+'" alt="Creator cover">':'')+'<div class="public-creator-hero">'+creatorAvatarMarkup(member,"public-creator-avatar")+'<div><h1>'+esc(member.display_name)+'</h1><p>'+esc(member.source_app)+' · Creator network</p></div></div><div class="public-creator-stats"><article><strong>'+money(member.total_earned,"USD")+'</strong><small>Network earnings</small></article><article><strong>'+Number(member.follower_count).toLocaleString("en-US")+'</strong><small>Followers</small></article><article><strong>#'+(unitedLeaderboard().findIndex(x=>x.creator_id===member.creator_id)+1)+'</strong><small>Rank</small></article></div></div>'+publicCreatorPromo()+'</section>';
  if(!member)return '<section class="public-creator-page"><header class="rg-wallet-toolbar">'+roundBack("navigate","leaderboard")+'</header>'+emptyState("Creator unavailable","This profile is no longer available.",'<button class="btn btn-primary" data-action="navigate" data-page="leaderboard">Back to rewards</button>',"users")+'</section>';
  const isSelf=member.creator_id===state.user.id;
  const avatar=member.avatar_url?'<img src="'+esc(member.avatar_url)+'" alt="'+esc(member.display_name||"Creator")+'">':'<span>'+esc((member.display_name||"Creator").trim().charAt(0).toUpperCase())+'</span>';
  return '<section class="public-creator-page"><header class="rg-wallet-toolbar">'+roundBack("navigate","leaderboard")+'</header><div class="public-creator-hero"><div class="public-creator-avatar">'+avatar+'</div><div><h1>'+esc(member.display_name||"Creator")+'</h1><p>RichGo creator'+(isSelf?' · You':'')+'</p></div></div><div class="public-creator-stats"><article><strong>'+money(member.total_earned,"USD")+'</strong><small>Total earned</small></article><article><strong>'+Number(member.follower_count||0).toLocaleString("en-US")+'</strong><small>Followers</small></article><article><strong>'+Number(member.approved_videos||0).toLocaleString("en-US")+'</strong><small>Approved videos</small></article></div>'+(isSelf?'':'<button class="btn btn-primary" data-action="toggle-follow" data-creator-id="'+esc(member.creator_id)+'">'+(state.followingIds.includes(member.creator_id)?'Following':'Follow creator')+'</button>')+''+publicCreatorPromo()+'</section>';
}
function renderPageContent() {
  const gate=pageLoadGate(state.page);if(gate)return gate;
  if(state.page==="creator-studio")return renderCreatePage();
  if (state.page === "overview") return renderOverview();
  if (state.page === "videos") return renderVideosPage();
  if (state.page === "create") return renderCreatePage();
  if (state.page === "submissions") return renderSubmissionsPage();
  if (state.page === "inbox") return renderInboxPage();
  if (state.page === "notifications") return renderNotificationsPage();
  if (state.page === "settings") return renderSettingsPage();
  if (state.page === "wallet") return renderWalletPage();
  if (state.page === "leaderboard") return renderLeaderboardPage();
  if (state.page === "public-creator") return renderPublicCreatorPage();
  if (state.page === "withdrawals" && state.isAdmin) return renderWithdrawalsPage();
  if (state.page === "earnings" && state.isAdmin) return renderEarningsPage();
  if (state.page === "members" && state.isAdmin) return renderMembersPage();
  if (state.page === "original-reviews" && state.isAdmin) return renderOriginalReviewsPage();
  if (state.page === "profile") return state.isAdmin?renderOverview():renderProfilePage();
  state.page = "videos";
  return renderPageContent();
}
function applyPreferences() {
  try { state.preferences = Object.assign({}, state.preferences, JSON.parse(localStorage.getItem("richgo-preferences") || "{}")); } catch (error) {}
  document.documentElement.classList.toggle("richgo-reduce-motion", !!state.preferences.reduceMotion);
  document.documentElement.classList.toggle("richgo-compact-feed", !!state.preferences.compactFeed);
}
function savePreferences() {
  try { localStorage.setItem("richgo-preferences", JSON.stringify(state.preferences)); } catch (error) {}
  document.documentElement.classList.toggle("richgo-reduce-motion", !!state.preferences.reduceMotion);
  document.documentElement.classList.toggle("richgo-compact-feed", !!state.preferences.compactFeed);
}
function syncSignInViewport(){const view=window.visualViewport;const h=Math.floor(view?.height||window.innerHeight);if(h>0){document.documentElement.style.setProperty("--rg-auth-height",h+"px");document.documentElement.style.setProperty("--rg-auth-offset",Math.floor(view?.offsetTop||0)+"px");document.documentElement.classList.toggle("rg-auth-short-viewport",h<465);}}
window.visualViewport?.addEventListener("resize",syncSignInViewport,{passive:true});window.visualViewport?.addEventListener("scroll",syncSignInViewport,{passive:true});window.addEventListener("resize",syncSignInViewport,{passive:true});
function render() {
  applyPreferences();
  if (!state.user || state.authMode === "reset" || state.authMode==="confirm-email") { root.innerHTML = authMarkup(); syncSignInViewport(); return; }
  if(state.profileLoadStatus==="loading"){root.innerHTML='<main class="rg-account-loading">'+pageSkeleton("account")+'</main>';return;}
  if(state.profileLoadStatus==="error"){root.innerHTML='<main class="rg-account-loading">'+pageLoadError("account")+'</main>';return;}
  const currentRoute=history.state&&history.state.richgoRoute;
  const nextRoute=getAppRoute();
  if(currentRoute&&JSON.stringify(currentRoute)!==JSON.stringify(nextRoute)) pushAppRoute(nextRoute);
  saveAppRoute();
  if(state.pendingDetailRoute||state.detailVideoId){
    const gate=pageLoadGate("detail");
    if(gate){root.innerHTML='<main class="rg-detail-load-frame"><header class="rg-wallet-toolbar">'+roundBack("detail-loading-back")+'</header>'+gate+'</main>';return;}
    if(state.pendingDetailRoute){const id=state.pendingDetailRoute;state.pendingDetailRoute="";if(state.videos.some(v=>v.id===id))state.detailVideoId=id;else{root.innerHTML='<main class="rg-detail-load-frame"><header class="rg-wallet-toolbar">'+roundBack("detail-loading-back")+'</header>'+emptyState("Post unavailable","This post is no longer available.","","video")+'</main>';return;}}
    if(state.detailVideoId){root.innerHTML=renderCreatorDetailPage();return;}
  }
  root.innerHTML = shellMarkup();
  queueMicrotask(()=>refreshHomeLive().catch(()=>{}));
  if (state.page === "inbox") { const list=root.querySelector(".inbox-message-list"); if(list) list.scrollTop=list.scrollHeight; }
}
function cleanRecreationName(value,fallback,max){const normalized=String(value||"").replace(/\s+/g," ").trim()||fallback;return Array.from(normalized).slice(0,max).join("");}
function recreationTitle(video,creator){const suffix=" — V2 — "+cleanRecreationName(creator,"RichGo Creator",60);return cleanRecreationName(video?.title,"Creator upload",180-Array.from(suffix).length)+suffix;}
function submissionDisplayTitle(item,video,creator){
  const stored=String(item?.note||"").match(/^Title:\s*([^\r\n]+)/)?.[1]?.trim();
  return item?.title||item?.submission_title||stored||(video?video.title:"Creator upload");
}
function detailCreatorName(video){const creator=(state.leaderboard||[]).find(v=>v.creator_id===video.created_by&&!v.isDemo);const profile=(state.profiles||[]).find(p=>p.id===video.created_by);return creator?.display_name||profile?.full_name||(state.user?.id===video.created_by?state.profile?.full_name:"")||"RichGo creator";}
// Shared, bilingual recreation instructions. No translation service or external data transfer.
const RECREATION_GUIDES={
 video:{
  en:[["Watch the reference carefully","Watch the entire video twice. Note every scene, action, shot order, duration and important visual detail."],["Match the camera setup","Use the same camera angle, height, distance, orientation and framing. Match the lighting and background as closely as practical."],["Recreate the performance","Match the expressions, gestures, body movements, acting, timing and delivery as closely as possible. Use similar props and styling when required, and record your own performance."],["Match the edit","Keep the same scene order, pacing, cuts, transitions and timing. Use only footage, dialogue and audio you have permission to use; do not upload the reference file itself."],["Review side by side","Compare your video against the reference before submitting. Check focus, sound, framing and every important action. Retake any shot that does not match."],["Submit the final video","Upload your own complete version in the correct format. Follow any additional task-specific requirements below."]],
  bn:[["রেফারেন্স ভিডিও ভালো করে দেখুন","পুরো ভিডিওটি দুইবার দেখুন। প্রতিটি দৃশ্য, কাজ, শটের ক্রম, সময় এবং গুরুত্বপূর্ণ ভিজ্যুয়াল খেয়াল করুন।"],["ক্যামেরা সেটআপ মিলিয়ে নিন","একই ক্যামেরা অ্যাঙ্গেল, উচ্চতা, দূরত্ব, ভিডিওর দিক ও ফ্রেমিং রাখুন। আলো ও ব্যাকগ্রাউন্ড যতটা সম্ভব মিলিয়ে নিন।"],["অভিনয় ও কাজ মিলিয়ে করুন","মুখের অভিব্যক্তি, অঙ্গভঙ্গি, শরীরের নড়াচড়া, অভিনয়, সময় ও উপস্থাপনা যতটা সম্ভব হুবহু মিলিয়ে করুন। প্রয়োজনমতো একই ধরনের প্রপস ও স্টাইলিং রাখুন এবং নিজের অভিনয় নিজে রেকর্ড করুন।"],["এডিটিং মিলিয়ে নিন","দৃশ্যের ক্রম, গতি, কাট, ট্রানজিশন এবং সময় মিলিয়ে এডিট করুন। কেবল অনুমতি আছে এমন ফুটেজ, সংলাপ ও অডিও ব্যবহার করুন; মূল ভিডিও ফাইলটাই আপলোড করবেন না।"],["পাশাপাশি মিলিয়ে দেখুন","জমা দেওয়ার আগে নিজের ভিডিও ও রেফারেন্স পাশাপাশি মিলিয়ে দেখুন। ফোকাস, শব্দ, ফ্রেমিং এবং প্রতিটি গুরুত্বপূর্ণ কাজ পরীক্ষা করুন। কোনো শট না মিললে আবার রেকর্ড করুন।"],["চূড়ান্ত ভিডিও জমা দিন","সঠিক ফরম্যাটে নিজের সম্পূর্ণ ভিডিও আপলোড করুন। নিচে কোনো টাস্ক-নির্দিষ্ট নির্দেশনা থাকলে সেটিও অনুসরণ করুন।"]]
 },
 image:{
  en:[["Study the reference photo","Check the composition, subject, pose, expressions, camera position, lighting and background."],["Match the camera angle","Keep the same angle, height, distance, framing and orientation. Match the lighting and background as closely as you can."],["Match the pose and expression","Recreate the same pose, hand position, body angle, expression and presentation. Identical clothing is not required: a similar outfit, styling and overall appearance are fine."],["Make your own photo","Take a new, original photo with the required visual style. Use only props or content you have permission to use; never submit the reference image itself."],["Compare and submit","Compare the two photos side by side. Make sure the key visual elements match, the image is clear, and the final upload meets the task instructions."]],
  bn:[["রেফারেন্স ছবিটি ভালো করে দেখুন","ছবির কম্পোজিশন, বিষয়, পোজ, অভিব্যক্তি, ক্যামেরার অবস্থান, আলো ও ব্যাকগ্রাউন্ড খেয়াল করুন।"],["ক্যামেরা অ্যাঙ্গেল মিলিয়ে নিন","একই অ্যাঙ্গেল, উচ্চতা, দূরত্ব, ফ্রেমিং ও ছবির দিক রাখুন। আলো ও ব্যাকগ্রাউন্ড যতটা সম্ভব মিলিয়ে নিন।"],["পোজ এবং অভিব্যক্তি মিলিয়ে করুন","একই পোজ, হাতের অবস্থান, শরীরের কোণ, মুখের অভিব্যক্তি ও উপস্থাপনা মিলিয়ে ছবি তুলুন। হুবহু একই পোশাক জরুরি নয়; একই ধরনের পোশাক, স্টাইলিং ও সামগ্রিক লুক হলেই হবে।"],["নিজের ছবি তুলুন","নির্ধারিত ভিজ্যুয়াল স্টাইলে নতুন ও নিজস্ব ছবি তুলুন। কেবল অনুমতি আছে এমন উপকরণ বা কনটেন্ট ব্যবহার করুন; মূল ছবিটি সরাসরি জমা দেবেন না।"],["তুলনা করে জমা দিন","দুইটি ছবি পাশাপাশি মিলিয়ে দেখুন। গুরুত্বপূর্ণ ভিজ্যুয়ালগুলো মিলেছে, ছবি পরিষ্কার এবং টাস্কের শর্ত পূরণ হয়েছে কি না দেখে চূড়ান্ত ছবি আপলোড করুন।"]]
 }
};
const KNOWN_RECREATION_TRANSLATIONS={
 "Watch this approved community recreation and create your own version.":"অনুমোদিত এই কমিউনিটি রিক্রিয়েশনটি দেখুন এবং নিজের সংস্করণ তৈরি করুন।",
 "Watch the video, read the description and create your own original version. Upload your recreation for admin review.":"ভিডিও দেখুন, বিবরণ পড়ুন এবং নিজের মৌলিক সংস্করণ তৈরি করুন। অ্যাডমিন রিভিউয়ের জন্য নিজের তৈরি ভিডিও আপলোড করুন।",
 "Study the photo, read the description and create an original recreation. Upload your own photo for admin review.":"ছবিটি দেখুন, বিবরণ পড়ুন এবং নতুন করে নিজের ছবি তৈরি করুন। অ্যাডমিন রিভিউয়ের জন্য নিজের ছবি আপলোড করুন।"
};
function knownRecreationTranslation(text){const key=String(text||"").trim();return Object.hasOwn(KNOWN_RECREATION_TRANSLATIONS,key)?KNOWN_RECREATION_TRANSLATIONS[key]:"";}
function recreationGuideNotes(video,lang){
 const en=String(video.instructions||"").trim(),bn=String(video.instructions_bn||"").trim()||knownRecreationTranslation(en);
 if(!en&&!bn)return "";
 if(lang==="bn")return '<div class="rg-guide-note"><strong>টাস্কের অতিরিক্ত নির্দেশনা</strong>'+(bn?'<p lang="bn">'+esc(bn)+'</p>':'<p lang="en">'+esc(en)+'</p><small>উপরের অতিরিক্ত নির্দেশনাটি মূল ভাষায় দেওয়া হয়েছে। বাংলায় ব্যাখ্যার জন্য RichGo Support-এ জিজ্ঞেস করুন।</small>')+'</div>';
 return '<div class="rg-guide-note"><strong>Additional task instructions</strong><p lang="en">'+esc(en||bn)+'</p></div>';
}
function recreationGuideBody(video,lang){
 const isImage=video.media_type==="image",bn=lang==="bn",type=isImage?"image":"video",paid=hasPositiveReward(video);
 const lead=bn?(isImage?"রেফারেন্স ছবির পোজ, অ্যাঙ্গেল ও লুক যতটা সম্ভব হুবহু মিলিয়ে নিজের ছবি তৈরি করুন।":"রেফারেন্স ভিডিওর দৃশ্য, ক্যামেরা অ্যাঙ্গেল ও অভিনয় যতটা সম্ভব হুবহু মিলিয়ে নিজের ভিডিও তৈরি করুন।"):(isImage?"Recreate the reference photo as closely as possible, using your own original photo.":"Recreate the reference as closely as possible, using your own original recording.");
 const steps=RECREATION_GUIDES[type][lang].map(([title,description],index)=>'<li><span class="rg-guide-step-number" aria-hidden="true">'+(index+1)+'</span><div><strong>'+esc(title)+'</strong><p>'+esc(description)+'</p></div></li>').join("");
 const reward=paid?(bn?"টাস্কের সব শর্ত পূরণ করলে অ্যাডমিন অনুমোদনের পর নির্ধারিত পূর্ণ রিওয়ার্ড পাওয়ার যোগ্য হবেন। রেফারেন্সের চেয়েও উন্নত কাজ করলে RichGo-এর মূল্যায়ন সাপেক্ষে অতিরিক্ত বোনাস পাওয়ার সুযোগ আছে।":"Meet the task requirements to qualify for the full advertised reward after admin approval. An exceptional recreation that improves on the reference may earn an additional bonus at RichGo’s discretion."):(bn?"এটি একটি ফ্রি পোস্ট; এই পোস্টে কোনো রিওয়ার্ড বা বোনাস নির্ধারিত নেই।":"This is a free post. No reward or bonus is offered for it.");
 const help=bn?"হুবহু মিলিয়ে করতে সমস্যা হলে জমা দেওয়ার আগে ইনবক্সে RichGo Support-এ জিজ্ঞেস করুন। টাস্কের রোডম্যাপ দেখে কীভাবে করতে হবে ধাপে ধাপে নির্দেশনা চাইতে পারবেন।":"Unsure how to match the reference? Ask RichGo Support in Inbox before submitting. Request a step-by-step roadmap for this task.";
 return '<div class="rg-guide-language" lang="'+lang+'" data-guide-language="'+lang+'"'+(bn?' hidden':'')+'><p class="rg-guide-lead">'+esc(lead)+'</p><ol class="rg-guide-steps">'+steps+'</ol>'+recreationGuideNotes(video,lang)+'<div class="rg-guide-reward"><strong>'+(bn?(paid?"রিওয়ার্ড ও বোনাস":"রিওয়ার্ড"):(paid?"Reward & bonus":"Reward"))+'</strong><p>'+esc(reward)+'</p></div><div class="rg-guide-help"><strong>'+(bn?"সাহায্য প্রয়োজন?":"Need help?")+'</strong><p>'+esc(help)+'</p>'+(!state.isAdmin?'<button type="button" class="rg-guide-support" data-action="recreation-guide-support" data-id="'+esc(video.id)+'" data-language="'+lang+'">'+icon("message-circle")+'<span>'+(bn?"ইনবক্সে জিজ্ঞেস করুন":"Ask in Inbox")+'</span></button>':'')+'</div></div>';
}
function recreationGuideMarkup(video){
 return '<details class="rg-how-to rg-bilingual-guide"><summary>'+icon("list")+'<span>How to recreate</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></summary><div class="rg-how-to-body">'+recreationGuideBody(video,"en")+recreationGuideBody(video,"bn")+'<div class="rg-guide-translate-row"><button type="button" class="rg-guide-translate" data-action="toggle-recreation-translation" aria-pressed="false">Translate · বাংলা</button></div></div></details>';
}
function toggleRecreationTranslation(button){
 const guide=button.closest(".rg-bilingual-guide"),bn=guide?.querySelector('[data-guide-language="bn"]'),en=guide?.querySelector('[data-guide-language="en"]');if(!bn||!en)return;
 const showBangla=bn.hidden;bn.hidden=!showBangla;en.hidden=showBangla;button.setAttribute("aria-pressed",String(showBangla));button.textContent=showBangla?"English · ইংরেজি":"Translate · বাংলা";guide.scrollIntoView({block:"start",behavior:"instant"});
}
function openRecreationGuideSupport(id,language){
 if(state.isAdmin||!state.user)return;const video=state.videos.find(v=>v.id===id);if(!video)return;
 const title=String(video.title||"this task").slice(0,180);
 const draft=language==="bn"?'হ্যালো RichGo Support, "'+title+'" টাস্কটি কীভাবে রিক্রিয়েট করব, দয়া করে স্টেপ বাই স্টেপ রোডম্যাপ দিন।':'Hello RichGo Support, I need step-by-step help recreating "'+title+'". Could you please share a roadmap for this task?';
 closeModal();state.guideHelpDraft=draft;const thread=state.inboxThreads.find(t=>t.user_id===state.user.id&&t.thread_type==="support");const route={...getAppRoute(),page:"inbox",detailVideoId:"",activeThreadId:thread?.id||"",inboxListOnly:false};pushAppRoute(route);state.detailVideoId="";state.pendingDetailRoute="";state.page="inbox";state.activeThreadId=route.activeThreadId;state.inboxListOnly=false;render();
}
function requestOriginalReward(id){
 const v=state.videos.find(x=>x.id===id&&x.created_by===state.user?.id);if(!v||state.isAdmin)return;
 closeModal();state.guideHelpDraft='Hello RichGo Support, please review "'+String(v.title||"my upload").slice(0,180)+'" and consider setting a recreation reward for it.';const thread=state.inboxThreads.find(t=>t.user_id===state.user.id&&t.thread_type==="support");const route={...getAppRoute(),page:"inbox",detailVideoId:"",activeThreadId:thread?.id||"",inboxListOnly:false};pushAppRoute(route);state.detailVideoId="";state.pendingDetailRoute="";state.page="inbox";state.activeThreadId=route.activeThreadId;state.inboxListOnly=false;render();
}
function recreationNoteFields(video={}){
 const en=String(video.instructions||""),bn=String(video.instructions_bn||"")||knownRecreationTranslation(en);
 return '<details class="rich-publish-advanced"><summary>Optional task-specific instructions</summary><p class="form-hint">The step-by-step English and Bangla guides are added automatically. Add extra notes only if this task needs them.</p><label>Additional instructions (English)<textarea name="instructions" rows="3" maxlength="2000" placeholder="Optional specific detail">'+esc(en)+'</textarea></label><label>Additional instructions (বাংলা)<textarea name="instructions_bn" rows="3" maxlength="2000" lang="bn" placeholder="ঐচ্ছিক বাংলা নির্দেশনা">'+esc(bn)+'</textarea></label></details>';
}
function readRecreationNotes(data){
 const en=String(data.get("instructions")||"").trim(),bn=String(data.get("instructions_bn")||"").trim()||knownRecreationTranslation(en);
 if(en.length>2000||bn.length>2000)throw new Error("Task instructions must be within 2,000 characters per language.");
 if(Boolean(en)!==Boolean(bn))throw new Error("Please provide both English and Bangla for additional task instructions, or leave both blank.");
 return {instructions:en,instructions_bn:bn};
}
function renderCreatorDetailPage() {
  const video=state.videos.find(item=>item.id===state.detailVideoId);
  if(!video){state.detailVideoId="";return shellMarkup();}
  const existing=getVideoSubmission(video.id),isImage=video.media_type==="image",mediaLabel=isImage?"photo":"video";
  const own=video.created_by===state.user?.id;const eligible=hasPositiveReward(video)&&video.status==="published"&&!existing&&!own;
  const details=video.status==="published"?recreationGuideMarkup(video):"";
  const meta='<div class="rg-detail-intro"><div class="creator-detail-heading"><h1>'+esc(video.title)+'</h1><small>'+esc(detailCreatorName(video))+' · '+(isImage?"Photo":"Video")+'</small></div><p class="rg-detail-description">'+esc(video.description||"No additional description.")+'</p>'+(existing?'<section class="creator-detail-submitted"><strong>Your submission</strong>'+statusBadge(existing.status)+(existing.reviewer_note?'<p>'+esc(existing.reviewer_note)+'</p>':'')+'</section>':video.status==="pending_review"?'<div class="rg-private-original-note">'+statusBadge(video.status)+'<p>Only you and the admin can see this upload until approval.</p>'+(own?'<button class="btn btn-soft btn-small" data-action="request-original-reward" data-id="'+esc(video.id)+'">Request reward in Inbox</button>':"")+'</div>':video.status==="rejected"?'<div class="rg-private-original-note">'+statusBadge(video.status)+(video.original_review_note?'<p>'+esc(video.original_review_note)+'</p>':'<p>This upload was not approved.</p>')+'</div>':own?'<p class="rg-free-detail">Your post'+(!state.isAdminAccount?" · Earn 20% extra when another creator claims an eligible reward.":"")+'</p>':!eligible?'<p class="rg-free-detail">Free · No reward for this post</p>':'')+details+'</div>';
  const form=eligible?'<form id="submission-form" class="creator-detail-form simple-user-submission rg-recreate-form" data-video-id="'+esc(video.id)+'" hidden>'+
    '<div class="rg-recreate-picker"><div class="rg-recreate-choose"><button class="creator-detail-upload-main" type="button" data-action="'+(isImage?"choose-image":"choose-upload")+'"><span class="creator-detail-upload-icon">'+icon(isImage?"image":"video")+'</span><strong>Choose '+mediaLabel+'</strong><small>'+(isImage?"Photo · 10 MB max":"Common video formats · 1 GB max")+'</small></button>'+(!isImage?'<button class="creator-detail-camera-link" type="button" data-action="choose-camera">'+icon("video")+' Record with camera</button>':'')+'</div>'+
    (isImage?'<input id="submission-image-input" class="file-input-hidden" name="image_file" type="file" accept="image/*" aria-label="Choose a photo">':'<input id="submission-camera-input" class="file-input-hidden" name="camera_file" type="file" accept="video/*" capture="environment" aria-label="Record video"><input id="submission-upload-input" class="file-input-hidden" name="upload_file" type="file" accept="video/*" aria-label="Choose a video">')+
    '<div class="selected-video" data-role="submission-preview" hidden></div></div>'+
    '<div class="upload-progress" hidden><div class="progress-meta"><span>Uploading</span><strong>0%</strong></div><div class="progress-track"><span></span></div></div></form>':'';
  const media=playerMarkup(video,state.videoUrls[video.id]||"",true);
  const footer=eligible?'<footer class="rg-detail-footer"><div><small>Reward</small><strong>'+money(video.reward_amount,video.currency||"USD")+'</strong></div><button class="creator-detail-submit" type="button" data-action="show-recreation-upload" aria-controls="submission-form" aria-expanded="false">Recreate</button><button class="creator-detail-submit" type="button" data-action="pick-recreation-media" hidden>Upload your '+mediaLabel+'</button><button class="creator-detail-submit" type="submit" form="submission-form" disabled hidden>Submit</button></footer>':'';
  return '<main class="creator-detail-page rg-detail-page rg-detail-v2"><section class="creator-detail-content rg-detail-layout"><header class="rg-detail-toolbar"><button type="button" class="rg-detail-back" data-action="detail-back" aria-label="Back to previous page"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg><span>Back</span></button></header><div class="creator-detail-media '+(isImage?"is-image":"is-video")+'">'+media+'</div><div class="rg-detail-scroll">'+meta+form+'</div>'+footer+'</section><div class="toast-region"></div></main>';
}
function leaveCreatorDetail(toHome=false){
  const form=root.querySelector("#submission-form");
  if(form?.classList.contains("rg-upload-busy")){toast("Please wait for your upload to finish.","info");return false;}
  clearSubmissionPreview(form);
  const returnPage=toHome?"videos":(state.page||state.detailReturnPage||"videos");
  state.detailVideoId="";
  state.pendingDetailRoute="";
  state.page=returnPage;
  state.detailReturnPage=returnPage;
  // Update the current history entry and session storage before rendering; a
  // reload or stale history entry must not reopen the closed detail.
  saveAppRoute();
  render();
  return true;
}
function showRecreationUpload(){
  const form=root.querySelector("#submission-form"),button=root.querySelector('[data-action="show-recreation-upload"]'),pick=root.querySelector('[data-action="pick-recreation-media"]'),intro=root.querySelector(".rg-detail-intro");
  if(!form||!button||!pick)return;
  form.hidden=false;button.setAttribute("aria-expanded","true");button.hidden=true;pick.hidden=false;if(intro)intro.hidden=true;
  const scroll=root.querySelector(".rg-detail-scroll");if(scroll)scroll.scrollTop=0;
}
function setRecreationSelected(form,selected){
  const pick=root.querySelector('[data-action="pick-recreation-media"]'),submit=formSubmitButton(form),area=form.querySelector(".rg-recreate-choose");
  if(area)area.hidden=!!selected;
  if(pick)pick.hidden=!!selected;
  if(submit){submit.disabled=!selected;if(pick)submit.hidden=!selected;}
}
function pickRecreationMedia(){const form=root.querySelector("#submission-form");const input=form?.querySelector("#submission-image-input,#submission-upload-input");if(input)input.click();}

function modal(content, wide, sheet) {
  clearSubmissionPreview();
  const holder = root.querySelector("#modal-root");
  if (!holder) return;
  holder.innerHTML = '<div class="modal-backdrop ' + (sheet ? "modal-sheet-backdrop" : "") + '"><section class="modal ' + (wide ? "modal-wide" : "") + (sheet ? " modal-sheet" : "") + '" role="dialog" aria-modal="true">' +
    '<button class="modal-close" type="button" data-action="close-modal" aria-label="Close">×</button>' + content + '</section></div>';
  if(holder.querySelector("#video-form,#image-task-form,#own-video-form,#own-image-form,#edit-reference-form,#creator-highlight-form,.create-media-choices")){
    holder.querySelector(".modal")?.classList.add("rich-upload-dialog");
    if(holder.querySelector("#video-form,#image-task-form,#edit-reference-form")) holder.querySelector(".modal")?.classList.add("rich-admin-publish-dialog");
  }

}
function closeModal() {
  root.querySelectorAll("#modal-root [data-preview-url]").forEach(el=>{try{URL.revokeObjectURL(el.dataset.previewUrl);}catch(error){}});
  clearSubmissionPreview();
  const holder = root.querySelector("#modal-root");
  if (holder) holder.innerHTML = "";
  if(root.querySelector(".rg-page-skeleton,.rg-load-error"))queueMicrotask(()=>{if(!activeInteraction()&&!root.querySelector(".modal")&&pageDataStatus(state.page)!=="loading")render();});
}
function safeHttpUrl(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
  } catch (error) { return ""; }
}
function embedUrl(url) {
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
function playerMarkup(video, signedUrl, cleanPreview=false) {
  if (video.media_type === "image" && signedUrl) return '<div class="protected-image-stage"><img class="protected-image" src="' + esc(signedUrl) + '" alt="' + esc(video.title) + '">'+(!cleanPreview?'<span class="media-watermark">RICHGO · '+esc(state.profile && state.profile.full_name || "CREATOR")+'</span>':'')+'</div>';
  if (signedUrl) return '<div class="rg-video-stage"><video class="video-player" src="' + esc(signedUrl) + '" controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture disableRemotePlayback playsinline preload="metadata"></video>' + (!state.isAdmin&&!cleanPreview?'<span class="rg-video-watermark" aria-hidden="true">RICHGO · '+esc(state.profile?.full_name||"CREATOR")+'</span>':'')+'</div>';
  if (video.external_video_url) {
    const embed = embedUrl(video.external_video_url);
    if (embed) return '<div class="player-frame"><iframe src="' + esc(embed) + '" title="' + esc(video.title) + '" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>';
    const externalHref = safeHttpUrl(video.external_video_url);
    if (externalHref) return '<div class="external-video-note"><p>This reference is hosted externally.</p><a class="btn btn-soft" href="' + esc(externalHref) + '" target="_blank" rel="noopener noreferrer">Open reference video ↗</a></div>';
  }
  return '<div class="video-placeholder player-placeholder"><span>Video preview is not available.</span></div>';
}
function formatFileSize(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return (bytes / Math.pow(1024, index)).toFixed(index ? 1 : 0) + " " + units[index];
}
const VIDEO_EXTENSIONS={mp4:"video/mp4",m4v:"video/mp4",mov:"video/quicktime",webm:"video/webm","3gp":"video/3gpp","3g2":"video/3gpp2",ogv:"video/ogg",ogg:"video/ogg",mkv:"video/x-matroska",mpeg:"video/mpeg",mpg:"video/mpeg",avi:"video/x-msvideo",wmv:"video/x-ms-wmv"};
function getVideoMimeType(file){
 const type=String(file?.type||"").toLowerCase().split(";")[0].trim(),alias={"video/x-m4v":"video/mp4","video/matroska":"video/x-matroska","video/avi":"video/x-msvideo","video/msvideo":"video/x-msvideo","video/x-mpeg":"video/mpeg"};
 const normalized=alias[type]||type;if(Object.values(VIDEO_EXTENSIONS).includes(normalized))return normalized;
 if(type&&type!=="application/octet-stream"&&type!=="binary/octet-stream"&&!type.startsWith("video/"))return "";
 return VIDEO_EXTENSIONS[String(file?.name||"").split(".").pop().toLowerCase()]||"";
}
function getVideoExtension(file){
 const type=getVideoMimeType(file),ext=String(file?.name||"").split(".").pop().toLowerCase();
 return VIDEO_EXTENSIONS[ext]===type?ext:Object.keys(VIDEO_EXTENSIONS).find(k=>VIDEO_EXTENSIONS[k]===type)||"mp4";
}
const verifiedVideoFiles=new WeakSet();
async function ensureVideoPlayable(file){
 const type=getVideoMimeType(file);if(!type)throw new Error("Choose a supported video file.");
 if(["video/mp4","video/webm","video/quicktime"].includes(type)||verifiedVideoFiles.has(file))return;
 // Decode one local frame before accepting a less common container, without transcoding large videos.
 const url=URL.createObjectURL(new Blob([file],{type})),video=document.createElement("video");video.muted=true;video.playsInline=true;video.preload="auto";
 try{await new Promise((resolve,reject)=>{let timer;const cleanup=()=>{clearTimeout(timer);video.onloadeddata=video.onerror=null;};video.onloadeddata=()=>{cleanup();video.videoWidth&&video.videoHeight?resolve():reject(new Error("No video frames detected"));};video.onerror=()=>{cleanup();reject(new Error("This video codec cannot play on your device. Export as MP4 (H.264/AAC) and retry."));};timer=setTimeout(()=>{cleanup();reject(new Error("Video preview could not be verified. Export as MP4 (H.264/AAC) and retry."));},12000);video.src=url;video.load();});verifiedVideoFiles.add(file);}
 finally{video.removeAttribute("src");video.load();URL.revokeObjectURL(url);}
}
function clearSubmissionPreview(form) {
  if (state.submissionPreviewUrl) {
    URL.revokeObjectURL(state.submissionPreviewUrl);
    state.submissionPreviewUrl = "";
  }
  if (!form) return;
  const photoInput=form.querySelector("#submission-image-input");if(photoInput?.dataset.previewUrl){URL.revokeObjectURL(photoInput.dataset.previewUrl);delete photoInput.dataset.previewUrl;}
  delete form.dataset.rgSubmissionPath;delete form.dataset.rgUploadedPath;
  const preview = form.querySelector('[data-role="submission-preview"]');
  if (preview) {
    preview.innerHTML = "";
    preview.hidden = true;
  }
  setRecreationSelected(form,false);
}
const preparedPhotos=new WeakMap(),photoJobs=new WeakMap();let photoSelectionSeq=0;
function photoKey(f){return f?[f.name,f.size,f.lastModified,f.type].join("|"):"";}
function photoBytes(blob){if(typeof blob.arrayBuffer==="function")return blob.arrayBuffer().catch(()=>photoBytesFallback(blob));return photoBytesFallback(blob);}
function photoBytesFallback(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=r.onabort=()=>reject(new Error("Cannot read selected photo"));r.readAsArrayBuffer(blob);});}
// Android gallery providers may supply an empty or incorrect MIME/filename.
 // Enforce actual bytes below, not the picker metadata.
function validPhotoFile(file,limit=10*1024*1024){return !!file&&typeof file.slice==="function"&&file.size>0&&file.size<=limit;}
async function rasterMime(file){
 const b=new Uint8Array(await photoBytes(file.slice(0,32))),ascii=(i,n)=>String.fromCharCode(...b.slice(i,i+n));
 if(b[0]===255&&b[1]===216&&b[2]===255)return "image/jpeg";
 if(b[0]===137&&ascii(1,3)==="PNG"&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10)return "image/png";
 if(ascii(0,4)==="RIFF"&&ascii(8,4)==="WEBP")return "image/webp";
 if(/^GIF8[79]a$/.test(ascii(0,6)))return "image/gif";
 if(ascii(0,2)==="BM")return "image/bmp";
 if(ascii(4,4)==="ftyp"){const brands=ascii(8,24);if(/avif|avis/.test(brands))return "image/avif";if(/heic|heix|hevc|hevx|mif1|msf1/.test(brands))return "image/heic";}
 return "";
}
function preparedPhoto(input){const file=input?.files?.[0],entry=input&&preparedPhotos.get(input);return entry&&entry.key===photoKey(file)?entry.file:null;}
function decodePhotoUrl(img,url){return new Promise((resolve,reject)=>{let timer;const cleanup=()=>{clearTimeout(timer);img.onload=null;img.onerror=null;};img.onload=()=>{cleanup();img.naturalWidth&&img.naturalHeight?resolve():reject(new Error("Invalid image dimensions"));};img.onerror=()=>{cleanup();reject(new Error("Image decode failed"));};timer=setTimeout(()=>{cleanup();reject(new Error("Photo preview timed out"));},6000);img.src=url;});}
function localPhotoDataUrl(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(new Error("Could not read photo"));reader.onerror=reader.onabort=()=>reject(new Error("Could not read photo"));reader.readAsDataURL(file);});}
async function nativeRasterSane(file,type){
 const b=new Uint8Array(await photoBytes(file));if(b.length<12)return false;
 const ascii=(i,n)=>String.fromCharCode(...b.slice(i,i+n));
 if(type==="image/png"){if(b.length<45||ascii(12,4)!=="IHDR")return false;const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);if(!dv.getUint32(16)||!dv.getUint32(20))return false;for(let i=b.length-12;i>=Math.max(0,b.length-64);i--)if(ascii(i+4,4)==="IEND")return true;return false;}
 if(type==="image/webp"){const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);return b.length>=20&&dv.getUint32(4,true)+8<=b.length&&["VP8 ","VP8L","VP8X"].includes(ascii(12,4));}
 if(type==="image/jpeg"){
   let i=2,frame=false;while(i+3<b.length){if(b[i++]!==255)continue;while(b[i]===255)i++;const mark=b[i++];if(mark===218||mark===217)break;if(mark===0||mark===1||mark>=208&&mark<=215)continue;if(i+1>=b.length)return false;const len=(b[i]<<8)|b[i+1];if(len<2||i+len>b.length)return false;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(mark)&&len>=8){frame=((b[i+3]<<8)|b[i+4])>0&&((b[i+5]<<8)|b[i+6])>0;}i+=len;}
   if(!frame)return false;for(let j=b.length-2;j>=2;j--)if(b[j]===255&&b[j+1]===217)return true;return false;
 }
 return false;
}
function standardPhoto(type){return ["image/jpeg","image/png","image/webp"].includes(type);}
function typedPhoto(file,type){return file.type===type?file:new File([file],file.name,{type,lastModified:file.lastModified});}
async function photoForSubmit(input,raw){
 const selected=input?.files?.[0]||raw;if(!validPhotoFile(selected))throw new Error("Choose a supported photo up to 10 MB.");
 const stored=preparedPhoto(input);if(stored)return stored;
 const job=input&&photoJobs.get(input);if(job?.key===photoKey(selected)){const ready=await job.promise;if(ready)return ready;}
 const type=await rasterMime(selected);if(standardPhoto(type)&&await nativeRasterSane(selected,type))return typedPhoto(selected,type);
 throw new Error("This image format needs a successful preview conversion. Choose an image your device can open.");
}
function readLocalPhoto(input,file,img,onReady,onFailure){
 const token=String(++photoSelectionSeq);input.dataset.rgPhotoToken=token;
 const current=()=>img.isConnected&&input.dataset.rgPhotoToken===token&&photoKey(input.files?.[0])===photoKey(file);
 preparedPhotos.delete(input);
 if(input.dataset.previewUrl){URL.revokeObjectURL(input.dataset.previewUrl);delete input.dataset.previewUrl;}
 const promise=(async()=>{
 let url="";
 try{
   // Snapshot the gallery's content URI while permission is available, avoiding
   // a second read from a transient Android provider on Submit.
   const bytes=await photoBytes(file);if(!bytes?.byteLength)throw new Error("The selected photo is empty or unreadable.");
   const localFile=new File([bytes],file.name||"photo",{type:file.type,lastModified:file.lastModified});
   const type=await rasterMime(localFile);if(!type)throw new Error("No supported photo signature was found. Select the original image from your gallery.");

   if(!current())return null;
   let photo=typedPhoto(localFile,type),previewVisible=true;
   url=URL.createObjectURL(photo);input.dataset.previewUrl=url;
   try{await decodePhotoUrl(img,url);}catch(first){
     if(!current())return null;
     // A valid native raster may be too large to decode in a low-memory browser.
     // Keep its verified bytes for moderation instead of blocking upload.
     try{await decodePhotoUrl(img,await localPhotoDataUrl(photo));}catch(second){
       if(!standardPhoto(type)||!await nativeRasterSane(photo,type))throw new Error("The photo cannot be decoded on this device.");
       previewVisible=false;
     }
   }
   if(!current())return null;
   if(!standardPhoto(type)){
     const canvas=document.createElement("canvas"),scale=Math.min(1,2560/Math.max(img.naturalWidth,img.naturalHeight));
     canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
     const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Photo conversion unavailable");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.88));canvas.width=canvas.height=1;
     if(!blob||blob.size>10*1024*1024)throw new Error("Photo conversion failed");
     photo=new File([blob],file.name.replace(/\.[^.]+$/,"")+".jpg",{type:"image/jpeg",lastModified:file.lastModified});
   }
   if(!current())return null;
   preparedPhotos.set(input,{key:photoKey(file),file:photo});img.hidden=!previewVisible;onReady(photo,previewVisible);return photo;
 }catch(error){
   if(current()){if(url)URL.revokeObjectURL(url);delete input.dataset.previewUrl;onFailure(error);}
   return null;
 }finally{if(!current()&&url)URL.revokeObjectURL(url);}
 })();photoJobs.set(input,{key:photoKey(file),promise});return promise;
}
function handleSubmissionFileInput(input) {
  const form = input.closest("#submission-form");
  const file = input.files && input.files[0];
  if (!form || !file) return;
  if (!getVideoMimeType(file)) {
    input.value = "";
    toast("Choose a supported video file. MP4 (H.264/AAC) works best.", "error");
    return;
  }
  if (file.size <= 0) {
    input.value = "";
    toast("The selected video is empty. Please choose another file.", "error");
    return;
  }
  if (file.size > 1024 * 1024 * 1024) {
    input.value = "";
    toast("The selected video is larger than the 1 GB upload limit.", "error");
    return;
  }
  const otherName = input.name === "camera_file" ? "upload_file" : "camera_file";
  const otherInput = form.querySelector('[name="' + otherName + '"]');
  if (otherInput) otherInput.value = "";
  clearSubmissionPreview(form);
  const preview = form.querySelector('[data-role="submission-preview"]');
  if (!preview) return;
  state.submissionPreviewUrl = URL.createObjectURL(file);
  preview.innerHTML =
    '<div class="selected-video-player"><video src="' + esc(state.submissionPreviewUrl) + '" controls playsinline preload="metadata"></video></div>' +
    '<button class="rg-recreate-remove" type="button" data-action="remove-submission-video" aria-label="Remove selected video">×</button><small class="rg-recreation-ready">Ready to submit · '+esc(formatFileSize(file.size))+'</small>';
  preview.hidden = false;
  setRecreationSelected(form,true);
}

async function openVideoModal(id,showUpload=false) {
  const video=state.videos.find(function(item){return item.id===id;});
  if(!video||video.content_deleted_at||deletedPostIds.has(video.id)){toast("This post was deleted.","info");return;}
  if(!state.isAdmin){
    if(state.user){const uid=state.user.id,viewed=new Date().toISOString();Promise.resolve(supabase.from("video_history").upsert({user_id:uid,video_id:id,last_viewed_at:viewed},{onConflict:"user_id,video_id"})).then(h=>{if(h.error){console.warn("RichGo watch history:",h.error);return;}if(state.user?.id===uid){const rows=[{video_id:id,last_viewed_at:viewed},...state.history.filter(x=>x.video_id!==id)];state.historyHasMore=state.historyHasMore||rows.length>state.historyLimit;state.history=rows.slice(0,state.historyLimit);}}).catch(console.warn);}
    state.detailReturnPage=state.page;
    const detailRoute=Object.assign(getAppRoute(),{detailVideoId:id});
    pushAppRoute(detailRoute);
    state.detailVideoId=id;render();if(showUpload)showRecreationUpload();return;
  }
  if(state.isAdmin&&video.storage_path){const uid=state.user?.id;let url="";try{url=await signedUrl("reference-videos",video.storage_path);}catch{}if(!state.isAdmin||state.user?.id!==uid)return;if(url)state.videoUrls[id]=url;}
  const userForm = !state.isAdmin && !existing
    ? '<section class="submission-chooser">' +
      '<div class="submission-chooser-heading"><span class="eyebrow">YOUR TURN</span><h3>Ready to recreate?</h3><p>' + (video.media_type === "image" ? "Upload your recreated image." : "Record directly with your camera or upload your recreated video.") + '</p></div>' +
      '<form id="submission-form" class="form-stack modal-form" data-video-id="' + esc(id) + '">' +
        (video.media_type === "image" ? '<label class="upload-file-field">Choose your recreated image <span class="optional">Photo · maximum 10 MB</span><input id="submission-image-input" name="image_file" type="file" accept="image/*" required></label>' : '<div class="submission-methods">' +
          '<button class="submission-method" type="button" data-action="choose-camera"><span class="method-icon">📷</span><strong>Record with camera</strong><small>Open your phone camera to record</small></button>' +
          '<button class="submission-method" type="button" data-action="choose-upload"><span class="method-icon">📁</span><strong>Upload a video</strong><small>Choose a video file</small></button>' +
        '</div>') +
        '<input id="submission-camera-input" class="file-input-hidden" name="camera_file" type="file" accept="video/*" capture="environment" aria-label="Record a video with your camera">' +
        '<input id="submission-upload-input" class="file-input-hidden" name="upload_file" type="file" accept="video/*" aria-label="Choose a video from your device">' +
        '<div class="selected-video" data-role="submission-preview" hidden></div>' +
        '<label>Your requested reward (USD)<input name="requested_reward_amount" type="number" min="0" max="1000" step="0.01" value="' + Number(video.reward_amount || 0).toFixed(2) + '" required><small class="form-hint">This is your proposed amount. RichGo admin will confirm the final reward during review.</small></label>' +
        '<label>Note for the reviewer <span class="optional">(optional)</span><textarea name="note" rows="2" maxlength="1000" placeholder="Add a short note about your recreation"></textarea></label>' +
        '<div class="upload-progress" hidden><div class="progress-meta"><span>Uploading your recreation</span><strong>0%</strong></div><div class="progress-track"><span></span></div></div>' +
        '<button class="btn btn-primary btn-full" type="submit" ' + (video.media_type === "image" ? "" : "disabled") + '>Submit ' + (video.media_type === "image" ? "image" : "video") + ' for review</button>' +
        '<small class="form-hint">Your submission is private and visible only to you and the RichGo review team. Video limit: 1 GB; image limit: 10 MB.</small>' +
      '</form></section>'
    : (!state.isAdmin && existing ? '<div class="existing-submission"><strong>Your submission</strong>' + statusBadge(existing.status) +
      (existing.reviewer_note ? '<p>' + esc(existing.reviewer_note) + '</p>' : '<p>We will show reviewer feedback here when available.</p>') + '</div>' : '');
  const followTools = !state.isAdmin && video.created_by && video.created_by !== state.user.id
    ? '<div class="creator-follow-row"><span class="creator-follow-avatar">' + icon("user-round") + '</span><span><strong>RichGo Creator</strong><small>Task publisher</small></span><button class="btn ' + (state.followingIds.includes(video.created_by) ? 'btn-soft' : 'btn-primary') + ' btn-small" data-action="toggle-follow" data-creator-id="' + esc(video.created_by) + '">' + (state.followingIds.includes(video.created_by) ? 'Following' : 'Follow') + '</button></div>' : '';
  const adminTools = state.isAdmin ? '<div class="admin-modal-tools">' + statusBadge(video.status) + (state.videoUrls[id] ? '<button class="btn btn-soft btn-small rg-admin-compact-action" data-action="admin-download-media" data-id="'+esc(id)+'" aria-label="Download" title="Download">'+adminActionGlyph("Download")+'</button><button class="btn btn-soft btn-small rg-admin-compact-action" data-action="share-media" data-id="'+esc(id)+'" aria-label="Share" title="Share">'+adminActionGlyph("Share")+'</button>' : '') +
    '<button class="btn btn-soft btn-small rg-admin-compact-action" data-action="edit-reference" data-id="' + esc(id) + '" aria-label="Edit" title="Edit">'+adminActionGlyph("Edit")+'</button><button class="btn btn-soft btn-small rg-admin-compact-action" data-action="toggle-video-status" data-id="' + esc(video.id) + '" data-status="' + esc(video.status) + '" aria-label="' + (video.status === "published" ? "Archive task" : "Publish task") + '" title="' + (video.status === "published" ? "Archive task" : "Publish task") + '">' + adminActionGlyph(video.status === "published" ? "Archive" : "Publish") + '</button></div>' : '';
  modal('<span class="eyebrow">' + (state.isAdmin ? (video.media_type === "image" ? "REFERENCE PHOTO" : "REFERENCE VIDEO") : "CREATOR TASK") + '</span><h2>' + esc(video.title) + '</h2>' +
    '<div class="modal-player">' + playerMarkup(video, state.videoUrls[id]) + '</div>' +
    '<div class="task-detail-grid"><div><span class="detail-label">REWARD</span><strong class="detail-reward">' + (hasPositiveReward(video) ? money(video.reward_amount, video.currency || "USD") : "Free") + '</strong></div>' +
    '<div><span class="detail-label">PUBLISHED</span><strong>' + esc(dateText(video.created_at)) + '</strong></div></div>' +
    '<div class="task-description"><h3>About this task</h3><p>' + esc(video.description || "No additional description.") + '</p>'+recreationGuideMarkup(video)+'</div>' +
    followTools + adminTools + userForm, true);
  if(state.isAdmin)root.querySelector("#modal-root .modal")?.classList.add("rg-admin-reference-dialog");
}

function openCreateMenu() {
  if (state.isAdmin) return openCreateMenuLegacy();
  openRecreateSwipe(0);
}
function hasPositiveReward(video) {
  const amount = Number(video && video.reward_amount);
  return Number.isFinite(amount) && amount >= 0.01;
}
function getRecreateTasks() {
  return state.videos.filter(function(video) {
    return video.status === "published";
  });
}
function studioGalleryButtons(){
 return '<button type="button" class="recreate-swipe-secondary recreate-context-upload" data-action="open-own-image-gallery" aria-label="Upload original photo" title="Upload photo">'+icon("image")+'</button><button type="button" class="recreate-swipe-secondary recreate-context-upload" data-action="open-own-video-gallery" aria-label="Upload original video" title="Upload video">'+icon("video")+'</button>';
}
function openRecreateSwipe(index) {
  const gate=pageLoadGate("detail");
  if(gate){modal('<h2>Create</h2>'+gate+'<div class="recreate-swipe-footer rg-studio-direct-footer">'+studioGalleryButtons()+'<button class="recreate-swipe-primary" data-action="browse-recreate">Earn</button></div>',true,false);return;}
  state.recreateSwipeItems = getRecreateTasks();
  state.recreateSwipeIndex = Math.max(0, Math.min(Number(index) || 0, Math.max(0, state.recreateSwipeItems.length - 1)));
  const content = '<div class="recreate-swipe-shell">' +
    '<header class="recreate-swipe-header"><h2>Create</h2></header>' +
    '<div class="recreate-swipe-body"></div></div>';
  modal(content, true, false);
  const backdrop = root.querySelector(".modal-backdrop");
  const dialog = root.querySelector(".modal");
  if (backdrop) backdrop.classList.add("recreate-swipe-backdrop");
  if (dialog) dialog.classList.add("recreate-swipe-modal");
  renderRecreateSwipe();
}
function mediaControlIcon(kind){const paths={play:'<path d="m8 5 11 7-11 7z"/>',pause:'<path d="M9 5v14M15 5v14"/>',mute:'<path d="M11 5 6 9H3v6h3l5 4zM16 9l5 6m0-6-5 6"/>',sound:'<path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',error:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>'};return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[kind]+'</svg>';}
function createSoundEnabled(){return state.preferences.createSoundEnabled!==false;}
function swipeVideoMarkup(video, mediaUrl, thumbnailUrl) {
  // Signed media is preferred over a thumbnail. External provider pages cannot be
  // controlled like a local video; open them explicitly instead of faking playback.
  let directUrl = mediaUrl;
  let externalUrl = "";
  try {
    const url = new URL(video.external_video_url || "");
    if (url.protocol === "https:" || url.protocol === "http:") {
      externalUrl = url.href;
      if (!directUrl && url.protocol === "https:" && /\.(mp4|webm|mov)$/i.test(url.pathname)) directUrl = url.href;
    }
  } catch (error) {}
  if (directUrl) {
    return '<video class="recreate-swipe-video" src="' + esc(directUrl) + '"' + (thumbnailUrl ? ' poster="' + esc(thumbnailUrl) + '"' : '') + ' aria-label="' + esc(video.title) + '"'+(createSoundEnabled()?"":" muted")+' playsinline autoplay loop preload="metadata" controlsList="nodownload noremoteplayback" disablePictureInPicture disableRemotePlayback></video>' +
      '<div class="recreate-video-controls"><button type="button" class="recreate-video-control" data-action="recreate-video-play" aria-label="Pause video" title="Pause video">'+mediaControlIcon("pause")+'</button><button type="button" class="recreate-video-control" data-action="recreate-video-sound" aria-label="'+(createSoundEnabled()?"Mute video":"Unmute video")+'" title="'+(createSoundEnabled()?"Mute video":"Unmute video")+'">'+mediaControlIcon(createSoundEnabled()?"sound":"mute")+'</button></div>';
  }
  const preview = thumbnailUrl ? '<img src="' + esc(thumbnailUrl) + '" alt="' + esc(video.title) + '">' : '<div class="recreate-swipe-placeholder">Video preview unavailable</div>';
  return preview + (externalUrl ? '<a class="recreate-external-video" href="' + esc(externalUrl) + '" target="_blank" rel="noopener noreferrer">Open video ↗</a>' : '');
}
function syncSwipeVideoControls(holder) {
  const player = holder.querySelector(".recreate-swipe-video");
  if (!player) return;
  const play = holder.querySelector('[data-action="recreate-video-play"]');
  const sound = holder.querySelector('[data-action="recreate-video-sound"]');
  if(!play||!sound)return;
  player.muted=!createSoundEnabled();
  const sync = function () {
    const muted=player.muted||player.volume===0;
    play.innerHTML=mediaControlIcon(player.paused?"play":"pause");
    play.setAttribute("aria-label",player.paused?"Play video":"Pause video");play.title=play.getAttribute("aria-label");
    sound.innerHTML=mediaControlIcon(muted?"mute":"sound");
    sound.setAttribute("aria-label",muted?"Unmute video":"Mute video");sound.title=sound.getAttribute("aria-label");
  };
  ["play","pause","volumechange","loadedmetadata"].forEach(function(event){player.addEventListener(event,sync);});
  player.addEventListener("error",function(){play.innerHTML=mediaControlIcon("error");play.setAttribute("aria-label","Video unavailable");play.title="Video unavailable";play.disabled=true;sound.disabled=true;});
  sync();
  // A user gesture may permit audible autoplay. If blocked, keep the selected
  // sound preference and expose the play icon rather than silently changing it.
  if(player.paused)player.play().catch(()=>sync());
}
function renderRecreateSwipe() {
  const holder = root.querySelector(".recreate-swipe-body");
  if (!holder) return;
  const items = state.recreateSwipeItems || [];
  if (!items.length) {
    holder.innerHTML = '<div class="recreate-swipe-empty"><h3>Your next paid task is worth waiting for</h3><p>Check back for rewards, or share an original photo or video while you wait.</p></div><div class="recreate-swipe-footer rg-studio-direct-footer">'+studioGalleryButtons()+'<button class="recreate-swipe-primary" data-action="browse-recreate">Earn</button></div>';
    return;
  }
  const index = Math.max(0, Math.min(state.recreateSwipeIndex || 0, items.length - 1));
  const video = items[index];
  const thumbnailUrl = state.thumbnailUrls[video.id] || "";
  const mediaUrl = state.videoUrls[video.id] || "";
  const media = video.media_type === "image"
    ? (mediaUrl ? '<img src="' + esc(mediaUrl) + '" alt="' + esc(video.title) + '">' : (thumbnailUrl ? '<img src="' + esc(thumbnailUrl) + '" alt="' + esc(video.title) + '">' : '<div class="recreate-swipe-placeholder">IMAGE TASK</div>'))
    : swipeVideoMarkup(video,mediaUrl,thumbnailUrl);
  const reward = money(video.reward_amount, video.currency || "USD");
  const eligible=hasPositiveReward(video)&&video.created_by!==state.user?.id&&!getVideoSubmission(video.id);
  const cta=eligible?("Earn "+reward):getVideoSubmission(video.id)?"View submission":video.created_by===state.user?.id?"View your post":"Free · View post";
  function neighborPreview(item, direction) {
    if (!item) return "";
    const url = state.thumbnailUrls[item.id] || (item.media_type === "image" ? state.videoUrls[item.id] : "");
    const visual = url ? '<img src="' + esc(url) + '" alt="" loading="eager">' : '<span class="recreate-peek-placeholder">' + icon(item.media_type === "image" ? "image" : "play") + '</span>';
    return '<button class="recreate-swipe-peek recreate-swipe-peek-' + direction + '" data-action="recreate-swipe-' + direction + '" aria-label="' + (direction === "prev" ? "Previous task" : "Next task") + '">' + visual + '<span aria-hidden="true" class="recreate-peek-arrow">' + (direction === "prev" ? "‹" : "›") + '</span></button>';
  }
  holder.innerHTML = '<div class="recreate-swipe-stage" data-video-id="' + esc(video.id) + '">' +
    '<div class="recreate-swipe-deck' + (items.length > 1 ? ' has-neighbors' : '') + '">' +
    neighborPreview(items[index - 1], "prev") +
    '<div class="recreate-swipe-media">' + media + '</div>' +
    neighborPreview(items[index + 1], "next") + '</div>' +
    '<div class="recreate-swipe-copy"><span class="rg-swipe-position">'+(index+1)+' / '+items.length+'</span><h3>' + esc(video.title) + '</h3>' +(video.description?'<p class="rg-swipe-description">'+esc(video.description)+'</p>':'')+'<button type="button" class="rg-swipe-guide" data-action="recreate-swipe-guide" data-id="'+esc(video.id)+'">How to recreate <span aria-hidden="true">›</span></button>'+homeTaskStats(video) + '</div></div>' +
    '<div class="recreate-swipe-footer recreate-reward-footer rg-studio-direct-footer">'+studioGalleryButtons()+'<button class="recreate-swipe-primary recreate-earn-cta" data-action="'+(eligible?'recreate-swipe-earn':'recreate-swipe-recreate')+'" data-id="'+esc(video.id)+'" aria-label="'+esc(eligible?cta+" after approval":cta)+'"><strong>'+esc(cta)+'</strong></button></div>';

  syncSwipeVideoControls(holder);
  const stage = holder.querySelector(".recreate-swipe-stage");
  if (stage) {
    let startX = 0, startY = 0, swipeActive = false;
    stage.addEventListener("touchstart", function(event){swipeActive=!event.target.closest(".recreate-video-controls,.recreate-external-video,.rg-swipe-guide");const t=event.changedTouches[0];startX=t.clientX;startY=t.clientY;},{passive:true});
    stage.addEventListener("touchend", function(event){if(!swipeActive)return;swipeActive=false;const t=event.changedTouches[0],dx=t.clientX-startX,dy=t.clientY-startY;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)){state.recreateSwipeIndex=Math.max(0,Math.min(items.length-1,index+(dx<0?1:-1)));renderRecreateSwipe();}},{passive:true});
    stage.addEventListener("pointerdown", function(event){if(event.pointerType==="mouse"&&!event.target.closest(".recreate-video-controls,.recreate-external-video,.rg-swipe-guide"))stage.dataset.dragX=String(event.clientX);});
    stage.addEventListener("pointerup", function(event){if(event.pointerType!=="mouse"||!stage.dataset.dragX)return;const dx=event.clientX-Number(stage.dataset.dragX);delete stage.dataset.dragX;if(Math.abs(dx)>75){state.recreateSwipeIndex=Math.max(0,Math.min(items.length-1,index+(dx<0?1:-1)));renderRecreateSwipe();}});
  }
}

function openCreateMenuLegacy() {
  if (state.isAdmin) {
    modal('<span class="eyebrow">RICHGO STUDIO</span><h2>Create</h2><p class="panel-intro">Choose a media type first. Each upload has its own dedicated flow.</p>' +
      '<div class="create-menu-list create-media-choices">' +
      '<button class="create-menu-option" data-action="open-upload-video"><span class="create-menu-icon">' + icon("video") + '</span><span><strong>Upload a video</strong><small>Common video formats · video-only task</small></span><span>›</span></button>' +
      '<button class="create-menu-option" data-action="open-upload-image"><span class="create-menu-icon">' + icon("image") + '</span><span><strong>Upload a photo</strong><small>JPG, PNG or WebP · image-only task</small></span><span>›</span></button>' +
      '<button class="create-menu-option" data-action="navigate" data-page="submissions"><span class="create-menu-icon">' + icon("list") + '</span><span><strong>Review submissions</strong><small>Approve creator work and confirm rewards</small></span><span>›</span></button></div>', false, true);
  } else {
  const item=(act,glyph,title,sub)=>'<button type="button" class="rg-create-choice" data-action="'+act+'"><span class="rg-create-choice-icon">'+icon(glyph)+'</span><span><strong>'+title+'</strong><small>'+sub+'</small></span><span class="rg-create-chevron">›</span></button>';
  modal('<section class="rg-creator-studio"><div class="rg-create-choices">'+item("open-own-video-upload","video","Upload video","20% on approved recreations")+item("open-own-image-upload","image","Upload photo","20% on approved recreations")+item("browse-recreate","refresh","Recreate video","Find a paid video task")+'</div></section>',false,true);
  }
}
function autoOriginalTitle(value,mediaType,profile=state.profile){
 const limit=140,custom=String(value||"").trim();
 if(custom)return Array.from(custom).slice(0,limit).join("");
 const name=String(profile?.full_name||profile?.username||"RichGo Creator").replace(/\s+/g," ").trim()||"RichGo Creator";
 return Array.from((mediaType==="image"?"Photo":"Video")+" by "+name).slice(0,limit).join("");
}
function openOwnUploadModal(mediaType) {
 const isImage=mediaType==="image",label=isImage?"photo":"video",accept=isImage?"image/*":"video/*";
 modal('<h2>Upload '+label+'</h2><p class="panel-intro">'+(state.isAdminAccount?"Admin uploads publish directly. Set a reward from Admin later.":"Earn 20% on approved recreations.")+'</p>'+
 '<form id="own-'+(isImage?"image":"video")+'-form" class="form-stack simple-upload-form simple-user-publish-form">'+
 '<section class="rg-admin-media-zone"><label class="upload-dropzone rg-custom-file-zone"><span class="rg-upload-initial"><span class="upload-drop-icon">'+icon(isImage?"image":"video")+'</span><strong>Tap to upload '+label+'</strong><small>'+(isImage?"Photo · up to 10 MB":"Video · up to 1 GB")+'</small></span><input class="rg-visually-hidden-file" name="video_file" type="file" aria-label="Choose '+label+'" accept="'+accept+'" required></label><div class="upload-selected-preview" hidden></div></section>'+
 '<label>Title <span class="optional">(optional)</span><input name="title" maxlength="140" placeholder="'+esc(autoOriginalTitle("",mediaType))+'"></label>'+
 (!isImage?'<label>Description <span class="optional">(optional)</span><textarea name="description" rows="2" maxlength="1000" placeholder="Add a description"></textarea></label>':'')+
 '<div class="upload-progress" hidden><div class="progress-meta"><span>Uploading</span><strong>0%</strong></div><div class="progress-track"><span></span></div></div><button class="btn btn-primary btn-full" type="submit">'+(state.isAdminAccount?"Publish ":"Submit ")+label+'</button></form>',true,true);
}
async function refreshAfterUpload(){try{await loadData();}catch(e){state.loading=false;render();toast("Upload saved. Refresh to see the latest posts.","success");}}
function showUploadSuccess({file,mediaType,id,message,externalUrl="",savedUrl="",doneAction="close-modal"}){const url=savedUrl||state.videoUrls[id]||((file instanceof File&&file.size>0)?URL.createObjectURL(file):"");const attr=url.startsWith("blob:")?' data-preview-url="'+esc(url)+'"':"";const media=url?(mediaType==="image"?'<img src="'+esc(url)+'" '+attr+' alt="Uploaded photo">':'<video src="'+esc(url)+'" '+attr+' controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture disableRemotePlayback playsinline preload="metadata"></video>'):(externalUrl?playerMarkup({external_video_url:externalUrl,title:"Uploaded video",media_type:"video"},""):"");modal('<section class="rg-upload-success"><span class="rg-upload-success-icon">'+icon("check")+'</span><h2>'+esc(message)+'</h2>'+(media?'<div class="rg-upload-success-media">'+media+'</div>':'')+(String(message).toLowerCase().includes("submitted for review")?'<p class="rg-upload-confirmation">Received by RichGo · Waiting for admin review</p>':'')+'<button type="button" class="btn btn-primary btn-full" data-action="'+esc(doneAction)+'">Done</button></section>',true,true);if(mediaType==="image"&&file instanceof File&&file.size>0){const img=root.querySelector(".rg-upload-success-media img");if(img){let tried=false;const fallback=()=>{if(tried||!img.isConnected)return;tried=true;img.hidden=true;const reader=new FileReader();reader.onload=()=>{if(img.isConnected&&typeof reader.result==="string"){img.onload=()=>{img.hidden=false;};img.src=reader.result;}};reader.readAsDataURL(file);};img.addEventListener("error",fallback,{once:true});if(img.complete&&!img.naturalWidth)fallback();}}}
async function createOwnVideo(form, mediaType) {
  const data = new FormData(form);
  const isImage = mediaType === "image",file=isImage?await photoForSubmit(form.querySelector('[name="video_file"]'),data.get("video_file")):data.get("video_file");
  const imageType = file instanceof File && ["image/jpeg","image/png","image/webp"].includes(file.type);
  const videoType = file instanceof File ? getVideoMimeType(file) : "";
  if (!(file instanceof File) || file.size < 1 || (isImage ? !imageType : !videoType)) throw new Error(isImage ? "Choose a JPG, PNG or WebP photo for this upload." : "Choose a supported video file. MP4 (H.264/AAC) works best.");
  if (file.size > (isImage ? 10 * 1024 * 1024 : 1024 * 1024 * 1024)) throw new Error(isImage ? "Photo must be 10 MB or smaller." : "Video must be 1 GB or smaller.");
  if(!isImage)await ensureVideoPlayable(file);
  const title=autoOriginalTitle(data.get("title"),mediaType),publishDirect=!!state.isAdminAccount,expectedStatus=publishDirect?"published":"pending_review";
  setBusy(form, true, publishDirect?"Publishing…":"Submitting for review…");
  const ext = isImage?({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[file.type]:getVideoExtension(file);
  const id=richgoUUID(),uid=state.user.id;
  const path = uid + "/" + richgoUUID() + "." + ext;
  try {
    if (isImage) {
      const upload = await supabase.storage.from("reference-videos").upload(path, file, {cacheControl:"3600",upsert:false,contentType:file.type});
      if (upload.error) throw upload.error;
    } else {
      await uploadVideoFile("reference-videos", path, file, form, "Uploading your video", true);
    }
    const inserted = await supabase.from("reference_videos").insert({
      id,title: title, description: isImage?"":String(data.get("description") || "").trim(),
      instructions: "", storage_path: path, reward_amount: 0, currency: "USD",
      status: expectedStatus, created_by: uid, media_type: isImage ? "image" : "video"
    }).select("*").single();
    let saved=inserted.data;if(inserted.error){const check=await supabase.from("reference_videos").select("*").eq("id",id).maybeSingle();if(!check.error&&!check.data)await supabase.storage.from("reference-videos").remove([path]);if(check.error||!check.data)throw inserted.error;saved=check.data;}
    if(saved?.status!==expectedStatus)throw new Error("Upload status not confirmed. Contact Support before retrying.");state.lastUploadReceipt={id:saved.id,title,media_type:mediaType,status:saved.status,mode:"original",created_at:saved.created_at||new Date().toISOString()};homeLiveAt=0;state.homeLive=null;
    closeModal();await refreshAfterUpload();state.page="profile";state.profileTab="created";if(publishDirect)state.adminLibraryTab="published";render();
    showUploadSuccess({file,mediaType,id:saved.id,message:publishDirect?(isImage?"Photo published":"Video published"):(isImage?"Photo submitted for review":"Video submitted for review")});
  } finally { setBusy(form, false); }
}
function reportedTaskFields() {
  return '<fieldset class="reported-task-fields"><legend>Reported activity (optional)</legend><label>Download count<input type="number" name="reported_download_count" min="0" max="1000000000" step="1" placeholder="Verified count"></label><div class="reported-earn-fields"><fieldset class="rg-choice-group"><legend>Earnings figure</legend><div class="rg-choice-grid"><label><input type="radio" name="reported_earnings_kind" value="earners" checked><span>People</span></label><label><input type="radio" name="reported_earnings_kind" value="total"><span>Total USD</span></label></div></fieldset><label>Value<input type="number" name="reported_earnings_value" min="0" max="1000000000" step="0.01" placeholder="Verified amount or count"></label></div><small>Enter figures supported by your records. Shown as admin-reported, not verified by RichGo.</small></fieldset>';
}
function readReportedTaskStats(data) {
  function optionalNumber(raw, integerOnly) {
    const value = String(raw == null ? "" : raw).trim();
    if (!value) return null;
    if (!(integerOnly ? /^\d+$/ : /^\d+(?:\.\d{1,2})?$/).test(value)) throw new Error(integerOnly ? "Enter a whole-number reported count." : "Enter a valid reported USD amount with at most two decimal places.");
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0 || number > 1000000000) throw new Error("Enter reported figures between 0 and 1,000,000,000.");
    return number;
  }
  const kind = String(data.get("reported_earnings_kind") || "earners");
  if (!["earners","total"].includes(kind)) throw new Error("Choose a valid earnings figure.");
  const value = optionalNumber(data.get("reported_earnings_value"),kind === "earners");
  return {
    reported_download_count: optionalNumber(data.get("reported_download_count"),true),
    reported_earner_count: kind === "earners" ? value : null,
    reported_total_earned_usd: kind === "total" ? value : null
  };
}
function reportedTaskSummary(video) {
  const figures = [];
  const formatCount = (v) => new Intl.NumberFormat("en-US",{notation:"compact",maximumFractionDigits:1}).format(Number(v));
  if (video.reported_download_count != null) figures.push(formatCount(video.reported_download_count) + " downloads");
  if (video.reported_earner_count != null) figures.push(formatCount(video.reported_earner_count) + " earned");
  if (video.reported_total_earned_usd != null) figures.push(money(video.reported_total_earned_usd,"USD") + " earned total");
  return figures.length ? '<div class="recreate-reported-stats" aria-label="Admin-reported figures, not verified by RichGo"><span>Admin-reported</span><span>' + esc(figures.join(" · ")) + '</span></div>' : "";
}
function exclusiveChoice(checked=false){return '<label class="rg-exclusive-checkbox"><input type="checkbox" name="app_exclusive" value="1" '+(checked?'checked':'')+'><span><strong>App reward task</strong><small>Only verified install-bonus members can access this paid task.</small></span></label>';}
function exclusiveValue(data,reward){const active=data.get("app_exclusive")==="1";if(active&&reward<.01)throw new Error("App reward tasks require a positive reward.");return active;}
function publishStatusChoices() {
  return '<fieldset class="rg-choice-group"><legend>Visibility</legend><div class="rg-choice-grid"><label><input type="radio" name="status" value="published" checked><span>Public</span></label><label><input type="radio" name="status" value="draft"><span>Save draft</span></label></div></fieldset>';
}
function openEditReference(id) {
  if (!state.isAdmin) { toast("Admin access required.","error");return; }
  const v=state.videos.find(x=>x.id===id);if(!v)return;if(v.status==="pending_review"){openOriginalReview(id);return;}if(v.status==="rejected"){toast("This upload was rejected.","info");return;}
  const image=v.media_type==="image";
  modal('<h2>Edit '+(image?'photo':'video')+'</h2><p class="panel-intro">Change post details or future reward. Previously approved earnings remain unchanged.</p>'+
    '<form id="edit-reference-form" class="form-stack" data-id="'+esc(id)+'"><label>Title<input name="title" maxlength="140" required value="'+esc(v.title||"")+'"></label>'+
    '<label>Reward ('+esc(v.currency||"USD")+')<input name="reward_amount" type="number" min="0" step="0.01" required value="'+Number(v.reward_amount||0).toFixed(2)+'"><small>0 = Free</small></label>'+
    (!image?'<label>Description<textarea name="description" rows="2" maxlength="1000">'+esc(v.description||"")+'</textarea></label>':'')+recreationNoteFields(v)+
    exclusiveChoice(v.app_exclusive)+'<button class="btn btn-primary btn-full" type="submit">Save changes</button></form>',true,true);
}
async function saveEditedReference(form) {
  if(!state.isAdmin)throw new Error("Admin access required.");
  const v=state.videos.find(x=>x.id===form.dataset.id);if(!v)throw new Error("Post not found.");
  const d=new FormData(form),title=String(d.get("title")||"").trim(),reward=Number(d.get("reward_amount"));
  if(!title||title.length>140)throw new Error("Enter a title of up to 140 characters.");
  if(!Number.isFinite(reward)||reward<0||reward>1000||Math.abs(reward*100-Math.round(reward*100))>1e-6)throw new Error("Enter a reward between $0 and $1,000 with up to two decimal places.");
  setBusy(form,true,"Saving…");
  try{
    const updates={title,reward_amount:reward,description:v.media_type==="image"?(v.description||""):String(d.get("description")||"").trim(),...readRecreationNotes(d),app_exclusive:exclusiveValue(d,reward)};
    const result=await supabase.from("reference_videos").update(updates).eq("id",v.id).select("id").single();
    if(result.error||!result.data)throw result.error||new Error("Update was not confirmed.");
    Object.assign(v,updates);closeModal();await loadData();toast("Post updated.","success");
  }finally{setBusy(form,false);}
}
function openImageUploadModal() {
 modal('<h2>Upload photo</h2><form id="image-task-form" class="form-stack simple-upload-form admin-video-form rich-admin-photo-form rg-polished-publish-form">'+
 '<section class="rg-admin-media-zone"><label class="upload-dropzone admin-video-dropzone rg-custom-file-zone"><span class="rg-upload-initial"><span class="upload-drop-icon">'+icon("image")+'</span><strong>Tap to upload photo</strong><small>Photo · up to 10 MB</small></span><span class="rg-upload-change">Change photo</span><input class="rg-visually-hidden-file" name="image_file" type="file" aria-label="Upload your photo" accept="image/*" required></label><div class="upload-selected-preview" hidden></div></section>'+
 '<label>Title <span class="optional">(optional)</span><input name="title" maxlength="140" placeholder="'+esc(autoOriginalTitle("","image"))+'"></label>'+recreationNoteFields()+
 '<label>Reward (USD)<input name="reward_amount" type="number" min="0" step="0.01" value="0" required><small>0 = Free</small></label><details class="rich-publish-advanced"><summary>Optional reported stats</summary>'+reportedTaskFields()+'</details>'+
 exclusiveChoice()+'<button class="btn btn-primary btn-full" type="submit">Upload photo</button></form>',true,true);
}
async function createImageTask(form) {
  const data = new FormData(form), file = await photoForSubmit(form.querySelector('[name="image_file"]'),data.get("image_file"));const guideNotes=readRecreationNotes(data);
  if (!(file instanceof File) || file.size<1 || !["image/png","image/jpeg","image/webp"].includes(file.type)) throw new Error("Choose a PNG, JPG or WebP image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Image must be 10 MB or smaller.");
  const reward = Number(data.get("reward_amount"));
  if (!state.isAdmin) throw new Error("Admin access required.");
  if (!Number.isFinite(reward) || reward < 0 || Math.abs(reward * 100 - Math.round(reward * 100)) > 1e-6) throw new Error("Enter zero or a reward with up to two decimal places.");
  const reportedStats = readReportedTaskStats(data),appExclusive=exclusiveValue(data,reward);
  setBusy(form,true,"Uploading image…");
  const id=richgoUUID(), ext=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[file.type];
  const path=id+"/"+richgoUUID()+"."+ext;
  try {
    const uploaded=await supabase.storage.from("reference-videos").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});
    if(uploaded.error) throw uploaded.error;
    // The original photo supplies its preview: avoid a duplicate upload.
    const inserted=await supabase.from("reference_videos").insert({id,title:autoOriginalTitle(data.get("title"),"image"),description:"",...guideNotes,reward_amount:reward,currency:"USD",app_exclusive:appExclusive,status:"published",created_by:state.user.id,media_type:"image",storage_path:path,thumbnail_path:null,...reportedStats}).select("*").single();
    if(inserted.error){const check=await supabase.from("reference_videos").select("id,status").eq("id",id).maybeSingle();if(!check.error&&!check.data){await supabase.storage.from("reference-videos").remove([path]);}if(check.error||!check.data||check.data.status!=="published")throw inserted.error;}
    if(!inserted.error&&inserted.data?.status!=="published")throw new Error("Publication was not confirmed.");closeModal(); await refreshAfterUpload(); showUploadSuccess({file,mediaType:"image",id,message:"Photo published"});
  } finally { setBusy(form,false); }
}
async function openUploadModal() {
 modal('<h2>Upload video</h2><form id="video-form" class="form-stack simple-upload-form admin-video-form rg-polished-publish-form">'+
 '<input type="hidden" name="media_type" value="video">'+
 '<section class="rg-admin-media-zone"><label class="upload-dropzone admin-video-dropzone rg-custom-file-zone"><span class="rg-upload-initial"><span class="upload-drop-icon">'+icon("video")+'</span><strong>Tap to upload video</strong><small>Common video formats · up to 1 GB</small></span><span class="rg-upload-change">Change video</span><input class="rg-visually-hidden-file" name="video_file" type="file" aria-label="Upload your video" accept="video/*"></label><div class="upload-selected-preview" hidden></div></section>'+
 '<div class="rg-thumbnail-zone"><label class="rg-thumbnail-upload"><span class="rg-thumb-upload-label"><span>'+icon("image")+'</span><strong>Upload your thumbnail</strong><small>Optional</small></span><span class="admin-auto-thumbnail" hidden><img alt="Thumbnail preview"></span><input class="rg-visually-hidden-file" name="thumbnail_file" type="file" aria-label="Upload your thumbnail" accept="image/*"></label><button type="button" class="rg-clear-thumbnail" data-action="clear-thumbnail" aria-label="Remove custom thumbnail" hidden>×</button></div>'+
 '<details class="admin-video-link rich-publish-advanced"><summary>Use an online video link instead</summary><label>Video URL<input name="external_video_url" type="url" placeholder="YouTube or supported link"></label><small>Upload a file or enter a link, not both.</small></details>'+
 '<label>Title <span class="optional">(optional)</span><input name="title" maxlength="140" placeholder="'+esc(autoOriginalTitle("","video"))+'"></label><label>Description<textarea name="description" rows="2" maxlength="1000" placeholder="Short description"></textarea></label>'+recreationNoteFields()+
 '<label>Reward (USD)<input name="reward_amount" type="number" min="0" step="0.01" value="0" required><small>0 = Free</small></label>'+
 '<details class="rich-publish-advanced"><summary>Optional reported stats</summary>'+reportedTaskFields()+'</details>'+
 '<div class="upload-progress" hidden><div class="progress-meta"><span>Uploading</span><strong>0%</strong></div><div class="progress-track"><span></span></div></div>'+
 exclusiveChoice()+'<button class="btn btn-primary btn-full" type="submit">Upload video</button></form>',true,true);
}
async function openSubmissionModal(id) {
  const item = state.submissions.find(function (row) { return row.id === id; });
  if (!item) return;
  const video = state.videos.find(function (row) { return row.id === item.video_id; });
  const profile = state.profiles.find(function (row) { return row.id === item.user_id; });
  const uid=state.user?.id,admin=state.isAdmin;
  if(!admin&&item.user_id!==uid)return;
  let url="";try{url=await signedUrl("submissions",item.submitted_path);}catch{}
  if(state.user?.id!==uid||state.isAdmin!==admin)return;
  if(url)state.submissionUrls[id]=url;
  const preview = !url ? '<div class="video-placeholder player-placeholder">Submission preview is unavailable.</div>' :
    (item.media_type === "image" ? '<img class="protected-image" src="' + esc(url) + '" alt="Creator image submission">' :
    '<video class="video-player" src="' + esc(url) + '" controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture disableRemotePlayback playsinline preload="metadata"></video>');
  const adminActions = state.isAdmin && url ? '<div class="admin-modal-tools"><button class="btn btn-soft btn-small rg-admin-compact-action" data-action="admin-download-submission" data-id="'+esc(id)+'" aria-label="Download" title="Download">'+adminActionGlyph("Download")+'</button><button class="btn btn-soft btn-small rg-admin-compact-action" data-action="share-submission" data-id="'+esc(id)+'" aria-label="Share" title="Share">'+adminActionGlyph("Share")+'</button></div>' : '';
  modal('<span class="eyebrow">SUBMISSION DETAILS</span><h2>' + esc(submissionDisplayTitle(item,video,profile?.full_name)) + '</h2>' +
    '<div class="modal-player protected-media">' + preview + '</div>' + adminActions +
    '<div class="task-detail-grid"><div><span class="detail-label">CREATOR</span><strong>' + esc(profile && profile.full_name || "You") + '</strong></div><div><span class="detail-label">SUBMITTED</span><strong>' + esc(dateText(item.created_at)) + '</strong></div></div>' +
    '<div class="task-description"><h3>Creator note</h3><p>' + esc(item.note || "No note added.") + '</p><h3>Review status</h3>' + statusBadge(item.status) +
    (item.reviewer_note ? '<p class="reviewer-note">' + esc(item.reviewer_note) + '</p>' : '') + '</div>', true);
}
async function openReviewModal(id) {
  if(!state.isAdmin)return;
  const item = state.submissions.find(function (row) { return row.id === id; });
  if (!item) return;
  const video = state.videos.find(function (row) { return row.id === item.video_id; });
  const profile = state.profiles.find(function (row) { return row.id === item.user_id; });
  const uid=state.user?.id;let url="";try{url=await signedUrl("submissions",item.submitted_path);}catch{}
  if(!state.isAdmin||state.user?.id!==uid)return;
  if(url)state.submissionUrls[id]=url;
  const preview = !url ? '<div class="video-placeholder player-placeholder">Submission preview is unavailable.</div>' :
    (item.media_type === "image" ? '<img class="protected-image" src="' + esc(url) + '" alt="Creator image submission">' :
    '<video class="video-player" src="' + esc(url) + '" controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture disableRemotePlayback playsinline preload="metadata"></video>');
  const adminActions = url ? '<div class="admin-modal-tools"><button class="btn btn-soft btn-small rg-admin-compact-action" data-action="admin-download-submission" data-id="'+esc(id)+'" aria-label="Download" title="Download">'+adminActionGlyph("Download")+'</button><button class="btn btn-soft btn-small rg-admin-compact-action" data-action="share-submission" data-id="'+esc(id)+'" aria-label="Share" title="Share">'+adminActionGlyph("Share")+'</button></div>' : '';
  modal('<span class="eyebrow">ADMIN REVIEW</span><h2>Review creator submission</h2>' +
    '<div class="review-context"><strong>' + esc(submissionDisplayTitle(item,video,profile?.full_name)) + '</strong><span>Submitted by ' + esc(profile && profile.full_name || shortId(item.user_id)) + ' · ' + esc(dateText(item.created_at)) + '</span></div>' +
    '<div class="modal-player protected-media">' + preview + '</div>' + adminActions +
    '<div class="task-description"><h3>Creator note</h3><p>' + esc(item.note || "No note added.") + '</p><p><strong>Requested reward:</strong> ' + money(item.requested_reward_amount || (video && video.reward_amount) || 0, video && video.currency || "USD") + '</p></div>' +
    '<form id="review-form" class="form-stack" data-submission-id="' + esc(id) + '">' +
      '<label>Approved reward (USD)<input name="approved_reward_amount" type="number" min="0" max="1000" step="0.01" value="' + Number(item.requested_reward_amount || (video && video.reward_amount) || 0).toFixed(2) + '" required></label>' +
      '<label>Review feedback<textarea name="reviewer_note" rows="3" maxlength="2000" placeholder="Give the creator clear feedback"></textarea></label>' +
      '<div class="review-actions"><button class="btn btn-primary" type="submit" name="status" value="approved">Approve for claim</button>' +
      '<button class="btn btn-soft" type="submit" name="status" value="revision_requested">Request revision</button>' +
      '<button class="btn btn-danger-soft" type="submit" name="status" value="rejected">Reject</button></div>' +
    '</form>', true);
}
async function signedUrl(bucket, path) {
  if (!path) return "";
  const result = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  if (result.error) return "";
  return result.data.signedUrl;
}
function uploadProgress(form, percent, label) {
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
async function uploadVideoFile(bucket, path, file, form, label, allowDirectFallback) {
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
async function loadProfile() {
  if (!state.user) return;
  const uid=state.user.id;let result = await timedRead(()=>supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),18000);
  if (!result.data && !result.error) {
    await new Promise(function (resolve) { window.setTimeout(resolve, 300); });
    result = await timedRead(()=>supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),18000);
  }
  if (result.error) throw result.error;
  if (!result.data) throw new Error("Your profile is still being created. Please sign out and sign in again.");
  if(state.user?.id!==uid)return;state.profile = result.data;
  state.isAdminAccount = result.data.role === "admin";
  state.adminViewAsUser = false;
  state.isAdmin = state.isAdminAccount;
  state.page = state.isAdmin ? "profile" : "videos";
}
const signedMediaCache=new Map();
async function signedMediaBatch(bucket,rows,pathKey){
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
async function fetchRichGoRows(queryFactory,pageSize=250){
  const all=[];for(let from=0;;from+=pageSize){const result=await queryFactory().range(from,from+pageSize-1);if(result.error)return{data:null,error:result.error};const part=result.data||[];all.push(...part);if(part.length<pageSize)return{data:all,error:null};}
}
const stableCreated=(table,ascending=false)=>()=>supabase.from(table).select("*").order("created_at",{ascending}).order("id",{ascending});
let feedLoadSequence=0;
function activeInteraction(){return !!(state.detailVideoId||root.querySelector(".modal,[aria-busy=true]")||document.activeElement?.matches("input,textarea,select,[contenteditable=true]"));}
function timedRead(work,ms=22000){
 let timer;return Promise.race([Promise.resolve().then(work),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("Connection timed out")),ms);})]).finally(()=>clearTimeout(timer));
}
function checked(result){if(result?.error)throw result.error;return result?.data??[];}
function renderSettledGroup(key){
 const detail=!!(state.detailVideoId||state.pendingDetailRoute);
 // A pending detail page can finish loading, but never replace an open upload or player.
 if(detail){if(root.querySelector(".rg-detail-load-frame")&&!root.querySelector(".modal"))render();return;}
 if(state.quickSearchOpen&&state.page==="videos"){if(["feed","media","submissions","metrics","profile","ranking","final"].includes(key)){const g=root.querySelector("#video-grid");if(g)g.innerHTML=renderVideoGrid();}return;}
 if(activeInteraction())return;
 const page=state.page;
 if(key==="wallet"&&!pageDependencies(page).includes("wallet")){
   const earned=root.querySelector(".header-total-earned strong"),available=root.querySelector(".rich-profile-wallet-pill strong");
   if(earned)earned.innerHTML=state.usdWalletReady?esc(money(myEarnings(),state.walletCurrency||"USD")):pendingBalanceMarkup();
   if(available)available.innerHTML=state.usdWalletReady?esc(money(myWalletBalance(),state.walletCurrency||"USD")):pendingBalanceMarkup();
 }
 if(key!=="final"&&!pageDependencies(page).includes(key)&&!(page==="videos"&&["feed","media","submissions","wallet","metrics","profile","ranking","bonus"].includes(key))&&!(page==="settings"&&["profile","wallet"].includes(key))&&!(page==="profile"&&["media","submissionMedia"].includes(key))&&!(page==="inbox"&&key==="avatars")&&!((page==="leaderboard"||page==="public-creator")&&key==="networkMedia"))return;
 const y=window.scrollY||0;
 if(page==="videos"&&root.querySelector("#video-grid")){
   if(key==="bonus"){refreshLiveCardDom();}
   else if(key==="wallet"){const balanceEl=root.querySelector(".header-total-earned strong");if(balanceEl)balanceEl.innerHTML=state.usdWalletReady?esc(money(myEarnings(),state.walletCurrency||"USD")):pendingBalanceMarkup();}
   else if(["feed","media","submissions","metrics","profile","ranking"].includes(key)){root.querySelector("#video-grid").innerHTML=renderVideoGrid();}
   return;
 }
 if(key==="final"&&!root.querySelector(".rg-page-skeleton,.rg-load-error"))return;
 render();if(page!=="inbox"&&y>0)window.scrollTo(0,y);
}
async function loadData(){
 if(!state.user)return;
 const uid=state.user.id,role=state.isAdmin,adminAccount=state.isAdminAccount,seq=++feedLoadSequence;
 const current=()=>state.user?.id===uid&&state.isAdmin===role&&seq===feedLoadSequence;
 const keys=["feed","media","submissions","wallet","members","inbox","notifications","social","profile","ranking","bonus","targets","highlights","metrics","submissionMedia","avatars"];
 state.pageLoads=Object.fromEntries([...keys,"networkMedia"].map(k=>[k,"loading"]));state.feedStatus="loading";state.loading=true;state.usdWalletReady=false;
 if(!activeInteraction()||root.querySelector(".rg-detail-load-frame"))render();
 async function group(key,work,apply){
   try{
     const value=await timedRead(work);
     if(!current())return false;
     apply(value);state.pageLoads[key]="ready";if(key==="feed")state.feedStatus="ready";
     renderSettledGroup(key);return true;
   }catch(error){
     if(!current())return false;
     state.pageLoads[key]="error";if(key==="ranking")state.partnersReady=false;if(key==="bonus")state.bonusReady=false;if(key==="highlights")state.highlightsReady=false;if(key==="feed")state.feedStatus="error";if(key==="wallet"){state.usdWalletReady=false;state.walletAdjustmentsReady=false;}
     console.warn("RichGo "+key+" load failed:",error?.message||error);renderSettledGroup(key);return false;
   }
 }
 function rows(table){return fetchRichGoRows(stableCreated(table)).then(checked);}
 const feed=group("feed",()=>rows("reference_videos"),data=>{state.videos=data;});
 const media=feed.then(ok=>ok?group("media",()=>Promise.all([signedMediaBatch("reference-videos",state.videos,"storage_path"),signedMediaBatch("thumbnails",state.videos,"thumbnail_path")]),([sources,thumbs])=>{state.videoUrls=sources;state.thumbnailUrls=thumbs;}):current()&&(state.pageLoads.media="error"));
 const submissions=group("submissions",()=>rows("submissions"),data=>{if(adminAccount)state.adminAllSubmissions=data.slice();state.submissions=role?data:data.filter(x=>x.user_id===uid);});
 const submissionMedia=submissions.then(ok=>ok?group("submissionMedia",()=>signedMediaBatch("submissions",state.submissions,"submitted_path"),data=>{state.submissionUrls=data;}):current()&&(state.pageLoads.submissionMedia="error"));
 const wallet=group("wallet",async()=>{
   const [earnings,withdrawals,adjustments,currency]=await Promise.all([rows("earnings"),rows("withdrawal_requests"),fetchRichGoRows(()=>supabase.from("richgo_wallet_adjustments").select("id,user_id,kind,amount,reason,earning_id,created_at").order("created_at",{ascending:false}).order("id",{ascending:false})).then(checked),Promise.resolve(supabase.rpc("richgo_wallet_currency")).then(checked)]);
   if(String(currency).toUpperCase()!=="USD")throw new Error("Wallet currency not verified");return {earnings,withdrawals,adjustments,currency};
 },({earnings,withdrawals,adjustments})=>{if(adminAccount){state.adminAllEarnings=earnings.slice();state.adminAllWithdrawals=withdrawals.slice();}state.earnings=role?earnings:earnings.filter(x=>x.user_id===uid);state.withdrawals=role?withdrawals:withdrawals.filter(x=>x.user_id===uid);state.walletAdjustments=adjustments;state.walletAdjustmentsReady=true;state.walletCurrency="USD";state.usdWalletReady=true;});
 const members=group("members",()=>role?rows("profiles"):Promise.resolve([]),data=>{state.profiles=data;});
 const inbox=group("inbox",async()=>{
   const threads=checked(await fetchRichGoRows(()=>supabase.from("inbox_threads").select("*").order("updated_at",{ascending:false}).order("id",{ascending:false}))).filter(t=>role||t.user_id===uid);
   const messages=threads.length?checked(await loadInboxMessageRows(threads.map(t=>t.id))):[];return {threads,messages};
 },({threads,messages})=>{state.inboxThreads=threads;state.inboxMessages=messages;});
 const avatars=Promise.all([members,inbox]).then(([m,t])=>m&&t?group("avatars",async()=>{const people=role?[...new Set(state.inboxThreads.map(x=>x.user_id))].slice(0,100):[];const records=await Promise.all(people.map(async id=>{const p=state.profiles.find(x=>x.id===id);try{return [id,p?.avatar_path?await signedUrl("profile-media",p.avatar_path):""];}catch{return [id,""];}}));return Object.fromEntries(records.filter(x=>x[1]));},data=>{state.memberAvatars=data;}):current()&&(state.pageLoads.avatars="error"));
 const notifications=group("notifications",()=>Promise.resolve(supabase.from("user_notifications").select("*").order("created_at",{ascending:false}).limit(100)).then(checked),data=>{state.notifications=data.filter(n=>role||n.user_id===uid);});
 const social=group("social",async()=>{const [follows,stats]=await Promise.all([supabase.from("user_follows").select("following_id").eq("follower_id",uid),supabase.rpc("richgo_my_social_stats")]);return [checked(follows),checked(stats)];},([follows,stats])=>{state.followingIds=follows.map(x=>x.following_id);state.socialStats={followers:Number(stats[0]?.follower_count||0),following:Number(stats[0]?.following_count??follows.length)};});
 const profile=group("profile",async()=>{
   const [history,saved,rank,recreated,approved,created,avatar,cover]=await Promise.all([
     supabase.from("video_history").select("video_id,last_viewed_at,created_at").eq("user_id",uid).order("last_viewed_at",{ascending:false}).order("video_id",{ascending:true}).range(0,state.historyLimit),
     supabase.from("profile_saved_videos").select("video_id,created_at").eq("user_id",uid).order("created_at",{ascending:false}),
     supabase.rpc("richgo_my_rank"),
     supabase.from("submissions").select("id",{count:"exact",head:true}).eq("user_id",uid),
     supabase.from("submissions").select("id",{count:"exact",head:true}).eq("user_id",uid).eq("status","approved"),
     supabase.from("reference_videos").select("id",{count:"exact",head:true}).eq("created_by",uid).eq("status","published"),
     signedUrl("profile-media",state.profile?.avatar_path).catch(()=>""),signedUrl("profile-media",state.profile?.cover_path).catch(()=>"")
   ]);return {history,saved,rank,recreated,approved,created,avatar,cover};
 },r=>{state.historyReady=!r.history.error;state.history=state.historyReady?(r.history.data||[]).slice(0,state.historyLimit):[];state.historyHasMore=state.historyReady&&(r.history.data||[]).length>state.historyLimit;state.savedReady=!r.saved.error;state.savedVideos=state.savedReady?(r.saved.data||[]):[];state.profileRankLoaded=!r.rank.error;state.profileRank=state.profileRankLoaded?Number(r.rank.data?.[0]?.rank_position)||null:null;state.profileCounts={recreated:r.recreated.error?null:r.recreated.count,approved:r.approved.error?null:r.approved.count,created:r.created.error?null:r.created.count};state.profileMediaReady=!!state.profile&&Object.hasOwn(state.profile,"avatar_path")&&Object.hasOwn(state.profile,"cover_path");state.profileAvatarUrl=r.avatar;state.profileCoverUrl=r.cover;});
 const ranking=group("ranking",async()=>{const [real,partner]=await Promise.all([supabase.rpc("richgo_public_creators"),supabase.from("richgo_partner_creators").select("*")]);return [checked(real),checked(partner)];},([real,partner])=>{state.leaderboard=real;state.partnerCreators=partner;state.partnersReady=true;});
 const networkMedia=ranking.then(ok=>ok?group("networkMedia",()=>networkMediaFor(state.partnerCreators),data=>{state.partnerMedia=data;}):current()&&(state.pageLoads.networkMedia="error"));
 const bonus=group("bonus",()=>Promise.resolve(supabase.from("richgo_install_bonus_claims").select("user_id,thread_id,reported_mode,status,requested_at,reviewed_at,earning_id").order("requested_at",{ascending:false})).then(checked),data=>{state.bonusReady=true;state.bonusClaims=data;});
 const targets=group("targets",()=>role?Promise.resolve(supabase.from("richgo_creator_admin_targets").select("user_id,follower_target")).then(checked):Promise.resolve([]),data=>{state.creatorAdminTargets=data;});
 const highlights=group("highlights",()=>Promise.resolve(supabase.from("richgo_creator_highlights").select("user_id,featured_position,reported_followers,reported_earnings_usd,updated_at").order("featured_position",{ascending:true})).then(checked),data=>{state.highlightsReady=true;state.creatorHighlights=data;});
 const metrics=group("metrics",()=>Promise.resolve(supabase.rpc("richgo_reference_task_metrics")).then(checked),data=>{state.taskMetrics=Object.fromEntries(data.map(x=>[x.video_id,x]));});
 await Promise.all([feed,media,submissions,submissionMedia,wallet,members,inbox,avatars,notifications,social,profile,ranking,networkMedia,bonus,targets,highlights,metrics]);
 if(!current())return;
 state.loading=false;renderSettledGroup("final");
}
function firstCreatorEntry(user,saved,now=Date.now()){
 if(!user?.id||state.isAdminAccount||state.isAdmin)return false;
 const key="richgo-first-create:"+user.id,pending="richgo-signup-start:"+user.id;
 let already=false,requested=false;try{already=localStorage.getItem(key)==="1";requested=localStorage.getItem(pending)==="1";}catch(e){}
 if(already)return false;
 const created=Date.parse(user.created_at||"");
 const recent=Number.isFinite(created)&&now>=created&&now-created<86400000;
 const hasOwnSaved=!!saved&&(!saved.userId||saved.userId===user.id);
 const first=requested||(!hasOwnSaved&&recent);
 if(first||hasOwnSaved)try{localStorage.setItem(key,"1");localStorage.removeItem(pending);}catch(e){}
 return first;
}
async function acceptSession(session) {
  if (!session) {
    clearSubmissionPreview();
    feedLoadSequence++;state.pageLoads={};state.profileLoadStatus="idle";state.feedStatus="idle";state.pendingDetailRoute="";state.originalReviewFilter="pending_review";state.adminLibraryTab="uploads";state.adminPublishedTab="all";state.partnerCreators=[];state.partnerMedia={};state.partnersReady=false;state.walletReturnPage="videos";signedMediaCache.clear();state.videoUrls={};state.thumbnailUrls={};state.submissionUrls={};state.inboxMessages=[];state.inboxThreads=[];state.activeThreadId="";state.guideHelpDraft=null;state.usdWalletReady=false;state.loading=false;
    state.session = null;
    state.user = null;deletedPostIds.clear();archivedPostIds.clear();state.welcomeGuideAt=null;state.lastUploadReceipt=null;state.homeLive=null;state.homeLiveError=false;state.homeGuideOpen=false;state.quickSearchOpen=false;state.historyLimit=50;state.historyHasMore=false;
    state.profile = null;
    state.bonusClaims=[];state.bonusReady=false;state.walletAdjustments=[];state.walletAdjustmentsReady=false;state.creatorAdminTargets=[];state.photoShapes={};state.taskMetrics={};state.creatorHighlights=[];state.highlightsReady=false;state.memberAvatars={};
    state.savedVideos=[];state.savedReady=false;state.historyReady=false;state.profileMediaReady=false;state.profileAvatarUrl="";state.profileCoverUrl="";state.profileRank=null;state.profileRankLoaded=false;state.profileCounts={};
    state.isAdmin = false;
    state.isAdminAccount = false;
    state.adminViewAsUser = false;
    state.adminAllSubmissions = null;
    state.adminAllEarnings = null;
    state.adminAllWithdrawals = null;
    state.videos = [];
    state.submissions = [];
    state.earnings = [];
    state.withdrawals = [];
    state.profiles = [];state.leaderboard=[];state.followingIds=[];state.socialStats={followers:0,following:0};state.history=[];state.notifications=[];state.detailVideoId="";state.publicCreatorId="";
    render();
    return;
  }
  if(state.user&&state.user.id!==session.user.id)await acceptSession(null);
  let saved=history.state?.richgoRoute||(()=>{try{return JSON.parse(sessionStorage.getItem(RICHGO_ROUTE_KEY)||"null")}catch{return null}})();if(saved?.userId&&saved.userId!==session.user.id)saved=null;state.session=session;state.user=session.user;state.profileLoadStatus="loading";render();
  try{await loadProfile();if(state.user?.id!==session.user.id)return;state.profileLoadStatus="ready";void ensureWelcomeGuide();const freshCreate=firstCreatorEntry(session.user,saved);if(freshCreate){state.page="create";state.pendingDetailRoute="";state.detailVideoId="";saved=null;}else if(saved){restoreAppRoute({...saved,detailVideoId:""});state.pendingDetailRoute=saved.detailVideoId||"";}
    const startPage=state.page;await loadData();if(state.user?.id!==session.user.id||activeInteraction())return;if(state.page===startPage&&saved?.detailVideoId&&state.pendingDetailRoute)restoreAppRoute(saved);
    try {
      if(history.state&&history.state.richgoRoute) {
        history.replaceState(Object.assign({},history.state,{richgoRoute:getAppRoute()}),"",location.href);
      } else {
        history.replaceState({richgoRoute:getAppRoute(),richgoBackGuard:true},"",location.href);
        history.pushState({richgoRoute:getAppRoute()},"",location.href);
      }
    } catch(error) {}
    render();if(freshCreate&&state.page==="create"&&pageDataStatus("detail")==="ready")openRecreateSwipe(0);
  } catch (error) {
    console.error(error);
    if(state.user?.id!==session.user.id)return;state.profileLoadStatus="error";render();
    toast(error.message || "Could not load your account.", "error");
  }
}
async function callAdmin(payload) {
  const response = await fetch(SUPABASE_URL + "/functions/v1/richgo-admin", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_PUBLISHABLE_KEY,
      "Authorization": "Bearer " + state.session.access_token
    },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(function () { return {}; });
  if (!response.ok) throw new Error(data.error || "Admin action failed.");
  return data;
}
function authRedirectUrl(flow) {
  const url = new URL(window.location.origin + "/");
  if (flow) url.searchParams.set("auth", flow);
  return url.toString();
}
function validRichGoPassword(password){return Array.from(String(password||"")).length>=6&&/\p{L}/u.test(password)&&/\p{N}/u.test(password);}
async function submitAuth(form) {
  const data = new FormData(form);
  const mode = state.authMode;
  const email = String(data.get("email") || "").trim().toLowerCase();
  const password = String(data.get("password") || "");
  if (!email) throw new Error("Enter your email address.");

  if (mode === "signup" && password !== String(data.get("confirm_password") || "")) {
    throw new Error("Your passwords do not match.");
  }
  if (mode === "signup" && !validRichGoPassword(password)) throw new Error("Use at least 6 characters, including a letter and a number.");

  setBusy(form, true, mode === "signup" ? "Creating account…" : (mode === "forgot" ? "Sending reset link…" : "Signing in…"));
  state.authEmail = email;
  state.authNotice = "";
  try {
    if (mode === "signup") {
      const fullName = String(data.get("full_name") || "").trim();
      if (!fullName) throw new Error("Enter your full name.");
      const result = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: authRedirectUrl("confirmed")
        }
      });
      if (result.error) throw result.error;

      if (result.data.user && Array.isArray(result.data.user.identities) && result.data.user.identities.length === 0) {
        state.authMode = "signin";
        state.authNotice = "This email may already be registered. Try signing in or reset your password.";
        state.authNoticeKind = "info";
        render();
      } else if (result.data.session) {
        if(result.data.user?.id)try{localStorage.setItem("richgo-signup-start:"+result.data.user.id,"1");}catch(e){}
        await acceptSession(result.data.session);
        toast("Welcome to RichGo!", "success");
      } else {
        if(result.data.user?.id)try{localStorage.setItem("richgo-signup-start:"+result.data.user.id,"1");}catch(e){}
        state.authMode = "verify";
        state.authNotice = "";
        state.authNoticeKind = "success";
        render();
      }
    } else if (mode === "forgot") {
      const result = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: authRedirectUrl("reset")
      });
      if (result.error) throw result.error;
      state.authMode = "reset-sent";
      state.authNotice = "";
      state.authNoticeKind = "success";
      render();
    } else {
      const result = await supabase.auth.signInWithPassword({ email: email, password: password });
      if (result.error) throw result.error;
      await acceptSession(result.data.session);
      toast("Signed in successfully.", "success");
    }
  } catch (error) {
    if (mode === "signin" && /email not confirmed|email_not_confirmed/i.test(error.message || "")) {
      state.authMode = "verify";
      state.authNotice = "Please confirm your email address before signing in. You can resend the confirmation link below.";
      state.authNoticeKind = "info";
    } else {
      state.authNotice = error.message || "Authentication could not be completed. Please try again.";
      state.authNoticeKind = "error";
    }
    render();
  } finally {
    setBusy(form, false);
  }
}
async function submitResetPassword(form) {
  const data = new FormData(form);
  const password = String(data.get("new_password") || "");
  const confirmation = String(data.get("confirm_password") || "");
  if (!validRichGoPassword(password)) throw new Error("Use at least 6 characters, including a letter and a number.");
  if (password !== confirmation) throw new Error("Your passwords do not match.");

  setBusy(form, true, "Updating password…");
  try {
    const result = await supabase.auth.updateUser({ password: password });
    if (result.error) throw result.error;
    state.authMode = "signin";
    state.authEmail = state.user && state.user.email ? state.user.email : state.authEmail;
    state.authNotice = "Your password has been updated. Sign in with your new password.";
    state.authNoticeKind = "success";
    await supabase.auth.signOut();
    state.session = null;
    state.user = null;
    state.profile = null;
    render();
  } catch (error) {
    state.authNotice = error.message || "Password could not be updated. Request a new reset link.";
    state.authNoticeKind = "error";
    render();
  } finally {
    setBusy(form, false);
  }
}
async function resendAuthEmail(type) {
  if (!state.authEmail) {
    state.authMode = "signin";
    state.authNotice = "Enter your email address to continue.";
    state.authNoticeKind = "info";
    render();
    return;
  }
  try {
    let result;
    if (type === "signup") {
      result = await supabase.auth.resend({
        type: "signup",
        email: state.authEmail,
        options: { emailRedirectTo: authRedirectUrl("confirmed") }
      });
    } else {
      result = await supabase.auth.resetPasswordForEmail(state.authEmail, {
        redirectTo: authRedirectUrl("reset")
      });
    }
    if (result.error) throw result.error;
    state.authNotice = type === "signup"
      ? "A new confirmation email has been requested. Check your inbox."
      : "If an account exists for this address, a new reset email is on its way.";
    state.authNoticeKind = "success";
  } catch (error) {
    state.authNotice = error.message || "The email could not be sent. Please try again later.";
    state.authNoticeKind = "error";
  }
  render();
}
async function generateVideoThumbnail(file) {
  return new Promise(function(resolve) {
    const url = URL.createObjectURL(file), video = document.createElement("video");
    let finished = false, captured = false;
    video.muted = true; video.playsInline = true; video.preload = "auto";
    const done = function(blob) {
      if (finished) return;
      finished = true;
      video.removeAttribute("src"); video.load();
      URL.revokeObjectURL(url);
      resolve(blob || null);
    };
    const capture = function() {
      if (captured || !video.videoWidth || !video.videoHeight) return;
      captured = true;
      try {
        const canvas = document.createElement("canvas");
        const ratio = Math.min(1, 1280 / video.videoWidth);
        canvas.width = Math.max(1, Math.round(video.videoWidth * ratio));
        canvas.height = Math.max(1, Math.round(video.videoHeight * ratio));
        const context = canvas.getContext("2d");
        if (!context) return done(null);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function(blob) { done(blob); }, "image/jpeg", 0.86);
      } catch (error) { done(null); }
    };
    video.addEventListener("loadeddata", function() {
      if (Number.isFinite(video.duration) && video.duration > 0.25) {
        try { video.currentTime = Math.min(0.35, video.duration / 10); }
        catch (error) { capture(); }
      } else capture();
    }, {once:true});
    video.addEventListener("seeked", capture, {once:true});
    video.addEventListener("error", function() { done(null); }, {once:true});
    window.setTimeout(function() { if (!finished) capture(); if (!finished) done(null); }, 10000);
    video.src = url;
    video.load();
  });
}
async function createVideo(form) {
  const data = new FormData(form);
  const file = data.get("video_file");
  const isImage = false;
  const thumb = data.get("thumbnail_file");
  if(thumb instanceof File&&thumb.size>0&&(!["image/jpeg","image/png","image/webp"].includes(thumb.type)||thumb.size>10*1024*1024))throw new Error("Thumbnail must be a JPG, PNG or WebP up to 10 MB.");
  const externalUrl = String(data.get("external_video_url") || "").trim();
  if (!(file instanceof File && file.size > 0) && !externalUrl) throw new Error("Choose a video file or add an admin-only online reference link.");
  if (file instanceof File && file.size > 0 && externalUrl) throw new Error("Choose either a video file or an online reference link, not both.");
  if (file instanceof File && file.size > 0 && !getVideoMimeType(file)) throw new Error("This is the video uploader. Choose a video file. Use Image Studio for photos.");
  if (file instanceof File && file.size > (isImage ? 10 * 1024 * 1024 : 1024 * 1024 * 1024)) throw new Error(isImage ? "Photo must be 10 MB or smaller." : "Video must be 1 GB or smaller.");
  if(file instanceof File&&file.size>0)await ensureVideoPlayable(file);
  if (externalUrl) {
    try {
      const parsedUrl = new URL(externalUrl);
      if (!["https:", "http:"].includes(parsedUrl.protocol)) throw new Error("Unsupported URL protocol");
    } catch (error) { throw new Error("Enter a valid http or https video URL."); }
  }
  const reward = Number(data.get("reward_amount") || 0);
  if (!state.isAdmin) throw new Error("Admin access required.");
  if (!Number.isFinite(reward) || reward < 0 || Math.abs(reward * 100 - Math.round(reward * 100)) > 1e-6) throw new Error("Enter zero or a reward with up to two decimal places.");
  const reportedStats = readReportedTaskStats(data),appExclusive=exclusiveValue(data,reward);
  setBusy(form, true, "Uploading reference…");
  let videoId = "";
  let uploadedVideoPath = "";
  let uploadedThumbPath = "";
  let publishConfirmed=false;
  try {
    const inserted = await supabase.from("reference_videos").insert({
      title: autoOriginalTitle(data.get("title"),"video"),
      description: String(data.get("description") || "").trim(),
      ...readRecreationNotes(data),
      reward_amount: reward,
      currency: "USD",
      app_exclusive:appExclusive,
      status: "draft",
      created_by: state.user.id,
      media_type: isImage ? "image" : "video",
      ...reportedStats
    }).select("*").single();
    if (inserted.error) throw inserted.error;
    videoId = inserted.data.id;

    if (file instanceof File && file.size > 0) {
      const ext = getVideoExtension(file);
      uploadedVideoPath = videoId + "/" + richgoUUID() + "." + ext;
      if (isImage) {
        const up = await supabase.storage.from("reference-videos").upload(uploadedVideoPath, file, {cacheControl:"3600",upsert:false,contentType:file.type});
        if (up.error) throw up.error;
      } else {
        await uploadVideoFile("reference-videos", uploadedVideoPath, file, form, "Uploading video", true);
      }
    }
    let thumbnail = thumb instanceof File && thumb.size > 0 ? thumb : null;
    if (!thumbnail && isImage) thumbnail = file;
    if (!thumbnail && !isImage && file instanceof File) thumbnail = await generateVideoThumbnail(file);
    if (!thumbnail && externalUrl) {
      const embed = embedUrl(externalUrl);
      const yt = embed.match(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([A-Za-z0-9_-]{11})$/);
      if (yt) {
        try { const response = await fetch("https://img.youtube.com/vi/" + yt[1] + "/hqdefault.jpg"); if (response.ok) thumbnail = await response.blob(); }
        catch (error) { console.warn("External thumbnail unavailable:", error); }
      }
    }
    if (thumbnail) {
      const ext = thumbnail.type === "image/png" ? "png" : "jpg";
      uploadedThumbPath = videoId + "/" + richgoUUID() + "." + ext;
      const uploadThumb = await supabase.storage.from("thumbnails").upload(uploadedThumbPath, thumbnail, {
        cacheControl: "3600", upsert: false, contentType: thumbnail.type || "image/jpeg"
      });
      if (uploadThumb.error) { console.warn("Thumbnail could not be saved:", uploadThumb.error); uploadedThumbPath = ""; }
    }
    const update = await supabase.from("reference_videos").update({
      storage_path: uploadedVideoPath || null,
      thumbnail_path: uploadedThumbPath || null,
      external_video_url: externalUrl || null,
      media_type: isImage ? "image" : "video",
      status: "published"
    }).eq("id", videoId).select("id,status").single();
    if (update.error||update.data?.status!=="published") throw update.error||new Error("Publication was not confirmed.");
    publishConfirmed=true;
    closeModal();
    await refreshAfterUpload();showUploadSuccess({file,mediaType:"video",id:videoId,externalUrl,message:"Video published"});
  } catch (error) {
    // Never delete an already saved post because refresh failed or a response was lost.
    if(!publishConfirmed&&videoId){
      const check=await supabase.from("reference_videos").select("id,status,storage_path,external_video_url").eq("id",videoId).maybeSingle().catch(()=>({error:true}));
      if(!check.error&&check.data?.status==="draft"&&!check.data.storage_path&&!check.data.external_video_url){
        if(uploadedVideoPath)await supabase.storage.from("reference-videos").remove([uploadedVideoPath]);
        if(uploadedThumbPath)await supabase.storage.from("thumbnails").remove([uploadedThumbPath]);
        await supabase.from("reference_videos").delete().eq("id",videoId).eq("status","draft").is("storage_path",null);
      }
    }
    if(publishConfirmed){showUploadSuccess({file,mediaType:"video",id:videoId,externalUrl,message:"Video saved"});return;}
    throw error;
  } finally {
    setBusy(form, false);
  }
}
async function createSubmission(form) {
  const data = new FormData(form);
  const cameraFile = data.get("camera_file");
  const uploadFile = data.get("upload_file");
  const chosenImage=data.get("image_file"),imageFile=chosenImage instanceof File&&chosenImage.size>0?await photoForSubmit(form.querySelector('[name="image_file"]'),chosenImage):null;
  const isImage = imageFile instanceof File && imageFile.size > 0;
  const file = isImage ? imageFile : (cameraFile instanceof File && cameraFile.size > 0 ? cameraFile : uploadFile);
  const videoId = form.dataset.videoId;
  const video = state.videos.find(function (item) { return item.id === videoId && item.status === "published"; });
  if (!video) throw new Error("This task is no longer available.");
  if(video.created_by===state.user?.id)throw new Error("You cannot claim a recreation reward for your own post.");
  if (!hasPositiveReward(video)) throw new Error("This post is not an earning task.");
  if ((video.media_type === "image") !== isImage) throw new Error("Choose the same media type as the reference task.");
  if (getVideoSubmission(videoId)) throw new Error("You have already submitted a video for this task.");
  if (!(file instanceof File) || file.size <= 0) throw new Error("Record a video or choose a video file first.");
  if (isImage ? !["image/png","image/jpeg","image/webp"].includes(file.type) : !getVideoMimeType(file)) throw new Error(isImage ? "Use a PNG, JPG or WebP image." : "Choose a supported video file. MP4 (H.264/AAC) works best.");
  if (file.size > (isImage ? 10 * 1024 * 1024 : 1024 * 1024 * 1024)) throw new Error(isImage ? "Image must be 10 MB or smaller." : "The selected video is larger than the 1 GB upload limit.");
  if(!isImage)await ensureVideoPlayable(file);
  const proposedReward = Number(video.reward_amount);
  if (!Number.isFinite(proposedReward) || proposedReward <= 0 || proposedReward > 1000) throw new Error("This reward is unavailable.");
  setBusy(form, true, "Uploading submission…");
  const ext=isImage?({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"})[file.type]:getVideoExtension(file);
  const path=form.dataset.rgSubmissionPath||(state.user.id+"/"+videoId+"/"+richgoUUID()+"."+ext);form.dataset.rgSubmissionPath=path;
  try {
    if(form.dataset.rgUploadedPath!==path){
      if(isImage){const up=await supabase.storage.from("submissions").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});if(up.error)throw up.error;uploadProgress(form,100,"Uploading your recreation");}
      else await uploadVideoFile("submissions",path,file,form,"Uploading your recreation",true);
      form.dataset.rgUploadedPath=path;
    }else uploadProgress(form,100,"Uploading your recreation");
    const insert = await supabase.from("submissions").insert({
      user_id: state.user.id,
      video_id: videoId,
      submitted_path: path,
      requested_reward_amount: Number(video.reward_amount || 0),
      media_type: isImage ? "image" : "video",
      note: "Title: "+recreationTitle(video,state.profile?.full_name)
    }).select("*").single();
    let saved=insert.data;
    if(insert.error){const existing=await supabase.from("submissions").select("*").eq("user_id",state.user.id).eq("video_id",videoId).maybeSingle();if(existing.data?.submitted_path===path)saved=existing.data;else throw insert.error;}
    if(!saved?.id)throw new Error("Submission not confirmed. Retry safely.");
    state.submissions=[saved,...state.submissions.filter(s=>s.id!==saved.id)];state.lastUploadReceipt={id:saved.id,title:recreationTitle(video,state.profile?.full_name),media_type:isImage?"image":"video",status:saved.status,mode:"recreation",created_at:saved.created_at||new Date().toISOString()};homeLiveAt=0;state.homeLive=null;
    state.detailVideoId="";
    if(state.submissionPreviewUrl){URL.revokeObjectURL(state.submissionPreviewUrl);state.submissionPreviewUrl="";}
    render();showUploadSuccess({file,mediaType:isImage?"image":"video",message:"Submitted for review",doneAction:"finish-recreation-upload"});
  } finally {
    setBusy(form, false);
  }
}
async function reviewSubmission(form, submitter) {
  const status = submitter && submitter.value || "approved";
  const data = new FormData(form);
  setBusy(form, true, "Saving review…");
  try {
    const reviewResult=await callAdmin({
      action: "review_submission",
      submission_id: form.dataset.submissionId,
      status: status,
      reviewer_note: String(data.get("reviewer_note") || "").trim(),
      approved_reward_amount: Number(data.get("approved_reward_amount") || 0)
    });
    if(reviewResult.status!==status)throw new Error("Submission was already finalized.");
    closeModal();
    await loadData();
    toast(status === "approved" ? "Submission approved. Creator can claim the reward." : "Review saved.", "success");
  } finally {
    setBusy(form, false);
  }
}
function withdrawalQuote(amount,method){const fee=method==="bkash"?Math.round((amount*.05+Number.EPSILON)*100)/100:0,net=Math.round((amount-fee+Number.EPSILON)*100)/100;return{fee,net,currency:method==="bkash"?"BDT":"USD",payout:method==="bkash"?net*100:net};}
function renderWithdrawalQuote(amount,method){const q=withdrawalQuote(amount,method);return '<div class="rg-withdraw-quote"><div><span>Wallet deduction</span><strong>'+money(amount,"USD")+'</strong></div><div><span>RichGo processing fee'+(method==="bkash"?' · 5%':'')+'</span><strong>'+money(q.fee,"USD")+'</strong></div><div class="rg-net-payout"><span>You receive</span><strong>'+money(q.payout,q.currency)+'</strong></div>'+(method==="bkash"?'<small>Fixed RichGo payout rate: $1 = ৳100</small>':'<small>International payout in USD. Provider charges are not included.</small>')+'</div>';}
function withdrawalMethodFields(method){return method==="bkash"?'<label>bKash number<input name="account_number" type="tel" inputmode="tel" maxlength="20" placeholder="01XXXXXXXXX" required></label><fieldset class="rg-choice-group"><legend>Account type</legend><div class="rg-choice-grid"><label><input type="radio" name="account_type" value="personal" checked><span>Personal</span></label><label><input type="radio" name="account_type" value="agent"><span>Agent</span></label></div></fieldset>':'<label>'+(method==="payoneer"?"Payoneer account details":"International bank / SWIFT details")+'<textarea name="account_number" rows="2" minlength="5" maxlength="120" required></textarea></label>';}
function openWithdrawalMethod(amount){modal('<h2>Choose payment method</h2><form id="withdrawal-form" class="form-stack" data-request-id="'+richgoUUID()+'"><input type="hidden" name="amount" value="'+amount+'"><fieldset class="rg-choice-group"><legend>Withdrawal method</legend><div class="rg-choice-grid"><label><input type="radio" name="payment_method" value="bkash" checked><span>bKash</span></label><label><input type="radio" name="payment_method" value="payoneer"><span>Payoneer</span></label><label><input type="radio" name="payment_method" value="swift"><span>SWIFT</span></label></div></fieldset><div data-role="withdrawal-fields">'+withdrawalMethodFields("bkash")+'</div><div data-role="withdrawal-quote">'+renderWithdrawalQuote(amount,"bkash")+'</div><small>Pending admin review. Usually processed within 24 hours. Contact RichGo in Inbox if needed.</small><button class="btn btn-primary btn-full" type="submit">Confirm withdrawal</button></form>',false,true);}
async function requestWithdrawal(form){if(!state.usdWalletReady||!state.walletAdjustmentsReady)throw new Error("Wallet data temporarily unavailable.");const d=new FormData(form),amount=Number(d.get("amount")),method=String(d.get("payment_method")||""),type=String(d.get("account_type")||""),account=String(d.get("account_number")||"").trim();if(!Number.isFinite(amount)||amount<=0||amount>balance()||Math.abs(amount*100-Math.round(amount*100))>1e-6)throw new Error("Choose an amount within your balance.");if(!["bkash","payoneer","swift"].includes(method)||account.length<5)throw new Error("Enter valid account details.");const q=withdrawalQuote(amount,method);if(!confirm("Submit "+money(amount,"USD")+"? Net payout: "+money(q.payout,q.currency)))return;setBusy(form,true,"Submitting…");try{const r=await supabase.rpc("richgo_request_withdrawal_v2",{p_request_id:form.dataset.requestId,p_amount:amount,p_payment_method:method,p_account_number:account,p_account_type:method==="bkash"?type:null});if(r.error)throw r.error;const w=Array.isArray(r.data)?r.data[0]:r.data;if(!w?.id)throw new Error("Request not confirmed. Retry safely.");state.activeThreadId=w.request_thread_id||"";await loadData();modal('<div class="withdraw-success"><span class="withdraw-success-icon">'+icon("check")+'</span><h2>Request submitted</h2><p><strong>Pending · Wait for admin approval</strong></p><p>Net payout: '+money(w.payout_amount,w.payout_currency)+'. Usually processed within 24 hours.</p><button class="btn btn-primary btn-full" data-action="withdrawal-open-inbox">Contact RichGo in Inbox</button><button class="btn btn-soft btn-full" data-action="close-modal">Done</button></div>',false,false);}finally{setBusy(form,false);}}
function walletWithdrawalHistory(){const rows=(state.withdrawals||[]).filter(w=>w.user_id===state.user?.id).slice().sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));return '<section class="rg-wallet-requests"><h2>Withdrawal requests</h2>'+(rows.length?rows.map(w=>'<article class="rg-withdrawal-row"><span class="rg-withdrawal-icon '+(w.status==="paid"?"paid":"")+'">'+icon(w.status==="paid"?"check":"wallet")+'</span><div><strong>'+money(w.amount,w.currency||"USD")+' · '+esc(w.payment_method.toUpperCase())+'</strong><small>'+esc(dateText(w.created_at))+' · '+(w.status==="paid"?"Paid ✓":w.status==="rejected"?"Cancelled · funds released":w.status==="processing"?"Processing":"Pending · wait for admin approval")+'</small><small>'+(w.payout_amount!=null?"Payout "+money(w.payout_amount,w.payout_currency||"USD"):"")+(w.status==="pending"?" · Usually within 24h":"")+'</small></div>'+(w.request_thread_id?'<button class="text-button" data-action="withdrawal-contact" data-id="'+esc(w.request_thread_id)+'">Inbox</button>':'')+'</article>').join(""):emptyState("Take your first payout","Claim approved rewards before making a withdrawal.",'',"wallet"))+'</section>';}
async function updateWithdrawal(button) {
  const id = button.dataset.id;
  const status = button.dataset.status;
  const actionLabel = status === "paid" ? "confirm that you actually sent the listed net payout and mark paid" : (status === "rejected" ? "reject this request" : "move this request to processing");
  if (!window.confirm("Are you sure you want to " + actionLabel + "?")) return;
  button.disabled = true;
  try {
    const r=await supabase.rpc("richgo_admin_review_withdrawal",{p_request_id:id,p_status:status,p_note:""});if(r.error)throw r.error;const w=Array.isArray(r.data)?r.data[0]:r.data;if(!w||w.status!==status)throw new Error("Status not confirmed.");
    await loadData();
    toast("Withdrawal status updated.", "success");
  } catch (error) {
    toast(error.message || "Could not update withdrawal.", "error");
    button.disabled = false;
  }
}
async function toggleVideoStatus(button) {
  const video = state.videos.find(function (item) { return item.id === button.dataset.id; });
  if (!video||video.content_deleted_at) return;
  const next = video.status === "published" ? "archived" : "published";
  if (!state.isAdmin) { toast("Admin access required.", "error"); return; }
  if(video.status==="pending_review"){openOriginalReview(video.id);return;}if(video.status==="rejected"){toast("Rejected uploads are not published.","info");return;}
  if (next === "published" && !video.storage_path && !video.external_video_url) {
    toast("Add a video file or external URL before publishing.", "error");
    return;
  }
  button.disabled = true;
  try {
    const result = await supabase.from("reference_videos").update({ status: next }).eq("id", video.id).select("id,status").single();
    if (result.error||result.data?.status!==next) throw result.error||new Error("Status change not confirmed.");
    video.status=next;if(next==="archived")archivedPostIds.add(video.id);else archivedPostIds.delete(video.id);closeModal();render();
    await loadData();
    toast(next === "published" ? "Task published." : "Task archived.", "success");
  } catch (error) {
    toast(error.message || "Could not update task.", "error");
    button.disabled = false;
  }
}
function profilePhotoPicker(existing){
  return '<div class="rg-profile-photo-picker"><label class="rg-profile-photo-label"><span class="rg-edit-avatar-wrap"><span class="rg-profile-photo-preview" data-existing="'+esc(existing||"")+'">'+(existing?'<img src="'+esc(existing)+'" alt="Profile picture">':'<span>'+icon("user-round")+'</span>')+'</span><span class="rg-avatar-camera" aria-hidden="true">'+icon("camera")+'</span></span><span class="rg-profile-photo-copy"><strong>Change profile picture</strong><small>JPG, PNG or WebP · 5 MB max</small></span><input class="rg-visually-hidden-file" type="file" name="avatar_file" accept="image/jpeg,image/png,image/webp" aria-label="Choose profile picture"></label><button class="rg-clear-profile-photo" type="button" data-action="clear-profile-photo" aria-label="Clear selected photo" hidden>×</button></div>';
}
async function saveProfile(form) {
  const data=new FormData(form), fullName=String(data.get("full_name")||"").trim();
  if(!fullName||fullName.length>80)throw new Error("Enter a name of up to 80 characters.");
  const avatarFile=data.get("avatar_file");const destination=state.page;
  const uploads=[],oldPaths=[];const updates={full_name:fullName};
  const valid=file=>{if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Choose a JPG, PNG or WebP photo.");if(file.size>5*1024*1024)throw new Error("Image must be 5 MB or smaller.");};
  const ext=file=>file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
  setBusy(form,true,"Saving…");
  let committed=false;
  try{
    for(const [kind,file] of [["avatar",avatarFile]]){
      if(!file||!file.size)continue;valid(file);
      if(!state.profileMediaReady){
        // Preserve the existing avatar upload path until the new private migration is available.
        const path=state.user.id+"/"+richgoUUID()+"."+ext(file);
        const result=await supabase.storage.from("profile-avatars").upload(path,file,{contentType:file.type,upsert:false,cacheControl:"3600"});
        if(result.error)throw result.error;
        uploads.push(["profile-avatars",path]);updates.avatar_url=supabase.storage.from("profile-avatars").getPublicUrl(path).data.publicUrl;continue;
      }
      const path=state.user.id+"/"+kind+"/"+richgoUUID()+"."+ext(file);
      const result=await supabase.storage.from("profile-media").upload(path,file,{contentType:file.type,upsert:false,cacheControl:"3600"});
      if(result.error)throw result.error;
      uploads.push(["profile-media",path]);updates[kind+"_path"]=path;
      const previous=state.profile[kind+"_path"];if(previous&&previous.startsWith(state.user.id+"/"+kind+"/"))oldPaths.push(previous);
    }
    const result=await supabase.from("profiles").update(updates).eq("id",state.user.id).select("id").single();
    if(result.error||!result.data)throw result.error||new Error("Profile update was not confirmed.");
    committed=true;Object.assign(state.profile,updates);
    closeModal();if(oldPaths.length){const removed=await supabase.storage.from("profile-media").remove(oldPaths);if(removed.error)console.warn("Previous profile media cleanup:",removed.error);}
    await loadData();state.page=destination;render();toast("Profile updated.","success");
  }catch(error){
    if(!committed)for(const [bucket,path] of uploads){try{await supabase.storage.from(bucket).remove([path]);}catch(cleanupError){}}
    throw error;
  }finally{setBusy(form,false);}
}
async function dispatchForm(form, event) {
  try {
    if (form.id === "auth-form") return await submitAuth(form);
    if (form.id === "reset-form") return await submitResetPassword(form);
    if (form.id === "video-form") return await createVideo(form);
    if (form.id === "own-video-form") return await createOwnVideo(form, "video");
    if (form.id === "own-image-form") return await createOwnVideo(form, "image");
    if (form.id === "image-task-form") return await createImageTask(form);
    if (form.id === "edit-reference-form") return await saveEditedReference(form);
    if(form.id==="home-update-form")return await saveHomeUpdate(form);
    if(form.id==="partner-creator-form")return await savePartnerCreator(form);
    if (form.id === "creator-highlight-form") return await saveCreatorHighlight(form);if(form.id==="member-adjustment-form")return await saveMemberAdjustment(form);if(form.id==="creator-target-form")return await saveCreatorTarget(form);
    if(form.id==="feed-filter-form"){if(!state.isAdmin)return;const d=new FormData(form),media=d.get("media"),sort=d.get("sort");if(["all","video","image"].includes(media)&&["all","new","reward"].includes(sort)){state.feedMedia=media;state.feedFilter=sort;closeModal();render();}return;}
    if(form.id==="original-filter-form"){if(!state.isAdmin)return;const x=new FormData(form).get("status");if(["pending_review","published","rejected"].includes(x)){state.originalReviewFilter=x;closeModal();render();}return;}
    if(form.id==="published-filter-form"){if(!state.isAdmin)return;const x=new FormData(form).get("media");if(["all","video","image"].includes(x)){state.adminPublishedTab=x;closeModal();render();}return;}
    if (form.id === "admin-review-filter") { if(!state.isAdmin)return; const d=Object.fromEntries(new FormData(form));if(d.from&&d.to&&d.from>d.to)throw new Error("Start date must be before end date.");if(d.min!==""&&d.max!==""&&Number(d.min)>Number(d.max))throw new Error("Minimum reward must not exceed maximum.");state.adminReviewFilters=d;closeModal();render();return; }
    if (form.id === "submission-form") return await createSubmission(form);
    if (form.id === "review-form") return await reviewSubmission(form, event.submitter);
    if (form.id === "original-review-form") return await reviewOriginal(form,event.submitter);
    if(form.id==="withdrawal-amount-form"){if(!state.usdWalletReady||!state.walletAdjustmentsReady)throw new Error("Refresh your wallet before making a withdrawal.");const amount=Number(new FormData(form).get("amount"));if(!Number.isFinite(amount)||amount<=0||amount>balance()||Math.abs(amount*100-Math.round(amount*100))>1e-6)throw new Error("Choose an amount within your available balance.");openWithdrawalMethod(amount);return;}
    if (form.id === "withdrawal-form") return await requestWithdrawal(form);
    if (form.id === "new-support-form") {
      const d=new FormData(form), subject=String(d.get("subject")||"Message to RichGo").trim(), body=String(d.get("body")||"").trim();
      setBusy(form,true,"Sending…");
      const t=await supabase.from("inbox_threads").insert({user_id:state.user.id,subject:subject,thread_type:"support",created_by:state.user.id}).select("*").single();
      if(t.error)throw t.error;
      const m=await supabase.from("inbox_messages").insert({thread_id:t.data.id,sender_id:state.user.id,body:body});
      if(m.error)throw m.error;
      closeModal();state.activeThreadId=t.data.id;await loadData();state.page="inbox";render();toast("Message sent to RichGo admin.","success");return;
    }
    if (form.id === "new-admin-message-form") {
      if(!state.isAdmin)throw new Error("Admin access required.");
      const d=new FormData(form), userId=String(d.get("user_id")||""), subject=String(d.get("subject")||"").trim(), body=String(d.get("body")||"").trim(), type=String(d.get("thread_type")||"support");
      setBusy(form,true,"Sending…");
      const t=await supabase.from("inbox_threads").insert({user_id:userId,subject:subject,thread_type:type,created_by:state.user.id}).select("*").single();
      if(t.error)throw t.error;
      const m=await supabase.from("inbox_messages").insert({thread_id:t.data.id,sender_id:state.user.id,body:body});
      if(m.error)throw m.error;
      closeModal();state.activeThreadId=t.data.id;await loadData();state.page="inbox";render();toast("Personal message sent.","success");return;
    }
    if (form.id === "inbox-reply-form") {
      const d=new FormData(form), body=String(d.get("body")||"").trim();
      let threadId=String(d.get("thread_id")||"");
      if(!body)return;
      if (threadId && !state.inboxThreads.some(function(t){return t.id===threadId && (state.isAdmin || t.user_id===state.user.id);})) throw new Error("Conversation unavailable.");
      if (!threadId && state.isAdmin) throw new Error("Select a creator conversation.");
      setBusy(form,true,"Sending…");
      if (!threadId) {
        const t=await supabase.from("inbox_threads").insert({user_id:state.user.id,subject:"Message to RichGo",thread_type:"support",created_by:state.user.id}).select("*").single();
        if(t.error)throw t.error;
        threadId=t.data.id;
        state.inboxThreads.push(t.data);
        form.elements.thread_id.value=threadId;
      }
      const m=await supabase.from("inbox_messages").insert({thread_id:threadId,sender_id:state.user.id,body:body});
      if(m.error)throw m.error;
      await supabase.from("inbox_threads").update({updated_at:new Date().toISOString()}).eq("id",threadId);
      state.guideHelpDraft=null;state.activeThreadId=threadId;await loadData();state.page="inbox";render();return;
    }
    if (form.id === "notification-form") {
      if(!state.isAdmin)throw new Error("Admin access required.");
      const d=new FormData(form), recipient=String(d.get("recipient")||"all"), title=String(d.get("title")||"").trim(), body=String(d.get("body")||"").trim(), target=String(d.get("target_page")||"inbox");
      setBusy(form,true,"Publishing…");
      const recipients=recipient==="all"?state.profiles.map(function(p){return p.id;}):[recipient];
      if(!recipients.length)throw new Error("No recipient accounts found.");
      const payload=recipients.map(function(id){return {user_id:id,title:title,body:body,notification_type:"general",target_page:target,created_by:state.user.id};});
      const result=await supabase.from("user_notifications").insert(payload);
      if(result.error)throw result.error;
      await loadData();state.page="notifications";render();toast("Notification published.","success");return;
    }
    if (form.id === "profile-form") { return await saveProfile(form);}
    if(form.id==="quick-search-form"){updateQuickSearch(new FormData(form).get("query"));return;}
    if (form.id === "search-form") { state.search = String(new FormData(form).get("query") || "").trim(); state.page = "videos"; closeModal(); render(); return; }
  } catch (error) {
    console.error(error);
    toast(error.message || "Something went wrong. Please try again.", "error");
    setBusy(form, false);
  }
}
async function downloadAdminMedia(button,kind){
  if(!state.isAdmin||!state.isAdminAccount||state.profile?.role!=="admin")return;
  if(button.disabled)return;
  const id=button.dataset.id,record=(kind==="submission"?state.submissions:state.videos).find(v=>v.id===id);
  if(!record)return;
  if(!(kind==="submission"?record.submitted_path:record.storage_path)){toast("This media is hosted externally. Open its source instead.","info");return;}
  const original=button.textContent;button.disabled=true;button.textContent="Preparing…";
  try{
    const result=await callAdmin({action:"download_media",media_kind:kind,media_id:id});
    if(!state.isAdmin||!state.isAdminAccount)return;
    if(!result?.url||!result?.filename)throw new Error("Download unavailable.");
    const url=new URL(result.url);if(url.origin!==new URL(SUPABASE_URL).origin||url.protocol!=="https:")throw new Error("Invalid download URL.");
    const link=document.createElement("a");link.href=url.href;link.download=result.filename;link.rel="noopener";document.body.append(link);link.click();link.remove();
  }catch(error){toast(error.message||"Could not download this file.","error");}finally{button.disabled=false;button.textContent=original;}
}
async function dispatchAction(button) {
  const action = button.dataset.action;
  if(action==="open-feed-filters"){openFeedFilters();return;}
  if(action==="open-admin-review-filters"){openAdminReviewFilters();return;}
  if(action==="open-original-filters"){openOriginalFilters();return;}
  if(action==="open-published-filters"){openPublishedFilters();return;}
  if(action==="reset-feed-filters"){if(!state.isAdmin)return;state.feedFilter="all";state.feedMedia="all";closeModal();render();return;}
  if(action==="reset-original-filters"){if(state.isAdmin){state.originalReviewFilter="pending_review";closeModal();render();}return;}
  if(action==="reset-published-filters"){if(state.isAdmin){state.adminPublishedTab="all";closeModal();render();}return;}
  if(action==="admin-delete-recreation"){await adminDeleteRecreation(button);return;}
  if(action==="admin-library-tab"){if(state.isAdmin&&["uploads","published","recreations","archive","withdrawals"].includes(button.dataset.tab)){state.adminLibraryTab=button.dataset.tab;render();requestAnimationFrame(()=>root.querySelector(".rg-admin-library-tabs .active")?.scrollIntoView({block:"nearest",inline:"nearest"}));}return;}
  if(action==="original-review-filter"){if(state.isAdmin){state.originalReviewFilter=button.dataset.filter;render();}return;}
  if(action==="review-original"){openOriginalReview(button.dataset.id);return;}
  if(action==="request-original-reward"){requestOriginalReward(button.dataset.id);return;}
  if(action==="toggle-recreation-translation"){toggleRecreationTranslation(button);return;}
  if(action==="load-more-profile-history"){await loadMoreProfileHistory(button);return;}
  if(action==="edit-home-update"){await openHomeUpdateEditor();return;}
  if(action==="home-skip-install"){try{localStorage.setItem("richgo-skip-install:"+state.user.id,"1")}catch(e){}render();return;}
  if(action==="home-guide"){openHomeGuide();return;}
  if(action==="home-update-details"){const a=state.homeLive?.update;if(a)modal('<h2>'+esc(a.title)+'</h2><p>'+esc(a.body)+'</p><button class="btn btn-primary btn-full" data-action="home-guide">Ask in Inbox</button>',false,true);else openHomeGuide();return;}
  if(action==="home-task"){await openHomeTask(button.dataset.id);return;}
  if(action==="home-claim"){await claimHomeReward(button);return;}
  if(action==="home-review"){state.page="profile";state.profileTab=button.dataset.id==="created"?"created":"videos";render();await loadData();return;}
  if(action==="home-wallet"){state.walletReturnPage=state.page;state.page="wallet";render();await loadData();return;}
  if(action==="recreation-guide-support"){openRecreationGuideSupport(button.dataset.id,button.dataset.language);return;}
  if (action === "toggle-saved-video") {
    if(!state.savedReady||!state.user){toast("Saving is not connected yet.","info");return;}
    const id=button.dataset.id;
    if(!state.videos.some(v=>v.id===id))return;
    const exists=state.savedVideos.some(v=>v.video_id===id);button.disabled=true;
    try {
      const result=exists?await supabase.from("profile_saved_videos").delete().eq("user_id",state.user.id).eq("video_id",id):await supabase.from("profile_saved_videos").insert({user_id:state.user.id,video_id:id});
      if(result.error&&!(result.error.code==="23505"&&!exists))throw result.error;
      state.savedVideos=exists?state.savedVideos.filter(v=>v.video_id!==id):[{video_id:id,created_at:new Date().toISOString()},...state.savedVideos.filter(v=>v.video_id!==id)];
      const y=window.scrollY;render();window.scrollTo(0,y);toast(exists?"Removed from saved.":"Saved to your library.","success");
    }catch(error){toast(error.message||"Could not update saved posts.","error");button.disabled=false;}
  } else if (action === "explore-paid-tasks") { closeModal();state.page="videos";state.search="";state.feedMedia="all";state.feedFilter="reward";render();
  } else if (action === "profile-tab") { state.profileTab = button.dataset.tab || "videos"; render();
  } else if (action === "open-profile-settings") { state.page = "settings"; render();
  } else if (action === "close-inbox") { state.page = "videos"; render();
  } else if (action === "edit-account") {
    modal('<h2>Edit profile</h2><form id="profile-form" class="form-stack">'+profilePhotoPicker(state.profileAvatarUrl||state.profile?.avatar_url)+'<label>Display name<input name="full_name" type="text" maxlength="80" value="'+esc(state.profile&&state.profile.full_name||"")+'" required></label><label>Email address<input type="email" value="'+esc(state.user.email)+'" disabled></label><button class="btn btn-primary btn-full" type="submit">Save changes</button></form>',false,true);
  } else if (action === "change-password") {
    const result = await supabase.auth.resetPasswordForEmail(state.user.email,{redirectTo:authRedirectUrl("reset")});
    if (result.error) toast(result.error.message||"Could not send password reset email.","error"); else toast("Password reset link sent to your email.","success");
  } else if (action === "toggle-preference") {
    const key=button.dataset.setting; if (!Object.prototype.hasOwnProperty.call(state.preferences,key)) return;
    state.preferences[key]=!state.preferences[key]; savePreferences(); render();
  } else if (action === "inbox-back") { state.inboxListOnly = true; render();
  } else if (action === "open-creator-profile") {
    state.publicCreatorId = button.dataset.creatorId || "";
    state.page = "public-creator";
    render();
  } else if(action==="manage-leaderboard-creator"){manageLeaderboardCreator(button.dataset.creatorId); } else if(action==="edit-partner-creator"){openPartnerCreator(button.dataset.id||"");
  } else if(action==="remove-partner-creator"){if(!state.isAdmin||!confirm("Remove this network listing?"))return;const item=state.partnerCreators.find(x=>x.id===button.dataset.id);const r=await supabase.from("richgo_partner_creators").delete().eq("id",button.dataset.id).select("id").single();if(r.error||!r.data)throw r.error||Error("Removal not confirmed.");const paths=[item?.avatar_path,item?.cover_path].filter(Boolean);if(paths.length)try{await supabase.storage.from(NETWORK_BUCKET).remove(paths);}catch{}state.partnerCreators=state.partnerCreators.filter(x=>x.id!==button.dataset.id);delete state.partnerMedia[button.dataset.id];closeModal();render();
  } else if (action === "toggle-follow") {
    const creatorId = button.dataset.creatorId;
    if (!creatorId || !state.user || creatorId === state.user.id || button.disabled) return;
    button.disabled=true;const isFollowing = state.followingIds.includes(creatorId);
    const result = isFollowing
      ? await supabase.from("user_follows").delete().eq("follower_id", state.user.id).eq("following_id", creatorId)
      : await supabase.from("user_follows").insert({ follower_id: state.user.id, following_id: creatorId });
    if(result.error&&!(result.error.code==="23505"&&!isFollowing)){button.disabled=false;toast("Could not update follow. Try again.","error");return;}
    state.followingIds=isFollowing?state.followingIds.filter(x=>x!==creatorId):[...new Set([...state.followingIds,creatorId])];const member=state.leaderboard.find(x=>x.creator_id===creatorId);if(member)member.follower_count=Math.max(0,Number(member.follower_count||0)+(isFollowing?-1:1));render();refreshRewardBoard().catch(()=>{});
  } else if (action === "toggle-auth") {
    state.authMode = state.authMode === "signin" ? "signup" : "signin";
    state.authNotice = "";
    render();
  } else if (action === "set-auth-mode") {
    state.authMode = button.dataset.mode === "signup" ? "signup" : "signin";
    state.authNotice = "";
    render();
  } else if (action === "forgot-password") {
    const input = root.querySelector('[name="email"]');
    state.authEmail = input ? input.value.trim().toLowerCase() : state.authEmail;
    state.authMode = "forgot";
    state.authNotice = "";
    render();
  } else if (action === "verify-email-link") {
    await verifyEmailLink(button);
  } else if (action === "back-to-signin") {
    pendingEmailConfirmation=null;emailLinkActive=false;
    state.authMode = "signin";
    state.authNotice = "";
    if (state.session) {
      await supabase.auth.signOut();
      state.session = null;
      state.user = null;
      state.profile = null;
    }
    render();
  } else if (action === "resend-confirmation") {
    await resendAuthEmail("signup");
  } else if (action === "resend-reset") {
    await resendAuthEmail("recovery");
  } else if (action === "toggle-password") {
    const input = root.querySelector("#" + button.dataset.target);
    if (input) {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.innerHTML=passwordEyeMarkup(show);
      button.setAttribute("aria-label",show?"Hide password":"Show password");button.setAttribute("aria-pressed",String(show));
    }
  } else if (action === "choose-camera" || action === "choose-upload") {
    const form = button.closest("#submission-form");
    if (form) {
      const input = form.querySelector(action === "choose-camera" ? "#submission-camera-input" : "#submission-upload-input");
      if (input) input.click();
    }
  } else if (action === "remove-submission-video") {
    const form = button.closest("#submission-form");
    if (form) {
      const cameraInput = form.querySelector("#submission-camera-input");
      const uploadInput = form.querySelector("#submission-upload-input");
      if (cameraInput) cameraInput.value = "";
      if (uploadInput) uploadInput.value = "";
      const imageInput=form.querySelector("#submission-image-input");if(imageInput)imageInput.value="";
      clearSubmissionPreview(form);
    }
  } else if (action === "feed-media") {
    state.feedMedia = button.dataset.media || "all";
    state.feedFilter = "all";
    render();
    requestAnimationFrame(function () { const active = root.querySelector(".feed-chip.active"); if (active) active.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" }); });
  } else if (action === "feed-filter") {
    state.feedMedia = "all";
    state.feedFilter = button.dataset.filter || "all";
    render();
    requestAnimationFrame(function () { const active = root.querySelector(".feed-chip.active"); if (active) active.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" }); });
  } else if (action === "clear-home-search") {
    state.search = ""; render();
  } else if (action === "focus-search") {
    openQuickSearch();
  } else if(action==="close-quick-search"){closeQuickSearch();
  } else if (action === "open-withdrawal") {
    modal('<span class="eyebrow">YOUR WALLET</span><h2>Withdraw funds</h2><p class="muted-text">Choose how much you want to withdraw. Available: ' + money(balance(),"USD") + '</p><form id="withdrawal-amount-form" class="form-stack"><label>Select amount (USD)<input name="amount" type="number" min="1" step="0.01" max="' + balance().toFixed(2) + '" placeholder="Enter amount" required></label><button class="btn btn-primary btn-full" type="submit">Continue</button></form>',false,true);
  } else if(action==="withdrawal-max"){const input=button.closest("form")?.querySelector('[name="amount"]');if(input)input.value=balance().toFixed(2);}else if(action==="withdrawal-contact"){state.activeThreadId=button.dataset.id;state.page="inbox";state.inboxListOnly=false;render();}
  else if (action === "withdrawal-open-inbox") {
    closeModal();state.page="inbox";render();
  } else if(action==="wallet-back"){closeModal();if(history.state?.richgoNavigation&&history.state?.richgoRoute?.page==="wallet"){history.back();return;}state.page=state.walletReturnPage==="wallet"?"videos":state.walletReturnPage||"videos";state.detailVideoId="";render();
  } else if (action === "navigate") {
    if(state.quickSearchOpen){state.quickSearchOpen=false;state.quickSearchReturn=null;state.search="";clearTimeout(quickSearchTimer);}
    closeModal();
    const nextRoute=Object.assign(getAppRoute(),{page:button.dataset.page,detailVideoId:""});if(button.dataset.page==="wallet"&&state.page!=="wallet"){nextRoute.walletReturnPage=state.page;state.walletReturnPage=state.page;}
    if(button.dataset.profileTab)nextRoute.profileTab=button.dataset.profileTab;if(button.dataset.page==="inbox"&&state.isAdmin){nextRoute.inboxListOnly=true;nextRoute.activeThreadId="";}
    pushAppRoute(nextRoute);
    state.detailVideoId="";
    state.page = button.dataset.page;
    if (state.page === "inbox") { state.inboxListOnly=!!state.isAdmin;if(state.isAdmin)state.activeThreadId=""; if (!state.activeThreadId && state.inboxThreads.length) state.activeThreadId=state.inboxThreads[0].id; if (state.activeThreadId) supabase.from("inbox_messages").update({read_at:new Date().toISOString()}).eq("thread_id",state.activeThreadId).neq("sender_id",state.user.id).is("read_at",null).then(function(){}); }
    if (state.page === "notifications") { supabase.from("user_notifications").update({read_at:new Date().toISOString()}).eq("user_id",state.user.id).is("read_at",null).then(function(){}); state.notifications=state.notifications.map(function(n){return Object.assign({},n,{read_at:n.read_at||new Date().toISOString()});}); }
    if (button.dataset.profileTab) state.profileTab = button.dataset.profileTab;
    state.search = "";
    render();
  } else if (action === "inbox-thread-back") {
    state.inboxListOnly=true;state.activeThreadId="";document.activeElement?.blur();render();syncChatViewport();
  } else if (action === "inbox-filter") {
    if(!state.isAdmin)return;state.inboxFilter=button.dataset.filter||"priority";render();
  } else if (action === "select-inbox-thread") {
    state.activeThreadId=button.dataset.id||""; state.inboxListOnly=false; render();syncChatViewport();
    const readAt=new Date().toISOString(),tid=state.activeThreadId;const result=await supabase.from("inbox_messages").update({read_at:readAt}).eq("thread_id",tid).neq("sender_id",state.user.id).is("read_at",null);if(!result.error){state.inboxMessages.forEach(m=>{if(m.thread_id===tid&&m.sender_id!==state.user.id&&!m.read_at)m.read_at=readAt;});if(state.page==="inbox"&&state.activeThreadId===tid&&!inboxBusy()&&state.inboxListOnly)render();}
  } else if (action === "new-support-message") {
    modal('<span class="eyebrow">RICHGO SUPPORT</span><h2>Message the admin</h2><form id="new-support-form" class="form-stack"><label>Subject<input name="subject" maxlength="140" value="Message to RichGo" required></label><label>Your message<textarea name="body" rows="4" maxlength="5000" required placeholder="How can we help?"></textarea></label><button class="btn btn-primary btn-full" type="submit">Send message</button></form>',false,true);
  } else if (action === "new-admin-message") {
    modal('<span class="eyebrow">CREATOR MESSAGING</span><h2>Send a personal message</h2><form id="new-admin-message-form" class="form-stack"><label>Creator<select name="user_id" required><option value="">Choose a creator</option>'+state.profiles.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.full_name||p.email||shortId(p.id))+'</option>';}).join("")+'</select></label><label>Message type<select name="thread_type"><option value="support">Personal message</option><option value="promotion">Promotion / special offer</option></select></label><label>Subject<input name="subject" maxlength="140" required placeholder="Subject"></label><label>Message<textarea name="body" rows="4" maxlength="5000" required placeholder="Write your message"></textarea></label><button class="btn btn-primary btn-full" type="submit">Send to creator</button></form>',false,true);
  } else if (action === "open-notification-target") {
    const n=state.notifications.find(function(x){return x.id===button.dataset.id;});
    if(n){await supabase.from("user_notifications").update({read_at:new Date().toISOString()}).eq("id",n.id);if(n.target_page){state.page=n.target_page;render();}}
  } else if (action === "logout") {
    await supabase.auth.signOut();
  } else if (action === "toggle-admin-view") {
    if (!state.isAdminAccount || !state.user) { toast("Admin access required.", "error"); return; }
    closeModal();
    state.adminViewAsUser = !state.adminViewAsUser;
    state.isAdmin = !state.adminViewAsUser;
    if (state.adminViewAsUser) {
      state.submissions = (state.adminAllSubmissions || state.submissions).filter(function(x){return x.user_id === state.user.id;});
      state.earnings = (state.adminAllEarnings || state.earnings).filter(function(x){return x.user_id === state.user.id;});
      state.withdrawals = (state.adminAllWithdrawals || state.withdrawals).filter(function(x){return x.user_id === state.user.id;});
      state.page = "videos";
    } else {
      state.submissions = (state.adminAllSubmissions || state.submissions).slice();
      state.earnings = (state.adminAllEarnings || state.earnings).slice();
      state.withdrawals = (state.adminAllWithdrawals || state.withdrawals).slice();
      state.page = "profile";
    }
    state.profileTab = "home";
    state.search = "";
    render();
    toast(state.adminViewAsUser ? "User preview enabled." : "Admin view restored.", "success");
    await loadData();
  } else if (action === "open-upload-menu") {
    closeModal();openCreateMenuLegacy();
  } else if (action === "open-create-menu") {
    openCreateMenu();
  } else if (action === "recreate-video-play" || action === "recreate-video-sound") {
    const player = root.querySelector(".recreate-swipe-video");
    if (!player) return;
    if (action === "recreate-video-play") {
      if (player.paused) player.play().catch(function(){toast("Video could not play. Try again.", "error");});
      else player.pause();
    } else {
      const enable=player.muted||player.volume===0;
      state.preferences.createSoundEnabled=enable;savePreferences();
      player.muted=!enable;if(enable&&player.volume===0)player.volume=1;
      if(enable&&player.paused)player.play().catch(()=>toast("Tap play to start this video with sound.","info"));
    }
  } else if (action === "recreate-swipe-next" || action === "recreate-swipe-prev" || action === "recreate-swipe-go") {
    const total=(state.recreateSwipeItems||[]).length;
    if(action==="recreate-swipe-next") state.recreateSwipeIndex=Math.min(total-1,(state.recreateSwipeIndex||0)+1);
    else if(action==="recreate-swipe-prev") state.recreateSwipeIndex=Math.max(0,(state.recreateSwipeIndex||0)-1);
    else state.recreateSwipeIndex=Math.max(0,Math.min(total-1,Number(button.dataset.index)||0));
    renderRecreateSwipe();
  } else if (action === "recreate-swipe-recreate" || action === "recreate-swipe-earn" || action==="recreate-swipe-guide") {
    const id=button.dataset.id;
    closeModal();
    await openVideoModal(id,false);if(action==="recreate-swipe-guide"){const guide=root.querySelector(".rg-bilingual-guide");if(guide)guide.open=true;}
  } else if (action === "browse-recreate") {
    closeModal(); state.page = "videos"; state.feedMedia = "video"; state.feedFilter = "reward"; render();
  } else if (action === "open-own-image-gallery" || action === "open-own-video-gallery") {
    if(state.isAdmin){toast("Use the admin upload option to publish an official reference.","info");return;}
    closeModal();openOwnUploadModal(action==="open-own-image-gallery"?"image":"video");
    const file=root.querySelector("#own-image-form input[type=file],#own-video-form input[type=file]");
    if(file)file.click();
  } else if (action === "open-own-upload" || action === "open-own-video-upload") {
    if (state.isAdmin) { toast("Use the admin upload option to publish an official reference.", "info"); return; }
    closeModal(); openOwnUploadModal("video");
  } else if (action === "open-own-image-upload") {
    if (state.isAdmin) { toast("Use the admin upload option to publish an official reference.", "info"); return; }
    closeModal(); openOwnUploadModal("image");
  } else if (action === "claim-recreation") {
    await claimRecreation(button);
  } else if (action === "claim-install-bonus") {
    await claimInstallBonus();
  } else if (action === "review-install-bonus") {
    await reviewInstallBonus(button);
  } else if (action === "open-earn-guide") {
    openEarnGuide();
  } else if (action === "finish-earn-guide") {
    try{localStorage.setItem("richgo-guide-seen:"+state.user.id,"1");}catch(e){}closeModal();state.page="videos";state.feedFilter="reward";state.feedMedia="all";render();
  } else if (action === "install-richgo") {
    await installRichGo();
  } else if (action === "reset-review-filters") {
    if(state.isAdmin){state.adminReviewFilters={};closeModal();render();}
  } else if(action==="admin-dashboard-link"){if(!state.isAdmin)return;const page=button.dataset.page,filter=button.dataset.filter;if(page==="published"){state.adminLibraryTab="published";state.adminPublishedTab=filter||"all";state.page="profile";render();requestAnimationFrame(()=>root.querySelector("#rg-admin-published")?.scrollIntoView({behavior:"smooth"}));return;}if(page==="submissions")state.adminReviewFilters=filter==="pending"?{status:"pending"}:filter?{media:filter}:{};if(page==="inbox"){state.inboxFilter=filter;state.inboxListOnly=true;}state.page=page;render();}
 else if(action==="admin-published-tab"){if(state.isAdmin){state.adminPublishedTab=button.dataset.kind;render();requestAnimationFrame(()=>root.querySelector("#rg-admin-published")?.scrollIntoView({block:"nearest"}));}}else if(action==="admin-manage-post"){openAdminManagePost(button.dataset.id);}else if(action==="admin-delete-post"){await adminDeletePost(button);}
 else if(action==="manage-member-wallet"){openMemberWallet(button.dataset.id);}
 else if(action==="edit-creator-target"){openCreatorTarget(button.dataset.id);}
 else if(action==="member-contact"){await openMemberContact(button.dataset.id);}
 else if(action==="member-password-reset"){await sendMemberPasswordReset(button.dataset.id);}
 else if (action === "edit-creator-highlight") { openCreatorHighlight(button.dataset.id||"");
  } else if (action === "remove-creator-highlight") {
    if(!state.isAdmin||!confirm("Remove this reported highlight?"))return;const r=await supabase.from("richgo_creator_highlights").delete().eq("user_id",button.dataset.id);if(r.error){toast(r.error.message,"error");return;}closeModal();await loadData();
  } else if (action === "edit-reference") {
    openEditReference(button.dataset.id);
  } else if (action === "open-upload" || action === "open-upload-video") {
    if (!state.isAdmin) { toast("Admin access required.", "error"); return; }
    await openUploadModal();
  } else if (action === "open-upload-image" || action === "open-image-upload") {
    if (!state.isAdmin) { toast("Admin access required.", "error"); return; }
    openImageUploadModal();
  } else if (action === "admin-download-media" || action === "admin-download-submission") {
    await downloadAdminMedia(button,action==="admin-download-submission"?"submission":"reference");
  } else if (action === "share-media") {
    if (!state.isAdmin) return;
    const v=state.videos.find(function(x){return x.id===button.dataset.id;}); const u=state.videoUrls[button.dataset.id];
    if(v&&u&&navigator.share) await navigator.share({title:v.title,url:u}); else if(u&&navigator.clipboard){await navigator.clipboard.writeText(u);toast("Media link copied.","success");}
  } else if (action === "share-submission") {
    if (!state.isAdmin) return;
    const u=state.submissionUrls[button.dataset.id];
    if(u&&navigator.share) await navigator.share({title:"RichGo creator submission",url:u});
    else if(u&&navigator.clipboard) { await navigator.clipboard.writeText(u); toast("Submission link copied.","success"); }
  } else if (action === "capture-submission") {
    if (!state.isAdmin) return;
    const item=state.submissions.find(function(x){return x.id===button.dataset.id;});
    const u=state.submissionUrls[button.dataset.id];
    if(item&&u&&item.media_type==="image") {
      const im=new Image(); im.onload=function(){const cv=document.createElement("canvas");cv.width=im.naturalWidth;cv.height=im.naturalHeight;cv.getContext("2d").drawImage(im,0,0);const a=document.createElement("a");a.download="richgo-submission-screenshot.png";a.href=cv.toDataURL("image/png");a.click();}; im.src=u;
    } else {
      const p=root.querySelector(".modal-player video");
      if(p&&p.readyState>=2){const cv=document.createElement("canvas");cv.width=p.videoWidth;cv.height=p.videoHeight;cv.getContext("2d").drawImage(p,0,0);const a=document.createElement("a");a.download="richgo-submission-screenshot.png";a.href=cv.toDataURL("image/png");a.click();}
      else toast("Play the submission first, then capture a frame.","info");
    }
  } else if (action === "capture-media") {
    if (!state.isAdmin) return;
    const v=state.videos.find(function(x){return x.id===button.dataset.id;}); const u=state.videoUrls[button.dataset.id];
    if(v&&u&&v.media_type==="image"){const im=new Image();im.onload=function(){const cv=document.createElement("canvas");cv.width=im.naturalWidth;cv.height=im.naturalHeight;cv.getContext("2d").drawImage(im,0,0);const a=document.createElement("a");a.download="richgo-image-screenshot.png";a.href=cv.toDataURL("image/png");a.click();};im.src=u;}
    else {const p=root.querySelector(".modal-player video");if(p&&p.readyState>=2){const cv=document.createElement("canvas");cv.width=p.videoWidth;cv.height=p.videoHeight;cv.getContext("2d").drawImage(p,0,0);const a=document.createElement("a");a.download="richgo-video-screenshot.png";a.href=cv.toDataURL("image/png");a.click();}else toast("Play the video first, then capture a frame.","info");}
  } else if(action==="clear-profile-photo"){const input=button.closest(".rg-profile-photo-picker")?.querySelector('input[type="file"]');if(input){input.value="";input.dispatchEvent(new Event("change",{bubbles:true}));}}
 else if (action === "clear-thumbnail") {
    const input=button.closest(".rg-thumbnail-zone")?.querySelector('[name="thumbnail_file"]');if(input){input.value="";input.dispatchEvent(new Event("change",{bubbles:true}));}
  } else if (action === "clear-upload-preview") {
    const zone=button.closest(".rg-admin-media-zone"),input=zone?.querySelector('input[type="file"]');if(input){input.value="";input.dispatchEvent(new Event("change",{bubbles:true}));input.focus();}
  } else if (action === "choose-image") {
    const form=button.closest("#submission-form"); const input=form&&form.querySelector("#submission-image-input"); if(input) input.click();
  } else if (action === "show-recreation-upload") {
    showRecreationUpload();
  } else if (action === "pick-recreation-media") {
    pickRecreationMedia();
  } else if (action === "detail-back") {
    leaveCreatorDetail();
  } else if (action === "detail-close") {
    leaveCreatorDetail(true);
  } else if (action === "open-video") {
    await openVideoModal(button.dataset.id);
  } else if (action === "finish-recreation-upload") {
    closeModal();refreshAfterUpload();
  } else if (action === "close-modal") {
    if(root.querySelector(".rg-upload-busy"))return;closeModal();
  } else if (action === "review-submission") {
    await openReviewModal(button.dataset.id);
  } else if (action === "view-submission") {
    await openSubmissionModal(button.dataset.id);
  } else if (action === "toggle-video-status") {
    await toggleVideoStatus(button);
  } else if (action === "withdrawal-status") {
    await updateWithdrawal(button);
  } else if(action==="retry-account"){await acceptSession(state.session);}
  else if(action==="detail-loading-back"){leaveCreatorDetail();}
  else if (action === "refresh") {
    closeModal();await loadData();
  }
}

root.addEventListener("contextmenu", function(event){ if (!state.isAdmin && event.target.closest(".modal-player, .video-cover, .home-video-cover, .creator-detail-media, .protected-image-stage, .rg-video-stage, .recreate-swipe-media, .creator-library-cover")) event.preventDefault(); });
root.addEventListener("dragstart", function(event){ if (!state.isAdmin && event.target.closest(".modal-player, .video-cover, .home-video-cover, .creator-detail-media, .protected-image-stage, .rg-video-stage, .recreate-swipe-media, .creator-library-cover")) event.preventDefault(); });
root.addEventListener("click", function (event) {
  if (event.target.classList && event.target.classList.contains("modal-backdrop")) {
    if(root.querySelector(".rg-upload-busy"))return;closeModal();
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!button) return;
  event.preventDefault();
  dispatchAction(button);
});
root.addEventListener("submit", function (event) {
  const form = event.target.closest("form");
  if (!form) return;
  event.preventDefault();
  dispatchForm(form, event);
});
root.addEventListener("change", function (event) {
 if(event.target.matches('#partner-creator-form input[type="file"]')){
  const input=event.target,file=input.files?.[0],preview=input.closest(".rg-network-picker")?.querySelector(".rg-network-preview");if(!preview)return;
  if(!validNetworkPhoto(file)){input.value="";toast("Choose JPG, PNG or WebP up to 5 MB.","error");return;}
  if(!file){preview.innerHTML=preview.dataset.existing?'<img src="'+esc(preview.dataset.existing)+'" alt="Photo preview">':'<span>'+icon("image")+'</span>';return;}
  const reader=new FileReader();reader.onload=()=>{if(input.files?.[0]===file&&preview.isConnected)preview.innerHTML='<img src="'+esc(reader.result)+'" alt="Photo preview"><span class="rg-network-camera">'+icon("camera")+'</span>';};reader.readAsDataURL(file);return;
 }
if(event.target.matches('#profile-form [name="avatar_file"]')){const input=event.target,picker=input.closest(".rg-profile-photo-picker"),preview=picker?.querySelector(".rg-profile-photo-preview"),clear=picker?.querySelector(".rg-clear-profile-photo"),file=input.files?.[0];if(!preview)return;if(file&&(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024)){input.value="";toast("Choose JPG, PNG or WebP up to 5 MB.","error");input.dispatchEvent(new Event("change",{bubbles:true}));return;}if(input.dataset.previewUrl){URL.revokeObjectURL(input.dataset.previewUrl);delete input.dataset.previewUrl;}const url=file?URL.createObjectURL(file):preview.dataset.existing;if(file)input.dataset.previewUrl=url;preview.innerHTML=url?'<img src="'+esc(url)+'" alt="Photo preview">':'<span>'+icon("user-round")+'</span>';if(clear)clear.hidden=!file;return;}if(event.target.matches('#withdrawal-form [name="payment_method"]')){const f=event.target.closest("#withdrawal-form"),method=event.target.value,amount=Number(f.querySelector('[name="amount"]').value);f.querySelector('[data-role="withdrawal-fields"]').innerHTML=withdrawalMethodFields(method);f.querySelector('[data-role="withdrawal-quote"]').innerHTML=renderWithdrawalQuote(amount,method);return;}
  if (event.target.matches('#video-form [name="video_file"], #own-video-form [name="video_file"], #own-image-form [name="video_file"], #image-task-form [name="image_file"]')) {
    const input = event.target, form = input.closest("#video-form, #own-video-form, #own-image-form, #image-task-form"), file = input.files && input.files[0];
    const preview = form && form.querySelector(".upload-selected-preview");
    if (preview) {
      if(input.dataset.previewUrl){URL.revokeObjectURL(input.dataset.previewUrl);delete input.dataset.previewUrl;}
      const photoForm=form.id==="own-image-form"||form.id==="image-task-form";
      if(photoForm&&file){
        const submit=formSubmitButton(form);
        if(!validPhotoFile(file)){input.value="";preview.hidden=true;preview.innerHTML="";if(submit)submit.disabled=false;toast("Select a non-empty photo up to 10 MB.","error");return;}
        preview.innerHTML='<div class="rg-local-photo-loading" role="status">Preparing photo…</div><img alt="Selected photo" hidden><button type="button" class="rg-clear-media" data-action="clear-upload-preview" aria-label="Remove selected photo">×</button>';
        preview.hidden=false;if(submit)submit.disabled=true;
        const img=preview.querySelector("img"),loading=preview.querySelector(".rg-local-photo-loading");
        readLocalPhoto(input,file,img,(photo,visible)=>{if(loading){loading.hidden=visible;if(!visible)loading.textContent="Photo selected · preview unavailable. You can submit for review.";}if(submit)submit.disabled=false;},(error)=>{input.value="";if(loading){loading.hidden=false;loading.textContent=error?.message||"Photo could not be opened. Please choose it again.";}if(submit)submit.disabled=false;toast(error?.message||"Photo could not be opened.","error");});
        return;
      }
      if(photoForm&&!file){const submit=formSubmitButton(form);if(submit)submit.disabled=false;}
      if (file) {
        const url = URL.createObjectURL(file); input.dataset.previewUrl = url;
        preview.innerHTML = file.type.startsWith("image/")
          ? '<img alt="Selected photo preview" src="' + url + '">'
          : (form.id==='video-form'?'<video class="video-frame-thumbnail" muted playsinline preload="metadata" src="'+url+'"></video>':'<video controls playsinline preload="metadata" src="' + url + '"></video>');
        preview.insertAdjacentHTML("beforeend",'<button type="button" class="rg-clear-media" data-action="clear-upload-preview" aria-label="Remove selected media">×</button>');
        preview.hidden = false;
        if(form.id==="video-form") {
          const thumbBox=form.querySelector(".admin-auto-thumbnail"), thumbImg=thumbBox&&thumbBox.querySelector("img");
          const showThumb=function(blob){if(!blob||!thumbImg||!form.isConnected||input.files?.[0]!==file||form.querySelector('[name="thumbnail_file"]')?.files?.length)return;if(thumbImg.dataset.previewUrl)URL.revokeObjectURL(thumbImg.dataset.previewUrl);thumbImg.dataset.previewUrl=URL.createObjectURL(blob);thumbImg.src=thumbImg.dataset.previewUrl;thumbBox.hidden=false;};
          if(file.type.startsWith("image/"))showThumb(file);else generateVideoThumbnail(file).then(showThumb);
        }
      } else { preview.innerHTML = ""; preview.hidden = true; if(form.id==="video-form"&&!form.querySelector('[name="thumbnail_file"]')?.files?.length){const b=form.querySelector(".admin-auto-thumbnail"),im=b?.querySelector("img");if(im?.dataset.previewUrl){URL.revokeObjectURL(im.dataset.previewUrl);delete im.dataset.previewUrl;}if(b)b.hidden=true;} }
    }
  }
  if(event.target.matches('#video-form [name="thumbnail_file"]')){const form=event.target.closest("#video-form"),input=event.target,file=input.files?.[0],box=form.querySelector(".admin-auto-thumbnail"),img=box?.querySelector("img");if(file&&(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10*1024*1024)){input.value="";toast("Choose a JPG, PNG or WebP thumbnail up to 10 MB.","error");return;}const clear=form.querySelector(".rg-clear-thumbnail");if(clear)clear.hidden=!file;if(img){if(img.dataset.previewUrl)URL.revokeObjectURL(img.dataset.previewUrl);if(file){img.dataset.previewUrl=URL.createObjectURL(file);img.src=img.dataset.previewUrl;box.hidden=false;}else{box.hidden=true;const videoInput=form.querySelector('[name="video_file"]');if(videoInput?.files?.[0])videoInput.dispatchEvent(new Event("change",{bubbles:true}));}}return;}
  if (event.target.matches("#submission-image-input")) {
    const input=event.target,form=input.closest("#submission-form"),file=input.files?.[0];
    if(!form||!file)return;
    if(!validPhotoFile(file)){input.value="";clearSubmissionPreview(form);toast("Select a non-empty photo up to 10 MB.","error");return;}
    clearSubmissionPreview(form);const preview=form.querySelector('[data-role="submission-preview"]'),submit=formSubmitButton(form);if(!preview)return;
    preview.innerHTML='<div class="selected-video-player"><div class="rg-local-photo-loading" role="status">Preparing photo…</div><img alt="Selected photo" hidden></div><button class="rg-recreate-remove" type="button" data-action="remove-submission-video" aria-label="Remove selected photo">×</button><small class="rg-recreation-ready" hidden>Ready to submit · '+esc(formatFileSize(file.size))+'</small>';
    preview.hidden=false;setRecreationSelected(form,true);if(submit)submit.disabled=true;
    const img=preview.querySelector("img"),loading=preview.querySelector(".rg-local-photo-loading"),ready=preview.querySelector(".rg-recreation-ready");
    readLocalPhoto(input,file,img,(photo,visible)=>{if(loading){loading.hidden=visible;if(!visible)loading.textContent="Photo selected · preview unavailable. You can submit for review.";}if(ready)ready.hidden=false;setRecreationSelected(form,true);},(error)=>{input.value="";clearSubmissionPreview(form);toast(error?.message||"Photo could not be opened.","error");});
  }
  if (event.target.matches("#submission-camera-input, #submission-upload-input")) {
    handleSubmissionFileInput(event.target);
  }
});
root.addEventListener("input", function (event) {if(event.target.matches('#withdrawal-amount-form [name="amount"]')){const n=Number(event.target.value),btn=root.querySelector(".rg-wallet-bottom button");if(btn)btn.disabled=!(state.usdWalletReady&&state.walletAdjustmentsReady&&Number.isFinite(n)&&n>0&&n<=balance()&&Math.abs(n*100-Math.round(n*100))<1e-6);return;}if(event.target.matches('#inbox-reply-form textarea[name="body"]')&&state.guideHelpDraft!==null){state.guideHelpDraft=event.target.value;}if(event.target.matches('[data-role="member-search"]')){state.memberSearch=event.target.value;const list=root.querySelector("#rg-admin-members");if(list)list.innerHTML=renderMemberCards();return;}
  if(event.target.matches('[data-role="highlight-search"]')){const term=event.target.value.trim().toLowerCase();root.querySelectorAll(".rg-creator-choice").forEach(c=>{c.hidden=!(c.dataset.search||"").includes(term)});return;}
  if (event.target.id !== "video-search") return;
  if(state.quickSearchOpen){updateQuickSearch(event.target.value);return;}
  state.search = event.target.value;
  const grid = root.querySelector("#video-grid");
  if (grid) grid.innerHTML = renderVideoGrid();
});

let pendingEmailConfirmation=null;
let emailLinkActive=new URLSearchParams(window.location.search).get("auth")==="confirm";
supabase.auth.onAuthStateChange(function (event, session) {
  if(emailLinkActive&&event!=="SIGNED_OUT")return;
  if (event === "SIGNED_OUT") {
    acceptSession(null);
    return;
  }
  if (event === "PASSWORD_RECOVERY") {
    state.session = session;
    state.user = session ? session.user : null;
    state.authMode = "reset";
    state.authNotice = "Choose a new password for your RichGo account.";
    state.authNoticeKind = "info";
    render();
    return;
  }
  if (session && state.authMode === "reset") {
    state.session = session;
    state.user = session.user;
    return;
  }
  if (session && state.user && state.user.id === session.user.id) {
    state.session = session;
    state.user = session.user;
    return;
  }
  if (session) {
    window.setTimeout(function () { acceptSession(session); }, 0);
  }
});

function readEmailConfirmation(urlValue){
  const url=new URL(urlValue),fragment=new URLSearchParams(url.hash.slice(1));
  if(url.searchParams.get("auth")!=="confirm")return null;
  const tokenHash=fragment.get("token_hash")||url.searchParams.get("token_hash")||"";
  const type=url.searchParams.get("type")||fragment.get("type")||"email";
  url.searchParams.delete("auth");url.searchParams.delete("token_hash");url.searchParams.delete("type");url.hash="";
  return {cleanUrl:url.pathname+url.search,tokenHash:/^[A-Za-z0-9_-]{16,512}$/.test(tokenHash)&&["email","signup"].includes(type)?tokenHash:"",type};
}
async function verifyEmailLink(button){
  const info=pendingEmailConfirmation;if(!info?.tokenHash||button.disabled)return;
  button.disabled=true;button.textContent="Verifying…";
  try{
    const result=await supabase.auth.verifyOtp({token_hash:info.tokenHash,type:info.type});
    if(result.error)throw result.error;
    pendingEmailConfirmation=null;state.authMode="signin";
    if(result.data?.session){await acceptSession(result.data.session);toast("Email confirmed. Welcome to RichGo!","success");}
    else {state.authNotice="Your email has been verified. Sign in to continue.";state.authNoticeKind="success";render();}
    emailLinkActive=false;
  }catch(error){
    const expired=/expired|invalid|already|otp/i.test(error?.message||"");
    if(expired){pendingEmailConfirmation=null;emailLinkActive=false;state.authMode="signin";}
    state.authNotice=expired?"This confirmation link is invalid or expired. Sign in or request a new confirmation email.":"Could not verify your email. Please try again.";
    state.authNoticeKind="error";render();
  }finally{button.disabled=false;button.textContent="Verify & sign in";}
}
async function boot() {
  try {
    const authFlow=new URLSearchParams(window.location.search).get("auth");
    if(authFlow==="confirm"){
      const info=readEmailConfirmation(window.location.href);
      window.history.replaceState({},document.title,info.cleanUrl);
      if(info.tokenHash){
        pendingEmailConfirmation=info;state.authMode="confirm-email";state.authNotice="";render();
      }else{
        emailLinkActive=false;state.authMode="signin";state.authNotice="This confirmation link is invalid or incomplete. Request a new link.";state.authNoticeKind="error";render();
      }
    }else{
      const result = await supabase.auth.getSession();
      if (result.error) throw result.error;
      const session = result.data.session;
      if (authFlow === "reset") {
      if (session) {
        state.session = session;
        state.user = session.user;
        state.authMode = "reset";
        state.authNotice = "Choose a new password for your RichGo account.";
        state.authNoticeKind = "info";
        render();
      } else {
        state.authMode = "signin";
        state.authNotice = "This reset link is invalid or expired. Request a new password reset email.";
        state.authNoticeKind = "error";
        render();
      }
    } else if (authFlow === "confirmed" && !session) {
      state.authMode = "signin";
      state.authNotice = "Your email confirmation was received. You can now sign in.";
      state.authNoticeKind = "success";
      render();
    } else {
      await acceptSession(session);
    }

    if (authFlow) {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("auth");
      cleanUrl.searchParams.delete("token_hash");
      cleanUrl.searchParams.delete("type");
      cleanUrl.hash = "";
      window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search);
    }
    }
  } catch (error) {
    console.error(error);
    render();
    toast(error.message || "Could not connect to RichGo.", "error");
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).then(registerRichGoUpdates).catch(function (error) {
      console.warn("RichGo offline shell could not be installed:", error);
    });
  }
}
function registerRichGoUpdates(registration){
  let updatePending=false,checking=false,baseline=null,lastCheck=0,wasControlled=!!navigator.serviceWorker.controller;
  const paths=["/index.html","/app.js","/styles.css","/home-ui.css","/profile-ui.css","/upload-ui.css","/rewards-ui.css","/sw.js"];
  function safeToRefresh(){return !document.hidden&&!state.loading&&!state.detailVideoId&&!root.querySelector(".modal,[aria-busy=true],input[type=file]")&&!root.querySelector("textarea:not(:placeholder-shown)")&&!document.activeElement?.matches("input,textarea,select,[contenteditable=true]");}
  function refreshWhenSafe(){if(updatePending&&safeToRefresh()){updatePending=false;location.reload();}}
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(wasControlled)updatePending=true;wasControlled=true;refreshWhenSafe();});
  async function check(){
    if(checking||document.hidden||!navigator.onLine||Date.now()-lastCheck<30000)return;
    checking=true;lastCheck=Date.now();try{
      await registration.update().catch(()=>{});
      const responses=await Promise.all(paths.map(p=>fetch(p,{method:"HEAD",cache:"no-store"})));
      if(responses.every(r=>r.ok)){
        const versions=responses.map(r=>r.headers.get("etag")||r.headers.get("last-modified")||"").join("|");
        if(baseline!==null&&versions!==baseline)updatePending=true;
        baseline=versions;
      }
    }catch(e){}finally{checking=false;refreshWhenSafe();}
  }
  window.addEventListener("focus",check);document.addEventListener("visibilitychange",()=>{if(!document.hidden)check();});
  setInterval(check,120000);setInterval(refreshWhenSafe,5000);check();
}
async function loadInboxMessageRows(threadIds){const rows=[];for(let i=0;i<threadIds.length;i+=40){const ids=threadIds.slice(i,i+40);const r=await fetchRichGoRows(()=>supabase.from("inbox_messages").select("*").in("thread_id",ids).order("created_at",{ascending:true}).order("id",{ascending:true}));if(r.error)return r;rows.push(...r.data);}return{data:rows,error:null};}
let inboxRefreshBusy=false;
function inboxBusy(){return !!(root.querySelector(".modal,[aria-busy=true]")||document.activeElement?.matches("textarea,input,select")||root.querySelector("#inbox-reply-form textarea")?.value.trim());}
async function refreshInboxMessages(){
  if(inboxRefreshBusy||document.hidden||state.loading||!state.user||state.page!=="inbox"||inboxBusy())return;
  const uid=state.user.id,role=state.isAdmin;inboxRefreshBusy=true;
  try{
    const previousById=new Map(state.inboxThreads.map(t=>[t.id,t]));
    const newest=state.inboxThreads.map(t=>t.updated_at||t.created_at).sort().at(-1);
    const t=await fetchRichGoRows(()=>{let q=supabase.from("inbox_threads").select("*").order("updated_at",{ascending:false}).order("id",{ascending:false});if(newest)q=q.gte("updated_at",newest);return q;});
    if(t.error||state.user?.id!==uid||state.page!=="inbox"||role!==state.isAdmin)return;
    const changed=(t.data||[]).filter(x=>(role||x.user_id===uid)&&(!previousById.has(x.id)||previousById.get(x.id).updated_at!==x.updated_at));
    if(!changed.length)return;
    const messages=await loadInboxMessageRows(changed.map(x=>x.id));
    if(messages.error||state.user?.id!==uid||state.page!=="inbox"||role!==state.isAdmin||inboxBusy())return;
    const ids=new Set(changed.map(x=>x.id)),list=root.querySelector(".inbox-message-list"),scroll=list?.scrollTop||0,atBottom=!list||list.scrollHeight-list.scrollTop-list.clientHeight<60;
    state.inboxThreads=[...state.inboxThreads.filter(t=>!ids.has(t.id)),...changed];
    state.inboxMessages=[...state.inboxMessages.filter(m=>!ids.has(m.thread_id)),...messages.data];
    render();if(!atBottom){const current=root.querySelector(".inbox-message-list");if(current)current.scrollTop=scroll;}
  }finally{inboxRefreshBusy=false;}
}
window.setInterval(()=>{refreshInboxMessages().catch(()=>{});},15000);
window.setInterval(()=>{refreshHomeLive().catch(()=>{});},12000);window.addEventListener("focus",()=>refreshHomeLive().catch(()=>{}));document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshHomeLive().catch(()=>{});});
async function refreshWalletRequests(){if(document.hidden||state.loading||!state.user||state.isAdmin||state.page!=="wallet"||root.querySelector(".modal")||document.activeElement?.matches("input,textarea,select"))return;const uid=state.user.id;const r=await fetchRichGoRows(()=>supabase.from("withdrawal_requests").select("*").eq("user_id",uid).order("created_at",{ascending:false}).order("id",{ascending:false}));if(!r.error&&state.user?.id===uid&&state.page==="wallet"&&JSON.stringify(r.data||[])!==JSON.stringify(state.withdrawals)){state.withdrawals=r.data||[];render();}}window.setInterval(()=>{refreshWalletRequests().catch(()=>{});},15000);
let rgLayoutBaseline=window.innerHeight,rgViewportWidth=window.innerWidth;
function syncChatViewport(){
 const vv=window.visualViewport,h=Math.round(vv?.height||innerHeight),top=Math.round(vv?.offsetTop||0),layout=Math.round(document.documentElement.clientHeight||innerHeight);
 const focused=document.activeElement?.closest(".inbox-reply-form,.rg-search-composer"),width=window.innerWidth;
 if(Math.abs(width-rgViewportWidth)>80){rgViewportWidth=width;rgLayoutBaseline=Math.max(layout,innerHeight,h);}
 if(!focused)rgLayoutBaseline=Math.max(layout,innerHeight,h);
 const keyboardVisible=!!focused&&(rgLayoutBaseline-h>80||layout-h>80||window.matchMedia("(pointer:coarse)").matches);
 const keyboardInset=Math.max(0,layout-h-top);
 const el=document.documentElement;el.style.setProperty("--rg-chat-vh",h+"px");el.style.setProperty("--rg-viewport-top",top+"px");el.style.setProperty("--rg-keyboard-inset",keyboardInset+"px");
 el.classList.toggle("rg-chat-keyboard",state.page==="inbox"&&keyboardVisible&&!state.quickSearchOpen);
 el.classList.toggle("rg-search-keyboard",!!state.quickSearchOpen&&keyboardVisible);
}
window.visualViewport?.addEventListener("resize",syncChatViewport,{passive:true});window.visualViewport?.addEventListener("scroll",syncChatViewport,{passive:true});window.addEventListener("resize",syncChatViewport,{passive:true});document.addEventListener("focusin",syncChatViewport);document.addEventListener("focusout",()=>setTimeout(syncChatViewport,40));window.setInterval(()=>{refreshRewardBoard().catch(()=>{});},15000);
boot();

// Direction-sensitive Home header: collapse only on vertical scrolling,
// leaving the filter row pinned. No interception of touch or wheel events.
(function () {
  let currentFrame = null, lastY = 0, directionDistance = 0, direction = 0;
  function setHidden(frame, hidden) {
    frame.classList.toggle("rich-home-header-hidden", hidden);
  }
  document.addEventListener("scroll", function (event) {
    const frame = root.querySelector(".rich-home-frame");
    if (!frame) { currentFrame = null; return; }
    const target = event.target;
    let y;
    if (target === document || target === document.documentElement || target === document.body) y = window.scrollY || document.documentElement.scrollTop || 0;
    else if (target instanceof Element && target.contains(frame.querySelector(".rich-home-feed")) && target.scrollHeight > target.clientHeight + 1) y = target.scrollTop;
    else return; // Horizontal tab/media scrolling is intentionally ignored.
    if (currentFrame !== frame) { currentFrame = frame; lastY = 0; directionDistance = 0; direction = 0; }
    const delta = y - lastY; lastY = y;
    if (y < 12) { setHidden(frame, false); directionDistance = 0; return; }
    if (Math.abs(delta) < 1) return;
    const nextDirection = delta > 0 ? 1 : -1;
    if (nextDirection !== direction) { direction = nextDirection; directionDistance = 0; }
    directionDistance += Math.abs(delta);
    if (directionDistance >= 12) {
      setHidden(frame, direction > 0 && y >= 56);
      directionDistance = 0;
    }
  }, { passive: true, capture: true });
  root.addEventListener("focusin", function (event) {
    const frame = root.querySelector(".rich-home-frame");
    if (frame && event.target.closest(".topbar")) setHidden(frame, false);
  });
})();
