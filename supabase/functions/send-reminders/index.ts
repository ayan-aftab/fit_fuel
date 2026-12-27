// Runs every minute. Sends background push reminders for workouts, meals, water and weigh-ins.
import {createClient} from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
const sb=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')||'mailto:you@example.com',Deno.env.get('VAPID_PUBLIC_KEY')!,Deno.env.get('VAPID_PRIVATE_KEY')!)
const MSG:Record<string,[string,string]>={workout:['Workout time','Your session is ready. Let\'s go!'],water:['Hydration check','Drink a glass of water.'],meal:['Mealtime','Time to eat. Log your meal in FitFuel.'],weigh:['Weigh-in','Log your weight to track progress.']}
Deno.serve(async()=>{
  const {data:subs}=await sb.from('push_subscriptions').select('*')
  const {data:rem}=await sb.from('reminders').select('*').eq('on_',true)
  let sent=0
  for(const s of subs||[]){
    const hm=new Date(Date.now()-(s.tz_offset||0)*60000).toISOString().slice(11,16)
    for(const r of (rem||[]).filter((x:any)=>x.user_id===s.user_id&&x.time===hm)){
      const [title,body]=MSG[r.kind]||['FitFuel',r.label||'Reminder']
      try{await webpush.sendNotification({endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth}},JSON.stringify({title,body,kind:r.kind,time:hm}));sent++}
      catch(e){if([404,410].includes((e as any).statusCode))await sb.from('push_subscriptions').delete().eq('id',s.id)}
    }
  }
  return new Response(JSON.stringify({sent}),{headers:{'Content-Type':'application/json'}})
})
