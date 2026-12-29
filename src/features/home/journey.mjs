import { money } from "../../core/format.mjs";

export function homeJourneyModel(d,{installed=false,skip=false,bonusReady=false,day=0}={}){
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
