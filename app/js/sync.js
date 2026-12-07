/* Optional accounts. Sign in with an email link and the goal, plan and history are saved to one row
   in the database (Supabase), so a new phone or a cleared browser does not lose them. Without an
   account everything still works from this browser alone. Only the live site talks to the database. */
import {CONFIG} from './config.js';
import {Store} from './store.js';

const inPreview=()=>!!(window.claude&&window.claude.use)||/claude\.ai|claudeusercontent/.test((document.referrer||'')+' '+location.hostname);
let sb=null,user=null,timer=null,lastPushed='',listeners=[];
const emit=kind=>listeners.forEach(fn=>{try{fn(kind);}catch(e){}});

/* how much a day's record holds, so the fuller copy of the same day wins */
const weight=s=>(s.action?4:0)+(s.outcome?2:0)+(s.breathSec?1:0)+(s.duskSec?1:0);
const stamp=p=>Date.parse((p&&(p.updatedAt||p.goalSetAt))||0)||0;
/* Join what is on this device with what the account holds. Nothing is dropped: days are joined
   one by one, and the goal and plan come from whichever side was changed most recently. */
export function merge(local,remote){
  if(!remote||typeof remote!=='object')return local;
  const days=new Map();
  for(const s of remote.sessions||[])if(s&&s.day)days.set(s.day,s);
  for(const s of local.sessions||[]){if(!s||!s.day)continue;const r=days.get(s.day);if(!r||weight(s)>=weight(r))days.set(s.day,s);}
  const lp=local.profile,rp=remote.profile;
  const lg=!!(lp&&lp.goal),rg=!!(rp&&rp.goal);
  const profile=lg&&rg?(stamp(rp)>stamp(lp)?rp:lp):lg?lp:rg?rp:(lp||rp||null);
  return {profile,sessions:[...days.values()].sort((a,b)=>a.day<b.day?-1:1),created:[local.created,remote.created].filter(Boolean).sort()[0]||new Date().toISOString()};
}

const snapshot=()=>({profile:Store.profile,sessions:Store.sessions,created:Store.created});
const FRIENDLY={email_address_not_authorized:'Sign-in emails are not switched on for everyone yet. Please try again soon.',over_email_send_rate_limit:'Too many sign-in emails were sent just now. Please wait a few minutes and try again.',email_address_invalid:'That email address does not look right.'};

export const Sync={
  get available(){return !!(CONFIG.SUPABASE_URL&&CONFIG.SUPABASE_ANON_KEY)&&location.protocol==='https:'&&!inPreview();},
  get user(){return user;},
  onChange(fn){listeners.push(fn);},
  async init(){if(!this.available)return;
    try{const m=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      sb=m.createClient(CONFIG.SUPABASE_URL,CONFIG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'br.auth'}});}
    catch(e){sb=null;emit('off');return;}
    /* no awaiting inside this callback: the client is still holding its own lock */
    sb.auth.onAuthStateChange((ev,session)=>{const was=user;user=session?session.user:null;emit('auth');
      if(user&&(!was||was.id!==user.id))setTimeout(()=>this.pull(),0);});
    Store.onSave(()=>this.queue());},
  /* read the account's copy, join it with this device, then save the joined copy back */
  async pull(){if(!sb||!user)return;
    try{const {data,error}=await sb.from('br_state').select('data').eq('user_id',user.id).maybeSingle();if(error)throw error;
      if(data&&data.data&&Object.keys(data.data).length){const before=JSON.stringify(snapshot());const joined=merge(snapshot(),data.data);
        if(JSON.stringify(joined)!==before){Store.replace(joined);emit('merged');}}
      await this.push();}catch(e){emit('error');}},
  queue(){if(!sb||!user)return;clearTimeout(timer);timer=setTimeout(()=>this.push(),1500);},
  async push(){if(!sb||!user)return;const snap=snapshot(),body=JSON.stringify(snap);if(body===lastPushed)return;
    try{const {error}=await sb.from('br_state').upsert({user_id:user.id,data:snap,updated_at:new Date().toISOString()});if(error)throw error;lastPushed=body;emit('saved');}catch(e){emit('error');}},
  async signIn(email){if(!sb)return {ok:false,message:'Accounts are not available here.'};
    try{const {error}=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:true}});
      if(error)return {ok:false,message:FRIENDLY[error.code]||'The sign-in email could not be sent. Please try again.'};return {ok:true};}
    catch(e){return {ok:false,message:'The sign-in email could not be sent. Check your connection and try again.'};}},
  async signOut(){if(!sb)return;clearTimeout(timer);try{await this.push();await sb.auth.signOut();}catch(e){}lastPushed='';},
  /* "Delete everything" also removes the account's saved copy */
  async wipeRemote(){if(!sb||!user)return;clearTimeout(timer);lastPushed='';try{await sb.from('br_state').delete().eq('user_id',user.id);}catch(e){}}
};
