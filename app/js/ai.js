/* The guide's thinking. In the preview it asks Claude through the page's `sample` capability,
   on the viewer's own account. Anywhere Claude is not available it falls back to written templates,
   so every screen still works. On the real backend these prompts move to a server route (server/guide-prompt.md). */
let samplerP=null;
function sampler(){if(!samplerP)samplerP=(window.claude&&window.claude.use?window.claude.use('sample').catch(()=>null):Promise.resolve(null));return samplerP;}
let disabled=false;
const RULES=`You are the guide inside Breathing Room, a short daily ritual: settle with slow breathing, then take one step toward a 90-day goal.
Voice: warm, plain, specific, short sentences. Never use em dashes. Sentence case.
Hard rules: no medical advice; no personal financial or investment advice (money ideas are education: a fact, a question to ask, a habit); no guaranteed outcomes; never invent facts, statistics or sources.
If the person's text mentions crisis, self-harm or being unsafe, reply with JSON {"crisis":true} only.`;
import {CONFIG} from './config.js';
/* outside the Claude preview, the live site's own server route asks Claude with the server's key */
let routeOff=!(location.protocol==='https:'||location.hostname==='localhost')||!CONFIG.GUIDE_ROUTE;
/* the live route takes only the facts (kind and fields). The server writes the prompt itself, so the route cannot be used as a general AI endpoint. */
async function viaRoute(kind,data,tier){if(routeOff||!kind)return null;
  try{const r=await fetch(CONFIG.GUIDE_ROUTE,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind,data,tier})});
    if(r.status===404||r.status===503||r.status===405){routeOff=true;return null;}if(!r.ok)return null;const j=await r.json();return j.value??null;}catch(e){return null;}}
async function ask(prompt,{tier='default',fresh=false,kind=null,data=null}={}){if(disabled)return null;const s=await sampler();if(!s)return viaRoute(kind,data,tier);
  try{return await s.json(RULES+'\n\n'+prompt,{modelTier:tier,cache:fresh?false:{gcTime:6*3600e3}});}
  catch(e){if(['not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed'].includes(e&&e.code))disabled=true;console.warn('guide',e&&e.code);return null;}}
const clean=s=>String(s||'').replace(/—|–/g,', ').replace(/\s+/g,' ').trim();

/* ---------- written fallbacks, matched to the kind of goal ---------- */
export function goalKind(g){g=String(g||'').toLowerCase();
  if(/digital product|passive income|course|e-?book|template|newsletter|side (business|hustle|income)|\bsell|online (store|shop|business)|\bapp\b|saas|membership|product/.test(g))return 'product';
  if(/promot|team lead|manager|raise|senior/.test(g))return 'promo';
  if(/cushion|emergency fund|save|saving|debt/.test(g))return 'cash';
  if(/new (role|job)|switch|career|get hired|job/.test(g))return 'role';
  if(/\bai\b|valuable|skill/.test(g))return 'skills';
  return 'any';}
const T={
 product:{m:[['Pick a product people already ask for','Choose one problem you know well, and check that a few people would pay to have it solved.'],
  ['Launch a small first version for sale','A two week build that is priced and listed teaches more than a perfect product that never ships.'],
  ['Reach your first twenty paying customers','Real sales show what to fix, and are what turns the product into income that keeps arriving.']],
  s:[['List ten problems people already ask you to help with','Circle the problem you could explain in your sleep','Message three people to ask how they solve it today','Search Etsy and Gumroad for products on it and note the prices','Write one sentence: who it is for and what it fixes','Ask five people if they would pay $20 to have it solved'],
   ['Outline the product in ten bullet points','Draft the first section in one 25 minute sitting','Pick where you will sell it and open the product page','Write the sales page headline and three benefits','Set a launch price and a date two weeks from today','Send the draft to one person for honest feedback'],
   ['Post one useful tip that links to your product','Email five people who said they were interested','Ask your first buyer what nearly stopped them buying','Ask a happy buyer for one line you can quote','Write down this week\'s visits and sales in one note','Fix the one thing buyers asked about most']]},
 promo:{m:[['Know exactly what the next level asks for','Get the written expectations or ask your manager, so you work on what is judged.'],
  ['Show the work in front of the right people','Lead one visible piece of work so the people deciding see you already doing the job.'],
  ['Make the case and ask for it','Bring evidence against each expectation and ask for a decision and a date.']],
  s:[['Find or ask for the written expectations for the next level','Write the three things a team lead does that you do not yet','Ask a current lead what surprised them in the first month','Book 20 minutes with your manager about the next level','List your wins this quarter with one number each','Pick one gap and one way to close it this month'],
   ['Offer to run one meeting your team already has','Write a short note explaining one decision and its trade-offs','Help one teammate get unstuck today','Share a short update on a project with your manager','Volunteer for one task your lead usually does','Ask for feedback on one thing you led'],
   ['Match each expectation to one piece of evidence','Draft the two-minute version of your case','Ask your manager what would make it a clear yes','Put a date on the conversation','Practise your ask out loud once','Send a short follow-up after the conversation']]},
 cash:{m:[['Know your true monthly cost of living','Your cushion target is three times this number, so it has to be real.'],
  ['Make saving automatic','A transfer that happens on payday does the work without willpower.'],
  ['Reach three months of costs set aside','The cushion is complete when it covers three months without touching anything else.']],
  s:[['Add up last month\'s fixed costs from your bank app','List every subscription and mark the ones you would not miss','Write your three-month target on one line','Check what interest your savings account pays today','Cancel one subscription you marked','Note one cost you could lower this month'],
   ['Open or choose a separate account just for the cushion','Set up an automatic transfer for the day after payday','Pick an amount you will not notice for two weeks','Move this week\'s small win into the cushion','Name the account after what it is for','Check that the first transfer went through'],
   ['Check your progress against the target','Raise the automatic transfer a little','Put any windfall straight into the cushion','Write down what the cushion would let you do','Pause one spending habit for a week','Celebrate one milestone without spending it']]},
 role:{m:[['Name the role and the five places that hire for it','A specific target makes every later step faster.'],
  ['Get warm conversations with people in that role','Most hires start with someone who already knows your name.'],
  ['Land interviews and an offer','With a clear story and warm leads, applications turn into conversations.']],
  s:[['Write the job title you want in one line','List five companies that hire for it','Read three postings and note the repeated skills','Rewrite your headline for that role','Pick the one skill gap to close first','Save five postings to compare later'],
   ['Message one person who has the role you want','Ask a former colleague for one introduction','Comment usefully on one post from someone in that field','Book one 20 minute call','Write a short thank you after a call','Note one thing each conversation taught you'],
   ['Apply to one role with a tailored first paragraph','Practise one interview story out loud','Ask a contact to refer you for one role','Follow up on one application from last week','Prepare three questions to ask an interviewer','Write down your minimum offer terms']]},
 skills:{m:[['Find which parts of your work AI changes most','Know where tools help and where your judgement still matters.'],
  ['Get good at one tool on real work','Daily use on real tasks builds skill faster than courses.'],
  ['Show what you can now do','Share one result so others see the new value you bring.']],
  s:[['List the five tasks that fill most of your week','Try one AI tool on a real task for ten minutes','Write two parts of your work AI does not do well yet','Ask a colleague how they use AI at work','Pick one task to hand to a tool this week','Note one mistake a tool made and why'],
   ['Use the same tool on one more real task today','Save one prompt that worked well','Time a task with and without the tool','Teach one shortcut to a teammate','Read the tool\'s own guide for ten minutes','Write down what you would not trust it with'],
   ['Write a short note on one result and how you got it','Show one improvement to your manager','Offer a ten minute demo to your team','Add the new skill to your profile','Ask for feedback on the result','Pick the next task to improve']]},
 any:{m:[['Get clear on what done looks like','Write down how you will know you reached it, and one sign you can check.'],
  ['Find the one lever that matters most','Talk to one or two people who have done it, and pick the move with the biggest effect.'],
  ['Do the work in small daily steps','Ten minutes a day on the lever, checked each morning, until the goal is met.']],
  s:[['Write one sentence on what done looks like','Pick one number you can check each week','Write down why this goal matters to you','List what is already working','Name the biggest thing in the way','Tell one person about the goal'],
   ['Message one person who has done this','Write the three moves that might matter most','Pick the one move with the biggest effect','Ask someone what they would do first','Spend 20 minutes on the move','Remove one thing that slows you down'],
   ['Do 20 minutes on your lever','Check your number from last week','Plan tomorrow\'s step tonight','Ask for feedback on one piece of work','Fix one thing that did not work','Write down one win']]}};
function templatePlan(goal){const k=T[goalKind(goal)];return {source:'template',milestones:k.m.map(([title,why])=>({title,why}))};}
/* direction for the written steps; the guide writes its own when it is reachable */
const HOW={
 'List ten problems people already ask you to help with':['Ten problems in your notes, each in the words people used',['Scroll your messages and email for questions people ask you','Add what friends or colleagues come to you for','Write each one as the person would say it'],'The best products solve a problem people already ask about, in their exact words.'],
 'Circle the problem you could explain in your sleep':['One problem circled, with a line on why you know it well',['Read your list of problems out loud','Circle the one you have solved for yourself or others','Write one line on how you know it so well'],'Pick the problem where you have real results to show. That proof is what sells.'],
 'Message three people to ask how they solve it today':['Three messages sent, each with one open question',['Pick three people who have this problem','Ask: how do you deal with this today, and what is annoying about it?','Save their replies word for word'],'Ask about their past behaviour, not whether they would buy. What people did is more honest than what they say they will do.'],
 'Search Etsy and Gumroad for products on it and note the prices':['Five similar products listed with price, format and reviews',['Search both sites for your problem in plain words','Note the price, format and number of reviews for five','Write what the best one misses'],'Plenty of competitors with reviews means demand exists. Your angle is what the best one misses.'],
 'Write one sentence: who it is for and what it fixes':['One sentence: For [who] who [struggle], this [product] helps them [result]',['Fill in the sentence quickly, then rewrite it twice','Swap vague words for specific ones','Read it to one person and ask if it is clear'],'If a stranger cannot repeat your sentence back after one read, make it simpler.'],
 'Ask five people if they would pay $20 to have it solved':['Five answers recorded, with any yes counted',['Send the sentence and a price to five people who have the problem','Ask: would you pay $20 for this today?','Offer early access to anyone who says yes'],'A pre-order or a "send me the link" is a far stronger signal than "sounds great".'],
 'Outline the product in ten bullet points':['Ten bullets from the starting problem to the result',['Write the result the buyer gets at the bottom','Write their starting point at the top','Fill the steps between in plain words'],'Cut anything that does not move the buyer toward the result. Shorter products get finished and get used.'],
 'Draft the first section in one 25 minute sitting':['The first section drafted, rough is fine',['Set a 25 minute timer and close everything else','Write as if explaining to one friend','Stop when the timer ends, mid-sentence if needed'],'Stopping mid-sentence makes tomorrow easier to start. Edit later, never while drafting.'],
 'Pick where you will sell it and open the product page':['A draft product page open on one platform',['Choose Gumroad for your own audience or Etsy for marketplace buyers','Create the account and a draft listing','Add the working title and your one sentence'],'Fees differ: Gumroad takes less on your own links, Etsy brings buyers. Pick based on where your buyers already are.'],
 'Write the sales page headline and three benefits':['A headline and three benefits written in the buyer’s words',['Turn your one sentence into a headline about the result','List three changes the buyer will feel','Use phrases people used in your messages'],'Lift words straight from the replies you collected. Buyers recognise their own language.'],
 'Set a launch price and a date two weeks from today':['A price and a launch date in your calendar',['Look at your notes on similar products’ prices','Pick a price in that range you could defend','Put the launch date in your calendar now'],'A public date makes you finish. Launch price can rise later as reviews come in.'],
 'Send the draft to one person for honest feedback':['One draft sent with two specific questions',['Pick someone who has the problem','Ask: where did you get lost, and what is missing?','Thank them and note their answers'],'Ask specific questions. "Any thoughts?" gets politeness, not useful feedback.'],
 'Post one useful tip that links to your product':['One post live, with a link at the end',['Take one helpful idea from your product','Write it as a short post that solves a small piece of the problem','End with one line and the link'],'Give real value in the post. People buy from those who already helped them for free.'],
 'Email five people who said they were interested':['Five personal emails sent with the link',['Find everyone who said yes or asked for the link','Write a short personal note to each','Include the link and the launch price'],'Personal notes to warm contacts usually convert far better than any post.'],
 'Ask your first buyer what nearly stopped them buying':['One buyer’s answer written down',['Thank them for buying','Ask: what almost stopped you from buying?','Fix that doubt on your sales page'],'The doubt one buyer had is the reason others did not buy. Answer it on the page.'],
 'Ask a happy buyer for one line you can quote':['One quote you have permission to use',['Pick a buyer who replied warmly','Ask for one sentence on what changed for them','Add it near the top of your sales page'],'Specific results ("saved me 3 hours") persuade more than praise ("great product").'],
 'Write down this week\'s visits and sales in one note':['Visits, sales and conversion in one note',['Open your platform\'s stats','Note visits, sales and sales divided by visits','Write one guess about what to change'],'Few visits means a traffic problem. Many visits and few sales means a page problem. Fix the right one.'],
 'Fix the one thing buyers asked about most':['One change made and published',['List the questions buyers asked','Pick the most common one','Answer it in the product or on the page'],'Every repeated question is a free instruction on how to sell more.']};
const GEN={reach:['Message sent, with a clear question',['Choose the one person most likely to help','Write two or three lines with one specific ask','Send it before you can overthink it'],'Short, specific asks get answered far more often than long ones.'],
 write:['A rough draft on the page',['Set a timer for the minutes shown','Write without editing','Underline the one line worth keeping'],'Done and rough beats perfect and unstarted. Edit tomorrow.'],
 research:['Three useful findings noted',['Write the question you want answered','Look at three good sources','Write what you will do differently'],'Stop when you have enough to act. Research can become a way to avoid doing.'],
 build:['A first version that exists',['Decide the smallest version that would be useful','Make it in one sitting','Show it to one person'],'Make it real first, then make it good.'],
 sell:['One offer in front of a real person',['Pick who it is for','Make the offer in plain words with a price','Ask for a yes or no'],'A clear price and a direct ask beats a clever pitch.'],
 plan:['One clear decision written down',['List the options','Pick the one with the biggest effect for the least effort','Write why, in one line'],'Decide quickly. You learn more from a decision you can reverse than from more thinking.'],
 other:['The step done, with one line on what you learned',['Set a timer','Do the smallest useful version','Write one line on what you learned'],'Small steps done daily beat big steps done rarely.']};
const KIND=s=>/\b(message|email|ask|call|book|post|comment|share|follow up)/i.test(s)?'reach':/\b(write|draft|outline|note|list)/i.test(s)?'write':/\b(search|read|find|compare|check|look)/i.test(s)?'research':/\b(build|set up|open|create|design|make|sketch)/i.test(s)?'build':/\b(price|launch|sell|publish|offer)/i.test(s)?'sell':/\b(pick|choose|plan|decide|circle|name)/i.test(s)?'plan':'other';
export function withHow(goal,step){const h=HOW[step]||GEN[KIND(step)];return {step,minutes:20,done:h[0],how:h[1],tip:h[2]};}
export function templateSteps(goal,mi,offset=0){const bank=T[goalKind(goal)].s[Math.min(2,Math.max(0,mi||0))];
  const st=(new Date().getDate()*3+offset*3)%bank.length;return [0,1,2].map(i=>withHow(goal,bank[(st+i)%bank.length]));}

export const Guide2={
  get live(){return !disabled;},
  async available(){return (!!(await sampler())&&!disabled)||!routeOff;},
  async plan(goal,field,feedback,current){
    const r=await ask(`The person's 90-day goal, in their words: "${goal}". Their field: ${field}.
${current?'Their current plan: '+JSON.stringify(current)+'\nTheir feedback on it: "'+feedback+'"\nRevise the plan to reflect the feedback.':'Draft a plan.'}
Read the goal literally. If it is about building, making or selling something, the milestones are about building and selling it, not about their job. Their field only adds context.
A plan is exactly 3 milestones in order, each reachable in about a month, each a concrete outcome (not an activity), under 9 words, plus one sentence "why" under 22 words saying how it moves the goal.
Reply with only JSON: {"milestones":[{"title":"...","why":"..."},{"title":"...","why":"..."},{"title":"...","why":"..."}]}`,{fresh:!!feedback,kind:'plan',data:{goal,field,feedback,current}});
    if(r&&r.crisis)return {crisis:true};
    if(r&&Array.isArray(r.milestones)&&r.milestones.length>=3)return {source:'claude',milestones:r.milestones.slice(0,3).map(m=>({title:clean(m.title).slice(0,90),why:clean(m.why).slice(0,200)}))};
    return templatePlan(goal);},
  /* one line per news item: what it means for this person's goal */
  async forGoal(goal,field,items){
    const r=await ask(`The person's 90-day goal: "${goal}". Their field: ${field}.
Here are today's items, each a sourced fact:
${items.map((it,i)=>(i+1)+'. '+it.what).join('\n')}
For each item write one sentence (under 28 words) on what it could mean for THIS goal, practical and honest. If an item has little to do with the goal, say so briefly and name the one useful angle. Do not add facts beyond the item.
Reply with only a JSON array of ${items.length} strings, in order.`,{tier:'quick'});
    if(Array.isArray(r)&&r.length===items.length)return r.map(clean);return null;},
  /* three small steps for today, on the current milestone */
  async steps(goal,field,milestone,items,history,feedback,learned){
    const r=await ask(`The person's 90-day goal: "${goal}". Their field: ${field}.
Current milestone: "${milestone.title}" (${milestone.why}).
Recent steps and how they went: ${history.length?history.map(h=>'"'+h.action+'": '+(h.outcome||'no answer yet')).join('; '):'none yet'}.
${feedback?'They asked for something different: "'+feedback+'"':''}
${learned||''}
Suggest exactly 3 different steps for today that move this milestone forward. Each must be doable in 10 to 30 minutes today, start with a verb, be under 14 words, and directly advance this goal and milestone (not general career advice). If a recent step was "not yet", make one option a smaller version of it.
For each step also give direction so they do it well: "done" is what finished looks like (under 16 words); "how" is exactly 3 short concrete actions in order (each under 16 words); "tip" is one tip for the best result from people who do this well (under 24 words, no invented statistics); "minutes" is a whole number.
Reply with only JSON: {"steps":[{"step":"...","minutes":20,"done":"...","how":["...","...","..."],"tip":"..."},{...},{...}]}`,{fresh:!!feedback,kind:'steps',data:{goal,field,milestone:{title:milestone.title,why:milestone.why},history:history.map(h=>({action:h.action,outcome:h.outcome||''})),feedback,learned}});
    if(r&&r.crisis)return {crisis:true};
    if(r&&Array.isArray(r.steps)&&r.steps.length)return {source:'claude',steps:r.steps.slice(0,3).map(x=>typeof x==='string'?withHow(goal,clean(x)):{step:clean(x.step),minutes:Math.min(45,Math.max(5,parseInt(x.minutes)||20)),done:clean(x.done),how:(Array.isArray(x.how)?x.how:[]).slice(0,4).map(clean).filter(Boolean),tip:clean(x.tip)}).filter(x=>x.step)};
    return null;}
};
