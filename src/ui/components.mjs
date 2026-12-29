import { esc } from "../core/format.mjs";
import { icon, dockIcon } from "./icons.mjs";

export function statCard(label, value, detail, glyph) {
  return '<article class="stat-card"><div class="stat-top"><span>' + label + '</span><span class="stat-icon">' + icon(glyph || "grid") + '</span></div>' +
    '<strong>' + value + '</strong><small>' + detail + '</small></article>';
}
export function emptyState(title, description, action, glyph="video") {
 return '<div class="empty-state rg-empty-state"><span class="empty-symbol rg-empty-icon">'+icon(glyph)+'</span><h3>'+esc(title)+'</h3><p>'+esc(description)+'</p>'+(action||"")+'</div>';
}
export function paidTaskCTA(label="Explore paid tasks"){return buttonMarkup({label,action:"explore-paid-tasks",classes:"btn btn-primary rg-empty-cta"});}
export function statusBadge(status) {
  const safe = String(status || "pending").toLowerCase();
  return '<span class="status-badge status-' + esc(safe) + '">' + esc(safe==="pending_review"?"Pending review":safe.replace(/_/g, " ")) + '</span>';
}
export function roundBack(action,page=""){return '<button class="rg-round-back" type="button" data-action="'+action+'" '+(page?'data-page="'+page+'"':'')+' aria-label="Back"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg></button>';}

// Shared structured HTML builders. Markup arguments are trusted internal render output;
// user-provided labels and attribute values are escaped at their boundary.
export function buttonMarkup({label,action,page,id,ariaLabel,title,classes="btn btn-primary",type="button",disabled=false,content=""}={}){
  const attrs=' type="'+esc(type)+'" class="'+esc(classes)+'"'+(action?' data-action="'+esc(action)+'"':'')+(page?' data-page="'+esc(page)+'"':'')+(id?' data-id="'+esc(id)+'"':'')+(ariaLabel?' aria-label="'+esc(ariaLabel)+'"':'')+(title?' title="'+esc(title)+'"':'')+(disabled?' disabled':'');
  return '<button'+attrs+'>'+(content||esc(label||""))+'</button>';
}
export function modalMarkup(content,{wide=false,sheet=false}={}){
  return '<div class="modal-backdrop '+(sheet?"modal-sheet-backdrop":"")+'"><section class="modal '+(wide?"modal-wide":"")+(sheet?" modal-sheet":"")+'" role="dialog" aria-modal="true">'+
    '<button class="modal-close" type="button" data-action="close-modal" aria-label="Close">×</button>'+content+'</section></div>';
}
export function dockNavItem(page,label,glyph,activePage){
  const active=activePage===page;
  return '<button class="nav-item '+(active?"active":"")+'" data-action="navigate" data-page="'+esc(page)+'" aria-label="'+esc(label)+'"'+(active?' aria-current="page"':'')+'>'+dockIcon(glyph)+'</button>';
}
export function dockNavigation(activePage,isAdmin){
  return dockNavItem("videos","Home","house",activePage)+dockNavItem("leaderboard","Discover","crown",activePage)+
    buttonMarkup({action:"open-create-menu",ariaLabel:"Create",title:"Create",classes:"nav-item nav-plus-item",content:dockIcon("plus")})+
    dockNavItem("inbox","Chat","chat",activePage)+dockNavItem("profile",isAdmin?"Dashboard":"Profile","profile",activePage);
}
export function appFrameMarkup({frameClass="",mainClass="main-container",content="",header="",navigation="",extra=""}={}){
  return '<div class="app-frame '+esc(frameClass)+'">'+header+'<main class="'+esc(mainClass)+'">'+content+'</main>'+
    (navigation?'<nav class="bottom-nav" aria-label="Main navigation">'+navigation+'</nav>':'')+extra+'<div id="modal-root"></div><div class="toast-region"></div></div>';
}
