/* The guide's memory. In v0.1 it lives only in this browser (localStorage).
   The shape matches server/schema.sql so it can move to Supabase without changes to the screens. */
const KEY='br.v1';
const blank=()=>({profile:null,sessions:[],events:[],created:new Date().toISOString()});
let S=load();
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s==='object')return Object.assign(blank(),s);}catch(e){}return blank();}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
export const dayKey=(d=new Date())=>{const z=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return z.toISOString().slice(0,10);};
export const Store={
  get profile(){return S.profile;},
  setProfile(p){S.profile=Object.assign({},S.profile||{},p);save();},
  get sessions(){return S.sessions;},
  today(){return S.sessions.find(s=>s.day===dayKey());},
  /* the session for today, made on first use */
  openToday(){let s=this.today();if(!s){s={id:Math.random().toString(36).slice(2,10),day:dayKey(),startedAt:new Date().toISOString()};S.sessions.push(s);}save();return s;},
  update(id,patch){const s=S.sessions.find(x=>x.id===id);if(s){Object.assign(s,patch);save();}return s;},
  /* the most recent earlier session with an action that has no outcome yet */
  pendingFollowUp(){const t=dayKey();for(let i=S.sessions.length-1;i>=0;i--){const s=S.sessions[i];if(s.day<t&&s.action){return s.outcome?null:s;}}return null;},
  removeSession(id){S.sessions=S.sessions.filter(s=>s.id!==id);save();},
  forgetProfileField(k){if(S.profile){delete S.profile[k];save();}},
  track(name,props){S.events.push({t:new Date().toISOString(),name,...(props||{})});if(S.events.length>500)S.events.splice(0,S.events.length-500);save();
    try{window.va&&window.va('event',{name,data:props||{}});}catch(e){}},
  get events(){return S.events;},
  exportJSON(){return JSON.stringify(S,null,2);},
  wipe(){S=blank();try{localStorage.removeItem(KEY);}catch(e){}}
};
