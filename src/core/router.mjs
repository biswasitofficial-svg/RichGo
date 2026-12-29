import { state } from "./state.mjs";

export const RICHGO_ROUTE_KEY = "richgo-current-route-v1";
export function getAppRoute() {
  return {userId:state.user?.id||"",page:state.page||(state.isAdmin?"overview":"videos"),detailVideoId:state.detailVideoId||state.pendingDetailRoute||"",profileTab:state.profileTab||"videos",publicCreatorId:state.publicCreatorId||"",activeThreadId:state.activeThreadId||"",inboxListOnly:!!state.inboxListOnly,walletReturnPage:state.walletReturnPage||"videos"};
}
export function saveAppRoute() {
  if(!state.user||state.authMode==="reset")return;
  const route=getAppRoute();
  try{sessionStorage.setItem(RICHGO_ROUTE_KEY,JSON.stringify(route));}catch(error){}
  try{history.replaceState(Object.assign({},history.state||{},{richgoRoute:route}),"",location.href);}catch(error){}
}
export function pushAppRoute(route) {
  try{history.replaceState(Object.assign({},history.state||{},{richgoRoute:getAppRoute(),richgoScrollY:window.scrollY||0}),"",location.href);history.pushState({richgoRoute:route,richgoNavigation:true},"",location.href);}catch(error){}
  try{sessionStorage.setItem(RICHGO_ROUTE_KEY,JSON.stringify(route));}catch(error){}
}
export function restoreAppRoute(route) {
  if(!route||typeof route!=="object"||(route.userId&&state.user&&route.userId!==state.user.id))return;
  const allowed=["videos","leaderboard","inbox","profile","wallet","notifications","settings","overview","submissions","withdrawals","public-creator","creator-studio","create","members","earnings","original-reviews"];
  if(allowed.includes(route.page))state.page=state.isAdmin&&route.page==="overview"?"profile":route.page;
  state.profileTab=route.profileTab||state.profileTab;
  state.publicCreatorId=route.publicCreatorId||"";
  state.activeThreadId=route.activeThreadId||"";
  state.inboxListOnly=!!route.inboxListOnly;state.walletReturnPage=route.walletReturnPage||"videos";
  state.detailVideoId=route.detailVideoId&&state.videos.some(function(v){return v.id===route.detailVideoId;})?route.detailVideoId:"";state.pendingDetailRoute=route.detailVideoId&&!state.detailVideoId&&["idle","loading"].includes(state.feedStatus)?route.detailVideoId:"";
}
export function restoreSavedAppRoute() {
  let route=history.state&&history.state.richgoRoute;
  if(!route){try{route=JSON.parse(sessionStorage.getItem(RICHGO_ROUTE_KEY)||"null");}catch(error){}}
  if(route)restoreAppRoute(route);
}

// Public entry URLs are explicit; member/admin access still comes from the verified profile.
export function bootIntent(pathname){
  const path=String(pathname||"/").replace(/\/+$/,"")||"/";
  if(path==="/signup")return {authMode:"signup",page:null};
  if(path==="/login")return {authMode:"signin",page:null};
  if(path==="/dashboard")return {authMode:"signin",page:"profile"};
  if(path==="/home")return {authMode:"signin",page:"videos"};
  return {authMode:"signin",page:null};
}
