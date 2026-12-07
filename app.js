import {watchAuth,google,emailIn,emailUp,resetPw,resendVerify,refreshUser,logOut,getRole,makeDB} from "./fb.js";
{
const CATS=[["food","Food","#ff2e7e"],["transport","Transport","#2f6bff"],["airtime","Airtime & data","#8a4dff"],["school","School","#0a8f86"],["care","Personal care","#e08a00"],["fun","Fun & outings","#d6336c"],["bills","Rent & bills","#4b6874"],["fees","Mobile money fees","#b5179e"],["other","Other","#7a8f99"]];
const WAL=[["cash","Cash"],["momo","Mobile money"],["bank","Bank"]];
const START="2026-12",D0=START+"-01";
const MN=["January","February","March","April","May","June","July","August","September","October","November","December"];
const WD=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],WDL=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const S={cmts:[],roles:[],me:null,exp:[],inc:[],trf:[],months:{},settings:{},goals:[],sav:[],rec:[],skips:{},owner:false,db:null,month:null,period:"month",tab:"ov",editing:null,iEditing:null,loaded:false,cm:null};
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,"0");
const ds=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const pd=s=>{const a=s.split("-").map(Number);return new Date(a[0],a[1]-1,a[2]||1)};
const today=()=>ds(new Date());
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
const ugx=n=>(n<0?"−":"")+"UGX "+Math.abs(Math.round(n||0)).toLocaleString("en-US");
const fmt=n=>Math.round(n).toLocaleString("en-US");
const short=n=>n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,"")+"M":n>=1e3?Math.round(n/1e3)+"k":String(Math.round(n));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>{const n=Number(String(v||"").replace(/[^\d.]/g,""));return isFinite(n)?Math.round(n):0};
const cat=k=>CATS.find(c=>c[0]===k)||CATS[CATS.length-1];
const wal=k=>(WAL.find(w=>w[0]===k)||WAL[0])[1];
const curMonth=()=>{const m=today().slice(0,7);return m<START?START:m};
const daysIn=m=>{const d=pd(m+"-01");return new Date(d.getFullYear(),d.getMonth()+1,0).getDate()};
const mLabel=m=>{const d=pd(m+"-01");return MN[d.getMonth()]+" "+d.getFullYear()};
const mName=m=>MN[pd(m+"-01").getMonth()];
const prevM=m=>{const d=pd(m+"-01");d.setMonth(d.getMonth()-1);return ds(d).slice(0,7)};
const nextM=m=>{const d=pd(m+"-01");d.setMonth(d.getMonth()+1);return ds(d).slice(0,7)};
const dayLabel=s=>{const d=pd(s);return WD[(d.getDay()+6)%7]+" "+d.getDate()+" "+MN[d.getMonth()].slice(0,3)};
const sum=a=>a.reduce((t,x)=>t+(+x.amount||0),0);
const inM=(a,m)=>a.filter(x=>(x.date||"").startsWith(m));
const opts=a=>a.map(x=>`<option value="${x[0]}">${esc(x[1])}</option>`).join("");
S.month=curMonth();
try{const t=localStorage.getItem("mes-tab");if(t)S.tab=t}catch(_){}

/* static form bits */
["cat","rCat"].forEach(id=>$(id).innerHTML=opts(CATS));
["wal","iWal","tFrom","rWal"].forEach(id=>$(id).innerHTML=opts(WAL));
$("tTo").innerHTML=opts(WAL);$("tFrom").value="momo";$("tTo").value="cash";$("wal").value="cash";$("iWal").value="momo";
$("fCat").innerHTML=`<option value="">All categories</option>`+opts(CATS);
$("fWal").innerHTML=`<option value="">All wallets</option>`+opts(WAL);
$("rWd").innerHTML=WDL.map((w,i)=>`<option value="${i}">${w}</option>`).join("");
$("rDays").innerHTML=WD.map((w,i)=>`<label><input type="checkbox" value="${i}"${i<5?" checked":""}>${w}</label>`).join("");
$("budIn").innerHTML=`<div class="two sub" style="margin-bottom:4px"><span>Per month</span><span>Per week</span></div>`+CATS.map(c=>`<div style="margin-bottom:8px"><label for="b_${c[0]}">${c[1]}</label><div class="two"><input id="b_${c[0]}" inputmode="numeric" placeholder="none" aria-label="${c[1]} per month"><input id="w_${c[0]}" inputmode="numeric" placeholder="none" aria-label="${c[1]} per week"></div></div>`).join("");
$("opIn").innerHTML=WAL.map(w=>`<div><label for="op_${w[0]}">${w[1]}</label><input id="op_${w[0]}" inputmode="numeric" placeholder="0"></div>`).join("");
$("quick").innerHTML=[1000,2000,5000,10000,20000,50000].map(v=>`<button type="button" class="sm" data-q="${v}">${short(v)}</button>`).join("");
["dt","iDt","tDt","rStart"].forEach(id=>{$(id).value=today();$(id).max=today()});$("rStart").removeAttribute("max");

/* ---------- derived data ---------- */
function stats(m){const inc=sum(inM(S.inc,m)),out=sum(inM(S.exp,m)),sav=sum(inM(S.sav,m));return{inc,out,sav,left:inc-out-sav}}
function emergency(){const rows=[];for(let m=START;m<curMonth();m=nextM(m)){rows.push({m,left:stats(m).left})}return{rows,total:rows.reduce((t,r)=>t+r.left,0)}}
function budgetsFor(m){const keys=Object.keys(S.months).filter(k=>k<=m).sort();const k=keys.pop();const d=k?S.months[k]:{};return{b:d.budgets||{},w:d.weekly||{},from:k}}
function weekOf(d){const x=pd(d);x.setDate(x.getDate()-(x.getDay()+6)%7);return Array.from({length:7},(_,i)=>{const y=new Date(x);y.setDate(x.getDate()+i);return ds(y)})}
function anchorDay(){const t=today();return t.startsWith(S.month)?t:S.month+"-"+pad(daysIn(S.month))}
function balances(){const op=S.settings.opening||{};const b={};WAL.forEach(([w])=>{b[w]=(+op[w]||0)+sum(S.inc.filter(x=>x.wallet===w))-sum(S.exp.filter(x=>(x.wallet||"cash")===w))-sum(S.trf.filter(x=>x.fromW===w))+sum(S.trf.filter(x=>x.toW===w))});return b}
function isDue(r,d){const x=pd(d),wd=(x.getDay()+6)%7;if(r.freq==="daily")return true;if(r.freq==="weekdays")return(r.wds||[]).includes(wd);if(r.freq==="weekly")return wd===+r.wd;if(r.freq==="monthly")return x.getDate()===Math.min(+r.day||1,daysIn(d.slice(0,7)));return false}
function dueList(){const t=today(),out=[],floor=addDays(t,-31);S.rec.filter(r=>r.active!==false).forEach(r=>{let d=[r.start||D0,D0,floor].sort().pop();for(;d<=t;d=addDays(d,1)){if(isDue(r,d)&&!S.exp.some(e=>e.rec===r.id&&e.recDate===d)&&!S.skips[r.id+"_"+d])out.push({r,d})}});return out.sort((a,b)=>a.d<b.d?-1:1).slice(0,40)}
function sched(r){if(r.freq==="daily")return"Every day";if(r.freq==="weekdays")return(r.wds||[]).map(i=>WD[i]).join(", ")||"No days chosen";if(r.freq==="weekly")return"Every "+WDL[+r.wd||0];return"Monthly on day "+(r.day||1)}
function missingDays(m){const t=today(),end=t.startsWith(m)?+t.slice(8):(m<t.slice(0,7)?daysIn(m):0),have=new Set(inM(S.exp,m).map(e=>e.date)),out=[];for(let i=1;i<=end;i++){const d=m+"-"+pad(i);if(!have.has(d))out.push(d)}return out}

/* ---------- rendering ---------- */
function render(){
  const m=S.month,t=today(),st=stats(m),dim=daysIn(m),isCur=t.startsWith(m);
  const elapsed=isCur?+t.slice(8):dim,remain=isCur?dim-elapsed+1:0,me=inM(S.exp,m);
  document.body.classList.toggle("ro",!S.owner);
  if(!S.owner&&S.tab==="set")S.tab="ov";
  document.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===S.tab));
  document.querySelectorAll("[data-view]").forEach(v=>v.hidden=v.dataset.view!==S.tab);
  $("mLabel").textContent=mLabel(m);$("prevM").disabled=m<=START;$("nextM").disabled=m>=curMonth();
  const mn=mName(m);
  $("headline").textContent=!S.loaded?"Loading…":st.inc?(st.left>=0?`${ugx(st.left)} left of ${mn}'s money`:`${ugx(-st.left)} over ${mn}'s money`):`${ugx(st.out)} spent in ${mn}. No money in recorded yet.`;
  const em=emergency();
  const k=[["Money in",ugx(st.inc)],["Spent",ugx(st.out)],["Saved to goals",ugx(st.sav)],["Daily average",ugx(elapsed?st.out/elapsed:0)]];
  if(isCur&&st.inc)k.push(["Safe to spend per day",ugx(Math.max(0,st.left)/Math.max(1,remain))]);
  k.push(["Emergency fund",ugx(em.total)]);
  $("kpis").innerHTML=k.map(x=>`<div class="kpi"><small>${x[0]}</small><div class="num">${esc(x[1])}</div></div>`).join("");
  rChart(m,me,st,dim,t);rDue();rMissing(m);rWallets();rMoney(m);rList(m);rPlan(m);rSummary(m);rSettings(m);rComments(m);rPeople();
}
function rChart(m,me,st,dim,t){
  document.querySelectorAll("[data-p]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.p===S.period));
  const ad=anchorDay(),share=st.inc?st.inc/dim:0,byDay=d=>sum(S.exp.filter(e=>e.date===d));let cols=[],total=0,lbl="";
  if(S.period==="day"){const items=me.filter(e=>e.date===ad);total=sum(items);lbl=`spent on ${dayLabel(ad)}${ad===t?" (today)":""}`;
    const byC=CATS.map(c=>({c,v:sum(items.filter(e=>cat(e.cat)[0]===c[0]))})).filter(x=>x.v>0),mx=Math.max(1,...byC.map(x=>x.v));
    $("chart").innerHTML=(byC.length?byC.map(x=>`<div class="row"><div><span class="dot" style="background:${x.c[2]}"></span>${x.c[1]}</div><div class="v">${ugx(x.v)}</div><div class="meter"><i style="width:${x.v/mx*100}%;background:${x.c[2]}"></i></div></div>`).join(""):`<p class="empty">Nothing spent on this day.</p>`)+(share?`<p class="note">Your daily share of ${mName(m)}'s money is ${ugx(share)}.</p>`:"");
  }else{
    if(S.period==="month"){for(let i=1;i<=dim;i++){const d=m+"-"+pad(i);cols.push({d,v:byDay(d),tk:(i===1||i%5===0)?String(i):"",t5:i%10===5,fut:d>t})}total=st.out;lbl=`spent in ${mLabel(m)}`}
    else{const wk=weekOf(ad);cols=wk.map((d,i)=>({d,v:d<D0?0:byDay(d),tk:WD[i]+" "+(+d.slice(8)),fut:d>t}));total=cols.reduce((a,c)=>a+c.v,0);lbl=`spent this week, ${dayLabel(wk[0])} – ${dayLabel(wk[6])}`}
    const mx=Math.max(1,share,...cols.map(c=>c.v)),mi=cols.reduce((b,c,i)=>c.v>cols[b].v?i:b,0);
    $("chart").innerHTML=`<div class="bars">${cols.map((c,i)=>`<div class="bar${c.fut?" fut":""}${c.d===t?" now":""}${i===mi&&c.v?" mx":""}" title="${c.d}: ${ugx(c.v)}"><i style="height:${c.v/mx*100}%"></i>${c.v&&(S.period==="week"||i===mi)?`<b>${short(c.v)}</b>`:""}</div>`).join("")}${share?`<div class="ref" style="bottom:${share/mx*100}%"><em>daily share ${short(share)}</em></div>`:""}</div><div class="ticks">${cols.map(c=>`<span${c.t5?' class="t5"':""}>${c.tk}</span>`).join("")}</div>`;
  }
  $("pTotal").textContent=ugx(total);$("pLabel").textContent=lbl;
}
function rDue(){const L=dueList(),t=today();$("dueCard").hidden=!L.length;
  $("dueList").innerHTML=L.map(({r,d})=>{const k=esc(r.id+"_"+d);return`<div class="duei"><div><strong>${esc(r.name)}</strong> <span class="sub">· ${d===t?"today":dayLabel(d)} · ${cat(r.cat)[1]}</span></div>${S.owner?`<input id="du_${k}" inputmode="numeric" value="${fmt(+r.amount||0)}" aria-label="Amount paid for ${esc(r.name)}"><div class="act"><button class="sm pri" data-paid="${esc(r.id)}" data-d="${d}">Paid</button><button class="sm" data-skip="${esc(r.id)}" data-d="${d}">Skip</button></div>`:`<div class="v">${ugx(r.amount)}</div><div></div>`}</div>`}).join("")}
function rMissing(m){const md=missingDays(m).filter(d=>d!==today());$("missing").innerHTML=md.length?`<h3>Catch up</h3><p class="note" style="margin-top:0">${md.length} day${md.length>1?"s":""} in ${mName(m)} with nothing recorded. Tap one to jump to it.</p><div class="chips">${md.slice(0,14).map(d=>`<button type="button" class="sm" data-goto="${d}">${dayLabel(d)}</button>`).join("")}</div>`:""}
function rWallets(){const b=balances();$("wallets").innerHTML=WAL.map(([w,n])=>`<div><small class="sub">${n}</small><div class="num${b[w]<0?" over":""}">${ugx(b[w])}</div></div>`).join("")}
function rMoney(m){const L=inM(S.inc,m).sort((a,b)=>a.date<b.date?1:-1),tot=sum(L);$("incTitle").textContent=`Money received in ${mName(m)}`;
  const by={};L.forEach(x=>by[x.from||"Other"]=(by[x.from||"Other"]||0)+(+x.amount||0));
  $("incBy").innerHTML=`<div><small class="sub">Total</small><div class="num inc">${ugx(tot)}</div></div>`+Object.entries(by).map(([f,v])=>`<div><small class="sub">From ${esc(f)}</small><div class="num">${ugx(v)}</div></div>`).join("");
  $("incList").innerHTML=L.length?L.map(x=>`<div class="ex"><div><strong>${dayLabel(x.date)}</strong> · ${esc(x.from)} <span class="tag">${wal(x.wallet)}</span>${x.note?`<div class="sub">${esc(x.note)}</div>`:""}</div><div class="v inc">+${ugx(x.amount)}</div><div class="act own"><button data-iedit="${esc(x.id)}">Edit</button><button data-del="income" data-id="${esc(x.id)}" aria-label="Delete">✕</button></div></div>`).join(""):`<p class="empty">No money recorded as received in ${mLabel(m)} yet.</p>`;
  const T=inM(S.trf,m).sort((a,b)=>a.date<b.date?1:-1);
  $("trfList").innerHTML=T.length?T.map(x=>`<div class="ex"><div><strong>${dayLabel(x.date)}</strong> · ${wal(x.fromW)} → ${wal(x.toW)}${x.fee?` <span class="sub">(fee ${ugx(x.fee)} recorded as an expense)</span>`:""}</div><div class="v">${ugx(x.amount)}</div><div class="act own"><button data-del="transfers" data-id="${esc(x.id)}" aria-label="Delete">✕</button></div></div>`).join(""):`<p class="empty">No moves between wallets this month.</p>`}
function filtered(m){const q=$("q").value.trim().toLowerCase(),fc=$("fCat").value,fw=$("fWal").value;return inM(S.exp,m).filter(e=>(!fc||cat(e.cat)[0]===fc)&&(!fw||(e.wallet||"cash")===fw)&&(!q||((e.note||"")+" "+cat(e.cat)[1]+" "+wal(e.wallet)).toLowerCase().includes(q)))}
function rList(m){const F=filtered(m),act=$("q").value||$("fCat").value||$("fWal").value;$("listTitle").textContent=`Expenses in ${mName(m)}: ${ugx(sum(F))}`;
  const days=new Set(F.map(e=>e.date));if(!act)missingDays(m).forEach(d=>days.add(d));
  $("list").innerHTML=days.size?[...days].sort().reverse().map(d=>{const it=F.filter(e=>e.date===d).sort((a,b)=>(b.at||0)-(a.at||0));if(!it.length)return`<div class="miss"><span>${dayLabel(d)}: nothing recorded</span><button class="sm own" data-goto="${d}">Add</button></div>`;
    return`<div class="day"><span>${dayLabel(d)}</span><span>${ugx(sum(it))}</span></div>`+it.map(e=>{const c=cat(e.cat);return`<div class="ex"><div><span class="dot" style="background:${c[2]}"></span>${c[1]}${e.rec?`<span class="tag">recurring</span>`:""}<span class="tag">${wal(e.wallet)}</span>${(n=>n?`<span class="tag">${n} comment${n>1?"s":""}</span>`:"")(S.cmts.filter(x=>x.about==="expense:"+e.id).length)}${e.note?`<div class="sub">${esc(e.note)}</div>`:""}</div><div class="v">${ugx(e.amount)}</div><div class="act"><button data-cmt="${esc(e.id)}">Comment</button><button class="own" data-edit="${esc(e.id)}">Edit</button><button class="own" data-del="expenses" data-id="${esc(e.id)}" aria-label="Delete">✕</button></div></div>`}).join("")}).join(""):`<p class="empty">${act?"No expenses match.":"No expenses recorded for "+mLabel(m)+" yet."}</p>`}
function meterRow(c,v,b,label){const p=b?v/b:0,cl=p>1?"o":p>=.8?"w":"";return`<div class="row"><div><span class="dot" style="background:${c[2]}"></span>${c[1]} <span class="sub">${label}</span></div><div class="v"><span class="${p>1?"over":""}">${ugx(v)}</span> <span class="sub">of ${short(b)}</span></div><div class="meter"><i class="${cl}" style="width:${Math.min(100,p*100)}%"></i></div><div class="sub full">${p>1?`Over by ${ugx(v-b)}`:`${ugx(b-v)} left`}</div></div>`}
function rPlan(m){const me=inM(S.exp,m),{b,w}=budgetsFor(m),wk=weekOf(anchorDay()),we=S.exp.filter(e=>e.date>=wk[0]&&e.date<=wk[6]);let h="";
  const mb=CATS.filter(c=>+b[c[0]]),wb=CATS.filter(c=>+w[c[0]]);
  if(mb.length)h+=`<h3 style="margin-top:0">This month</h3>`+mb.map(c=>meterRow(c,sum(me.filter(e=>cat(e.cat)[0]===c[0])),+b[c[0]],"per month")).join("");
  if(wb.length)h+=`<h3>This week (${dayLabel(wk[0])} – ${dayLabel(wk[6])})</h3>`+wb.map(c=>meterRow(c,sum(we.filter(e=>cat(e.cat)[0]===c[0])),+w[c[0]],"per week")).join("");
  const nb=CATS.map(c=>({c,v:sum(me.filter(e=>cat(e.cat)[0]===c[0]))})).filter(x=>x.v&&!+b[x.c[0]]&&!+w[x.c[0]]);
  if(nb.length)h+=`<h3>No budget set</h3>`+nb.map(x=>`<div class="row"><div><span class="dot" style="background:${x.c[2]}"></span>${x.c[1]}</div><div class="v">${ugx(x.v)}</div></div>`).join("");
  $("buds").innerHTML=h||`<p class="empty">No budgets or spending yet.${S.owner?" Set budgets in Set up.":""}</p>`;
  $("goals").innerHTML=S.goals.length?S.goals.map(g=>{const sv=sum(S.sav.filter(s=>s.goal===g.id)),tg=+g.target||0,p=tg?Math.min(1,sv/tg):0;return`<div class="row"><div><strong>${esc(g.name)}</strong></div><div class="v">${ugx(sv)} <span class="sub">of ${short(tg)}</span></div><div class="meter"><i class="s" style="width:${p*100}%"></i></div><div class="sub full">${sv>=tg&&tg?"Goal reached!":`${ugx(Math.max(0,tg-sv))} to go`}</div><div class="own two full" style="margin-top:6px"><input id="sv_${esc(g.id)}" inputmode="numeric" placeholder="Amount to save" aria-label="Amount to save for ${esc(g.name)}"><div class="act"><button data-save="${esc(g.id)}">Save it</button><button data-del="goals" data-id="${esc(g.id)}">Remove</button></div></div></div>`}).join(""):`<p class="empty">No goals yet.${S.owner?" Add one below, like a new phone or school fees.":""}</p>`;
  const em=emergency(),cur=stats(curMonth());
  $("emer").innerHTML=`<div class="big3"><div><small class="sub">Emergency fund</small><div class="num ${em.total<0?"over":"inc"}">${ugx(em.total)}</div></div><div><small class="sub">${mName(curMonth())} would add</small><div class="num">${ugx(cur.left)}</div></div></div>`+(em.rows.length?em.rows.map(r=>`<div class="row"><div>${mLabel(r.m)} leftover</div><div class="v ${r.left<0?"over":"inc"}">${r.left<0?"":"+"}${ugx(r.left)}</div></div>`).join(""):`<p class="note">Each finished month's leftover (money in − spent − saved to goals) is added here. December's leftover is added on 1 January.</p>`)}
function summaryData(m){const st=stats(m),pm=prevM(m),hasP=pm>=START,ps=hasP?stats(pm):null,me=inM(S.exp,m),pe=hasP?inM(S.exp,pm):[],dim=daysIn(m),t=today(),ended=m<curMonth();
  const catT=CATS.map(c=>({c,v:sum(me.filter(e=>cat(e.cat)[0]===c[0])),p:sum(pe.filter(e=>cat(e.cat)[0]===c[0]))})).filter(x=>x.v).sort((a,b)=>b.v-a.v);
  const by={};inM(S.inc,m).forEach(x=>by[x.from||"Other"]=(by[x.from||"Other"]||0)+(+x.amount||0));
  const days={};me.forEach(e=>days[e.date]=(days[e.date]||0)+(+e.amount||0));
  const bigE=me.slice().sort((a,b)=>b.amount-a.amount)[0],bigD=Object.entries(days).sort((a,b)=>b[1]-a[1])[0];
  const upto=t.startsWith(m)?+t.slice(8):ended?dim:0,share=st.inc/dim;let under=0;for(let i=1;i<=upto;i++)if((days[m+"-"+pad(i)]||0)<=share)under++;
  const {b}=budgetsFor(m),bud=CATS.filter(c=>+b[c[0]]).map(c=>({c,v:sum(me.filter(e=>cat(e.cat)[0]===c[0])),b:+b[c[0]]}));
  const weeks=[];for(let i=1;i<=dim;){const d=m+"-"+pad(i),wk=weekOf(d).filter(x=>x.startsWith(m));weeks.push({a:wk[0],z:wk[wk.length-1],v:sum(me.filter(e=>e.date>=wk[0]&&e.date<=wk[wk.length-1]))});i=+wk[wk.length-1].slice(8)+1}
  return{st,ps,catT,by,bigE,bigD,upto,share,under,bud,weeks,ended,pm,hasP}}
function rSummary(m){const s=summaryData(m),st=s.st;$("sTitle").textContent=`${mLabel(m)} summary${s.ended?"":" (so far)"}`;
  const chg=(v,p)=>!s.hasP||!p?"":v>p?` <span class="over">▲ ${ugx(v-p)}</span>`:v<p?` <span class="inc">▼ ${ugx(p-v)}</span>`:"";
  let h=`<div class="big3"><div><small class="sub">Money in</small><div class="num inc">${ugx(st.inc)}</div></div><div><small class="sub">Spent</small><div class="num">${ugx(st.out)}</div></div><div><small class="sub">Saved to goals</small><div class="num">${ugx(st.sav)}</div></div><div><small class="sub">${s.ended?"Leftover → emergency fund":"Left so far"}</small><div class="num ${st.left<0?"over":""}">${ugx(st.left)}</div></div></div>`;
  if(Object.keys(s.by).length)h+=`<p class="note">Received from ${Object.entries(s.by).map(([f,v])=>esc(f)+" "+ugx(v)).join(", ")}.${s.ps?` Spending ${st.out>s.ps.out?"up":"down"} ${ugx(Math.abs(st.out-s.ps.out))} from ${mName(s.pm)}.`:""}</p>`;
  h+=`<div class="grid g2" style="margin-top:8px"><div><h3>Top categories</h3>${s.catT.length?s.catT.slice(0,3).map(x=>`<div class="row"><div><span class="dot" style="background:${x.c[2]}"></span>${x.c[1]}</div><div class="v">${ugx(x.v)}${chg(x.v,x.p)}</div></div>`).join(""):`<p class="empty">No spending yet.</p>`}
  <h3>Highlights</h3><div class="row"><div>Biggest single expense</div><div class="v">${s.bigE?ugx(s.bigE.amount)+" <span class='sub'>"+cat(s.bigE.cat)[1]+"</span>":"–"}</div></div><div class="row"><div>Most expensive day</div><div class="v">${s.bigD?dayLabel(s.bigD[0])+" · "+ugx(s.bigD[1]):"–"}</div></div><div class="row"><div>Days under the daily share${st.inc?` (${short(s.share)})`:""}</div><div class="v">${st.inc?s.under+" of "+s.upto:"set money in first"}</div></div></div>
  <div><h3>Budgets</h3>${s.bud.length?s.bud.map(x=>`<div class="row"><div>${x.v>x.b?"✗":"✓"} ${x.c[1]}</div><div class="v ${x.v>x.b?"over":"inc"}">${ugx(x.v)} of ${short(x.b)}</div></div>`).join(""):`<p class="empty">No monthly budgets set.</p>`}
  <h3>Week by week</h3>${s.weeks.map(w=>`<div class="row"><div>${dayLabel(w.a)} – ${dayLabel(w.z)}</div><div class="v">${ugx(w.v)}</div></div>`).join("")}
  <h3>Savings goals</h3>${S.goals.length?S.goals.map(g=>{const all=sum(S.sav.filter(x=>x.goal===g.id)),mo=sum(inM(S.sav,m).filter(x=>x.goal===g.id));return`<div class="row"><div>${esc(g.name)}</div><div class="v">${ugx(all)} of ${short(+g.target||0)}${mo?` <span class="inc">+${short(mo)}</span>`:""}</div></div>`}).join(""):`<p class="empty">No goals yet.</p>`}</div></div>`;
  $("sBody").innerHTML=h}
function waText(m){const s=summaryData(m),st=s.st,L=[`*${mLabel(m)} money summary*${s.ended?"":" (so far)"}`,``,`Received: ${ugx(st.inc)}${Object.keys(s.by).length?" ("+Object.entries(s.by).map(([f,v])=>f+" "+short(v)).join(", ")+")":""}`,`Spent: ${ugx(st.out)}`,`Saved to goals: ${ugx(st.sav)}`,`${s.ended?"Leftover to emergency fund":"Left"}: ${ugx(st.left)}`,``,`Top spending:`];
  s.catT.slice(0,3).forEach(x=>L.push(`- ${x.c[1]}: ${ugx(x.v)}`));
  if(s.bud.length){L.push("","Budgets:");s.bud.forEach(x=>L.push(`- ${x.c[1]}: ${ugx(x.v)} of ${ugx(x.b)} ${x.v>x.b?"(over)":"(kept)"}`))}
  if(st.inc)L.push("",`Days under daily share: ${s.under} of ${s.upto}`);
  S.goals.forEach((g,i)=>{if(!i)L.push("","Goals:");L.push(`- ${g.name}: ${ugx(sum(S.sav.filter(x=>x.goal===g.id)))} of ${ugx(g.target)}`)});
  L.push("",`Emergency fund: ${ugx(emergency().total)}`);return L.join("\n")}
function rSettings(m){if(!S.owner)return;$("budSetTitle").textContent=`Budgets from ${mLabel(m)}`;
  $("recList").innerHTML=S.rec.length?S.rec.map(r=>`<div class="ex"><div><strong>${esc(r.name)}</strong>${r.active===false?`<span class="tag">paused</span>`:""}<div class="sub">${sched(r)} · ${cat(r.cat)[1]} · ${wal(r.wallet)}</div></div><div class="v">${ugx(r.amount)}</div><div class="act"><button data-pause="${esc(r.id)}">${r.active===false?"Resume":"Pause"}</button><button data-del="recurring" data-id="${esc(r.id)}" aria-label="Delete">✕</button></div></div>`).join(""):`<p class="empty">None yet. Add things you pay regularly, like data bundles, rent or transport.</p>`;
  if(!$("budForm").contains(document.activeElement)){const{b,w}=budgetsFor(m);CATS.forEach(([c])=>{$("b_"+c).value=+b[c]?fmt(+b[c]):"";$("w_"+c).value=+w[c]?fmt(+w[c]):""})}
  if(!$("opForm").contains(document.activeElement)){const op=S.settings.opening||{};WAL.forEach(([w])=>$("op_"+w).value=+op[w]?fmt(+op[w]):"")}}

/* ---------- actions ---------- */
let tt=null,undoFn=null;
function toast(msg,undo){$("tMsg").textContent=msg;undoFn=undo||null;$("tUndo").hidden=!undo;$("toast").style.display="flex";clearTimeout(tt);tt=setTimeout(()=>{$("toast").style.display="none";undoFn=null},undo?7000:3500)}
$("tUndo").addEventListener("click",async()=>{const f=undoFn;$("toast").style.display="none";undoFn=null;if(f)try{await f()}catch(e){toast("Couldn't undo: "+e.message)}});
const fail=e=>toast("Couldn't save: "+(e&&e.message||"try again"));
const clean=d=>{const o={...d};delete o.id;return o};
const KEY={expenses:"exp",income:"inc",transfers:"trf",goals:"goals",recurring:"rec"};
async function copy(text){try{await navigator.clipboard.writeText(text);toast("Copied");$("copyBox").hidden=true}catch(_){const b=$("copyBox");b.hidden=false;b.value=text;if(S.tab!=="sum"){S.tab="sum";render()}b.focus();b.select();toast("Select all and copy the text in the box")}}

$("prevM").addEventListener("click",()=>{S.month=prevM(S.month);render()});
$("nextM").addEventListener("click",()=>{S.month=nextM(S.month);render()});
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{S.tab=b.dataset.tab;try{localStorage.setItem("mes-tab",S.tab)}catch(_){}render()}));
document.querySelectorAll("[data-p]").forEach(b=>b.addEventListener("click",()=>{S.period=b.dataset.p;render()}));
["q","fCat","fWal"].forEach(id=>$(id).addEventListener("input",()=>rList(S.month)));
$("quick").addEventListener("click",e=>{const v=e.target.dataset.q;if(v){$("amt").value=fmt(num($("amt").value)+ +v);$("amt").focus()}});
document.querySelectorAll("input[inputmode=numeric]").forEach(i=>i.addEventListener("blur",()=>{const n=num(i.value);if(n)i.value=fmt(n)}));
const feeShow=()=>$("feeBox").hidden=$("wal").value!=="momo"||!!S.editing;$("wal").addEventListener("change",feeShow);
$("iFrom").addEventListener("change",()=>$("iOtherBox").hidden=$("iFrom").value!=="other");
const freqShow=()=>{const f=$("rFreq").value;$("rDaysBox").hidden=f!=="weekdays";$("rWdBox").hidden=f!=="weekly";$("rDayBox").hidden=f!=="monthly"};$("rFreq").addEventListener("change",freqShow);
$("copyTable").addEventListener("click",()=>{const F=filtered(S.month).sort((a,b)=>a.date<b.date?-1:1);copy(["Date\tCategory\tWallet\tNote\tAmount (UGX)",...F.map(e=>[e.date,cat(e.cat)[1],wal(e.wallet),(e.note||"").replace(/\s+/g," "),e.amount].join("\t"))].join("\n"))});
$("copyWa").addEventListener("click",()=>copy(waText(S.month)));

function resetForm(){const d=$("dt").value;S.editing=null;$("addForm").reset();$("dt").value=d||today();$("wal").value="cash";$("formTitle").textContent="Add expense";$("saveBtn").textContent="Add expense";$("cancelEdit").hidden=true;feeShow()}
$("cancelEdit").addEventListener("click",resetForm);
$("addForm").addEventListener("submit",async ev=>{ev.preventDefault();if(!S.db)return;
  const amount=num($("amt").value);if(!amount){toast("Enter an amount");return}
  const date=$("dt").value||today();if(date<D0){toast("Tracking starts 1 December 2026");return}
  const prev=S.editing?S.exp.find(e=>e.id===S.editing):null,fee=S.editing?0:num($("fee").value);
  const doc={...(prev?clean(prev):{}),amount,cat:$("cat").value,wallet:$("wal").value,note:$("nt").value.trim().slice(0,80),date,at:prev?.at||Date.now()};
  const btn=$("saveBtn");btn.disabled=true;
  try{await S.db.collection("expenses").doc(S.editing||undefined).set(doc);
    if(fee)await S.db.collection("expenses").add({amount:fee,cat:"fees",wallet:doc.wallet,note:"Fee: "+(doc.note||cat(doc.cat)[1]),date,at:Date.now()});
    toast(prev?"Expense updated":`Added ${ugx(amount)} · ${cat(doc.cat)[1]}${fee?" + fee":""} on ${dayLabel(date)}`);resetForm();if(!date.startsWith(S.month))S.month=date.slice(0,7);render();$("amt").focus()}catch(e){fail(e)}finally{btn.disabled=false}});
document.querySelectorAll("[data-step]").forEach(b=>b.addEventListener("click",()=>{let d=addDays($("dt").value||today(),+b.dataset.step);if(d<D0)d=D0;if(d>today())d=today();$("dt").value=d}));

function resetInc(){S.iEditing=null;$("incForm").reset();$("iDt").value=today();$("iWal").value="momo";$("iOtherBox").hidden=true;$("incFormTitle").textContent="Record money received";$("iSave").textContent="Add money in";$("iCancel").hidden=true}
$("iCancel").addEventListener("click",resetInc);
$("incForm").addEventListener("submit",async ev=>{ev.preventDefault();if(!S.db)return;
  const amount=num($("iAmt").value),from=$("iFrom").value==="other"?$("iOther").value.trim().slice(0,30):$("iFrom").value;
  if(!amount||!from){toast(amount?"Say who sent it":"Enter an amount");return}
  const date=$("iDt").value||today();if(date<D0){toast("Tracking starts 1 December 2026");return}
  const prev=S.iEditing?S.inc.find(x=>x.id===S.iEditing):null;
  try{await S.db.collection("income").doc(S.iEditing||undefined).set({amount,from,wallet:$("iWal").value,note:$("iNt").value.trim().slice(0,60),date,at:prev?.at||Date.now()});toast(`${prev?"Updated":"Recorded"} ${ugx(amount)} from ${from}`);resetInc();if(!date.startsWith(S.month))S.month=date.slice(0,7);render()}catch(e){fail(e)}});
$("trfForm").addEventListener("submit",async ev=>{ev.preventDefault();if(!S.db)return;
  const amount=num($("tAmt").value),fee=num($("tFee").value),fromW=$("tFrom").value,toW=$("tTo").value,date=$("tDt").value||today();
  if(!amount){toast("Enter an amount");return}if(fromW===toW){toast("Pick two different wallets");return}
  try{await S.db.collection("transfers").add({amount,fee,fromW,toW,date,at:Date.now()});if(fee)await S.db.collection("expenses").add({amount:fee,cat:"fees",wallet:fromW,note:`Fee: ${wal(fromW)} to ${wal(toW)}`,date,at:Date.now()});$("tAmt").value="";$("tFee").value="";toast(`Moved ${ugx(amount)} to ${wal(toW)}`)}catch(e){fail(e)}});
$("goalForm").addEventListener("submit",async ev=>{ev.preventDefault();if(!S.db)return;
  const name=$("gName").value.trim(),target=num($("gTarget").value);if(!name||!target){toast("Give the goal a name and a target");return}
  try{await S.db.collection("goals").add({name:name.slice(0,40),target,at:Date.now()});$("goalForm").reset()}catch(e){fail(e)}});
$("recForm").addEventListener("submit",async ev=>{ev.preventDefault();if(!S.db)return;
  const name=$("rName").value.trim(),amount=num($("rAmt").value),freq=$("rFreq").value;if(!name||!amount){toast("Give it a name and an amount");return}
  const wds=[...$("rDays").querySelectorAll("input:checked")].map(i=>+i.value);if(freq==="weekdays"&&!wds.length){toast("Choose at least one day");return}
  const doc={name:name.slice(0,40),amount,cat:$("rCat").value,wallet:$("rWal").value,freq,wds,wd:+$("rWd").value,day:Math.min(31,Math.max(1,+$("rDay").value||1)),start:[$("rStart").value||today(),D0].sort().pop(),active:true,at:Date.now()};
  try{await S.db.collection("recurring").add(doc);$("rName").value="";$("rAmt").value="";toast(`Added “${doc.name}” · ${sched(doc)}`)}catch(e){fail(e)}});
$("budForm").addEventListener("submit",async ev=>{ev.preventDefault();if(!S.db)return;const budgets={},weekly={};
  CATS.forEach(([c])=>{const b=num($("b_"+c).value),w=num($("w_"+c).value);if(b)budgets[c]=b;if(w)weekly[c]=w});
  try{await S.db.doc("months/"+S.month).set({budgets,weekly});document.activeElement.blur();toast(`Budgets saved from ${mLabel(S.month)}`)}catch(e){fail(e)}});
$("opForm").addEventListener("submit",async ev=>{ev.preventDefault();if(!S.db)return;const opening={};WAL.forEach(([w])=>opening[w]=num($("op_"+w).value));
  try{await S.db.doc("settings/main").set({...S.settings,opening});document.activeElement.blur();toast("Opening balances saved")}catch(e){fail(e)}});

document.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.cmt){S.tab="talk";render();$("cAbout").value="expense:"+d.cmt;$("cText").focus();return}
  if(d.goto){$("dt").value=d.goto;S.tab="ov";render();$("addCard").scrollIntoView({behavior:"smooth",block:"start"});$("amt").focus({preventScroll:true});return}
  if(!S.db)return;
  if(d.edit){const x=S.exp.find(v=>v.id===d.edit);if(!x)return;S.editing=x.id;$("amt").value=fmt(+x.amount);$("cat").value=cat(x.cat)[0];$("wal").value=x.wallet||"cash";$("dt").value=x.date;$("nt").value=x.note||"";feeShow();$("formTitle").textContent="Edit expense";$("saveBtn").textContent="Save changes";$("cancelEdit").hidden=false;S.tab="ov";render();$("addCard").scrollIntoView({behavior:"smooth",block:"start"});$("amt").focus({preventScroll:true})}
  if(d.iedit){const x=S.inc.find(v=>v.id===d.iedit);if(!x)return;S.iEditing=x.id;$("iAmt").value=fmt(+x.amount);const std=["Mom","Dad"].includes(x.from);$("iFrom").value=std?x.from:"other";$("iOther").value=std?"":x.from;$("iOtherBox").hidden=std;$("iWal").value=x.wallet||"momo";$("iDt").value=x.date;$("iNt").value=x.note||"";$("incFormTitle").textContent="Edit money received";$("iSave").textContent="Save changes";$("iCancel").hidden=false;$("iAmt").focus()}
  if(d.del){const col=d.del,x=(S[KEY[col]]||[]).find(v=>v.id===d.id);if(!x)return;const ref=S.db.collection(col).doc(x.id),body=clean(x);try{await ref.delete();toast("Deleted"+(x.amount?" "+ugx(x.amount):x.name?" “"+x.name+"”":""),()=>ref.set(body))}catch(er){fail(er)}}
  if(d.save){const amount=num($("sv_"+d.save).value);if(!amount){toast("Enter an amount to save");return}const t=today(),date=t.startsWith(S.month)?t:S.month+"-"+pad(daysIn(S.month));try{await S.db.collection("savings").add({goal:d.save,amount,date,at:Date.now()});toast(`Saved ${ugx(amount)} towards your goal`)}catch(er){fail(er)}}
  if(d.pause){const r=S.rec.find(v=>v.id===d.pause);if(!r)return;try{await S.db.collection("recurring").doc(r.id).update({active:r.active===false})}catch(er){fail(er)}}
  if(d.paid){const r=S.rec.find(v=>v.id===d.paid);if(!r)return;const amount=num(($("du_"+r.id+"_"+d.d)||{}).value)||+r.amount;b.disabled=true;try{await S.db.collection("expenses").add({amount,cat:r.cat,wallet:r.wallet||"cash",note:r.name,date:d.d,rec:r.id,recDate:d.d,at:Date.now()});toast(`Recorded ${r.name} · ${ugx(amount)}`)}catch(er){fail(er);b.disabled=false}}
  if(d.cdel){const c=S.cmts.find(v=>v.id===d.cdel);if(c){await S.db.collection("comments").doc(c.id).delete();toast("Comment deleted")}}
  if(d.pdel){await S.db.doc("roles/"+d.pdel).delete();toast("Access removed")}
  if(d.skip){const id=d.skip+"_"+d.d;b.disabled=true;try{const ref=S.db.collection("skips").doc(id);await ref.set({rid:d.skip,date:d.d});toast("Skipped",()=>ref.delete())}catch(er){fail(er);b.disabled=false}}
});

function status(msg){const s=$("status");s.hidden=!msg;s.textContent=msg||""}

/* ---------- comments & people ---------- */
const when=t=>{const d=new Date(t||0);return d.getDate()+" "+MN[d.getMonth()].slice(0,3)+", "+pad(d.getHours())+":"+pad(d.getMinutes())};
function aboutLabel(a){if(!a||a==="month")return"This month in general";if(a==="plan")return"Budgets & goals";if(a==="money")return"Money in";
  if(a.startsWith("expense:")){const e=S.exp.find(x=>x.id===a.slice(8));return e?`${dayLabel(e.date)} · ${cat(e.cat)[1]} · ${ugx(e.amount)}`:"An expense that was deleted"}return"General"}
function rComments(m){const L=S.cmts.filter(c=>c.month===m).sort((a,b)=>(a.at||0)-(b.at||0)),uid=S.me&&S.me.uid;
  document.querySelector('[data-tab=talk]').textContent=L.length?`Comments (${L.length})`:"Comments";
  $("cTitle").textContent=`Comments on ${mLabel(m)}`;
  $("cList").innerHTML=L.length?L.map(c=>`<div class="cm"><div class="cmh"><strong>${esc(c.name||"Someone")}</strong><span class="sub">${when(c.at)}</span></div><div class="sub">About: ${esc(aboutLabel(c.about))}</div><p>${esc(c.text)}</p>${c.uid===uid||S.owner?`<button class="sm" data-cdel="${esc(c.id)}">Delete</button>`:""}</div>`).join(""):`<p class="empty">No comments on ${mLabel(m)} yet.</p>`;
  const sel=$("cAbout"),cur=sel.value,me=inM(S.exp,m).sort((a,b)=>a.date<b.date?1:-1);
  sel.innerHTML=`<option value="month">This month in general</option><option value="money">Money in</option><option value="plan">Budgets &amp; goals</option>`+me.map(e=>`<option value="expense:${esc(e.id)}">${esc(aboutLabel("expense:"+e.id))}</option>`).join("");
  if([...sel.options].some(o=>o.value===cur))sel.value=cur}
function rPeople(){if(!S.owner)return;const L=S.roles.slice().sort((a,b)=>a.role===b.role?(a.id<b.id?-1:1):a.role==="owner"?-1:1);
  $("pList").innerHTML=L.length?L.map(r=>`<div class="ex"><div>${esc(r.id)}<div class="sub">${r.role==="owner"?"You: can add and change everything":"Can view and comment"}</div></div><div></div><div class="act">${r.role==="viewer"?`<button data-pdel="${esc(r.id)}">Remove</button>`:""}</div></div>`).join(""):`<p class="empty">Only you so far.</p>`}
$("cForm").addEventListener("submit",async ev=>{ev.preventDefault();if(!S.db)return;const text=$("cText").value.trim();if(!text){toast("Write something first");return}
  await S.db.collection("comments").add({text:text.slice(0,1000),uid:S.me.uid,name:S.me.name.slice(0,60),about:$("cAbout").value,month:S.month,at:Date.now()});$("cText").value="";toast("Comment posted")});
$("pForm").addEventListener("submit",async ev=>{ev.preventDefault();if(!S.db)return;const e=$("pEmail").value.trim().toLowerCase();
  if(!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(e)){toast("Enter a full email address");return}
  if(S.roles.some(r=>r.id===e)){toast("That email already has access");return}
  await S.db.doc("roles/"+e).set({role:"viewer",at:Date.now()});$("pEmail").value="";toast("Access given to "+e)});

/* ---------- sign-in ---------- */
const authErr=e=>({"auth/invalid-credential":"Wrong email or password.","auth/wrong-password":"Wrong email or password.","auth/user-not-found":"No account with that email. Use Create account.","auth/email-already-in-use":"That email already has an account. Use Sign in.","auth/weak-password":"The password needs at least 6 characters.","auth/invalid-email":"That email address doesn't look right.","auth/unauthorized-domain":"This website address isn't allowed to sign in yet. Add it in Firebase: Authentication → Settings → Authorized domains.","auth/network-request-failed":"No internet connection.","auth/too-many-requests":"Too many tries. Wait a few minutes and try again.","auth/popup-closed-by-user":"","auth/cancelled-popup-request":""}[e&&e.code]??((e&&e.message)||"Something went wrong."));
function gate(mode,msg){$("gate").hidden=false;$("app").hidden=true;["gSign","gVerify","gNo"].forEach(id=>$(id).hidden=id!==mode);$("gMsg").textContent=msg||"";$("gErr").textContent=""}
const gTry=p=>p.catch(e=>{$("gErr").textContent=authErr(e)});
$("gGoogle").addEventListener("click",()=>gTry(google()));
$("gEmail").addEventListener("submit",ev=>{ev.preventDefault();gTry(emailIn($("gE").value.trim(),$("gP").value))});
$("gNew").addEventListener("click",()=>{if(!$("gEmail").reportValidity())return;gTry(emailUp($("gE").value.trim(),$("gP").value))});
$("gForgot").addEventListener("click",()=>{const e=$("gE").value.trim();if(!e){$("gErr").textContent="Type your email first.";return}gTry(resetPw(e).then(()=>{$("gErr").textContent="Password reset link sent to "+e+"."}))});
$("gResend").addEventListener("click",()=>gTry(resendVerify().then(()=>{$("gErr").textContent="Sent. Check your inbox and spam folder."})));
$("gDone").addEventListener("click",()=>gTry(refreshUser().then(u=>{if(u.emailVerified)onUser(u);else $("gErr").textContent="Not confirmed yet. Open the link in the email first."})));
document.querySelectorAll(".gOut").forEach(b=>b.addEventListener("click",()=>logOut()));
$("outBtn").addEventListener("click",()=>logOut().then(()=>location.reload()));

let started=false;
async function onUser(u){
  if(!u){if(started){location.reload();return}gate("gSign","Sign in to continue.");return}
  if(!u.emailVerified){$("gVEmail").textContent=u.email;gate("gVerify","Confirm your email address.");return}
  const key="mes-role-"+u.uid;let role=null;
  try{role=await getRole(u.email);try{role?localStorage.setItem(key,role):localStorage.removeItem(key)}catch(_){}}
  catch(e){try{role=localStorage.getItem(key)}catch(_){}if(!role){$("gNoEmail").textContent=u.email;gate("gNo","Couldn't check your access. Check your internet connection and reload.");return}}
  if(!role){$("gNoEmail").textContent=u.email;gate("gNo","This account doesn't have access yet.");return}
  if(!started)start(u,role);
}
function start(u,role){
  started=true;S.me={uid:u.uid,name:u.displayName||u.email.split("@")[0]};S.owner=role==="owner";
  S.db=makeDB(e=>toast("Couldn't save: "+(e&&e.code==="permission-denied"?"you don't have permission to change this.":(e&&e.message)||"try again")));
  $("gate").hidden=true;$("app").hidden=false;
  $("who").textContent=`${S.me.name} · UGX · ${S.owner?"you can edit":"view only, comments welcome"}`;
  const db=S.db,list=snap=>snap.docs.map(d=>({id:d.id,...d.data()}));
  const timer=setTimeout(()=>status("You seem to be offline. You can keep using the app: changes are saved on this device and sync when you're back online."),10000);
  const subs=["expenses","income","transfers","months","settings","goals","savings","recurring","skips","comments"].concat(S.owner?["roles"]:[]);
  const got=new Set();const done=(k,snap)=>{if(!snap.metadata.fromCache){got.add(k);if(got.size>=subs.length){clearTimeout(timer);status("")}}S.loaded=true;render()};
  const err=e=>{clearTimeout(timer);status(e&&e.code==="permission-denied"?"You don't have access to this data. Sign out and sign in with the right account.":"The data connection stopped. Reload the page to try again.")};
  const sub=(col,fn,q)=>(q||db.collection(col)).onSnapshot(s=>{fn(s);done(col,s)},err);
  sub("expenses",s=>S.exp=list(s),db.collection("expenses").orderBy("date","desc").limit(2000));
  sub("income",s=>S.inc=list(s),db.collection("income").limit(1000));
  sub("transfers",s=>S.trf=list(s),db.collection("transfers").limit(1000));
  sub("months",s=>{S.months={};s.docs.forEach(d=>S.months[d.id]=d.data())});
  sub("settings",s=>{const m=s.docs.find(d=>d.id==="main");S.settings=m?{...m.data()}:{}});
  sub("goals",s=>S.goals=list(s),db.collection("goals").orderBy("at"));
  sub("savings",s=>S.sav=list(s),db.collection("savings").limit(1000));
  sub("recurring",s=>S.rec=list(s),db.collection("recurring").orderBy("at"));
  sub("skips",s=>{S.skips={};s.docs.forEach(d=>S.skips[d.id]=1)},db.collection("skips").limit(2000));
  sub("comments",s=>S.cmts=list(s),db.collection("comments").orderBy("at","desc").limit(500));
  if(S.owner)sub("roles",s=>S.roles=list(s));
  render();
}
freqShow();feeShow();render();
watchAuth(onUser);
}
