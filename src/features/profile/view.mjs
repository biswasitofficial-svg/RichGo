import { state } from "../../core/state.mjs";
import { esc, money, dateText, shortId } from "../../core/format.mjs";
import { icon, dockIcon } from "../../ui/icons.mjs";
import { emptyState, paidTaskCTA, statusBadge, roundBack, buttonMarkup } from "../../ui/components.mjs";

export function createRenderProfilePage({ownRows,groupStatus,myRank,pendingBalanceMarkup,myWalletBalance,myEarnings,profileMediaThumb,submissionDisplayTitle,recreationRewardMarkup,referenceProfileThumb,rewardOpportunity,bookmarkButton}) {
  return function renderProfilePage() {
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
};
}
