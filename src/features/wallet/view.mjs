import { state } from "../../core/state.mjs";
import { esc, money, dateText, shortId } from "../../core/format.mjs";
import { icon, dockIcon } from "../../ui/icons.mjs";
import { emptyState, paidTaskCTA, statusBadge, roundBack, buttonMarkup } from "../../ui/components.mjs";

export function createRenderWalletPage({groupStatus,pageLoadError,pageSkeleton,walletBottom,ownRows,balance,walletWithdrawalHistory}) {
  return function renderWalletPage(){
 const currency=state.walletCurrency||"USD",ready=state.usdWalletReady&&state.walletAdjustmentsReady;
 if(!ready)return '<div class="wallet-page"><header class="rg-wallet-toolbar">'+roundBack("wallet-back")+'</header>'+(groupStatus("wallet")==="error"?pageLoadError("wallet"):pageSkeleton("wallet"))+walletBottom(true)+'</div>';
 const rows=ownRows(state.earnings,"user_id").map(x=>'<article class="wallet-earning-row"><span class="wallet-earning-copy"><strong>'+esc(x.description||"Creator reward")+'</strong><small>'+esc(dateText(x.created_at))+' · '+esc(x.status==="available"?"Added to wallet":x.status)+'</small></span><strong class="wallet-earning-amount">'+money(x.amount,x.currency||currency)+'</strong></article>').join("");
 const debits=ownRows(state.walletAdjustments||[],"user_id").filter(x=>x.kind==="debit").map(x=>'<article class="wallet-earning-row"><span class="wallet-earning-copy"><strong>'+esc(x.reason||"Wallet adjustment")+'</strong></span><strong class="wallet-earning-amount">−'+money(x.amount,"USD")+'</strong></article>').join("");
 return '<div class="wallet-page"><header class="rg-wallet-toolbar">'+roundBack("wallet-back")+'</header><section class="rg-modern-wallet-card"><div class="rg-wallet-card-brand"><img src="/assets/mark.svg" alt=""><span>RichGo</span><span class="rg-wallet-currency">'+esc(currency)+'</span></div><div class="rg-wallet-amount"><span>Total available balance</span><strong>'+money(balance(),currency)+'</strong></div><span class="rg-wallet-card-caption">Creator wallet</span></section><section class="rg-wallet-amount-entry"><form id="withdrawal-amount-form" class="form-stack"><label>Amount (USD)<div class="rg-wallet-amount-field"><span>$</span><input name="amount" type="number" inputmode="decimal" min=".01" max="'+balance().toFixed(2)+'" step=".01" placeholder="0.00" required></div></label></form><p>Claim approved rewards to build your available balance. Manual review usually takes up to 24 hours.</p></section><section class="wallet-history"><h2>Wallet history</h2>'+(rows||debits?'<div class="wallet-earning-list">'+debits+rows+'</div>':'<p class="rg-wallet-empty-copy">No wallet transactions yet.</p>')+'</section>'+walletWithdrawalHistory()+walletBottom(true)+'</div>';
};
}
