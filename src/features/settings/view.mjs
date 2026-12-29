import { state } from "../../core/state.mjs";
import { esc, money, dateText, shortId } from "../../core/format.mjs";
import { icon, dockIcon } from "../../ui/icons.mjs";
import { emptyState, paidTaskCTA, statusBadge, roundBack, buttonMarkup } from "../../ui/components.mjs";

export function createRenderSettingsPage({balance,pendingBalanceMarkup,knownInstalled}) {
  return function renderSettingsPage() {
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
};
}
