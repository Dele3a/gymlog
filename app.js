/* GYMLOG V4 — training insights and body check-ins. Local-first PWA. */
(function(){
'use strict';
const $=id=>document.getElementById(id), KEY='gymlog_pwa_v1', ROUTINE='gymlog_routine_v3', LIB='gymlog_library_v3';
// V16 helpers: SVG icons from the sprite in index.html, plate finishes, compact numbers.
const ic=(n,f)=>'<svg class="i'+(f?' i-fill':'')+'" aria-hidden="true"><use href="#i-'+n+'"/></svg>';
const PLATES=[['yellow','Yellow'],['red','Red'],['blue','Blue'],['green','Green'],['brass','Brass']];
const compact=n=>{n=Math.round(Number(n)||0);return n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'')+'M':n>=1e5?Math.round(n/1e3)+'k':n>=1e4?(n/1e3).toFixed(1).replace(/\.0$/,'')+'k':n.toLocaleString()};
let barbellIntro=true,timerTotal=90;
const defaults=[
{name:'PUSH + TRICEPS',items:[['Flat Bench Press',3,6,10,[[22.5,10],[25,10],[25,10]],'Chest','Barbell'],['Incline Bench Press',3,8,12,[[15,10],[15,10],[17.5,10]],'Chest','Dumbbell'],['Seated Chest Press Machine',3,10,12,[[20,12],[25,10],[30,10]],'Chest','Machine'],['Cable Lateral Raise',3,12,15,[[9,10],[9,10],[9,10]],'Shoulders','Cable'],['Straight-Bar Triceps Pushdown',3,10,12,[[39,10],[41,10],[41,8]],'Triceps','Cable'],['Overhead Cable Triceps Extension',3,10,15,[[23,10],[23,9],[23,8]],'Triceps','Cable']]},
{name:'PULL + BICEPS',items:[['Lat Pulldown',3,8,12,[[59,10],[59,10],[61.3,10]],'Back','Machine'],['Diverging Seated Row',3,8,12,[[32,10],[32,10],[32,10]],'Back','Machine'],['Seated Low Row',2,10,12,[[39,10],[39,12]],'Back','Cable'],['Reverse Butterfly',2,12,15,[[32,10],[32,10]],'Shoulders','Machine'],['Seated Back Dumbbell Raise',3,10,10,[[14,10],[14,10],[16,10]],'Shoulders','Dumbbell'],['Incline Dumbbell Biceps Curl',3,8,12,[[10,10],[10,10],[10,10]],'Biceps','Dumbbell'],['Straight-Bar Cable Curl',2,10,12,[[27,10],[27,10]],'Biceps','Cable'],['Hammer Curl',2,10,12,[[27,10],[27,10]],'Biceps','Dumbbell']]},
{name:'LOWER BODY A',items:[['Barbell Squat',3,6,10,[],'Quadriceps','Barbell'],['Leg Press',3,10,12,[],'Quadriceps','Machine'],['Leg Extension',3,12,15,[],'Quadriceps','Machine'],['Seated Leg Curl',2,10,15,[],'Hamstrings','Machine'],['Standing Calf Raise',3,12,15,[],'Calves','Machine'],['Cable Crunch',3,12,15,[],'Core','Cable']]},
{name:'REST',rest:true,items:[]},
{name:'CHEST + BACK',items:[['Incline Chest Press Machine',3,8,12,[[15,10],[20,10],[20,10]],'Chest','Machine'],['Butterfly Chest / Pec Deck',3,12,15,[[45,10],[52,10],[54.3,10]],'Chest','Machine'],['Neutral-Grip Lat Pulldown',3,10,12,[[52,10],[59,10],[59,10]],'Back','Machine'],['Divergent Seated Row',3,8,12,[[32,10],[32,10],[32,10]],'Back','Machine'],['Straight-Arm Cable Pulldown',2,12,15,[[18,12],[18,12]],'Back','Cable'],['Cable Chest Fly',2,12,15,[],'Chest','Cable']]},
{name:'ARMS + SHOULDERS',items:[['Seated Shoulder Press',3,8,12,[[18,10],[18,10],[18,10]],'Shoulders','Machine'],['Cable Lateral Raise',3,12,15,[[9,10],[9,10],[9,10]],'Shoulders','Cable'],['Reverse Butterfly',3,12,15,[[25,10],[32,10],[32,10]],'Shoulders','Machine'],['Incline Dumbbell Biceps Curl',3,10,12,[[10,12],[12,10],[12,10]],'Biceps','Dumbbell'],['Straight Bar Biceps Curl',3,10,12,[[23,10],[25.3,10],[25.3,10]],'Biceps','Barbell'],['Rope Hammer Curl',3,10,12,[[25.3,10],[25.3,10],[25.3,10]],'Biceps','Cable'],['Overhead Cable Triceps Extension',3,10,15,[[20.3,10],[20.3,10],[]],'Triceps','Cable'],['Straight-Bar Triceps Pushdown',3,10,12,[[36,12],[41,10],[41,10]],'Triceps','Cable'],['Reverse Wrist Curl',3,12,15,[[18,12],[18,12],[18,8]],'Forearms','Dumbbell'],['Wrist Curl',3,12,15,[[14,12],[14,12],[16.3,10]],'Forearms','Dumbbell']]},
{name:'LOWER BODY B',items:[['Romanian Deadlift',3,8,12,[],'Hamstrings','Barbell'],['Hip Thrust',3,8,12,[],'Glutes','Barbell'],['Bulgarian Split Squat',2,10,12,[],'Quadriceps','Dumbbell'],['Seated Leg Curl',3,10,15,[],'Hamstrings','Machine'],['Seated Calf Raise',3,12,15,[],'Calves','Machine'],['Hanging Leg Raise',3,10,15,[],'Core','Bodyweight'],['Side Plank',2,30,45,[],'Core','Bodyweight','sec']]},
{name:'REST',rest:true,items:[]}
];
let state={};try{state=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}state.entries=state.entries||{};state.history=state.history||[];state.settings=state.settings||{};
const uid=()=>Math.random().toString(36).slice(2,10);
function normalizeDays(input){
 return input.map((d,di)=>({id:d.id||('day'+di+'_'+uid()),name:d.name||'WORKOUT',rest:!!d.rest,items:(d.items||[]).map((x,ei)=>{
  if(Array.isArray(x))return {id:'ex'+di+'_'+ei+'_'+uid(),name:x[0],sets:+x[1]||3,min:+x[2]||8,max:+x[3]||12,initial:x[4]||[],muscle:x[5]||'Other',equipment:x[6]||'Other',unit:x[7]==='sec'?'sec':'reps',superset:'',rest:90};
  return {id:x.id||uid(),name:x.name||'Exercise',sets:+x.sets||3,min:+x.min||8,max:+x.max||12,initial:x.initial||[],muscle:x.muscle||'Other',equipment:x.equipment||'Other',unit:x.unit||'reps',superset:x.superset||'',rest:+x.rest||90};
 })}));
}
let days;try{const raw=JSON.parse(localStorage.getItem(ROUTINE)||'null');days=raw&&raw.length?normalizeDays(raw):null}catch(e){days=null}
if(!days){days=normalizeDays(defaults);if(Array.isArray(state.routine)&&state.routine.length){try{days=normalizeDays(state.routine)}catch(e){}}}
let day=Math.max(0,Math.min(Number(state.day)||0,days.length-1)),tab='home',filter='All',search='',timer=null,remaining=0,sessionStart=null,sessionSeconds=0,sessionTicker=null;
const SET_TYPES=[['working','Working'],['warmup','Warm-up'],['backoff','Back-off'],['drop','Drop'],['failure','Failure'],['rest-pause','Rest-pause'],['custom','Custom']];
let activeSession=state.activeSession||null;
// RepDB free-tier exercise library. Loaded from the versioned npm CDN (CORS-enabled).
let exerciseVisualData=null,exerciseVisualStatus='loading';
const REPDB_VERSION='2026.11.1';
const REPDB_JSON='https://cdn.jsdelivr.net/npm/@repdb/exercises@'+REPDB_VERSION+'/exercises.json';
function normalizeExerciseName(s){return String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim()}
function repdbRecords(payload){return Array.isArray(payload)?payload:(payload&&Array.isArray(payload.exercises)?payload.exercises:null)}
function repdbMatch(x){if(!exerciseVisualData||!Array.isArray(exerciseVisualData.exercises))return null;const q=normalizeExerciseName(x.name);if(!q)return null;return exerciseVisualData.exercises.find(z=>normalizeExerciseName(z.name_en||z.name)===q)||null}
function repdbImage(asset,pose){
 if(!asset)return '';
 const flat=asset.images&&asset.images.flat||{};
 const path=flat[pose]||flat.main||flat.peak||flat.start||asset.image_flat_main||asset.image_flat_peak||asset.image_flat_start;
 if(!path)return '';
 if(/^https?:\/\//i.test(path))return path;
 return 'https://cdn.jsdelivr.net/npm/@repdb/exercises@'+REPDB_VERSION+'/'+String(path).replace(/^\.\//,'').replace(/^\//,'');
}
function repdbMuscleGroup(asset){
 const raw=Array.isArray(asset.primary_muscles)?asset.primary_muscles[0]:asset.primary_muscles,m=String(raw||asset.body_part||'').toLowerCase();
 if(/chest|pectoral/.test(m))return 'Chest';if(/lat|back|trap|rhomboid/.test(m))return 'Back';if(/biceps/.test(m))return 'Biceps';if(/triceps/.test(m))return 'Triceps';if(/deltoid|shoulder/.test(m))return 'Shoulders';if(/quad|thigh/.test(m))return 'Quadriceps';if(/hamstring/.test(m))return 'Hamstrings';if(/glute/.test(m))return 'Glutes';if(/calf|soleus|gastrocnemius/.test(m))return 'Calves';if(/abdom|oblique|core/.test(m))return 'Core';if(/forearm/.test(m))return 'Forearms';return 'Other';
}
function repdbEquipment(asset){const raw=asset.equipment;return Array.isArray(raw)?(raw.length?raw.join(', '):'Bodyweight'):(raw||'Bodyweight')}
function muscleDisplay(s){return String(s||'').replace(/[_-]/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}
function exerciseEvidence(x){
 const asset=repdbMatch(x),primaryCount=asset?.primary_muscles?.length||x.primary?.length||0;
 const equipment=String(x.equipment||'').toLowerCase(),tags=(asset?.tags||[]).map(t=>String(t).toLowerCase());
 const target=primaryCount===1?30:primaryCount===2?25:primaryCount>2?18:10;
 const loading=/barbell|dumbbell|cable|machine|smith|plate/.test(equipment)?25:/bodyweight/.test(equipment)?18:10;
 const stability=/machine|cable/.test(equipment)?15:/bench|supported/.test(equipment)?13:10;
 const range=tags.some(t=>/long.length|lengthened|full.rom|large.rom/.test(t))?15:8;
 const coaching=asset?.instructions_en?.length?(asset?.tips_en?.length?15:11):(x.instructions?.length?8:3);
 const fit=Math.max(0,Math.min(100,target+loading+stability+range+coaching));
 return {fit,label:fit>=85?'High selection fit':fit>=72?'Good selection fit':'Context-dependent option',confidence:'Strong evidence for resistance training overall · limited for this exact variation',explanation:'This evidence-informed heuristic considers target-muscle specificity, progressive-loading practicality, setup stability, available range-of-motion tags and coaching detail. It is a decision aid, not a measured hypertrophy effect or proof that one exercise is universally superior.'};
}
function communitySummary(name){const ratings=state.exerciseRatings||{},v=ratings[name];return v?{count:1,average:Number(v)}:{count:0,average:0}}
async function fetchRepdbSource(url){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(url,{mode:'cors',credentials:'omit',cache:'no-store',signal:controller.signal});
  if(!response.ok)throw Error('RepDB request failed: '+response.status);
  const records=repdbRecords(await response.json());
  if(!records||records.length!==708||!records.every(x=>x&&typeof x.name_en==='string'&&x.id))throw Error('Unexpected RepDB schema or incomplete catalogue');
  return records;
 }finally{clearTimeout(timeout)}
}
async function loadExerciseVisualData(){
 exerciseVisualStatus='loading';renderLibrary();
 const sources=[REPDB_JSON,'https://unpkg.com/@repdb/exercises@'+REPDB_VERSION+'/exercises.json'];
 let lastError=null;
 for(const source of sources){
  try{
   const records=await fetchRepdbSource(source);
   exerciseVisualData={exercises:records};exerciseVisualStatus='ready';renderLibrary();return;
  }catch(e){lastError=e;console.warn('GYMLOG RepDB source failed:',source,e)}
 }
 exerciseVisualData=null;exerciseVisualStatus='unavailable';console.warn('GYMLOG RepDB library unavailable:',lastError);renderLibrary();
}

if(activeSession&&activeSession.dayId){const found=days.findIndex(d=>d.id===activeSession.dayId);if(found>=0)day=found;else activeSession=null;}
if(activeSession&&activeSession.status==='running')sessionStart=Number(activeSession.startedAt)||Date.now();
const unit=()=>state.settings.unit||'kg';
function save(){
 state.day=day;
 const nextState=JSON.stringify(state),nextRoutine=JSON.stringify(days);
 const previousState=localStorage.getItem(KEY),previousRoutine=localStorage.getItem(ROUTINE);
 try{localStorage.setItem(KEY,nextState);localStorage.setItem(ROUTINE,nextRoutine);return true}
 catch(error){
  try{if(previousState===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,previousState);if(previousRoutine===null)localStorage.removeItem(ROUTINE);else localStorage.setItem(ROUTINE,previousRoutine)}catch(rollbackError){console.error('GYMLOG storage rollback failed:',rollbackError)}
  console.error('GYMLOG could not save local data:',error);
  if(typeof showToast==='function')showToast('Storage is full or unavailable. Export a backup and free device space.');
  return false;
 }
}
function escapeHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function allExercises(){return days.flatMap(d=>d.items||[])}
function totalSets(){return allExercises().reduce((n,x)=>n+x.sets,0)}
function doneSets(){return Object.values(state.entries).filter(x=>x&&x.done).length}
function key(d,e,s){return days[d].id+'_'+days[d].items[e].id+'_'+s}
function getSet(d,e,s){const k=key(d,e,s);if(!state.entries[k]){const x=days[d].items[e],seed=x.initial[s]||[];state.entries[k]={w:seed[0]??'',r:seed[1]??'',done:false}}const v=state.entries[k];if(v.rir===undefined)v.rir='';if(v.rpe===undefined)v.rpe='';if(!v.type)v.type='working';return v}
function updateSet(d,e,s,p){state.entries[key(d,e,s)]=Object.assign({},getSet(d,e,s),p);save()}
function latestFor(name){const out=[];state.history.slice().reverse().forEach(h=>(h.details||[]).filter(x=>x.exercise===name).forEach(x=>out.push(x)));return out}
function progressionAdvice(x){
 const sessions=state.history.filter(h=>(h.details||[]).some(z=>z.exercise===x.name&&(z.setType||'working')==='working'));
 if(!sessions.length)return {status:'new',title:'Baseline needed',message:'Log completed working sets to build an exercise-specific progression target.'};
 const sets=(sessions[0].details||[]).filter(z=>z.exercise===x.name&&(z.setType||'working')==='working'&&z.done&&Number(z.reps)>0);
 if(!sets.length)return {status:'incomplete',title:'More data needed',message:'Complete and record your working sets before changing the load.'};
 if(x.unit==='sec')return {status:'time',title:'Time-based progression',message:'Build controlled hold time within your target range. Increase duration only when every set meets the top of the range with stable form.'};
 const weighted=sets.filter(z=>Number(z.weight)>0&&x.equipment!=='Bodyweight'),low=sets.filter(z=>Number(z.reps)<x.min),top=sets.filter(z=>Number(z.reps)>=x.max);
 const effortKnown=sets.every(z=>(z.rir!==null&&z.rir!==undefined&&z.rir!=='')||(z.rpe!==null&&z.rpe!==undefined&&z.rpe!==''));
 const effortEasy=sets.every(z=>(z.rir!==null&&z.rir!==undefined&&z.rir!==''?Number(z.rir)>=2:Number(z.rpe)<=8));
 const effortHard=sets.filter(z=>(z.rir!==null&&z.rir!==undefined&&z.rir!==''?Number(z.rir)<=0:z.rpe!==null&&z.rpe!==undefined&&z.rpe!==''?Number(z.rpe)>=9:false)).length>=Math.max(1,Math.ceil(sets.length/2));
 const recent=sessions.slice(0,3).map(h=>(h.details||[]).filter(z=>z.exercise===x.name&&(z.setType||'working')==='working'&&z.done&&Number(z.reps)>0));
 const avg=g=>g.reduce((n,z)=>n+Number(z.reps),0)/g.length;
 const comparable=recent.length===3&&recent.every(g=>g.length>0)&&recent.every(g=>g.every(z=>Number(z.weight)===Number(recent[0][0].weight)));
 if(comparable&&Math.max(avg(recent[0]),avg(recent[1]),avg(recent[2]))-Math.min(avg(recent[0]),avg(recent[1]),avg(recent[2]))<0.6)return {status:'plateau',title:'Progress has levelled off',message:'Your last three logged sessions show little rep change at a similar load. Keep the load steady, review recovery and technique, and reassess after another session.'};
 if(low.length>=Math.max(1,Math.ceil(sets.length/2))&&effortHard){const maxLoad=weighted.length?Math.max(...weighted.map(z=>Number(z.weight))):0;const target=maxLoad?roundLoad(maxLoad*0.95):null;return {status:'reduce',title:'Consider a small load reduction',message:'Several sets fell below your rep range with high effort. Prioritise clean reps; consider reducing the load slightly next time.'+(target?' Suggested starting load: '+target+' '+unit()+'.':'')};}
 if(top.length===sets.length&&effortKnown&&effortEasy){const maxLoad=weighted.length?Math.max(...weighted.map(z=>Number(z.weight))):0;const target=maxLoad?roundLoad(maxLoad*1.025):null;return {status:'increase',title:'Ready to progress',message:'Every completed working set reached the top of your rep range with at least 2 RIR or RPE 8 or lower. Increase by a small step next time while staying in range.'+(target?' Suggested load: '+target+' '+unit()+'.':x.equipment==='Bodyweight'?' Add a rep or choose a slightly harder variation.':'')};}
 if(top.length===sets.length&&!effortKnown)return {status:'verify',title:'Confirm effort before increasing',message:'You reached the top of the rep range. Record RIR or RPE next time; keep the same load until effort confirms the sets were controlled.'};
 if(effortHard)return {status:'hold',title:'Hold the current load',message:'Your effort was high. Keep the load steady and aim for consistent reps with good technique before progressing.'};
 return {status:'reps',title:'Build reps first',message:'Keep the current load and add one rep to a set where possible, staying inside your target range and maintaining technique.'};
}
function roundLoad(value){const step=unit()==='kg'?0.5:1;return Math.round(value/step)*step}
function estimateSuggestion(x){const a=progressionAdvice(x);return a.title+': '+a.message}
function stats(){const workouts=state.history.length,vol=validWorkingSets().reduce((n,x)=>n+x.volume,0),prs={};validWorkingSets().forEach(x=>{prs[x.exercise]=Math.max(prs[x.exercise]||0,x.weight)});return {workouts,vol,prs,prCount:Object.keys(prs).length}}
function weekCount(){const now=new Date(),start=new Date(now);start.setDate(now.getDate()-6);return state.history.filter(h=>{const d=new Date(h.timestamp||h.date);return !isNaN(d)&&d>=start}).length}
function showToast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>t.classList.remove('show'),2300)}

function gamificationData(){const g=state.gamification||(state.gamification={points:0,awards:{},claimed:{}}),points=Math.max(0,Number(g.points)||0),ranks=[{name:'Rookie',min:0,next:300},{name:'Bronze',min:300,next:800},{name:'Silver',min:800,next:1600},{name:'Gold',min:1600,next:3000},{name:'Elite',min:3000,next:5000},{name:'Legend',min:5000,next:null}],rank=[...ranks].reverse().find(r=>points>=r.min)||ranks[0];return {g,points,rank,next:rank.next,progress:rank.next?Math.min(100,(points-rank.min)/(rank.next-rank.min)*100):100}}
function missionProgress(){
 const now=new Date(),weekStart=new Date(now);weekStart.setHours(0,0,0,0);weekStart.setDate(weekStart.getDate()-(weekStart.getDay()+6)%7);
 const history=state.history||[],today=history.filter(h=>{const d=new Date(h.timestamp||h.date);return !isNaN(d)&&d.toDateString()===now.toDateString()}),week=history.filter(h=>{const d=new Date(h.timestamp||h.date);return !isNaN(d)&&d>=weekStart});
 const countSets=items=>items.reduce((n,h)=>n+(h.details||[]).filter(x=>x.done&&(!x.setType||x.setType==='working')).length,0),sessions=history.length,sets=countSets(history);
 return {dayKey:now.getFullYear()+'-'+(now.getMonth()+1)+'-'+now.getDate(),weekKey:weekStart.getFullYear()+'-'+(weekStart.getMonth()+1)+'-'+weekStart.getDate(),daily:[{id:'daily-session',title:'Show up',desc:'Complete one training session today',value:today.length,target:1,reward:60},{id:'daily-sets',title:'Build the work',desc:'Log 8 completed working sets today',value:countSets(today),target:8,reward:40}],weekly:[{id:'weekly-sessions',title:'Consistency wins',desc:'Complete 3 training sessions this week',value:week.length,target:3,reward:150},{id:'weekly-sets',title:'Volume builder',desc:'Log 30 completed working sets this week',value:countSets(week),target:30,reward:100}],milestones:[{id:'milestone-5',title:'First five',desc:'Complete 5 lifetime sessions',value:sessions,target:5,reward:150,unlock:0},{id:'milestone-10',title:'Find your rhythm',desc:'Complete 10 lifetime sessions',value:sessions,target:10,reward:250,unlock:300},{id:'milestone-25',title:'Dedicated athlete',desc:'Complete 25 lifetime sessions',value:sessions,target:25,reward:500,unlock:800},{id:'milestone-100sets',title:'Hundred club',desc:'Log 100 completed working sets',value:sets,target:100,reward:250,unlock:300},{id:'milestone-500sets',title:'Strength architect',desc:'Log 500 completed working sets',value:sets,target:500,reward:600,unlock:1600}]};
}
function rankNameFor(points){return points>=5000?'Legend':points>=3000?'Elite':points>=1600?'Gold':points>=800?'Silver':points>=300?'Bronze':'Rookie'}
function awardCompletedMissions(){const {g,points}=gamificationData(),m=missionProgress();g.awards=g.awards||{};const before=Number(g.points)||0,award=(key,amount)=>{if(g.awards[key])return;g.awards[key]=amount;g.points=(Number(g.points)||0)+amount};m.daily.forEach(q=>{if(q.value>=q.target)award(q.id+':'+m.dayKey,q.reward)});m.weekly.forEach(q=>{if(q.value>=q.target)award(q.id+':'+m.weekKey,q.reward)});m.milestones.forEach(q=>{if(q.value>=q.target&&points>=q.unlock)award(q.id,q.reward)});return (Number(g.points)||0)-before}
function awardWorkoutSession(session){const g=state.gamification||(state.gamification={points:0,awards:{},claimed:{}});g.awards=g.awards||{};const id='session:'+session.id;if(g.awards[id])return {earned:0,rankUp:''};const previous=Number(g.points)||0,oldRank=rankNameFor(previous),sets=(session.details||[]).filter(x=>x.done&&(!x.setType||x.setType==='working')).length,earned=50+Math.min(50,sets*5);g.awards[id]=earned;g.points=previous+earned;const missionXp=awardCompletedMissions(),total=earned+missionXp,newRank=rankNameFor(Number(g.points)||0);return {earned:total,rankUp:newRank!==oldRank?newRank:''}}
function missionCard(q,claimedKey,locked){const done=q.value>=q.target,claimed=!!gamificationData().g.awards[claimedKey];return '<article class="mission-card '+(locked?'mission-locked':done?'mission-done':'')+'"><div class="mission-card-top"><span class="mission-kind">'+(locked?ic('lock')+'Locked':done?ic('check')+'Complete':'In progress')+'</span><b>+'+q.reward+' XP</b></div><h3>'+escapeHtml(q.title)+'</h3><p>'+escapeHtml(locked?'Unlocks at '+q.unlock.toLocaleString()+' XP':q.desc)+'</p><div class="mission-progress"><span style="width:'+Math.min(100,q.value/q.target*100)+'%"></span></div><div class="mission-meta"><span>'+(locked?'Keep earning XP':Math.min(q.value,q.target)+' of '+q.target)+'</span><span>'+(claimed?'XP earned':done?'XP added automatically':'')+'</span></div></article>'}
function renderMissions(){const {points,rank,next,progress,g}=gamificationData(),m=missionProgress();$('missionPoints').textContent=points.toLocaleString()+' XP';$('missionRank').textContent=rank.name;$('missionRankNext').textContent=next?(next-points).toLocaleString()+' XP to next rank':'Top rank reached';$('missionRankBar').style.width=progress+'%';if($('rankLadder'))$('rankLadder').innerHTML=[['Rookie',0],['Bronze',300],['Silver',800],['Gold',1600],['Elite',3000],['Legend',5000]].map(r=>'<span class="'+(points>=r[1]?'reached':'')+'">'+r[0]+'</span>').join('');const cards=(items,period)=>items.map(q=>missionCard(q,q.id+':'+(period==='daily'?m.dayKey:m.weekKey),false)).join('');$('dailyMissions').innerHTML=cards(m.daily,'daily');$('weeklyMissions').innerHTML=cards(m.weekly,'weekly');$('unlockedMissions').innerHTML=m.milestones.map(q=>missionCard(q,q.id,points<q.unlock)).join('');$('homeMissionSummary').textContent=rank.name+' rank · '+points.toLocaleString()+' XP'+(next?' · '+(next-points).toLocaleString()+' to go':'')}


function renderAchievementBadges(){const m=missionProgress(),points=gamificationData().points,badges=[{id:'first-session',icon:'1',name:'First rep',desc:'Complete your first session',ok:m.milestones[0].value>=1},{id:'five-sessions',icon:'5',name:'Showing up',desc:'Complete 5 sessions',ok:m.milestones[0].value>=5},{id:'ten-sessions',icon:'10',name:'In the groove',desc:'Complete 10 sessions',ok:m.milestones[1].value>=10},{id:'hundred-sets',icon:'100',name:'Set builder',desc:'Complete 100 working sets',ok:m.milestones[3].value>=100},{id:'five-hundred-sets',icon:'500',name:'Iron habit',desc:'Complete 500 working sets',ok:m.milestones[4].value>=500},{id:'silver-rank',icon:'800',name:'Silver standard',desc:'Reach Silver rank',ok:points>=800},{id:'legend-rank',icon:'5K',name:'Legend status',desc:'Reach Legend rank',ok:points>=5000}];$('achievementBadges').innerHTML=badges.map(b=>'<article class="achievement-badge '+(b.ok?'unlocked':'')+'"><span class="achievement-icon"><svg viewBox="0 0 76 76" aria-hidden="true"><circle class="ap-rim" cx="38" cy="38" r="37"/><circle class="ap-face" cx="38" cy="38" r="31"/><circle class="ap-collar" cx="38" cy="38" r="13"/><circle class="ap-hub" cx="38" cy="38" r="6.5"/><text class="ap-label" x="38" y="22">'+b.icon+'</text></svg></span><b>'+b.name+'</b><small>'+b.desc+'</small><strong>'+(b.ok?'Unlocked':'Locked')+'</strong></article>').join('')}
function setTab(t){
 tab=t;
 document.querySelectorAll('[data-tab]').forEach(b=>{
  const active=b.dataset.tab===t;b.classList.toggle('active',active);
  if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 ['home','workout','library','progress','missions','history','settings'].forEach(k=>{
  const page=$(k+'Page'),active=k===t;page.classList.toggle('hidden',!active);page.setAttribute('aria-hidden',String(!active));
 });
 render();window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function render(){
 const s=stats();$('topDate').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});$('helloStats').textContent=s.workouts+' sessions logged · '+weekCount()+' this week';const hr=new Date().getHours();$('homeGreeting').textContent=hr<5?'Late session':hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';
 $('homeWorkouts').textContent=s.workouts;$('homeVolume').textContent=compact(s.vol);$('homeExercises').textContent=countDistinct();$('homeWeek').textContent=weekCount();
 renderToday();renderWorkout();renderLibrary();renderProgress();renderMissions();renderAchievementBadges();renderHistory();renderSettings();
}
function countDistinct(){return new Set(allExercises().map(x=>x.name)).size}
function renderToday(){
 const week=$('weekBars'),now=new Date(),weekData=[];for(let i=6;i>=0;i--){const dt=new Date(now);dt.setDate(now.getDate()-i);const keyDate=dt.toDateString();const n=state.history.filter(h=>new Date(h.timestamp||h.date).toDateString()===keyDate).length;weekData.push({label:dt.toLocaleDateString(undefined,{weekday:'short'}).slice(0,2),n})}const maxWeek=Math.max(1,...weekData.map(x=>x.n));week.innerHTML=weekData.map(x=>'<div class="week-col"><div class="week-bar '+(x.n?'active':'')+'" style="height:'+Math.max(4,x.n/maxWeek*90)+'px"></div><span class="week-day">'+x.label+'</span></div>').join('');
 const d=days[day],items=d.items||[],perEx=items.map((x,e)=>({total:x.sets,done:Array.from({length:x.sets},(_,i)=>getSet(day,e,i).done?1:0).reduce((p,v)=>p+v,0)})),completed=perEx.reduce((a,x)=>a+x.done,0),total=perEx.reduce((a,x)=>a+x.total,0),pct=total?Math.round(completed/total*100):0,live=!!(activeSession&&activeSession.dayId===d.id);
 $('todayDayLabel').textContent=(live?'In progress':'Up next')+' · Day '+(day+1)+' of '+days.length;$('todayTitle').textContent=d.rest?'Recovery day':d.name;$('todaySub').textContent=d.rest?'Take the time to recover.':items.length+' exercises · '+total+' working sets';$('todayPercent').textContent=pct+'%';$('todayBar').style.width=pct+'%';$('todaySetsLabel').textContent=d.rest?'Rest day':completed+' of '+total+' sets done';
 const bb=$('todayBarbell');bb.innerHTML=barbellSvg(d.rest?[]:perEx);if(barbellIntro){barbellIntro=false;bb.classList.add('intro');setTimeout(()=>bb.classList.remove('intro'),2200)}
 $('todayExercises').innerHTML=d.rest?'<div class="empty-inline">Rest day. Light movement, hydration and recovery.</div>':items.slice(0,4).map(x=>'<div class="mini-ex"><span>'+escapeHtml(x.name)+'</span><span>'+x.sets+' sets</span></div>').join('')+(items.length>4?'<div class="tiny muted">+'+(items.length-4)+' more exercises</div>':'');
 $('todayStart').textContent=d.rest?'View recovery day':live?'Continue workout':'Start workout';
}
function barbellSvg(ex){
 // Side view of a loaded barbell: one plate per exercise on each sleeve, heaviest (first) nearest the collar.
 // A plate fills from the bottom as that exercise's sets are ticked off.
 const W=360,H=132,cy=66,cL=122,cR=W-122,end=10,list=ex.slice(0,10),n=list.length,gap=2.5,room=cL-end-14,pw=n?Math.max(6,Math.min(16,(room-gap*(n-1))/n)):15,hs=[118,110,102,94,86,78,70,64,58,52];
 let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Barbell loaded with one plate per exercise">';
 s+='<rect class="bb-bar" x="'+cL+'" y="'+(cy-3.5)+'" width="'+(cR-cL)+'" height="7" rx="3.5"/>';
 for(let x=cL+14;x<W/2-16;x+=4)s+='<path class="bb-knurl" d="M'+x+' '+(cy-3)+'v6M'+(W-x)+' '+(cy-3)+'v6"/>';
 s+='<rect class="bb-sleeve" x="'+end+'" y="'+(cy-6.5)+'" width="'+(cL-end)+'" height="13" rx="3"/><rect class="bb-sleeve" x="'+cR+'" y="'+(cy-6.5)+'" width="'+(W-end-cR)+'" height="13" rx="3"/>';
 s+='<rect class="bb-collar" x="'+(cL-4)+'" y="'+(cy-14)+'" width="9" height="28" rx="2.5"/><rect class="bb-collar" x="'+(cR-5)+'" y="'+(cy-14)+'" width="9" height="28" rx="2.5"/>';
 if(!n){[0,1].forEach(i=>{const h=hs[i*2],o=i*(19);s+='<rect class="bb-empty" x="'+(cL-8-15-o)+'" y="'+(cy-h/2)+'" width="15" height="'+h+'" rx="3"/><rect class="bb-empty" x="'+(cR+8+o)+'" y="'+(cy-h/2)+'" width="15" height="'+h+'" rx="3"/>'});return s+'</svg>'}
 let xl=cL-8,xr=cR+8;
 list.forEach((e,i)=>{const h=hs[i],y=cy-h/2,f=e.total?Math.min(1,e.done/e.total):0,fh=h*f;
  [[xl-pw,-44,'L'],[xr,44,'R']].forEach(([x,dx,side])=>{const id='bbc'+i+side;
   s+='<g class="bb-load" style="--i:'+i+';--dx:'+dx+'px"><clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+pw+'" height="'+h+'" rx="3"/></clipPath><rect class="bb-plate" x="'+x+'" y="'+y+'" width="'+pw+'" height="'+h+'" rx="3"/>'+(fh?'<rect class="bb-fill" clip-path="url(#'+id+')" x="'+x+'" y="'+(y+h-fh)+'" width="'+pw+'" height="'+fh+'"/>':'')+'<rect class="bb-edge" x="'+(x+.5)+'" y="'+(y+.5)+'" width="'+(pw-1)+'" height="'+(h-1)+'" rx="2.5"/></g>'});
  xl-=pw+gap;xr+=pw+gap});
 return s+'</svg>';
}
function renderWorkout(){
 const d=days[day],items=d.items||[];$('dayTabs').innerHTML=days.map((x,i)=>'<button class="day-pill '+(i===day?'selected':'')+(x.rest?' is-rest':'')+'" data-day="'+i+'" aria-pressed="'+(i===day)+'"><span>Day '+(i+1)+'</span><b>'+escapeHtml(x.name.split(' ')[0])+'</b></button>').join('');
 $('dayTabs').querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{day=+b.dataset.day;save();render()});
 $('workoutTitle').textContent=d.name;$('workoutMeta').textContent=d.rest?'Recovery session':items.length+' exercises · '+items.reduce((a,x)=>a+x.sets,0)+' sets';
 $('workoutContent').innerHTML=d.rest?'<div class="recovery-card"><div class="recovery-icon">'+ic('moon')+'</div><h2>Recovery day</h2><p>Use today for light movement, mobility and rest. Your next session will be better for it.</p><label class="checkline"><input id="recoveryDone" type="checkbox"> Recovery walk or cardio done</label><textarea id="recoveryNote" placeholder="Recovery notes..." rows="3">'+escapeHtml(state.entries['recovery_'+d.id]||'')+'</textarea></div>':items.map((x,e)=>exerciseCard(x,e)).join('');
 if(d.rest){$('recoveryDone').checked=!!state.entries['recoveryDone_'+d.id];$('recoveryDone').onchange=()=>{state.entries['recoveryDone_'+d.id]=$('recoveryDone').checked;save()};$('recoveryNote').onchange=()=>{state.entries['recovery_'+d.id]=$('recoveryNote').value;save()}}
 $('workoutContent').querySelectorAll('[data-set]').forEach(el=>el.onchange=()=>{const e=+el.dataset.exercise,si=+el.dataset.set,prop=el.dataset.prop;let value=prop==='done'?el.checked:el.value;if((prop==='rir'&&value!==''&&(Number(value)<0||Number(value)>10))||(prop==='rpe'&&value!==''&&(Number(value)<1||Number(value)>10))){showToast('RIR and RPE must be between 0 and 10.');el.value='';value=''}if(prop==='type'&&value==='custom'){const custom=prompt('Name this custom set type','Cluster');if(custom===null){el.value='working';value='working'}else updateSet(day,e,si,{customType:custom.trim()||'Custom',type:'custom'})}updateSet(day,e,si,{[prop]:value});renderToday();renderWorkoutProgress()});
 $('workoutContent').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editExercise(+b.dataset.edit));$('workoutContent').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>removeExercise(+b.dataset.remove));$('workoutContent').querySelectorAll('[data-timer]').forEach(b=>b.onclick=()=>startTimer(+b.dataset.timer));$('workoutContent').querySelectorAll('[data-tutorial]').forEach(b=>b.onclick=()=>openExerciseTutorial(b.dataset.tutorial));$('workoutContent').querySelectorAll('[data-next-superset]').forEach(b=>b.onclick=()=>{const i=+b.dataset.nextSuperset,group=days[day].items[i].superset,partner=days[day].items.findIndex((x,j)=>j!==i&&x.superset===group);if(partner<0)return showToast('Add another exercise to this superset group.');const card=$('exercise-'+partner);card.scrollIntoView({behavior:'smooth',block:'center'});card.style.borderColor='var(--accent)';setTimeout(()=>card.style.borderColor='',1200)});
 $('dayDone').textContent=(items.reduce((a,x,e)=>a+Array.from({length:x.sets},(_,i)=>getSet(day,e,i).done?1:0).reduce((p,v)=>p+v,0),0))+'/'+items.reduce((a,x)=>a+x.sets,0)+' sets done';
}
function exerciseCard(x,e){
 const advice=progressionAdvice(x),hint=advice.title+': '+advice.message,prior=latestFor(x.name).slice(-x.sets),previous=prior.length?prior.map(z=>(z.weight||'—')+' '+unit()+' × '+(z.reps||'—')).join(' · '):'Nothing logged yet for this exercise',group=x.superset?'<div class="superset-strip"><span>'+ic('swap')+'Superset '+escapeHtml(x.superset)+', alternate sets</span><button class="text-btn" data-next-superset="'+e+'">Partner'+ic('chevron')+'</button></div>':'';
 const rows=Array.from({length:x.sets},(_,si)=>{const v=getSet(day,e,si),type=v.type||'working';return '<div class="set-row '+(v.done?'is-complete':'')+'"><b>'+(si+1)+'</b><input aria-label="Load" type="number" min="0" step=".5" inputmode="decimal" placeholder="—" value="'+escapeHtml(v.w)+'" data-set="'+si+'" data-exercise="'+e+'" data-prop="w"><input aria-label="Reps" type="number" min="0" step="1" inputmode="numeric" placeholder="—" value="'+escapeHtml(v.r)+'" data-set="'+si+'" data-exercise="'+e+'" data-prop="r"><input aria-label="RIR" type="number" min="0" max="10" step=".5" inputmode="decimal" placeholder="RIR" value="'+escapeHtml(v.rir)+'" data-set="'+si+'" data-exercise="'+e+'" data-prop="rir"><input aria-label="RPE" type="number" min="1" max="10" step=".5" inputmode="decimal" placeholder="RPE" value="'+escapeHtml(v.rpe)+'" data-set="'+si+'" data-exercise="'+e+'" data-prop="rpe"><select aria-label="Set type" data-set="'+si+'" data-exercise="'+e+'" data-prop="type">'+SET_TYPES.map(t=>'<option value="'+t[0]+'" '+(type===t[0]?'selected':'')+'>'+(t[0]==='custom'&&v.customType?escapeHtml(v.customType):t[1])+'</option>').join('')+'</select><label class="done-toggle"><input type="checkbox" '+(v.done?'checked':'')+' data-set="'+si+'" data-exercise="'+e+'" data-prop="done"><span></span></label></div>'}).join('');
 return '<article class="lift-card" id="exercise-'+e+'"><div class="lift-head"><div><div class="muscle-tag">'+escapeHtml(x.muscle)+' · '+escapeHtml(x.equipment)+(x.superset?' · Superset '+escapeHtml(x.superset):'')+'</div><h3>'+escapeHtml(x.name)+'</h3><div class="lift-sub">'+x.sets+' sets · '+x.min+'–'+x.max+' '+escapeHtml(x.unit)+' · '+x.rest+'s rest</div></div><button class="icon-btn" data-edit="'+e+'" aria-label="Edit exercise">'+ic('more')+'</button></div>'+group+'<div class="set-head" aria-hidden="true"><span>Set</span><span>'+unit()+'</span><span>'+(x.unit==='sec'?'Seconds':'Reps')+'</span><span>RIR</span><span>RPE</span><span>Set type</span><span>'+ic('check')+'</span></div>'+rows+'<div class="coach-note progression-note progression-'+advice.status+'"><span>Last time</span><p>'+escapeHtml(previous)+'</p><span>Next step</span><b>'+escapeHtml(advice.title)+'</b><p>'+escapeHtml(advice.message)+'</p></div><div class="lift-actions"><button class="text-btn" data-tutorial="'+escapeHtml(x.name)+'">'+ic('play',1)+'Tutorial</button><button class="text-btn" data-timer="'+x.rest+'">'+ic('timer')+'Rest '+formatTime(x.rest)+'</button><button class="text-btn" data-remove="'+e+'">'+ic('trash')+'Remove</button></div></article>';
}
function renderWorkoutProgress(){const d=days[day],n=d.items.reduce((a,x)=>a+x.sets,0),done=d.items.reduce((a,x,e)=>a+Array.from({length:x.sets},(_,i)=>getSet(day,e,i).done?1:0).reduce((p,v)=>p+v,0),0);$('dayDone').textContent=done+'/'+n+' sets done';}
function addExercise(){
 const name=prompt('Exercise name');if(!name||!name.trim())return;
 const muscle=prompt('Muscle group (Chest, Back, Shoulders, Biceps, Triceps, Quadriceps, Hamstrings, Glutes, Calves, Core, Forearms)','Chest')||'Other';
 const equipment=prompt('Equipment (Barbell, Dumbbell, Cable, Machine, Bodyweight)','Dumbbell')||'Other';
 const sets=+prompt('Number of sets','3'),min=+prompt('Minimum reps','8'),max=+prompt('Maximum reps','12');
 if(!Number.isInteger(sets)||sets<1||sets>20||min<1||max<min)return showToast('Check the set and rep values.');
 const unitType=prompt('Unit: reps or sec','reps')||'reps';
 days[day].items.push({id:uid(),name:name.trim(),muscle,equipment,sets,min,max,unit:unitType==='sec'?'sec':'reps',initial:[],rest:90,superset:''});save();render();showToast('Exercise added to your session.');
}
function editExercise(i){const x=days[day].items[i],name=prompt('Exercise name',x.name);if(name===null)return;const sets=+prompt('Sets',x.sets),min=+prompt('Minimum reps',x.min),max=+prompt('Maximum reps',x.max);if(!name.trim()||!Number.isInteger(sets)||sets<1||sets>20||min<1||max<min)return showToast('Invalid exercise settings.');x.name=name.trim();x.sets=sets;x.min=min;x.max=max;x.muscle=prompt('Muscle group',x.muscle)||x.muscle;x.equipment=prompt('Equipment',x.equipment)||x.equipment;x.superset=prompt('Superset label (optional)',x.superset)||'';x.rest=+prompt('Rest seconds',x.rest)||90;save();render()}
function removeExercise(i){if(!confirm('Remove '+days[day].items[i].name+' from this routine?'))return;days[day].items.splice(i,1);save();render()}
function addDay(){const name=prompt('New training day name','NEW WORKOUT');if(!name||!name.trim())return;days.splice(day+1,0,{id:uid(),name:name.trim(),rest:false,items:[]});day++;save();render()}
function editDay(){const name=prompt('Rename training day',days[day].name);if(name===null)return;days[day].name=name.trim()||days[day].name;save();render()}
function deleteDay(){if(days.length<=1)return showToast('Keep at least one training day.');if(!confirm('Delete this day from your cycle?'))return;days.splice(day,1);day=Math.min(day,days.length-1);save();render()}
function formatTime(n){n=Math.max(0,Math.floor(Number(n)||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function elapsedSession(){if(!activeSession)return 0;return Math.max(0,Number(activeSession.elapsedMs)||0)+(activeSession.status==='running'&&activeSession.startedAt?Date.now()-Number(activeSession.startedAt):0)}
function updateSessionUI(){const status=$('sessionStatus'),clock=$('sessionClock');if(!status||!clock)return;const active=!!activeSession;clock.textContent=formatTime(elapsedSession()/1000);status.textContent=!active?'Not started':activeSession.status==='paused'?'Paused':'In progress';status.className='session-state '+(active?activeSession.status:'');$('pauseWorkout').classList.toggle('hidden',!active||activeSession.status!=='running');$('resumeWorkout').classList.toggle('hidden',!active||activeSession.status!=='paused');$('discardWorkout').classList.toggle('hidden',!active);$('footerStart').classList.toggle('hidden',active);$('finishWorkout').classList.toggle('primary',active)}
function persistSession(){state.activeSession=activeSession;save();updateSessionUI()}
function startClock(){clearInterval(sessionTicker);sessionTicker=setInterval(updateSessionUI,1000);updateSessionUI()}
function startWorkout(){if(activeSession&&activeSession.dayId!==days[day].id){if(!confirm('A session is already active on another training day. Discard it and start this one?'))return;activeSession=null}if(!activeSession)activeSession={dayId:days[day].id,dayIndex:day,startedAt:Date.now(),elapsedMs:0,status:'running',createdAt:Date.now()};else if(activeSession.status==='paused'){activeSession.status='running';activeSession.startedAt=Date.now()}sessionStart=activeSession.startedAt;persistSession();startClock();setTab('workout')}
function pauseWorkout(){if(!activeSession||activeSession.status!=='running')return;activeSession.elapsedMs=elapsedSession();activeSession.status='paused';delete activeSession.startedAt;clearInterval(sessionTicker);sessionStart=null;persistSession();showToast('Session paused. Your work is saved.')}
function resumeWorkout(){if(!activeSession||activeSession.status!=='paused')return;activeSession.status='running';activeSession.startedAt=Date.now();sessionStart=activeSession.startedAt;persistSession();startClock();showToast('Session resumed.')}
function discardWorkout(){if(!activeSession)return;if(!confirm('Discard this session? Your set entries remain saved, but no workout is added to history.'))return;activeSession=null;sessionStart=null;sessionSeconds=0;clearInterval(sessionTicker);persistSession();showToast('Session discarded. Logged sets were kept.')}
function restoreSessionClock(){if(activeSession){if(activeSession.status==='running'){if(!activeSession.startedAt)activeSession.startedAt=Date.now();startClock()}else updateSessionUI()}else updateSessionUI()}
function finishWorkout(){
 const d=days[day],details=[];d.items.forEach((x,e)=>{for(let si=0;si<x.sets;si++){const v=getSet(day,e,si);if(v.w!==''||v.r!==''||v.done)details.push({exercise:x.name,set:si+1,weight:v.w,reps:v.r,done:!!v.done,muscle:x.muscle,rir:v.rir===''?null:Number(v.rir),rpe:v.rpe===''?null:Number(v.rpe),setType:v.type||'working',customType:v.customType||'',superset:x.superset||''})}});
 if(!d.rest&&!details.length)return showToast('Log at least one set before finishing.');
 if(!confirm('Finish and save this session to workout history?'))return;
 const timestamp=Date.now(),duration=Math.floor(elapsedSession()/1000);state.history.unshift({id:uid(),timestamp,date:new Date(timestamp).toLocaleString(),day:day+1,name:d.name,details,duration});
 const reward=awardWorkoutSession(state.history[0]);
 activeSession=null;sessionStart=null;sessionSeconds=0;clearInterval(sessionTicker);state.activeSession=null;save();render();showToast(reward.rankUp?'RANK UP — '+reward.rankUp+'! +'+reward.earned+' XP earned.':'Workout saved · +'+reward.earned+' XP. Strong work.');
}
function startTimer(n){clearInterval(timer);remaining=n;timerTotal=Math.max(1,n);$('timerOverlay').classList.remove('hidden','is-done');tick();timer=setInterval(()=>{remaining--;tick();if(remaining<=0){clearInterval(timer);$('timerValue').textContent='GO';$('timerOverlay').classList.add('is-done');if(navigator.vibrate)navigator.vibrate([180,100,180])}},1000)}
function tick(){$('timerValue').textContent=formatTime(Math.max(0,remaining));if(remaining>0)$('timerOverlay').classList.remove('is-done');if(remaining>timerTotal)timerTotal=remaining;const r=$('timerRing');if(r)r.style.strokeDashoffset=String(339.29*(1-Math.max(0,remaining)/timerTotal))}
function libraryItems(){
 const map=new Map();
 (window.GYMLOG_EXERCISES||[]).forEach(x=>{const k=normalizeExerciseName(x.name);if(!map.has(k))map.set(k,Object.assign({},x,{source:'catalog'}))});
 allExercises().forEach(x=>{const k=normalizeExerciseName(x.name);map.set(k,Object.assign({},map.get(k)||{},x,{source:'routine'}))});
 (state.customExercises||[]).forEach(x=>{const k=normalizeExerciseName(x.name);map.set(k,Object.assign({sets:3,min:8,max:12,unit:'reps',rest:90},map.get(k)||{},x,{source:'custom'}))});
 // Add every RepDB movement not already represented by an identical name; saved names remain unchanged.
 if(exerciseVisualData&&Array.isArray(exerciseVisualData.exercises))exerciseVisualData.exercises.forEach(a=>{
  const name=String(a.name_en||'').trim(),k=normalizeExerciseName(name);if(!name||map.has(k))return;
  const muscle=repdbMuscleGroup(a),equipment=repdbEquipment(a),difficulty=String(a.difficulty||'Intermediate');
  const primary=Array.isArray(a.primary_muscles)?a.primary_muscles.map(muscleDisplay):[muscle];
  const secondary=Array.isArray(a.secondary_muscles)?a.secondary_muscles.map(muscleDisplay):[];
  const instructions=Array.isArray(a.instructions_en)?a.instructions_en:(a.instructions_en?[a.instructions_en]:[]);
  const tips=Array.isArray(a.tips_en)?a.tips_en:(a.tips_en?[a.tips_en]:[]);
  map.set(k,{id:'repdb-'+a.id,name,muscle,equipment,sets:3,min:8,max:12,unit:'reps',rest:90,difficulty,primary,secondary,instructions,mistakes:tips,alternatives:[],source:'repdb',repdbId:a.id});
 });
 return Array.from(map.values()).map(x=>{const meta=exerciseMeta(x);return x.source==='repdb'?Object.assign(meta,x):Object.assign(x,meta)});
}
function exerciseMeta(x){
 const n=x.name.toLowerCase(),m=x.muscle,meta={primary:[m],secondary:[],difficulty:'Intermediate',instructions:['Set up the equipment and adopt a stable starting position.','Move through a controlled range of motion without bouncing.','Keep the target muscles engaged and avoid using momentum.','Return to the start position under control.'],mistakes:['Using momentum to move the load.','Cutting the range of motion short.','Losing a stable torso or joint position.'],alternatives:[],pattern:'general'};
 if(/bench press|chest press|push.?up/.test(n)){meta.pattern='press';meta.secondary=['Triceps','Shoulders'];meta.instructions=['Set your shoulder blades in a stable position and keep your feet planted.','Lower the load under control toward the mid-chest.','Press smoothly until your elbows extend without forcefully locking them.'];meta.mistakes=['Allowing the shoulders to roll forward.','Bouncing the weight off the chest.','Excessive elbow flare.'];meta.alternatives=['Dumbbell Bench Press','Push-Up','Machine Chest Press']}
 else if(/fly|pec deck|butterfly/.test(n)){meta.pattern='fly';meta.secondary=['Shoulders'];meta.instructions=['Set the handles so the upper arms are roughly level with the chest.','Keep a soft bend in the elbows and open until a comfortable chest stretch.','Bring the arms together by squeezing the chest, without shrugging.'];meta.mistakes=['Turning the movement into a press.','Using excessive stretch or momentum.','Shrugging the shoulders.'];meta.alternatives=['Cable Chest Fly','Dumbbell Fly','Machine Chest Fly']}
 else if(/pulldown|pull.?up|chin.?up/.test(n)){meta.pattern='pull';meta.secondary=['Biceps','Forearms'];meta.instructions=['Brace your torso and set the shoulders down away from the ears.','Pull the handle or body toward the upper chest with elbows driving down.','Return slowly until the arms are extended while maintaining control.'];meta.mistakes=['Swinging the torso to move the load.','Pulling behind the neck.','Shrugging at the top.'];meta.alternatives=['Assisted Pull-Up','Straight-Arm Pulldown','Dumbbell Pullover']}
 else if(/row/.test(n)){meta.pattern='row';meta.secondary=['Biceps','Rear Deltoids','Forearms'];meta.instructions=['Brace the torso and keep the spine neutral.','Drive the elbows back and draw the shoulder blades together.','Lower the handle slowly without rounding the back.'];meta.mistakes=['Jerking the torso.','Rounding the lower back.','Shrugging instead of driving the elbows.'];meta.alternatives=['Chest-Supported Row','Seated Cable Row','One-Arm Dumbbell Row']}
 else if(/squat|leg press|split squat/.test(n)){meta.pattern='squat';meta.primary=['Quadriceps','Glutes'];meta.secondary=['Hamstrings','Core'];meta.instructions=['Set feet in a stable stance and brace your trunk.','Bend at the hips and knees, tracking knees in line with the toes.','Descend only as far as you can maintain control and a stable spine.','Drive through the feet to stand without letting the knees collapse inward.'];meta.mistakes=['Knees collapsing inward.','Heels lifting unintentionally.','Losing trunk position or depth control.'];meta.alternatives=['Goblet Squat','Hack Squat','Step-Up']}
 else if(/deadlift|romanian/.test(n)){meta.pattern='hinge';meta.primary=['Hamstrings','Glutes'];meta.secondary=['Back','Core','Forearms'];meta.instructions=['Stand tall with the load close to the body.','Push the hips back with a slight knee bend while keeping the spine neutral.','Lower until you feel a hamstring stretch, then drive the hips forward to stand.'];meta.mistakes=['Rounding the lower back.','Letting the load drift away.','Turning the hinge into a squat.'];meta.alternatives=['Dumbbell Romanian Deadlift','Cable Pull-Through','Hip Hinge']}
 else if(/curl/.test(n)){meta.pattern='curl';meta.primary=[/wrist/.test(n)?'Forearms':'Biceps'];meta.secondary=['Forearms'];meta.instructions=['Keep the upper arm or forearm supported and wrists neutral unless the exercise targets the wrist.','Curl through a comfortable range without swinging.','Lower slowly to the starting position.'];meta.mistakes=['Swinging the torso.','Moving the elbows excessively.','Dropping the weight quickly.'];meta.alternatives=['Dumbbell Curl','Hammer Curl','Cable Curl']}
 else if(/triceps|pushdown|extension/.test(n)){meta.pattern='extension';meta.primary=['Triceps'];meta.secondary=['Shoulders'];meta.instructions=['Keep the upper arms steady and brace the torso.','Extend the elbows to move the handle while avoiding shoulder swing.','Return slowly until the triceps are stretched comfortably.'];meta.mistakes=['Flaring the elbows.','Leaning bodyweight into the movement.','Using momentum.'];meta.alternatives=['Overhead Dumbbell Extension','Close-Grip Push-Up','Cable Pushdown']}
 else if(/lateral raise|shoulder press|reverse butterfly|back dumbbell raise/.test(n)){meta.pattern='shoulder';meta.primary=['Shoulders'];meta.secondary=['Triceps','Upper Back'];meta.instructions=['Keep the ribcage stacked over the pelvis and shoulders relaxed.','Move the arms in the intended plane with a slight elbow bend.','Use a controlled tempo and avoid swinging.'];meta.mistakes=['Shrugging toward the ears.','Swinging the weights.','Using a load that shortens the range.'];meta.alternatives=['Dumbbell Lateral Raise','Machine Shoulder Press','Cable Rear-Delt Fly']}
 else if(/calf/.test(n)){meta.pattern='calf';meta.primary=['Calves'];meta.instructions=['Use a stable foot position and hold the stretch briefly at the bottom.','Rise onto the balls of the feet as high as comfortable.','Lower slowly without bouncing.'];meta.mistakes=['Bouncing through repetitions.','Using a partial range.','Letting the ankles roll outward.'];meta.alternatives=['Standing Calf Raise','Seated Calf Raise']}
 else if(/crunch|hanging leg|plank/.test(n)){meta.pattern='core';meta.primary=['Core'];meta.secondary=['Hip Flexors'];meta.instructions=['Brace the abdominal wall and keep the pelvis controlled.','Move slowly without swinging or arching the lower back.','Breathe steadily throughout the repetition or hold.'];meta.mistakes=['Using momentum.','Overarching the lower back.','Holding the breath unnecessarily.'];meta.alternatives=['Dead Bug','Reverse Crunch','Side Plank']}
 return meta;
}
function muscleMapSvg(muscles){
 const primaryLabels=(muscles?.primary||muscles||[]).map(m=>String(m).toLowerCase().replace(/[_-]/g,' '));
 const secondaryLabels=(muscles?.secondary||[]).map(m=>String(m).toLowerCase().replace(/[_-]/g,' '));
 const groups={
  chest:['chest','pectoralis','pectorals','pecs'],frontDelts:['front deltoid','anterior deltoid','deltoid anterior','shoulders'],sideDelts:['lateral deltoid','side deltoid','shoulders'],biceps:['biceps','brachialis','arms'],forearms:['forearm','wrist flexor','wrist extensor'],abs:['abs','rectus abdominis','abdominals','core'],obliques:['oblique','core'],quads:['quadriceps','rectus femoris','vastus'],calves:['calves','gastrocnemius','soleus'],
  traps:['trapezius','traps','back'],rearDelts:['rear deltoid','posterior deltoid','shoulders'],lats:['latissimus','lats','back'],triceps:['triceps','arms'],glutes:['glute','gluteus'],hamstrings:['hamstring','biceps femoris'],erectors:['erector spinae','spinal erector']
 };
 const match=(labels,k)=>labels.some(l=>groups[k].some(g=>l.includes(g)));
 const p=(k,d)=>{const cls=match(primaryLabels,k)?'primary-target':match(secondaryLabels,k)?'secondary-target':'';return '<path class="v6-muscle '+cls+'" d="'+d+'"/>'};
 return '<div class="v6-anatomy"><svg viewBox="0 0 300 230" role="img" aria-label="Front and back muscle silhouettes"><g transform="translate(8 5)">'+
 '<text x="70" y="12" class="v6-anatomy-label">FRONT</text><circle class="v6-body" cx="70" cy="31" r="12"/><path class="v6-body" d="M49 47 Q70 39 91 47 L101 87 91 120 86 151 82 214 58 214 54 151 49 120 39 87Z"/>'+
 p('frontDelts','M48 54 Q35 54 35 71 L48 79 55 57Z')+p('frontDelts','M92 54 Q105 54 105 71 L92 79 85 57Z')+p('chest','M51 58 Q70 49 89 58 L86 82 Q70 92 54 82Z')+p('biceps','M38 77 L29 112 39 118 50 82Z')+p('biceps','M102 77 L111 112 101 118 90 82Z')+p('forearms','M29 119 L24 154 34 157 40 121Z')+p('forearms','M111 119 L116 154 106 157 100 121Z')+p('abs','M55 87 L85 87 82 127 58 127Z')+p('obliques','M49 88 L56 91 54 123 47 119Z')+p('obliques','M91 88 L84 91 86 123 93 119Z')+p('quads','M55 130 L68 130 65 177 54 177Z')+p('quads','M72 130 L85 130 86 177 75 177Z')+p('calves','M56 181 L66 181 65 211 57 211Z')+p('calves','M75 181 L85 181 83 211 75 211Z')+'</g><g transform="translate(153 5)"><text x="70" y="12" class="v6-anatomy-label">BACK</text><circle class="v6-body" cx="70" cy="31" r="12"/><path class="v6-body" d="M49 47 Q70 39 91 47 L101 87 91 120 86 151 82 214 58 214 54 151 49 120 39 87Z"/>'+
 p('traps','M54 52 L70 47 86 52 83 75 70 82 57 75Z')+p('rearDelts','M48 55 Q35 55 35 72 L49 80 56 59Z')+p('rearDelts','M92 55 Q105 55 105 72 L91 80 84 59Z')+p('lats','M55 78 L85 78 91 111 70 130 49 111Z')+p('triceps','M38 79 L29 112 39 118 50 83Z')+p('triceps','M102 79 L111 112 101 118 90 83Z')+p('forearms','M29 119 L24 154 34 157 40 121Z')+p('forearms','M111 119 L116 154 106 157 100 121Z')+p('erectors','M66 82 L74 82 76 126 70 135 64 126Z')+p('glutes','M51 128 Q70 120 89 128 L86 151 70 157 54 151Z')+p('hamstrings','M54 155 L68 155 65 180 54 180Z')+p('hamstrings','M72 155 L86 155 86 180 75 180Z')+p('calves','M56 182 L66 182 65 211 57 211Z')+p('calves','M75 182 L85 182 83 211 75 211Z')+'</g></svg><div class="v6-anatomy-legend"><span><i class="primary"></i>Primary target</span><span><i class="secondary"></i>Secondary target</span></div></div>';
}
function exerciseIllustrationSvg(pattern){
 const extras={press:'<path d="M34 48 H154 M42 39 V57 M146 39 V57 M64 78 L64 48 M124 76 L124 48" stroke="#9aa8b5" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M75 38 V18 M68 25 L75 18 82 25" stroke="#c8ff55" stroke-width="3" fill="none"/>',fly:'<path d="M35 52 L65 78 M153 52 L124 76 M28 45 L40 59 M160 45 L148 59" stroke="#9aa8b5" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M65 78 Q94 28 124 76" stroke="#c8ff55" stroke-width="3" fill="none" stroke-dasharray="5 5"/>',pull:'<path d="M35 18 H153 M45 18 V30 M143 18 V30 M94 18 V46" stroke="#9aa8b5" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M80 42 L94 55 108 42" stroke="#c8ff55" stroke-width="3" fill="none"/>',row:'<path d="M35 150 H153 M52 150 L66 110 M66 110 L112 92 M112 92 L133 116 M112 92 L129 62" stroke="#9aa8b5" stroke-width="5" fill="none" stroke-linecap="round"/>',squat:'<path d="M55 155 H133 M70 155 L77 119 M77 119 L112 119 M112 119 L128 155" stroke="#9aa8b5" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M94 42 L94 90 M94 58 L70 77 M94 58 L118 77 M94 90 L78 116 M94 90 L112 116" stroke="#c8ff55" stroke-width="5" fill="none" stroke-linecap="round"/>',hinge:'<path d="M42 152 H145 M94 50 L70 90 112 108 130 146 M70 90 L53 132 M70 90 L110 70" stroke="#c8ff55" stroke-width="5" fill="none" stroke-linecap="round"/>',curl:'<path d="M94 42 L94 96 M94 57 L65 78 58 53 M94 57 L124 76 M94 96 L72 140 M94 96 L116 140 M47 46 H68" stroke="#c8ff55" stroke-width="5" fill="none" stroke-linecap="round"/>',extension:'<path d="M94 42 L94 96 M94 57 L65 78 M94 57 L124 76 135 48 M94 96 L72 140 M94 96 L116 140" stroke="#c8ff55" stroke-width="5" fill="none" stroke-linecap="round"/>',shoulder:'<path d="M94 42 L94 96 M94 57 L65 28 M94 57 L124 28 M94 96 L72 140 M94 96 L116 140" stroke="#c8ff55" stroke-width="5" fill="none" stroke-linecap="round"/>',calf:'<path d="M94 42 L94 96 M94 57 L65 78 M94 57 L124 76 M94 96 L80 143 80 154 M94 96 L108 143 108 154 M69 157 H91 M97 157 H119" stroke="#c8ff55" stroke-width="5" fill="none" stroke-linecap="round"/>',core:'<path d="M94 42 L94 96 M94 57 L65 78 M94 57 L124 76 M94 96 L72 140 M94 96 L116 140 M72 84 Q94 68 116 84" stroke="#c8ff55" stroke-width="5" fill="none" stroke-linecap="round"/>'};
 const figure='<circle cx="94" cy="28" r="12" fill="none" stroke="#c8ff55" stroke-width="4"/><path d="M94 42 L94 96 M94 57 L65 78 M94 57 L124 76 M94 96 L72 140 M94 96 L116 140" fill="none" stroke="#c8ff55" stroke-width="5" stroke-linecap="round"/>';
 return '<svg viewBox="0 0 190 180" role="img" aria-label="Original exercise movement illustration"><path d="M12 160 H178" stroke="#64717b" stroke-width="2" stroke-dasharray="4 5"/>'+figure+(extras[pattern]||extras.press)+'</svg>';
}
function youtubeVideoId(value){
 try{const url=new URL(String(value||'').trim());if(!['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com','youtube-nocookie.com'].includes(url.hostname))return '';let id='';if(url.hostname.includes('youtu.be'))id=url.pathname.split('/').filter(Boolean)[0]||'';else if(url.pathname==='/watch')id=url.searchParams.get('v')||'';else if(/^\/(embed|shorts)\//.test(url.pathname))id=url.pathname.split('/')[2]||'';return /^[A-Za-z0-9_-]{11}$/.test(id)?id:''}catch(e){return ''}
}
function exerciseVideoMatch(name){
 const records=[...(window.GYMLOG_VIDEO_EXERCISES||[]),...(window.GYMLOG_SHORT_VIDEO_EXERCISES||[])],q=normalizeExerciseName(name);
 if(!q)return null;
 const tokens=value=>normalizeExerciseName(value).split(' ').filter(t=>t&&!['the','with','and','for','on','a','an','by','machine','exercise','variation','version'].includes(t));
 const variants=records.map(record=>({record,names:[record.name,...(record.aliases||[])],norms:[record.name,...(record.aliases||[])].map(normalizeExerciseName)}));
 for(const item of variants){if(item.norms.includes(q))return {...item.record,matchType:'exact'}}
 const stop=new Set(['barbell','dumbbell','cable','machine','smith','plate','loaded','selectorized','single','arm','one','two','hand','grip','wide','close','neutral','underhand','overhand','reverse','alternating','seated','standing','lying','incline','decline','flat','bench','supported','support','chest','back','front','rear','high','low','rope','straight','bent','over','weighted','bodyweight','resistance','band','stability','ball','swiss','medicine']);
 const movementTokens=tokens(q).filter(t=>!stop.has(t));
 let best=null,bestScore=0,second=0;
 for(const item of variants){for(const norm of item.norms){
  const candidate=tokens(norm),shared=movementTokens.filter(t=>candidate.includes(t));
  const movementScore=movementTokens.length?shared.length/movementTokens.length:0;
  const overlap=shared.length/Math.max(1,new Set([...movementTokens,...candidate.filter(t=>!stop.has(t))]).size);
  const equipmentMatch=tokens(q).some(t=>candidate.includes(t)&&stop.has(t))?0.08:0;
  const score=movementScore*0.72+overlap*0.28+equipmentMatch;
  if(score>bestScore){second=bestScore;bestScore=score;best={...item.record,matchType:'related',matchScore:score}}else if(score>second)second=score;
 }}
 if(bestScore>=0.52&&bestScore-second>=0.06)return best;
 return null;
}
function openExerciseTutorial(name){
 state.exerciseTutorials=state.exerciseTutorials||{};
 const saved=state.exerciseTutorials[name]||'',id=youtubeVideoId(saved),match=exerciseVideoMatch(name);
 const exercise=libraryItems().find(z=>z.name===name),asset=exercise?repdbMatch(exercise):null;
 const imageStart=repdbImage(asset,'start'),imagePeak=repdbImage(asset,'peak'),imageMain=repdbImage(asset,'main');
 const imageMarkup=(imageStart||imagePeak||imageMain)?'<div class="v13-exercise-images">'+(imageStart?'<figure><img src="'+escapeHtml(imageStart)+'" alt="'+escapeHtml(name)+' starting position" loading="lazy"><figcaption>START</figcaption></figure>':'')+(imagePeak?'<figure><img src="'+escapeHtml(imagePeak)+'" alt="'+escapeHtml(name)+' movement position" loading="lazy"><figcaption>MOVEMENT</figcaption></figure>':'')+(!imageStart&&!imagePeak&&imageMain?'<figure><img src="'+escapeHtml(imageMain)+'" alt="'+escapeHtml(name)+'" loading="lazy"><figcaption>REFERENCE</figcaption></figure>':'')+'</div>':'<div class="v13-image-unavailable">No reference picture is available for this exercise yet.</div>';

 const model=match?(match.videos&&match.videos.male?'male':'female'):'male';
 const videoUrl=match&&match.videos?match.videos[model]:'';
 const poster=match&&match.thumbnails?match.thumbnails[model]||match.thumbnails.male||match.thumbnails.female:'';
 const searchUrl='https://www.youtube.com/results?search_query='+encodeURIComponent(name+' exercise tutorial proper form');
 $('exerciseModalTitle').textContent=name;$('exerciseModalSubtitle').textContent='Video tutorial';
 const player=id?'<div class="v10-video-frame"><iframe src="https://www.youtube-nocookie.com/embed/'+id+'?rel=0" title="'+escapeHtml(name)+' tutorial video" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>':videoUrl?'<div class="v10-video-frame"><video controls playsinline preload="metadata" poster="'+escapeHtml(poster)+'"><source src="'+escapeHtml(videoUrl)+'" type="video/mp4">Your browser does not support this video.</video></div>':'<div class="v10-video-empty"><div class="v10-video-icon">'+ic('play',1)+'</div><b>No video available yet</b><p>Use these reference pictures to check the exercise positions.</p>'+imageMarkup+'<a class="btn" href="'+searchUrl+'" target="_blank" rel="noopener">Find a tutorial on YouTube'+ic('external')+'</a></div>';
 $('exerciseModalBody').innerHTML='<section class="v10-tutorial-panel">'+player+(videoUrl&&!id?'<small class="v10-video-source">Matched exercise demonstration · duration is shown by the player when loaded</small>':'')+'<div class="v10-video-link"><label for="tutorialUrl">'+(id?'Saved YouTube tutorial':'Add your own YouTube tutorial (optional)')+'</label><div><input id="tutorialUrl" type="url" inputmode="url" autocomplete="url" placeholder="https://www.youtube.com/shorts/..." value="'+escapeHtml(saved)+'"><button type="button" class="btn primary" id="saveTutorialUrl">Save link</button></div><small>Shorts, standard YouTube and youtu.be links are supported. Your saved link takes priority over the built-in demo.</small></div>'+(id?'<div class="v10-video-actions"><a class="text-btn" href="'+searchUrl+'" target="_blank" rel="noopener">Find a different tutorial'+ic('external')+'</a><button type="button" class="text-btn" id="removeTutorialUrl">Remove saved link</button></div>':'')+'<small class="v10-video-source">Exercise video dataset: <a href="https://github.com/harshvishu/free-exercise-db-with-videos" target="_blank" rel="noopener">Free Exercise DB with Videos</a> · MIT-licensed dataset</small></section>';
 $('saveTutorialUrl').onclick=()=>{const raw=$('tutorialUrl').value.trim();if(!raw){showToast('Paste a YouTube video link first.');return}if(!youtubeVideoId(raw))return showToast('Enter a valid YouTube video link.');state.exerciseTutorials=state.exerciseTutorials||{};state.exerciseTutorials[name]=raw;if(!save())return;openExerciseTutorial(name);showToast('Tutorial saved for '+name+'.')};
 $('removeTutorialUrl')?.addEventListener('click',()=>{delete state.exerciseTutorials[name];save();openExerciseTutorial(name);showToast('Saved tutorial removed.')});
 $('exerciseModal').classList.remove('hidden');
}
function openExerciseDetails(name){
 const x=libraryItems().find(z=>z.name===name);if(!x)return;
 const asset=repdbMatch(x),ev=exerciseEvidence(x),primary=asset?asset.primary_muscles.map(muscleDisplay):x.primary,secondary=asset?asset.secondary_muscles.map(muscleDisplay):x.secondary;
 $('exerciseModalTitle').textContent=x.name;$('exerciseModalSubtitle').textContent=x.muscle+' · '+x.equipment;
 const instructions=asset&&asset.instructions_en&&asset.instructions_en.length?asset.instructions_en:x.instructions;
 const tips=asset&&asset.tips_en&&asset.tips_en.length?asset.tips_en:x.mistakes;
 const muscles={primary,secondary};
 const community=communitySummary(x.name);
 $('exerciseModalBody').innerHTML='<div class="v6-detail-layout"><div class="v6-detail-main"><section class="v6-info-panel"><div class="v6-section-kicker">Movement details</div><div class="v6-muscle-panel"><div><b>Target muscle map</b><small>'+(asset?'Based on RepDB primary and secondary muscle metadata.':'Estimated from GYMLOG movement classification; verify against your technique.')+'</small></div>'+muscleMapSvg(muscles)+'</div><div class="v6-section-kicker">Coaching</div><h3>How to perform</h3><ol>'+instructions.map(t=>'<li>'+escapeHtml(t)+'</li>').join('')+'</ol><h3>Coaching cues</h3><ul>'+tips.map(t=>'<li>'+escapeHtml(t)+'</li>').join('')+'</ul></section></div><aside class="v6-detail-side"><section class="v6-score-card"><div class="v6-section-kicker">Selection guide</div><div class="v6-score">'+ev.fit+'<small>/100</small></div><b>'+ev.label+'</b><p>'+ev.explanation+'</p><div class="v6-evidence-line"><span>Research confidence</span><b>'+ev.confidence+'</b></div><small class="v6-disclaimer">This is a transparent practical-fit heuristic, not a clinical ranking or a measured hypertrophy effect.</small></section><section class="v6-info-panel"><h3>Muscles involved</h3><div class="v6-muscle-tags">'+primary.map(m=>'<span class="primary">'+escapeHtml(m)+' · primary</span>').join('')+secondary.map(m=>'<span>'+escapeHtml(m)+' · secondary</span>').join('')+'</div><div class="v6-fact-grid"><div><small>EQUIPMENT</small><b>'+escapeHtml(x.equipment)+'</b></div><div><small>LEVEL</small><b>'+escapeHtml(x.difficulty)+'</b></div><div><small>DEFAULT PLAN</small><b>'+x.sets+' × '+x.min+'–'+x.max+'</b></div><div><small>MECHANIC</small><b>'+escapeHtml(asset?.mechanic||x.pattern)+'</b></div></div></section><section class="v6-info-panel"><h3>What research supports</h3><p>Progressive resistance training reliably improves strength and muscle size. Research supports choosing movements you can perform consistently and progressively overload; it does not establish a universal winner for every muscle or person.</p><p>Exercise variation and range of motion can influence regional adaptations, but findings differ by muscle and movement.</p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/" target="_blank" rel="noopener">ACSM evidence overview ↗</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/35438660/" target="_blank" rel="noopener">Exercise variation review ↗</a></section><section class="v6-info-panel"><h3>Community feedback</h3><div class="v6-community-score">'+(community.count?community.average.toFixed(1)+' / 5':'Not rated yet')+'</div><p>'+community.count+' ratings saved on this device. Ratings are private and are not represented as internet-wide feedback.</p><div class="v6-community-note"><b>What lifters discuss online</b><p>Community threads show mixed preferences: many lifters combine machines and free weights, choosing based on comfort, stability, available equipment and progression. These are anecdotes, not effectiveness trials.</p><a href="https://www.reddit.com/r/workout/comments/1mly4qk/is_there_a_difference_between_machines_and_free/" target="_blank" rel="noopener">Read discussion ↗</a> · <a href="https://www.reddit.com/r/naturalbodybuilding/comments/1oix50a/how_much_does_exercise_selection_actually_matter/" target="_blank" rel="noopener">Exercise selection discussion ↗</a></div><div class="v6-rate-row"><label for="exerciseRating">Your rating</label><select id="exerciseRating"><option value="">Rate this movement</option><option value="5">5 · Excellent</option><option value="4">4 · Very good</option><option value="3">3 · Good</option><option value="2">2 · Fair</option><option value="1">1 · Poor</option></select></div><button class="btn" id="saveExerciseRating">Save rating</button></section><section class="v6-info-panel"><h3>Alternatives</h3><ul>'+x.alternatives.map(t=>'<li>'+escapeHtml(t)+'</li>').join('')+'</ul></section><div class="exercise-dialog-actions"><button class="btn" data-modal-tutorial="'+escapeHtml(x.name)+'">'+ic('play',1)+'Watch tutorial</button><button class="btn primary" data-modal-add="'+escapeHtml(x.name)+'">'+ic('plus')+'Add to current day</button><button class="btn" data-modal-fav="'+escapeHtml(x.name)+'">'+((state.libraryFavorites||[]).includes(x.name)?ic('star',1)+'Saved':ic('star')+'Favorite')+'</button></div></aside></div><p class="v6-attribution">Exercise data and anatomy metadata by <a href="https://repdb.co/" target="_blank" rel="noopener">RepDB</a> · <a href="https://github.com/RepDB/exercise-dataset" target="_blank" rel="noopener">dataset and license</a>.</p>';
 $('exerciseModalBody').querySelector('[data-modal-add]').onclick=()=>addLibraryExercise(x.name);$('exerciseModalBody').querySelector('[data-modal-tutorial]').onclick=()=>openExerciseTutorial(x.name);
 $('exerciseModalBody').querySelector('[data-modal-fav]').onclick=()=>{toggleLibraryFavorite(x.name);openExerciseDetails(x.name)};
 $('saveExerciseRating').onclick=()=>{const v=Number($('exerciseRating').value);if(!v)return showToast('Choose a rating first.');state.exerciseRatings=state.exerciseRatings||{};state.exerciseRatings[x.name]=v;save();openExerciseDetails(x.name);showToast('Your private rating was saved.')};
 $('exerciseModal').classList.remove('hidden');
}

function toggleLibraryFavorite(name){state.libraryFavorites=state.libraryFavorites||[];const i=state.libraryFavorites.indexOf(name);if(i>=0)state.libraryFavorites.splice(i,1);else state.libraryFavorites.push(name);save();renderLibrary()}
function addLibraryExercise(name){
 const x=libraryItems().find(z=>z.name===name);if(!x)return;
 if(days[day].rest){showToast('Choose a training day before adding an exercise.');return}
 const ex={id:uid(),name:x.name,sets:x.sets||3,min:x.min||8,max:x.max||12,initial:[],muscle:x.muscle,equipment:x.equipment,unit:x.unit||'reps',rest:x.rest||90,superset:''};
 days[day].items.push(ex);save();render();showToast(x.name+' added to '+days[day].name+'.');
 $('exerciseModal').classList.add('hidden');setTab('workout');
}
function createCustomExercise(){
 const name=prompt('Custom exercise name');if(!name||!name.trim())return;
 if(libraryItems().some(x=>x.name.toLowerCase()===name.trim().toLowerCase()))return showToast('That exercise is already in your library.');
 const muscle=prompt('Primary muscle group','Chest')||'Other',equipment=prompt('Equipment','Dumbbell')||'Other';
 const sets=Number(prompt('Default sets','3')),min=Number(prompt('Minimum reps','8')),max=Number(prompt('Maximum reps','12'));
 if(!Number.isInteger(sets)||sets<1||sets>20||!Number.isInteger(min)||min<1||!Number.isInteger(max)||max<min)return showToast('Check your set and rep values.');
 state.customExercises=state.customExercises||[];state.customExercises.push({id:uid(),name:name.trim(),muscle,equipment,sets,min,max,unit:'reps',rest:90,initial:[]});save();renderLibrary();showToast('Custom exercise saved to your library.');
}
function renderLibrary(){
 // Text-only library: the catalogue remains usable even when optional RepDB data is offline.
 const all=libraryItems(),muscles=['All',...new Set(all.map(x=>x.muscle))],equipment=['All',...new Set(all.map(x=>x.equipment))];
 $('muscleFilters').innerHTML=muscles.map(m=>'<button type="button" class="filter-chip '+(filter===m?'active':'')+'" data-filter="'+escapeHtml(m)+'" aria-pressed="'+(filter===m)+'">'+escapeHtml(m)+'</button>').join('');
 $('muscleFilters').querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;renderLibrary()});
 const ef=$('equipmentFilter'),current=ef.value;ef.innerHTML=equipment.map(x=>'<option value="'+escapeHtml(x)+'">'+escapeHtml(x==='All'?'All equipment':x)+'</option>').join('');ef.value=equipment.includes(current)?current:'All';
 const q=$('librarySearch').value.trim().toLowerCase(),favoritesOnly=$('favoritesOnly').classList.contains('active'),favorites=state.libraryFavorites||[],sort=$('librarySort')?.value||'recommended',difficulty=$('difficultyFilter').value;
 let matches=all.filter(x=>(filter==='All'||x.muscle===filter)&&(ef.value==='All'||x.equipment===ef.value)&&(difficulty==='All'||x.difficulty===difficulty)&&(!favoritesOnly||favorites.includes(x.name))&&(x.name.toLowerCase().includes(q)||x.muscle.toLowerCase().includes(q)||x.equipment.toLowerCase().includes(q)||x.primary.some(m=>String(m).toLowerCase().includes(q))));
 if(sort==='alpha')matches.sort((a,b)=>a.name.localeCompare(b.name));
 else matches.sort((a,b)=>exerciseEvidence(b).fit-exerciseEvidence(a).fit||a.name.localeCompare(b.name));
 const activeFilters=filter!=='All'||ef.value!=='All'||difficulty!=='All'||favoritesOnly||!!q;
 $('libraryCount').textContent=matches.length+' of '+all.length+' exercises'+(exerciseVisualStatus==='loading'?' · details syncing':exerciseVisualStatus==='unavailable'?' · offline catalogue':'');
 $('clearLibrarySearch').classList.toggle('hidden',!q);
 $('clearLibraryFilters').classList.toggle('hidden',!activeFilters);
 $('favoritesOnly').classList.toggle('active',favoritesOnly);$('favoritesOnly').setAttribute('aria-pressed',String(favoritesOnly));
 $('libraryList').innerHTML=matches.map(x=>{
  const ev=exerciseEvidence(x),saved=favorites.includes(x.name);
  return '<article class="library-item v7-library-card"><div class="v7-library-card-top"><div class="lib-icon" aria-hidden="true">'+escapeHtml(x.muscle.slice(0,2).toUpperCase())+'</div><div class="lib-info"><b>'+escapeHtml(x.name)+'</b><span>'+escapeHtml(x.muscle)+' · '+escapeHtml(x.equipment)+'</span></div><button type="button" class="v7-favorite '+(saved?'is-saved':'')+'" data-fav="'+escapeHtml(x.name)+'" aria-label="'+(saved?'Remove from':'Add to')+' favorites" aria-pressed="'+saved+'">'+ic('star')+'</button></div><div class="v7-library-meta"><span>'+escapeHtml(x.difficulty)+'</span><span>'+x.sets+' sets · '+x.min+'–'+x.max+' reps</span><span>'+ev.fit+'/100 fit</span></div><div class="v7-library-actions"><button type="button" class="btn" data-detail="'+escapeHtml(x.name)+'">Details</button><button type="button" class="btn primary" data-add="'+escapeHtml(x.name)+'">'+ic('plus')+'Add to plan</button></div></article>';
 }).join('')||'<div class="empty-state v7-empty"><b>No exercises found</b><span>Try another search or clear your filters.</span><button type="button" class="btn" id="resetLibraryEmpty">Reset search and filters</button></div>';
 $('libraryList').querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>openExerciseDetails(b.dataset.detail));
 $('libraryList').querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>toggleLibraryFavorite(b.dataset.fav));
 $('libraryList').querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>addLibraryExercise(b.dataset.add));
 $('resetLibraryEmpty')?.addEventListener('click',resetLibraryFilters);
}
function resetLibraryFilters(){
 filter='All';$('librarySearch').value='';$('equipmentFilter').value='All';$('difficultyFilter').value='All';$('favoritesOnly').classList.remove('active');renderLibrary();
}
function completedWorkingSets(since=0){
 const out=[];
 state.history.forEach(h=>{
  const stamp=Number(h.timestamp)||new Date(h.date).getTime();
  if(!Number.isFinite(stamp)||stamp<since)return;
  (h.details||[]).forEach(x=>{
   const routine=allExercises().find(e=>e.name===x.exercise),reps=Number(x.reps),weight=Number(x.weight);
   if(!x.done||(x.setType||'working')!=='working'||!Number.isFinite(reps)||reps<1||routine&&routine.unit==='sec')return;
   const loaded=Number.isFinite(weight)&&weight>0&&!(routine&&routine.equipment==='Bodyweight');
   out.push({exercise:x.exercise,muscle:x.muscle||(routine&&routine.muscle)||'Other',weight:loaded?weight:0,reps,loaded,volume:loaded?weight*reps:0,timestamp:stamp,date:new Date(stamp),e1rm:loaded&&reps<=10?weight*(1+reps/30):null});
  });
 });
 return out;
}
function validWorkingSets(since=0){return completedWorkingSets(since).filter(x=>x.loaded)}
function renderOverallProgress(completed,loaded){
 const now=Date.now(),dayMs=86400000,from30=now-30*dayMs,from60=now-60*dayMs;
 const sessions=state.history.map(h=>({h,t:Number(h.timestamp)||new Date(h.date).getTime()})).filter(x=>Number.isFinite(x.t)).sort((a,b)=>a.t-b.t);
 const recent=sessions.filter(x=>x.t>=from30),prior=sessions.filter(x=>x.t>=from60&&x.t<from30),recentSets=completed.filter(x=>x.timestamp>=from30),recentLoaded=loaded.filter(x=>x.timestamp>=from30);
 const recentVolume=recentLoaded.reduce((n,x)=>n+x.volume,0),priorVolume=loaded.filter(x=>x.timestamp>=from60&&x.timestamp<from30).reduce((n,x)=>n+x.volume,0);
 const days=new Set(recent.map(x=>new Date(x.t).toDateString())).size,delta=(a,b)=>b?Math.round((a-b)/b*100):null;
 $('overallSessions').textContent=recent.length;$('overallSets').textContent=recentSets.length;$('overallVolume').textContent=Math.round(recentVolume).toLocaleString()+' '+unit();$('overallDays').textContent=days+' / 30';
 const sd=delta(recent.length,prior.length),vd=delta(recentVolume,priorVolume);
 $('overallSessionsNote').textContent=sd===null?'No previous 30-day baseline':(sd>=0?'+':'')+sd+'% vs previous 30 days';
 $('overallVolumeNote').textContent=vd===null?'No previous 30-day baseline':(vd>=0?'+':'')+vd+'% vs previous 30 days';
 const active=new Set(sessions.map(x=>new Date(x.t).toDateString()));let streak=0,cursor=new Date();cursor.setHours(0,0,0,0);if(!active.has(cursor.toDateString()))cursor.setDate(cursor.getDate()-1);while(active.has(cursor.toDateString())&&streak<365){streak++;cursor.setDate(cursor.getDate()-1)}$('overallStreak').textContent=streak+' day'+(streak===1?'':'s');
 const weeks=[];for(let i=7;i>=0;i--){const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-start.getDay()-i*7);const end=start.getTime()+7*dayMs;const sets=completed.filter(x=>x.timestamp>=start.getTime()&&x.timestamp<end),vol=loaded.filter(x=>x.timestamp>=start.getTime()&&x.timestamp<end).reduce((n,x)=>n+x.volume,0),count=sessions.filter(x=>x.t>=start.getTime()&&x.t<end).length;weeks.push({label:start.toLocaleDateString(undefined,{month:'short',day:'numeric'}),sets:sets.length,volume:vol,sessions:count})}
 const peak=Math.max(1,...weeks.map(x=>x.volume));
 $('overallTrend').innerHTML='<div class="overall-bars">'+weeks.map(x=>'<div class="overall-week"><div class="overall-bar-value">'+(x.volume?Math.round(x.volume/100)/10+'k':'—')+'</div><div class="overall-bar-track"><span style="height:'+Math.max(x.volume?4:0,x.volume/peak*100)+'%"></span></div><b>'+x.label+'</b><small>'+x.sessions+' sess.</small></div>').join('')+'</div><div class="chart-legend"><span><i></i> Weekly loaded volume ('+unit()+')</span><span>Session count shown below each week</span></div>';
 const balance={};recentSets.forEach(x=>balance[x.muscle]=(balance[x.muscle]||0)+1);const maxBalance=Math.max(1,...Object.values(balance));
 $('overallBalance').innerHTML=Object.keys(balance).length?Object.entries(balance).sort((a,b)=>b[1]-a[1]).map(([m,n])=>'<div class="balance-row"><span>'+escapeHtml(m)+'</span><div><i style="width:'+(n/maxBalance*100)+'%"></i></div><b>'+n+'</b></div>').join(''):'<div class="chart-empty">Log completed working sets to build your muscle-group overview.</div>';
 const totalVol=loaded.reduce((n,x)=>n+x.volume,0),totalSets=completed.length,avg=recent.length?Math.round(recent.reduce((n,x)=>n+(Number(x.h.duration)||0),0)/recent.length/60):0;
 $('overallSummary').textContent=state.history.length?state.history.length+' total sessions · '+totalSets.toLocaleString()+' completed working sets · '+Math.round(totalVol).toLocaleString()+' '+unit()+' total loaded volume · '+avg+' min average session over the last 30 days.':'Your overall training summary will appear after your first completed workout.';
}
function addMeasurement(){
 const fields=[['bodyWeight','Body weight (kg)'],['waist','Waist (cm)'],['chest','Chest (cm)'],['arm','Arm (cm)']],entry={timestamp:Date.now(),date:new Date().toLocaleDateString()};
 for(const [key,label] of fields){
  const raw=prompt(label+' — enter a value, or leave blank to skip:');
  if(raw===null)return;
  if(raw.trim()==='')continue;
  const value=Number(raw.replace(',','.'));
  if(!Number.isFinite(value)||value<=0||value>500){showToast('Please enter a valid positive measurement.');return}
  entry[key]=Math.round(value*10)/10;
 }
 if(!fields.some(([key])=>entry[key]!==undefined)){showToast('No measurements added.');return}
 state.measurements=Array.isArray(state.measurements)?state.measurements:[];
 state.measurements.push(entry);
 if(!save()){state.measurements.pop();return}
 renderProgress();showToast('Body check-in saved.');
}
function renderMeasurementTrend(){
 const metric=$('measurementMetric')?.value||'bodyWeight',labels={bodyWeight:['Body weight','kg'],waist:['Waist','cm'],chest:['Chest','cm'],arm:['Arm','cm']},[label,suffix]=labels[metric];
 const points=(state.measurements||[]).filter(x=>Number.isFinite(Number(x[metric]))&&Number(x[metric])>0).slice().sort((a,b)=>(Number(a.timestamp)||new Date(a.date).getTime())-(Number(b.timestamp)||new Date(b.date).getTime())).slice(-12);
 const host=$('measurementTrend');
 if(!points.length){host.innerHTML='<div class="chart-empty">Add check-ins to see your '+label.toLowerCase()+' trend.</div>';return}
 const values=points.map(x=>Number(x[metric])),min=Math.min(...values),max=Math.max(...values),range=Math.max(1,max-min),width=320,height=132,pad=16;
 const coords=values.map((v,i)=>((pad+i*(width-2*pad)/Math.max(1,values.length-1))+','+(height-pad-(v-min)/range*(height-2*pad))));
 const first=values[0],last=values[values.length-1],delta=last-first;
 host.innerHTML='<div class="measurement-trend-summary"><b>'+escapeHtml(label)+': '+last.toFixed(1)+' '+suffix+'</b><span>'+(points.length>1?((delta>0?'+':'')+delta.toFixed(1)+' '+suffix+' since first shown check-in'):'One check-in logged')+'</span></div>'+(points.length>1?lineChart(coords,label+' trend over the last '+points.length+' check-ins',320,132,16):'<div class="chart-empty">Add another check-in to see a trend.</div>')+'<div class="chart-axis-note">Last '+points.length+' check-ins · '+suffix+'</div>';
}
function lineChart(coords,label,W,H,pad){
 // Line + soft area + three guide lines; colours come from CSS so plate finishes apply.
 const pts=coords.map(p=>p.split(',').map(Number)),base=H-pad,area='M'+pts[0][0]+' '+base+' L'+pts.map(p=>p[0]+' '+p[1]).join(' L')+' L'+pts[pts.length-1][0]+' '+base+' Z',last=pts[pts.length-1];
 return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+escapeHtml(label)+'">'+[pad,H/2,base].map(y=>'<line class="chart-grid" x1="0" x2="'+W+'" y1="'+y+'" y2="'+y+'"/>').join('')+'<path class="chart-area" d="'+area+'"/><polyline class="chart-line" points="'+coords.join(' ')+'"/>'+pts.slice(0,-1).map(p=>'<circle class="chart-dot" cx="'+p[0]+'" cy="'+p[1]+'" r="3"/>').join('')+'<circle class="chart-dot last" cx="'+last[0]+'" cy="'+last[1]+'" r="5"/></svg>';
}
function renderProgress(){
 const previous=$('progressSelect').value,names=[...new Set(allExercises().map(x=>x.name))];
 $('progressSelect').innerHTML=names.map(n=>'<option>'+escapeHtml(n)+'</option>').join('');
 if(names.includes(previous))$('progressSelect').value=previous;
 const name=$('progressSelect').value,all=validWorkingSets(),completed=completedWorkingSets(),logs=all.filter(x=>x.exercise===name),exerciseSets=completed.filter(x=>x.exercise===name);
 renderOverallProgress(completed,all);
 const bestLoad=logs.reduce((m,x)=>Math.max(m,x.weight),0),bestReps=exerciseSets.reduce((m,x)=>Math.max(m,x.reps),0);
 const estimates=logs.filter(x=>x.e1rm!==null),bestE1rm=estimates.reduce((m,x)=>Math.max(m,x.e1rm),0);
 $('prValue').textContent=bestLoad?bestLoad+' '+unit():'—';$('prName').textContent=name||'Select an exercise';
 $('progressSets').textContent=all.length;$('progressSessions').textContent=state.history.length;
 $('estimatedOneRm').textContent=bestE1rm?bestE1rm.toFixed(1)+' '+unit():'—';
 $('bestReps').textContent=bestReps||'—';
 const cutoff7=Date.now()-7*86400000,cutoff30=Date.now()-30*86400000;
 const week=all.filter(x=>x.timestamp>=cutoff7),month=all.filter(x=>x.timestamp>=cutoff30),weekSets=completed.filter(x=>x.timestamp>=cutoff7);
 $('weeklyVolume').textContent=Math.round(week.reduce((n,x)=>n+x.volume,0)).toLocaleString()+' '+unit();
 $('monthlyVolume').textContent=Math.round(month.reduce((n,x)=>n+x.volume,0)).toLocaleString()+' '+unit();
 $('weeklyWorkingSets').textContent=weekSets.length;
 const useEstimates=estimates.length>=2,points=(useEstimates?logs.filter(x=>x.e1rm!==null):logs).slice(-12),width=320,height=132,pad=14,values=points.map(x=>useEstimates?x.e1rm:x.weight),maxVal=Math.max(1,...values),minVal=Math.min(0,...values),range=Math.max(1,maxVal-minVal);
 const coords=values.map((v,i)=>((pad+i*(width-2*pad)/Math.max(1,values.length-1))+','+(height-pad-(v-minVal)/range*(height-2*pad))));
 $('chart').innerHTML=points.length>1?lineChart(coords,useEstimates?'Estimated one rep max trend':'Logged load trend',320,132,14)+'<div class="chart-axis-note">'+(useEstimates?'Estimated 1RM (Epley) · last 12 working sets':'Logged load · last 12 working sets')+'</div>':'<div class="chart-empty">Log at least two completed working sets to see your trend.</div>';
 const selectedHistory=completed.filter(x=>x.exercise===name).slice().sort((a,b)=>b.timestamp-a.timestamp).slice(0,12);
 $('exerciseHistory').innerHTML=selectedHistory.length?selectedHistory.map(x=>'<div class="exercise-history-row"><span><b>'+escapeHtml(x.date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}))+'</b><small>'+escapeHtml(x.muscle)+' · '+(x.loaded?escapeHtml(x.weight)+' '+unit():'Bodyweight')+'</small></span><strong>'+x.reps+' reps</strong><em>'+(x.e1rm?('e1RM '+x.e1rm.toFixed(1)+' '+unit()):'Working set')+'</em></div>').join(''):'<div class="empty-inline">No saved working-set history for this exercise yet.</div>';
 const records={};all.forEach(x=>{const r=records[x.exercise]||(records[x.exercise]={load:0,reps:0,e1rm:0,muscle:x.muscle});r.load=Math.max(r.load,x.weight);r.reps=Math.max(r.reps,x.reps);if(x.e1rm)r.e1rm=Math.max(r.e1rm,x.e1rm)});
 $('prList').innerHTML=Object.keys(records).sort((a,b)=>records[b].load-records[a].load).slice(0,10).map(n=>'<div class="pr-row"><span>'+escapeHtml(n)+'<small class="record-sub">Best reps: '+records[n].reps+' · Est. 1RM: '+(records[n].e1rm?records[n].e1rm.toFixed(1)+' '+unit():'—')+'</small></span><b>'+records[n].load+' '+unit()+'</b></div>').join('')||'<div class="empty-inline">Your records will appear here after you complete working sets with a load and reps.</div>';
 const volume={};weekSets.forEach(x=>{volume[x.muscle]=(volume[x.muscle]||0)+1});const vmax=Math.max(1,...Object.values(volume));
 $('muscleVolume').innerHTML=Object.keys(volume).length?Object.entries(volume).sort((a,b)=>b[1]-a[1]).map(([m,n])=>'<div class="muscle-row"><b>'+escapeHtml(m)+'</b><div class="muscle-track"><span style="width:'+(n/vmax*100)+'%"></span></div><strong>'+n+'</strong></div>').join(''):'<div class="chart-empty">Complete working sets to see your weekly muscle-group volume.</div>';
 const measurements=(state.measurements||[]).slice().sort((a,b)=>b.timestamp-a.timestamp);
 $('measurementList').innerHTML=measurements.length?measurements.slice(0,8).map(x=>'<div class="measurement-row"><b>'+escapeHtml(x.date)+'</b><span>'+['bodyWeight','waist','chest','arm'].filter(k=>x[k]).map(k=>({bodyWeight:'Weight',waist:'Waist',chest:'Chest',arm:'Arm'}[k])+': '+escapeHtml(x[k])+' '+(k==='bodyWeight'?'kg':'cm')).join(' · ')+'</span></div>').join(''):'<div class="empty-inline">No body check-ins yet. Add one whenever you want to track a measurement.</div>';
 renderMeasurementTrend();
}
function renderHistory(){$('historyList').innerHTML=state.history.length?state.history.map(h=>'<details class="history-card"><summary><span><b>'+escapeHtml(h.name)+'</b><small>'+escapeHtml(h.date)+' · '+formatTime(h.duration||0)+'</small></span><strong>'+((h.details||[]).length)+' sets</strong></summary><div class="history-detail">'+(h.details||[]).map(x=>'<div><span>'+escapeHtml(x.exercise)+'<small>'+(x.set?'Set '+x.set+' · ':'')+escapeHtml(x.setType||'working')+(x.rir!=null?' · RIR '+x.rir:'')+(x.rpe!=null?' · RPE '+x.rpe:'')+'</small></span><b>'+escapeHtml(x.weight||'—')+' '+unit()+' × '+escapeHtml(x.reps||'—')+'</b></div>').join('')+'</div></details>').join(''):'<div class="empty-state">No finished workouts yet. Finish a session on the Train tab and it will appear here.</div>'}
function renderSettings(){$('unitSetting').textContent=unit().toUpperCase();$('themeSetting').textContent=state.settings.theme==='light'?'Light':'Dark';const lastBackup=Number(state.settings.lastBackupAt)||0;$('plateSetting').textContent=(PLATES.find(p=>p[0]===(state.settings.plate||'yellow'))||PLATES[0])[1];$('backupStatus').textContent=lastBackup?'Last downloaded '+new Date(lastBackup).toLocaleString():'No backup recorded on this device.';}
function switchUnit(){const old=unit(),next=old==='kg'?'lb':'kg',factor=old==='kg'?2.20462262:1/2.20462262;if(!confirm('Convert all saved weights from '+old+' to '+next+'?'))return;Object.values(state.entries).forEach(v=>{if(v&&v.w!==''&&v.w!=null)v.w=Math.round(Number(v.w)*factor*10)/10});state.history.forEach(h=>(h.details||[]).forEach(x=>{if(x.weight!==''&&x.weight!=null)x.weight=Math.round(Number(x.weight)*factor*10)/10}));days.forEach(d=>d.items.forEach(x=>x.initial.forEach(v=>{if(v[0]!=null&&v[0]!=='')v[0]=Math.round(Number(v[0])*factor*10)/10})));state.settings.unit=next;save();render();showToast('Converted to '+next.toUpperCase())}
function switchTheme(){state.settings.theme=state.settings.theme==='light'?'dark':'light';save();applyTheme();renderSettings()}
function applyTheme(){const light=state.settings.theme==='light';document.body.classList.toggle('light-theme',light);document.documentElement.dataset.plate=PLATES.some(p=>p[0]===state.settings.plate)?state.settings.plate:'yellow';const m=document.querySelector('meta[name=theme-color]');if(m)m.content=light?'#eceef1':'#12161b'}
function switchPlate(){const i=PLATES.findIndex(p=>p[0]===(state.settings.plate||'yellow')),next=PLATES[(i+1)%PLATES.length];state.settings.plate=next[0];save();applyTheme();renderSettings();showToast(next[1]+' plate colour applied.')}
function exportBackup(){
 state.settings=state.settings||{};state.settings.lastBackupAt=Date.now();save();
 const data={version:4,state,days},blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='gymlog-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);renderSettings();showToast('Backup download started.');
}
function validateBackup(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid backup object');
 const version=data.version==null?1:Number(data.version);
 if(!Number.isInteger(version)||version<1||version>4)throw Error('Unsupported backup version');
 if(!data.state||typeof data.state!=='object'||Array.isArray(data.state))throw Error('Missing app state');
 if(!Array.isArray(data.days)||!data.days.length)throw Error('Missing workout days');
 if(data.state.entries!=null&&(typeof data.state.entries!=='object'||Array.isArray(data.state.entries)))throw Error('Invalid set entries');
 if(data.state.history!=null&&!Array.isArray(data.state.history))throw Error('Invalid workout history');
 if(data.state.customExercises!=null&&!Array.isArray(data.state.customExercises))throw Error('Invalid custom exercises');
 if(data.state.measurements!=null&&!Array.isArray(data.state.measurements))throw Error('Invalid measurements');
 data.days.forEach((d,i)=>{
  if(!d||typeof d!=='object'||Array.isArray(d)||!Array.isArray(d.items))throw Error('Invalid workout day '+(i+1));
  d.items.forEach((x,j)=>{if(!(Array.isArray(x)||(x&&typeof x==='object'&&!Array.isArray(x))))throw Error('Invalid exercise '+(j+1)+' in day '+(i+1));if(!Array.isArray(x)&&x.name!=null&&typeof x.name!=='string')throw Error('Invalid exercise name')});
 });
 return version;
}
function importBackup(file){
 const reader=new FileReader();
 reader.onerror=()=>showToast('Could not read this backup file.');
 reader.onload=()=>{
  let data,version;
  try{data=JSON.parse(reader.result);version=validateBackup(data)}catch(error){showToast('Backup rejected: '+(error.message||'invalid format'));return}
  const exerciseCount=data.days.reduce((n,d)=>n+d.items.length,0),sessionCount=(data.state.history||[]).length;
  if(!confirm('Restore GYMLOG backup v'+version+'?\n\n'+data.days.length+' training days · '+exerciseCount+' exercises · '+sessionCount+' saved sessions\n\nCurrent data will be replaced. Export a backup first if you want to keep it.'))return;
  const oldState=state,oldDays=days,oldDay=day,oldSession=activeSession;
  try{
   state=JSON.parse(JSON.stringify(data.state));state.entries=state.entries||{};state.history=state.history||[];state.settings=state.settings||{};
   days=normalizeDays(data.days);day=Math.max(0,Math.min(Number(state.day)||0,days.length-1));activeSession=state.activeSession||null;
   if(!save())throw Error('The device could not save the restored data');
   render();restoreSessionClock();showToast('Backup restored successfully.');
  }catch(error){
   state=oldState;days=oldDays;day=oldDay;activeSession=oldSession;state.activeSession=oldSession;
   save();render();restoreSessionClock();showToast('Restore failed. Your previous data was kept.');
   console.error('GYMLOG backup restore failed:',error);
  }
 }
 reader.readAsText(file);
}

function exportMonthlyReport(){
 const now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),1).getTime(),time=h=>Number(h.timestamp)||new Date(h.date).getTime();
 const rows=state.history.filter(h=>time(h)>=start).sort((a,b)=>time(a)-time(b)).map(h=>{const d=h.details||[],done=d.filter(x=>x.done),work=done.filter(x=>!x.setType||x.setType==='working'),vol=work.reduce((n,x)=>{const w=Number(x.weight),r=Number(x.reps);return n+(w>0&&r>0?w*r:0)},0);return [new Date(time(h)).toISOString().slice(0,10),h.name||'',Math.round((Number(h.duration)||0)/60),done.length,work.length,Math.round(vol)]});
 if(!rows.length)return showToast('No finished sessions this month yet.');
 const cell=v=>{v=String(v);if(/^[=+\-@]/.test(v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 const csv=[['Date','Session','Duration (min)','Completed sets','Working sets','Loaded volume ('+unit()+')'],...rows].map(r=>r.map(cell).join(',')).join('\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'})),a=document.createElement('a');a.href=url;a.download='gymlog-'+now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast('Monthly report downloaded.');
}
function bind(){
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
 $('todayStart').onclick=startWorkout;$('startWorkout').onclick=startWorkout;$('finishWorkout').onclick=finishWorkout;$('pauseWorkout').onclick=pauseWorkout;$('resumeWorkout').onclick=resumeWorkout;$('discardWorkout').onclick=discardWorkout;$('addExercise').onclick=addExercise;$('addDay').onclick=addDay;$('renameDay').onclick=editDay;$('deleteDay').onclick=deleteDay;
 $('librarySearch').oninput=renderLibrary;$('clearLibrarySearch').onclick=()=>{$('librarySearch').value='';renderLibrary();$('librarySearch').focus()};$('clearLibraryFilters').onclick=resetLibraryFilters;$('equipmentFilter').onchange=renderLibrary;$('librarySort').onchange=renderLibrary;$('difficultyFilter').onchange=renderLibrary;$('favoritesOnly').onclick=()=>{$('favoritesOnly').classList.toggle('active');renderLibrary()};$('createCustomExercise').onclick=createCustomExercise;$('closeExerciseModal').onclick=()=>$('exerciseModal').classList.add('hidden');$('exerciseModal').onclick=e=>{if(e.target===$('exerciseModal'))$('exerciseModal').classList.add('hidden')};$('progressSelect').onchange=renderProgress;$('addMeasurement').onclick=addMeasurement;$('measurementMetric').onchange=renderMeasurementTrend;$('monthlyReport').onclick=exportMonthlyReport;$('exportBtn').onclick=exportBackup;$('exportBtn2').onclick=exportBackup;$('importInput').onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value=''};$('unitBtn').onclick=switchUnit;$('themeBtn').onclick=switchTheme;$('plateBtn').onclick=switchPlate;$('footerStart').onclick=startWorkout;document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('exerciseModal').classList.contains('hidden'))$('exerciseModal').classList.add('hidden');else if(!$('timerOverlay').classList.contains('hidden')){$('timerOverlay').classList.add('hidden');clearInterval(timer)}});$('clearHistory').onclick=()=>{if(confirm('Permanently clear workout history?')){state.history=[];save();render();showToast('History cleared')}};
 $('timerClose').onclick=()=>{$('timerOverlay').classList.add('hidden');clearInterval(timer)};$('timerPlus').onclick=()=>{remaining+=15;tick()};$('timerMinus').onclick=()=>{remaining=Math.max(0,remaining-15);tick()};
}
function migrate(){
 // Preserve V1 numeric set keys by translating them to stable V3 exercise IDs.
 let changed=false;days.forEach((d,di)=>d.items.forEach((x,ei)=>{for(let si=0;si<x.sets;si++){const old=state.entries[di+'_'+ei+'_'+si];const fresh=d.id+'_'+x.id+'_'+si;if(old&&!state.entries[fresh]){state.entries[fresh]=old;changed=true}}}));
 if(changed)save();
}
migrate();save();bind();applyTheme();render();restoreSessionClock();loadExerciseVisualData();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();