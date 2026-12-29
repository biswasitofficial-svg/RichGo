import { state } from "../../core/state.mjs";
import { esc, money, dateText, shortId } from "../../core/format.mjs";
import { icon, dockIcon } from "../../ui/icons.mjs";
import { emptyState, paidTaskCTA, statusBadge, roundBack, buttonMarkup } from "../../ui/components.mjs";

export function createRenderNotificationsPage({pageHeading,renderNotificationLive}) {
  return function renderNotificationsPage() {
  const rows=state.notifications.slice().sort(function(a,b){return new Date(b.created_at)-new Date(a.created_at);});
  const adminForm=state.isAdmin?'<section class="panel notification-compose-panel"><div class="section-heading"><div><h2>Send notification</h2><p>Publish an alert to one creator or everyone.</p></div></div><form id="notification-form" class="form-stack"><label>Recipient<select name="recipient" required><option value="all">All users</option>'+state.profiles.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.full_name||p.email||shortId(p.id))+'</option>';}).join("")+'</select></label><label>Title<input name="title" maxlength="140" required placeholder="Notification title"></label><label>Message<textarea name="body" rows="3" maxlength="1200" required placeholder="Write your notification"></textarea></label><label>Open destination<select name="target_page"><option value="inbox">Inbox</option><option value="wallet">Wallet</option><option value="submissions">My orders</option><option value="videos">Home</option></select></label><button class="btn btn-primary" type="submit">Publish notification</button></form></section>':'';
  const list=rows.length?'<div class="notification-list">'+rows.map(function(n){return '<article class="notification-card '+(n.read_at?'':'unread')+'"><span class="notification-symbol">'+icon(n.notification_type==='promotion'?'tag':'bell')+'</span><div><strong>'+esc(n.title)+'</strong><p>'+esc(n.body)+'</p><small>'+esc(dateText(n.created_at))+'</small>'+(n.target_page?'<button class="text-button" data-action="open-notification-target" data-id="'+esc(n.id)+'">View details →</button>':'')+'</div>'+(n.read_at?'<span class="status-badge">Read</span>':'<span class="status-badge status-open">New</span>')+'</article>';}).join("")+'</div>':emptyState("Stay ready for your next reward","New task updates and approval notifications arrive here.",state.isAdmin?"":paidTaskCTA(),"bell");
  return pageHeading("Notifications","")+adminForm+(!state.isAdmin?'<div id="rg-notification-live">'+renderNotificationLive()+'</div>':"")+'<section class="section-block">'+list+'</section>';
};
}
