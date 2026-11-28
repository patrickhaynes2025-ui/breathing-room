/* The morning reminder. Browsers cannot wake a closed web app on their own, so the most reliable
   daily nudge is a repeating event in the calendar people already look at. It links straight back
   to the app. Google Calendar opens prefilled; Apple Calendar and Outlook take a standard .ics file. */
import {CONFIG} from './config.js';
const pad=n=>String(n).padStart(2,'0');
const inPreview=()=>!!(window.claude&&window.claude.use)||/claude\.ai|claudeusercontent/.test(document.referrer||'');
export const appUrl=()=>CONFIG.APP_URL||(inPreview()?CONFIG.PREVIEW_URL:location.origin+location.pathname);
function nextStart(time){const [h,m]=time.split(':').map(Number);const d=new Date();d.setHours(h,m,0,0);if(d<=new Date())d.setDate(d.getDate()+1);return d;}
const stamp=d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00';
function text(goal){return {title:'Breathing Room: ten minutes toward your goal',
  details:'Breathe for three minutes, see what changed, take one step'+(goal?' toward: '+goal:'')+'.\n\nOpen: '+appUrl()};}
export const Remind={
  googleUrl(time,goal){const s=nextStart(time),e=new Date(s.getTime()+10*60000);const t=text(goal);
    const q=new URLSearchParams({action:'TEMPLATE',text:t.title,details:t.details,dates:stamp(s)+'/'+stamp(e),ctz:Intl.DateTimeFormat().resolvedOptions().timeZone||'',recur:'RRULE:FREQ=DAILY'});
    return 'https://calendar.google.com/calendar/render?'+q.toString();},
  ics(time,goal){const s=nextStart(time),e=new Date(s.getTime()+10*60000);const t=text(goal);const esc=x=>x.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1');
    const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;const dt=(k,d)=>tz?k+';TZID='+tz+':'+stamp(d):k+':'+stamp(d);
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Breathing Room//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:br-'+Date.now()+'@breathingroom',
      'DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',dt('DTSTART',s),dt('DTEND',e),'RRULE:FREQ=DAILY',
      'SUMMARY:'+esc(t.title),'DESCRIPTION:'+esc(t.details),'URL:'+appUrl(),
      'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+esc(t.title),'TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');},
  icsHref(time,goal){return 'data:text/calendar;charset=utf-8,'+encodeURIComponent(this.ics(time,goal));},
  /* the .ics file is not an allowed download inside the Claude preview, only on the live site */
  canIcs(){return !inPreview();}
};
