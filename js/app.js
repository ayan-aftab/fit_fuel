const $=s=>document.querySelector(s)
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pad=n=>String(n).padStart(2,'0'),dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),TD=()=>dstr(new Date())
const mins=t=>+t.slice(0,2)*60+ +t.slice(3,5)
const f12=t=>{const h=+t.slice(0,2),ap=LANG==='ur'?(h<12?'صبح':'شام'):(h<12?'AM':'PM');return (h%12||12)+':'+t.slice(3,5)+' '+ap}
const S=()=>Store.get(),FIT=()=>S().profile.fit
let view='home',deferred=null,alarm=null,fired={},ringT=null,ctx=null,swReg=null,run=null,runT=null
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)
const dayIdx=()=>(new Date().getDay()+6)%7
const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)}
function openModal(h,lock){$('#sheet').innerHTML=h;$('#modal').classList.add('on');$('#modal').onclick=lock?null:e=>{if(e.target.id==='modal')closeModal()}}
const closeModal=()=>$('#modal').classList.remove('on')

/* ---------- data ---------- */
const FOODS={roti:['🫓','Roti','روٹی',100,3,18,1],rice:['🍚','Rice (bowl)','چاول',200,4,44,.5],daal:['🥣','Daal (bowl)','دال',150,9,22,3],chicken:['🍗','Chicken curry','چکن سالن',220,22,6,12],egg:['🥚','Egg','انڈا',78,6,.6,5],paratha:['🥞','Paratha','پراٹھا',260,5,32,12],biryani:['🍛','Biryani (plate)','بریانی',450,18,60,15],sabzi:['🥬','Sabzi (bowl)','سبزی',120,3,12,7],yogurt:['🥛','Yogurt (bowl)','دہی',60,3,5,3],milk:['🥛','Milk (glass)','دودھ',120,6,9,6],chai:['☕','Chai (cup)','چائے',60,2,8,2],banana:['🍌','Banana','کیلا',105,1.3,27,.4],apple:['🍎','Apple','سیب',95,.5,25,.3],almonds:['🌰','Almonds (10)','بادام',70,2.5,2.5,6],chaat:['🥗','Chana chaat','چنا چاٹ',180,8,28,4],salad:['🥒','Salad (bowl)','سلاد',30,1,6,.3],oats:['🥣','Oats (bowl)','اوٹس',150,5,27,3],fish:['🐟','Fish fillet','مچھلی',180,26,0,8],samosa:['🥟','Samosa','سموسہ',260,4,28,15]}
const fname=id=>FOODS[id][LANG==='ur'?2:1]
const PLAN_MEALS=[['breakfast',[['egg',2],['roti',1],['chai',1]]],['snack',[['banana',1],['almonds',1]]],['lunch',[['chicken',1],['roti',2],['salad',1],['yogurt',1]]],['snack',[['chaat',1]]],['dinner',[['sabzi',1],['roti',2],['daal',1]]]]
const baseK=PLAN_MEALS.reduce((a,m)=>a+m[1].reduce((b,[f,q])=>b+FOODS[f][3]*q,0),0)
// [exercise id, sets, base amount, unit r=reps s=seconds m=minutes]
const WEEK=[['upper',[['pushups',3,10,'r'],['press',3,12,'r'],['curls',3,12,'r'],['plank',3,30,'s']]],['lower',[['squats',3,15,'r'],['lunges',3,12,'r'],['bridge',3,15,'r'],['plank',2,30,'s']]],['cardio',[['jog',1,10,'m'],['jacks',3,30,'r'],['climbers',3,20,'r']]],['core',[['crunches',3,20,'r'],['plank',3,40,'s'],['climbers',3,20,'r'],['bridge',3,15,'r']]],['full',[['pushups',3,10,'r'],['squats',3,15,'r'],['jacks',3,30,'r'],['plank',3,30,'s']]],['active',[['jog',1,20,'m'],['lunges',2,12,'r']]],['rest',[]]]
const LV={beginner:.8,intermediate:1,advanced:1.25}
const amt=(e)=>Math.max(e[3]==='m'?5:5,Math.round(e[2]*(LV[FIT().level]||1)/(e[3]==='r'?1:5))*(e[3]==='r'?1:5))
const exName=id=>LANG==='ur'?EX[id].u:EX[id].n
const exText=e=>e[3]==='m'?t('mins',{n:amt(e)}):t('sets',{s:e[1],r:e[3]==='s'?t('secs',{n:amt(e)}):amt(e)})
const exMinutes=e=>e[3]==='m'?amt(e):Math.ceil(e[1]*(e[3]==='s'?amt(e)/60+.7:1.2))

function calc(){
  const p=FIT(),bmr=10*p.w+6.25*p.h-5*p.age+(p.sex==='m'?5:-161),tdee=bmr*p.act,diff=p.w-p.gw,wk=p.wk
  const perWk=Math.abs(diff)/wk,pct=perWk/p.w*100,floor=p.sex==='m'?1500:1200
  let target=tdee-diff*7700/(wk*7),clamped=false;if(target<floor){target=floor;clamped=true}
  const prot=Math.round(1.6*p.w*(diff>0?.9:1)),fat=Math.round(target*.25/9),carb=Math.max(0,Math.round((target-prot*4-fat*9)/4)),bmi=p.w/Math.pow(p.h/100,2)
  return{bmr,tdee,diff,perWk,pct,clamped,target:Math.round(target),prot,fat,carb,bmi,safeKg:Math.round(p.w*.0075*wk*10)/10,extWk:Math.ceil(Math.abs(diff)/(p.w*.0075))}
}
const sumFoods=d=>S().foods.filter(f=>f.date===d).reduce((a,f)=>({k:a.k+f.kcal,p:a.p+(+f.protein||0),c:a.c+(+f.carb||0),f:a.f+(+f.fat||0)}),{k:0,p:0,c:0,f:0})
const waterOf=d=>(S().water.find(w=>w.date===d)||{glasses:0}).glasses
const streak=()=>{let n=0;const d=new Date();for(let i=0;i<400;i++){const k=dstr(d),idx=(d.getDay()+6)%7;if(S().workouts.some(w=>w.date===k))n++;else if(!(idx===6||k===TD()))break;d.setDate(d.getDate()-1)}return n}
const lastW=()=>{const w=[...S().weights].sort((a,b)=>a.date<b.date?-1:1);return w.length?+w[w.length-1].weight:FIT().w}
function ring(){}

/* ---------- views ---------- */
function setView(v){view=v;render();scrollTo(0,0)}
function vHome(){
  const c=calc(),s=sumFoods(TD()),pct=Math.min(100,s.k/c.target*100),w=waterOf(TD()),pl=WEEK[dayIdx()],done=S().workouts.some(x=>x.date===TD()),nx=nextRem()
  const m=(n,v,g,k)=>`<div><b>${n} ${Math.round(v)}/${g}g</b><div class="mb"><i style="width:${Math.min(100,g?v/g*100:0)}%"></i></div></div>`
  return `<div class="card hero"><small>${t('hello',{n:esc(S().profile.name)})}</small><div class="big">${Math.round(s.k)} <span>/ ${c.target} ${t('kcal')}</span></div><div class="pbar"><i style="width:${pct}%"></i></div>
  <div class="macros">${m(t('protein'),s.p,c.prot)}${m(t('carb'),s.c,c.carb)}${m(t('fat'),s.f,c.fat)}</div></div>
  <div class="tiles"><div class="tile"><small>💧 ${t('water')}</small><div class="v">${w}<span style="font-size:14px;color:var(--mut)"> / 8</span></div><div class="chips" style="margin-top:8px"><button class="btn sm gh" onclick="water(-1)">−</button><button class="btn sm" onclick="water(1)">+1</button></div></div>
  <div class="tile"><small>⚖️ ${t('weight')}</small><div class="v">${lastW()}<span style="font-size:14px;color:var(--mut)"> kg</span></div><button class="btn sm gh" style="margin-top:8px" onclick="setView('progress')" aria-label="${t('logWeight')}">✎</button></div>
  <div class="tile"><small>🔥 ${t('streak')}</small><div class="v">${t('days',{n:streak()})}</div></div>
  <div class="tile"><small>⏰ ${t('nextRem')}</small><div class="v" style="font-size:18px" id="cd">${nx?f12(nx.time):'—'}</div><small id="cdl">${nx?remLabel(nx):t('noRem')}</small></div></div>
  <div class="card"><div class="row" style="border:0;padding:0"><div class="fthumb">${pl[1].length?figSvg(pl[1][0][0]):'<div style="font-size:34px;text-align:center">😴</div>'}</div><div class="t"><small>${t('todayPlan')}</small><b style="font-size:18px">${t(pl[0])}</b><small>${pl[1].length?t('exCount',{n:pl[1].length}):t('restDay')}</small></div>
  ${pl[1].length?`<button class="btn" onclick="${done?"setView('workout')":'startRun()'}">${done?'✓ '+t('doneEx'):t('startWorkout')}</button>`:''}</div></div>
  <div class="note"><b>${t('safetyTitle')}:</b> ${t('safetyText')}</div>`
}
function water(d){Store.setWater(TD(),waterOf(TD())+d)}
function mealNow(){const h=new Date().getHours();return h<11?'breakfast':h<16?'lunch':h<21?'dinner':'snack'}
function addFood(id){const f=FOODS[id];Store.addFood({date:TD(),meal:mealNow(),name:id,kcal:f[3],protein:f[4],carb:f[5],fat:f[6]});toast('+ '+fname(id))}
function vDiet(){
  const c=calc(),s=sumFoods(TD()),left=c.target-s.k,list=S().foods.filter(f=>f.date===TD()),fac=c.target/baseK
  const q=x=>Math.max(.5,Math.round(x*fac*2)/2)
  return `<div class="card"><div class="row" style="border:0;padding:0"><div class="t"><small>${t('eaten')}</small><b style="font-size:28px">${Math.round(s.k)}</b> <span style="color:var(--mut)">/ ${c.target} ${t('kcal')}</span></div><span class="chip ${left<0?'':'on'}">${left>=0?t('remaining',{n:Math.round(left)}):t('over',{n:Math.round(-left)})}</span></div></div>
  <div class="card"><h3>${t('addFood')}</h3><div class="foods">${Object.keys(FOODS).map(id=>`<button class="food" onclick="addFood('${id}')"><span>${FOODS[id][0]}</span>${esc(fname(id))}<small>${FOODS[id][3]} ${t('kcal')}</small></button>`).join('')}</div><div class="note">${t('approx')}</div></div>
  <div class="card"><h3>${t('loggedFood')}</h3>${list.length?list.map(f=>`<div class="row"><div style="font-size:26px">${FOODS[f.name]?FOODS[f.name][0]:'🍽️'}</div><div class="t"><b>${esc(FOODS[f.name]?fname(f.name):f.name)}</b><small>${t(f.meal)} · ${f.kcal} ${t('kcal')}</small></div><button class="btn sm gh" onclick="Store.removeFood('${f.id}')">✕</button></div>`).join(''):`<div class="empty">${t('nothingLogged')}</div>`}</div>
  <div class="card"><h3>${t('suggested')}</h3>${PLAN_MEALS.map(([m,items])=>`<div class="row"><div class="t"><b>${t(m)}</b><small>${items.map(([f,n])=>fname(f)+' ×'+q(n)).join(', ')}</small></div><b>${Math.round(items.reduce((a,[f,n])=>a+FOODS[f][3]*q(n),0))}</b></div>`).join('')}</div>`
}
let selDay=dayIdx()
function vWorkout(){
  const pl=WEEK[selDay],wk=weekKey()
  return `<div class="days">${WEEK.map((d,i)=>`<button class="chip ${i===selDay?'on':''} ${S().workouts.some(w=>w.date===dateOfDay(i))?'dn':''}" onclick="selDay=${i};render()">${t('d'+i)}</button>`).join('')}</div>
  <div class="card"><div class="row" style="border:0;padding:0"><div class="t"><b style="font-size:20px">${t(pl[0])}</b><small>${pl[1].length?t('exCount',{n:pl[1].length})+' · '+t('mins',{n:pl[1].reduce((a,e)=>a+exMinutes(e),0)}):t('restDay')}</small></div>${selDay===dayIdx()&&pl[1].length?`<button class="btn" onclick="startRun()">${t('startWorkout')}</button>`:''}</div></div>`+
  pl[1].map(e=>`<div class="card"><div class="row" style="border:0;padding:0"><div class="fthumb">${figSvg(e[0])}</div><div class="t"><b>${exName(e[0])}</b><small>${EX[e[0]].m}</small><small>${exText(e)}</small></div></div></div>`).join('')
}
function dateOfDay(i){const d=new Date();d.setDate(d.getDate()-dayIdx()+i);return dstr(d)}
const weekKey=()=>dateOfDay(0)
function vProgress(){
  const w=[...S().weights].sort((a,b)=>a.date<b.date?-1:1),p=FIT();let h=`<div class="card"><h3>${t('logWeight')}</h3><div class="two"><input id="lw" type="number" step="0.1" value="${lastW()}"><button class="btn" onclick="saveWeight()">${t('save')}</button></div><div class="err" id="e_lw"></div></div><div class="card">`
  if(w.length<2)h+=`<div class="empty">${t('chartNeed')}</div>`;else{
    const vals=w.map(x=>+x.weight).concat(p.gw),mn=Math.min(...vals)-1,mx=Math.max(...vals)+1,W=600,H=220,X=i=>30+i*(W-50)/(w.length-1),Y=v=>H-25-(v-mn)/(mx-mn)*(H-45),pts=w.map((x,i)=>X(i)+','+Y(+x.weight)).join(' ')
    h+=`<svg class="chart" viewBox="0 0 ${W} ${H}" dir="ltr"><line x1="30" x2="${W-10}" y1="${Y(p.gw)}" y2="${Y(p.gw)}" stroke="#536B43" stroke-dasharray="6 5" stroke-width="2"/><polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1;animation:dr 1.4s forwards"/>${w.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(+x.weight)}" r="5" fill="var(--acc)"/><text x="${X(i)}" y="${Y(+x.weight)-10}" text-anchor="middle" font-size="12" fill="currentColor">${x.weight}</text>`).join('')}</svg><style>@keyframes dr{to{stroke-dashoffset:0}}</style>`
    const ch=+w[0].weight-+w[w.length-1].weight;h+=`<p style="margin:10px 0 0"><b>${ch>0.05?t('lost',{n:ch.toFixed(1)}):ch<-0.05?t('gained',{n:(-ch).toFixed(1)}):t('noChange')}</b> · ${t('toGoal',{n:Math.abs(+w[w.length-1].weight-p.gw).toFixed(1)})}</p>`}
  const wd=WEEK.filter((_,i)=>S().workouts.some(x=>x.date===dateOfDay(i))).length
  return h+`</div><div class="card"><h3>${t('weekWorkouts')}</h3><div class="pbar" style="background:var(--line)"><i style="width:${Math.min(100,wd/5*100)}%"></i></div><small>${wd} / 5 · 🔥 ${t('days',{n:streak()})}</small></div>`
}
function saveWeight(){const v=parseFloat($('#lw').value);if(!(v>=20&&v<=400)){$('#e_lw').textContent=t('eNum');return}Store.setWeight(TD(),Math.round(v*10)/10);toast(t('synced'))}
function vPlan(){
  const p=FIT(),c=calc(),lose=c.diff>0,gain=c.diff<0;let vc='v-ok',msg
  const r=c.perWk.toFixed(2)
  if(!lose&&!gain)msg=t('vSame');else if(gain)msg=t('vGain',{k:Math.abs(c.diff),r,s:c.pct<=.5?t('vGainOk'):t('vGainFast')})
  else if(c.pct<=.75&&!c.clamped)msg=t('vOk',{k:c.diff,w:p.wk,r})
  else{vc=c.pct>1||c.clamped?'v-bad':'v-mid';msg=t(vc==='v-bad'?'vBad':'vMid',{k:c.diff,w:p.wk,r,s:c.safeKg,e:c.extWk})}
  const bp=Math.min(100,Math.max(0,(c.bmi-14)/24*100)),bl=c.bmi<18.5?'bmiUnder':c.bmi<25?'bmiOk':c.bmi<30?'bmiOver':'bmiObese'
  const nf=(id,l,v,ex='')=>`<div><label>${l}</label><input id="${id}" type="number" value="${v}" ${ex} onchange="setFit('${id.slice(2)}',this.value)"></div>`
  const RL={workout:'rWorkout',water:'rWater',meal:'rMeal',weigh:'rWeigh'},RE={workout:'🏋️',water:'💧',meal:'🍽️',weigh:'⚖️'}
  return `<div class="card"><h3>${t('about')}</h3><div class="two">${nf('p_age',t('age'),p.age,'min="10" max="90"')}<div><label>${t('sex')}</label><select onchange="setFit('sex',this.value)"><option value="m" ${p.sex==='m'?'selected':''}>${t('male')}</option><option value="f" ${p.sex==='f'?'selected':''}>${t('female')}</option></select></div>${nf('p_h',t('height'),p.h,'min="120" max="230"')}${nf('p_w',t('weightKg'),p.w,'min="30" max="250"')}
  <div><label>${t('activity')}</label><select onchange="setFit('act',this.value)">${[[1.2,'act1'],[1.375,'act2'],[1.55,'act3'],[1.725,'act4']].map(a=>`<option value="${a[0]}" ${p.act==a[0]?'selected':''}>${t(a[1])}</option>`).join('')}</select></div>
  <div><label>${t('level')}</label><select onchange="setFit('level',this.value)">${['beginner','intermediate','advanced'].map(l=>`<option value="${l}" ${p.level===l?'selected':''}>${t(l)}</option>`).join('')}</select></div></div></div>
  <div class="card"><h3>${t('goalTitle')}</h3><label>${t('goalWeight')}: <b>${p.gw} kg</b></label><input type="range" min="35" max="160" value="${p.gw}" onchange="setFit('gw',this.value)"><label>${t('weeks')}: <b>${p.wk}</b></label><input type="range" min="2" max="52" value="${p.wk}" onchange="setFit('wk',this.value)"><div class="verdict ${vc}">${msg}</div></div>
  <div class="card"><h3>${t('numbers')}</h3><div class="nums"><div><b>${c.target}</b><small>${t('target')}</small></div><div><b>${c.prot}g</b><small>${t('protein')}</small></div><div><b>${c.carb}g</b><small>${t('carb')}</small></div><div><b>${c.fat}g</b><small>${t('fat')}</small></div></div><div class="gauge"><i style="left:${bp}%"></i></div><small style="color:var(--mut)">${t('bmi')} ${c.bmi.toFixed(1)}: ${t(bl)}</small><div class="note">${t('planNote')}</div></div>
  <div class="card"><h3>⏰ ${t('reminders')}</h3>${S().reminders.map(r=>`<div class="row"><div style="font-size:24px">${RE[r.kind]||'⏰'}</div><div class="t"><b>${t(RL[r.kind]||'rMeal')}</b></div><input type="time" value="${r.time}" style="width:130px" onchange="editRem('${r.id}','time',this.value)"><input type="checkbox" ${r.on_?'checked':''} onchange="editRem('${r.id}','on_',this.checked)"></div>`).join('')}</div>`
}
function setFit(k,v){const n=k==='sex'||k==='level'?v:+v;if(k!=='sex'&&k!=='level'&&!(n>0)){toast(t('eNum'));render();return}Store.setFit({[k]:n,set:true});const y=scrollY;render();scrollTo(0,y)}
function editRem(id,k,v){const r=S().reminders.find(x=>x.id===id);if(r&&v!==''){Store.saveReminder({...r,[k]:v})}}

/* ---------- reminders / alarm ---------- */
const RMSG={workout:'aWorkout',water:'aWater',meal:'aMeal',weigh:'aWeigh'},REM_EMO={workout:'🏋️',water:'💧',meal:'🍽️',weigh:'⚖️'}
const remLabel=r=>t({workout:'rWorkout',water:'rWater',meal:'rMeal',weigh:'rWeigh'}[r.kind]||'rMeal')
function nextRem(){const now=new Date(),nm=now.getHours()*60+now.getMinutes();return S().reminders.filter(r=>r.on_&&mins(r.time)>nm).sort((a,b)=>mins(a.time)-mins(b.time))[0]}
function unlock(){try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch{}}
document.addEventListener('click',unlock);document.addEventListener('touchstart',unlock)
function beep(){if(!ctx)return;try{[0,.2,.4].forEach((x,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=600+i*150;o.connect(g);g.connect(ctx.destination);const s=ctx.currentTime+x;g.gain.setValueAtTime(.2,s);g.gain.exponentialRampToValueAtTime(.001,s+.18);o.start(s);o.stop(s+.2)})}catch{}}
const stopRing=()=>clearInterval(ringT)
function tick(){
  const e=$('#cd');if(e){const n=nextRem();if(n){const d=mins(n.time)-(new Date().getHours()*60+new Date().getMinutes());e.textContent=f12(n.time);$('#cdl').textContent=remLabel(n)+' · '+t('inT',{h:Math.floor(d/60),m:d%60})}}
  if(alarm||run||!S().profile.name)return
  const hm=pad(new Date().getHours())+':'+pad(new Date().getMinutes())
  const r=S().reminders.find(x=>x.on_&&x.time===hm&&!fired[TD()+x.id])
  if(!r)return
  fired[TD()+r.id]=1;alarm=r
  openModal(`<div class="center"><div class="bell">${REM_EMO[r.kind]||'⏰'}</div><h2>${remLabel(r)}</h2><p style="color:var(--mut)">${t(RMSG[r.kind])}</p></div><div class="acts">${r.kind==='workout'?`<button class="btn" onclick="closeAlarm();startRun()">${t('startWorkout')}</button>`:`<button class="btn" onclick="closeAlarm()">${t('alarmDone')}</button>`}<button class="btn gh" onclick="closeAlarm()">${t('alarmLater')}</button></div>`,true)
  beep();ringT=setInterval(beep,3000)
  if(window.Notification&&Notification.permission==='granted'&&document.hidden&&swReg)swReg.showNotification(remLabel(r),{body:t(RMSG[r.kind]),icon:'assets/icon-192.png',tag:r.id})
}
function closeAlarm(){alarm=null;stopRing();closeModal()}

/* ---------- workout runner ---------- */
function startRun(){
  const pl=WEEK[dayIdx()];if(!pl[1].length){toast(t('restDay'));return}
  run={steps:pl[1],i:0,phase:'ex',t0:Date.now(),done:0,rest:0};drawRun()
}
function drawRun(){
  clearInterval(runT)
  if(run.phase==='ex'){const e=run.steps[run.i]
    openModal(`<div class="center"><small style="color:var(--mut)">${run.i+1} / ${run.steps.length}</small><h2>${exName(e[0])}</h2><div class="fbig">${figSvg(e[0])}</div><b style="font-size:20px">${exText(e)}</b><p style="color:var(--mut);margin:4px 0 0">${EX[e[0]].m}</p></div><div class="acts"><button class="btn gh" onclick="runNext(false)">${t('skip')}</button><button class="btn" onclick="runNext(true)">${t('doneEx')} ✓</button></div>`,true)
  }else if(run.phase==='rest'){
    run.rest=20;const nx=run.steps[run.i]
    const draw=()=>openModal(`<div class="center"><h2>${t('rest')}</h2><div class="timer" id="rt">${run.rest}</div><p style="color:var(--mut)">${t('restSub')}: <b>${exName(nx[0])}</b></p></div><div class="acts"><button class="btn" onclick="run.phase='ex';drawRun()">${t('skip')}</button></div>`,true)
    draw();runT=setInterval(()=>{run.rest--;const e=$('#rt');if(e)e.textContent=run.rest;if(run.rest<=0){clearInterval(runT);run.phase='ex';drawRun()}},1000)
  }else{
    const m=Math.max(1,Math.round((Date.now()-run.t0)/60000));Store.logWorkout(TD(),dayIdx(),run.done,m)
    openModal(`<div class="center"><div style="font-size:64px">🏆</div><h2>${t('great')}</h2><p style="color:var(--mut)">${t('greatSub',{n:run.done,m})}</p></div><div class="acts"><button class="btn lg" onclick="run=null;closeModal()">${t('finish')}</button></div>`,true)
  }
}
function runNext(ok){if(ok)run.done++;run.i++;run.phase=run.i>=run.steps.length?'fin':'rest';drawRun()}

/* ---------- popups, settings ---------- */
function field(id,label,val,extra=''){return `<label>${label}</label><input id="${id}" value="${esc(val)}" ${extra}><div class="err" id="e_${id}"></div>`}
function nameModal(){
  openModal(`<div class="center"><img class="logo logo-l" src="assets/logo-light.png" alt=""><img class="logo logo-d" src="assets/logo-dark.png" alt=""><h2>${t('welcomeTitle')}</h2><p style="color:var(--mut);margin:0">${t('welcomeText')}</p></div>${field('w_name',t('yourName'),'','maxlength="40" autofocus')}<div class="acts"><button class="btn lg" onclick="saveName()">${t('cont')}</button></div>`,true)
  const i=$('#w_name');i&&i.addEventListener('keydown',e=>{if(e.key==='Enter')saveName()})
}
function saveName(){
  const n=$('#w_name').value.trim();if(!n){$('#e_w_name').textContent=t('eName');return}
  Store.setProfile({name:n.slice(0,40)});closeModal();view='plan';render();toast(t('setupGoal'));Store.connect().then(()=>render());setTimeout(maybeInstall,1500)
}
function maybeInstall(){if(standalone()||Date.now()-(S().installDismissed||0)<3*864e5||$('#modal').classList.contains('on'))return;installModal()}
function installModal(){
  openModal(`<div class="center"><img class="logo logo-l" src="assets/logo-light.png" alt=""><img class="logo logo-d" src="assets/logo-dark.png" alt=""><h2>${t('installTitle')}</h2><p style="color:var(--mut)">${t('installText')}</p></div>${deferred?'':`<div class="note">${isIOS()?t('iosHelp'):t('deskHelp')}</div>`}<div class="acts">${deferred?`<button class="btn lg" onclick="doInstall()">${t('install')}</button>`:''}<button class="btn gh" onclick="dismissInstall()">${deferred?t('later'):t('close')}</button></div>`)
}
function dismissInstall(){S().installDismissed=Date.now();Store.save();closeModal()}
async function doInstall(){if(!deferred)return;deferred.prompt();try{await deferred.userChoice}catch{}deferred=null;closeModal();render()}
function settingsModal(){
  const p=S().profile,st=Store.status(),perm=window.Notification?Notification.permission:'denied'
  const sync=!Store.configured()?t('local'):st==='syncing'?t('syncing'):st==='offline'?t('offline'):t('cloud')
  openModal(`<h2>${t('settings')}</h2>${field('s_name',t('yourName'),p.name,'maxlength="40"')}<label>${t('language')}</label><div class="chips"><button class="chip ${LANG==='en'?'on':''}" onclick="setLanguage('en')">English</button><button class="chip ${LANG==='ur'?'on':''}" onclick="setLanguage('ur')">اردو</button></div>
  <label>${t('theme')}</label><div class="chips">${['auto','light','dark'].map(x=>`<button class="chip ${p.theme===x?'on':''}" onclick="setTheme('${x}')">${t(x)}</button>`).join('')}</div>
  <label>${t('notifications')}</label>${perm==='granted'?`<span class="chip on">${t('notifOn')}</span>`:perm==='denied'?`<span class="chip">${t('notifBlocked')}</span>`:`<button class="btn" onclick="enableNotif()">${t('enableNotif')}</button>`}
  <label>${t('sync')}</label><div class="banner" style="margin:0"><span class="dot ${Store.configured()&&st==='cloud'?'':'off'}"></span>${sync}</div>${!standalone()?`<div class="acts"><button class="btn gh" onclick="installModal()">⬇ ${t('install')}</button></div>`:''}
  <label>${t('privacy')}</label><div class="note">${t('privacyText')}</div><div class="note">${t('safetyText')}</div><div class="acts"><button class="btn gh" onclick="exportData()">${t('exportData')}</button><button class="btn" onclick="saveSettings()">${t('save')}</button></div>`)
}
function saveSettings(){const n=$('#s_name').value.trim();if(!n){$('#e_s_name').textContent=t('eName');return}Store.setProfile({name:n.slice(0,40)});closeModal();render();toast(t('synced'))}
function setLanguage(l){Store.setProfile({lang:l});setLang(l);render();settingsModal()}
function setTheme(x){Store.setProfile({theme:x});applyTheme();settingsModal()}
function applyTheme(){const th=S().profile.theme;document.documentElement.dataset.theme=th==='auto'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):th}
function exportData(){const d=S(),b=new Blob([JSON.stringify({profile:d.profile,weights:d.weights,foods:d.foods,water:d.water,workouts:d.workouts,reminders:d.reminders},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='fitfuel-data.json';document.body.appendChild(a);a.click();a.remove()}
const b64=k=>{const p='='.repeat((4-k.length%4)%4),s=(k+p).replace(/-/g,'+').replace(/_/g,'/'),r=atob(s);return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))}
async function enableNotif(){if(!window.Notification){toast('Not supported');return}const r=await Notification.requestPermission();if(r==='granted')await syncPush(true);settingsModal()}
async function syncPush(create){
  try{const K=(window.CONFIG||{}).VAPID_PUBLIC_KEY;if(!K||!Store.configured()||!swReg||!('PushManager' in window))return
    let sub=await swReg.pushManager.getSubscription();if(!sub&&create)sub=await swReg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(K)})
    if(sub){const j=sub.toJSON();await Store.savePush({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,tz_offset:new Date().getTimezoneOffset()})}}catch(e){console.warn('Push setup failed',e)}
}

/* ---------- shell ---------- */
function render(){
  setLang(S().profile.lang);applyTheme()
  const st=Store.status(),tabs=[['home','🏠',t('home')],['diet','🍽️',t('diet')],['workout','🏋️',t('workout')],['progress','📈',t('progress')],['plan','🎯',t('plan')]]
  const banner=!Store.configured()?`<div class="banner"><span class="dot off"></span>${t('local')}</div>`:st==='offline'?`<div class="banner"><span class="dot off"></span>${t('offline')}</div>`:st==='syncing'?`<div class="banner"><span class="dot pulse"></span>${t('syncing')}</div>`:''
  $('#app').innerHTML=`<header><div class="brand"><img class="logo-l" src="assets/logo-light.png" alt="FitFuel"><img class="logo-d" src="assets/logo-dark.png" alt="FitFuel"></div><div class="sp"></div>
  <button class="ib" onclick="setLanguage(LANG==='en'?'ur':'en')">${LANG==='en'?'اردو':'EN'}</button>${standalone()?'':`<button class="ib" onclick="installModal()" aria-label="${t('install')}">⬇</button>`}<button class="ib" onclick="settingsModal()" aria-label="${t('settings')}">⚙️</button></header>${banner}
  <main>${{home:vHome,diet:vDiet,workout:vWorkout,progress:vProgress,plan:vPlan}[view]()}</main>`
  $('#nav').innerHTML=tabs.map(x=>`<button class="${view===x[0]?'on':''}" onclick="setView('${x[0]}')"><span>${x[1]}</span>${x[2]}</button>`).join('')
  document.title=t('app')
}
async function boot(){
  setLang(S().profile.lang);render()
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;render()});addEventListener('appinstalled',()=>{deferred=null;closeModal();render()})
  Store.subscribe(()=>{const a=document.activeElement;if(a&&a.tagName==='INPUT'&&a.closest('#app'))return;render()})
  if('serviceWorker' in navigator){try{swReg=await navigator.serviceWorker.register('sw.js')}catch(e){console.warn('SW failed',e)}}
  await Store.init();render()
  if(!S().profile.name)nameModal();else{Store.connect().then(()=>{render();syncPush(false)});setTimeout(maybeInstall,2500)}
  tick();setInterval(tick,10000)
}
boot()
