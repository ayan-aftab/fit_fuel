// Data layer: local cache (offline) + Supabase sync (anonymous cloud account).
const Store=(()=>{
  const LS='fitfuel-v1',C=window.CONFIG||{}
  const uid=()=>crypto.randomUUID?crypto.randomUUID():'id'+Date.now()+Math.random().toString(16).slice(2)
  const defRem=()=>[['workout','18:00',1],['water','11:00',1],['water','15:00',1],['water','17:30',1],['meal','08:00',1],['meal','13:30',1],['meal','20:00',1],['weigh','07:30',0]].map(([kind,time,on])=>({id:uid(),kind,label:'',time,on_:!!on}))
  const def=()=>({profile:{name:'',lang:'en',theme:'auto',fit:{age:25,sex:'m',h:170,w:80,gw:72,wk:12,act:1.375,level:'beginner',set:false}},weights:[],foods:[],water:[],workouts:[],reminders:defRem(),outbox:[],installDismissed:0})
  let S;try{S=JSON.parse(localStorage.getItem(LS))}catch{}
  S=Object.assign(def(),S||{});S.profile=Object.assign(def().profile,S.profile);S.profile.fit=Object.assign(def().profile.fit,S.profile.fit)
  let sb=null,user=null,state='local',flushing=false;const subs=[]
  const save=()=>{try{localStorage.setItem(LS,JSON.stringify(S))}catch{}},emit=()=>subs.forEach(f=>f())
  const TABLES={weights:'weight_logs',foods:'food_logs',water:'water_logs',workouts:'workout_logs',reminders:'reminders'}
  const CONFLICT={weights:'user_id,date',water:'user_id,date',workouts:'user_id,date'}
  async function init(){
    if(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY&&window.supabase){
      sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY)
      try{const {data}=await sb.auth.getSession();user=data.session?data.session.user:null}catch{}
      state=user?'cloud':'local';if(user)await pull()
    }
    addEventListener('online',()=>flush().then(pull));addEventListener('focus',()=>{if(user)flush().then(pull)})
  }
  const profileRow=()=>({id:user.id,name:S.profile.name,lang:S.profile.lang,fit:S.profile.fit})
  async function connect(){
    if(!sb)return false
    if(!user){try{const {data,error}=await sb.auth.signInAnonymously();if(error)throw error;user=data.user}catch(e){console.warn('Auth failed',e);state='local';emit();return false}}
    state='cloud';await sb.from('profiles').upsert(profileRow())
    S.reminders.forEach(r=>S.outbox.push({k:'up',table:'reminders',row:r}));save()
    await flush();await pull();return true
  }
  async function pull(){
    if(!sb||!user||S.outbox.length)return
    try{
      const keys=Object.keys(TABLES),res=await Promise.all([...keys.map(k=>sb.from(TABLES[k]).select('*')),sb.from('profiles').select('*').eq('id',user.id).maybeSingle()])
      for(const r of res)if(r.error)throw r.error
      keys.forEach((k,i)=>{if(k==='reminders'&&!res[i].data.length)return;S[k]=res[i].data})
      const p=res[keys.length].data;if(p){if(p.name)S.profile.name=p.name;if(p.fit)S.profile.fit=Object.assign(S.profile.fit,p.fit)}
      save();state='cloud';emit()
    }catch(e){console.warn('Pull failed',e);state='offline';emit()}
  }
  async function flush(){
    if(!sb||!user||flushing||!S.outbox.length)return
    flushing=true;state='syncing';emit()
    try{while(S.outbox.length){const op=S.outbox[0];let r
      if(op.k==='up')r=await sb.from(op.table).upsert({...op.row,user_id:user.id},op.conflict?{onConflict:op.conflict}:undefined)
      else r=await sb.from(op.table).delete().eq('id',op.id)
      if(r.error)throw r.error;S.outbox.shift();save()}
      state='cloud'}catch(e){console.warn('Sync error',e);state='offline'}
    flushing=false;emit()
  }
  const queue=op=>{if(sb){S.outbox.push(op);save();flush()}}
  function upsert(key,row){const a=S[key],i=a.findIndex(x=>x.id===row.id);i<0?a.push(row):a[i]=row;save();emit();queue({k:'up',table:TABLES[key],row,conflict:CONFLICT[key]})}
  function remove(key,id){S[key]=S[key].filter(x=>x.id!==id);save();emit();queue({k:'del',table:TABLES[key],id})}
  const syncProfile=()=>{if(sb&&user)sb.from('profiles').upsert(profileRow()).then(()=>{})}
  return{init,connect,get:()=>S,subscribe:f=>subs.push(f),status:()=>state,configured:()=>!!sb,save,uid,
    async savePush(row){if(!sb||!user)return false;const {error}=await sb.from('push_subscriptions').upsert({...row,user_id:user.id},{onConflict:'endpoint'});return !error},
    setProfile(p){Object.assign(S.profile,p);save();emit();syncProfile()},
    setFit(f){Object.assign(S.profile.fit,f);save();emit();syncProfile()},
    addFood(f){upsert('foods',{id:uid(),...f})},removeFood(id){remove('foods',id)},
    setWeight(date,weight){const ex=S.weights.find(x=>x.date===date);upsert('weights',{id:ex?ex.id:uid(),date,weight})},
    setWater(date,glasses){const ex=S.water.find(x=>x.date===date);upsert('water',{id:ex?ex.id:uid(),date,glasses:Math.max(0,Math.min(40,glasses))})},
    logWorkout(date,day_idx,exercises,minutes){const ex=S.workouts.find(x=>x.date===date);upsert('workouts',{id:ex?ex.id:uid(),date,day_idx,exercises,minutes})},
    saveReminder(r){upsert('reminders',r)}}
})()
