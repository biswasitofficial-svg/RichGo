import { state } from "../../core/state.mjs";
import { esc, money, dateText, shortId } from "../../core/format.mjs";
import { icon, dockIcon } from "../../ui/icons.mjs";
import { emptyState, paidTaskCTA, statusBadge, roundBack, buttonMarkup } from "../../ui/components.mjs";

export function createRenderInboxPage({adminInboxThreads,adminThreadFilters,threadAttention,adminThreadAvatar,adminInstallClaimPanel,renderInboxUploadStatus,welcomeGuide}) {
  return function renderInboxPage() {
  const threads = state.inboxThreads.filter(function(t){return state.isAdmin || t.user_id===state.user.id;}).sort(function(a,b){return new Date(b.updated_at || b.created_at)-new Date(a.updated_at || a.created_at);});
  const active=state.isAdmin?(threads.find(t=>t.id===state.activeThreadId)||threads[0]||null):(threads.find(t=>t.id===state.activeThreadId)||threads.find(t=>t.thread_type==="support")||null);
  const visibleThreads=state.isAdmin||active?.thread_type==="order"?(active?[active.id]:[]):threads.map(t=>t.id);
  const messages = state.inboxMessages.filter(function(m){return visibleThreads.includes(m.thread_id);}).sort(function(a,b){return new Date(a.created_at)-new Date(b.created_at);});
  if(!state.isAdmin&&!state.isAdminAccount&&state.welcomeGuideAt&&active?.thread_type!=="order")messages.push({sender_id:null,body:welcomeGuide(),created_at:state.welcomeGuideAt,richgoGuide:true});messages.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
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
};
}
