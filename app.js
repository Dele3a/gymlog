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
const REPDB_COMMIT='240f80216db18050f19d9cd8402ca126476d2b96',REPDB_CACHE='gymlog-repdb-v1';
// RepDB's own GitHub repository (pinned) first, then its npm package. Saved on the device after the first download.
const REPDB_SOURCES=['https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@'+REPDB_COMMIT+'/exercises.json',REPDB_JSON,'https://unpkg.com/@repdb/exercises@'+REPDB_VERSION+'/exercises.json'];
let repdbIndex=null;
function repdbIdx(){
 if(repdbIndex||!exerciseVisualData||!Array.isArray(exerciseVisualData.exercises))return repdbIndex;
 const byName=new Map(),byId=new Map(),byGroup=new Map();
 exerciseVisualData.exercises.forEach(a=>{byId.set(a.id,a);[a.name_en||a.name,repdbDisplayName(a)].forEach(nm=>{const n=normalizeExerciseName(nm);if(n&&!byName.has(n))byName.set(n,a)});const g=a.variation_group;if(g){if(!byGroup.has(g))byGroup.set(g,[]);byGroup.get(g).push(a)}});
 return repdbIndex={byName,byId,byGroup};
}
function repdbMatch(x){
 if(!x)return null;if(x.asset)return x.asset;const idx=repdbIdx();if(!idx)return null;
 if(x.repdbId&&idx.byId.has(x.repdbId))return idx.byId.get(x.repdbId);
 const M=window.GYMLOG_MEDIA||{},own=M.i&&M.i[x.name],grp=M.g&&M.g[x.name],rid=(own&&own.rid)||(grp&&grp.rid);
 if(rid&&idx.byId.has(rid))return idx.byId.get(rid);
 return idx.byName.get(normalizeExerciseName(x.name))||null;
}
function repdbImage(asset,pose){
 if(!asset)return '';const flat=asset.images&&asset.images.flat||{},path=flat[pose]||(pose==='start'?flat.main:'');if(!path)return '';
 if(/^https?:\/\//i.test(path))return path;
 const base=(window.GYMLOG_MEDIA&&window.GYMLOG_MEDIA.rpBase)||('https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@'+REPDB_COMMIT+'/images/flat/');
 return base+String(path).split('/').pop();
}
function repdbFrames(asset){return [repdbImage(asset,'start'),repdbImage(asset,'peak')].filter(Boolean)}
function repdbMuscleGroup(a){
 const cat=String(a.category||'');if(cat==='stretching')return 'Mobility';if(cat==='cardio')return 'Cardio';if(cat==='olympic'||cat==='plyometrics')return 'Full body';
 const p=(Array.isArray(a.primary_muscles)?a.primary_muscles:[a.primary_muscles]).map(m=>String(m||'').toLowerCase()).join(' ');
 const rules=[[/pectoral/,'Chest'],[/latissimus|rhomboid|teres_major/,'Back'],[/deltoid|infraspinatus|rotator/,'Shoulders'],[/trapezius/,'Back'],[/biceps|brachialis|brachioradialis/,'Biceps'],[/triceps/,'Triceps'],[/forearm|wrist/,'Forearms'],[/quadriceps/,'Quadriceps'],[/hamstring/,'Hamstrings'],[/glute|abductor|adductor/,'Glutes'],[/erector/,'Back'],[/abdomin|oblique|hip_flexor|transvers|core/,'Core'],[/gastrocnemius|soleus|tibialis|calf/,'Calves']];
 for(const [re,m] of rules)if(re.test(p))return m;
 return a.body_part==='full_body'?'Full body':'Other';
}
function repdbEquipment(a){
 const raw=Array.isArray(a.equipment)?a.equipment[0]:a.equipment;if(!raw)return 'Bodyweight';
 if(RD_EQUIP[raw])return RD_EQUIP[raw];if(/_machine$/.test(raw))return 'Machine';
 const s=String(raw).replace(/_/g,' '),nice={'ez bar':'EZ bar','pull up bar':'Pull-up bar','trx':'TRX','bosu ball':'BOSU ball'};
 return nice[s]||s.charAt(0).toUpperCase()+s.slice(1);
}
// RepDB names in the library's own style: "Movement (Equipment)", singular, no equipment words inside the movement.
const RD_EQUIP={dumbbell:'Dumbbell',barbell:'Barbell',kettlebell:'Kettlebell',cable:'Cable',ez_bar:'EZ bar',smith_machine:'Smith machine',resistance_band:'Band',loop_band:'Band',suspension_trainer:'TRX',rings:'Rings',stability_ball:'Stability ball',bosu_ball:'BOSU ball',plates:'Plate',sled:'Sled',trap_bar:'Trap bar',leg_press:'Machine',leg_curl:'Machine',leg_extension:'Machine',hack_squat:'Machine',dip_machine:'Machine',lat_pulldown_machine:'Machine',standing_calf_raise_machine:'Machine',shoulder_press_machine:'Machine',plate_loaded_lateral_raise_machine:'Machine',assisted_pullup_machine:'Machine',chest_press_machine:'Machine',seated_row_machine:'Machine',hip_abduction_machine:'Machine',hip_adduction_machine:'Machine'};
const RD_WORDS=[[/\bbalance dome\b/i,'BOSU ball'],[/^ball\b/i,'Stability ball'],[/\bhex bar\b/i,'Trap bar'],[/\bdouble kettlebells?\b/i,'Two kettlebells'],[/\bdouble dumbbells?\b/i,'Two dumbbells'],[/\bsmith machine\b/i,'Smith machine'],[/\bsmith\b/i,'Smith machine'],[/\bez[- ]bar\b/i,'EZ bar'],[/\btrap[- ]bar\b/i,'Trap bar'],[/\b(?:resistance |loop |mini )?band(?:ed)?\b/i,'Band'],[/\bplate[- ]loaded\b/i,'Machine'],[/^plates?\b(?!-)/i,'Plate'],[/\bsingle dumbbell\b/i,'Dumbbell'],[/\bdumbbells?\b/i,'Dumbbell'],[/\bbarbell\b/i,'Barbell'],[/\bkettlebells?\b/i,'Kettlebell'],[/\bcable\b/i,'Cable'],[/\btrx\b/i,'TRX'],[/^rings?\b/i,'Rings'],[/\bmachine\b/i,'Machine'],[/\bstability ball\b/i,'Stability ball'],[/\bbosu(?: ball)?\b/i,'BOSU ball'],[/\bbodyweight\b/i,'']];
const RD_PLURAL={Raises:'Raise',Crunches:'Crunch',Kicks:'Kick',Dips:'Dip',Burpees:'Burpee',Clamshells:'Clamshell',Cocoons:'Cocoon',Rows:'Row',Curls:'Curl',Squats:'Squat',Lunges:'Lunge',Presses:'Press',Extensions:'Extension',Shrugs:'Shrug',Twists:'Twist',Thrusts:'Thrust',Bridges:'Bridge',Swings:'Swing',Deadlifts:'Deadlift',Rollouts:'Rollout',Pulldowns:'Pulldown',Pullovers:'Pullover',Flyes:'Fly',Flys:'Fly',Pushdowns:'Pushdown',Windmills:'Windmill',Hydrants:'Hydrant'};
function repdbDisplayName(a){
 const orig=String(a.name_en||'').trim();if(!orig)return '';
 const raw=Array.isArray(a.equipment)?a.equipment[0]:a.equipment;
 if(a.category==='cardio')return orig;
 let n=orig,word=null;
 for(const [re,label] of RD_WORDS){if(re.test(n)){n=n.replace(re,' ');if(word===null)word=label}}
 if(a.category==='stretching'||a.category==='cardio')word=word==='Band'||word==='Stability ball'?word:'';
 n=n.replace(/\b(Pull|Push|Chin|Sit|Step|Get)[ -]Ups?\b/g,'$1-Up').replace(/\bTricep\b/g,'Triceps').replace(/\bBicep\b/g,'Biceps')
  .replace(/\s+-\s+|\s+-$|^-\s*/g,' ').replace(/\s{2,}/g,' ').replace(/^[\s,-]+|[\s,-]+$/g,'');
 n=n.replace(/(\S+)$/,w=>RD_PLURAL[w]||w);
 if(!n)return orig;
 const fixed=raw&&a.category!=='stretching'?(RD_EQUIP[raw]||(/_machine$/.test(raw)?'Machine':null)):null;
 let label=fixed?(word==='Two kettlebells'||word==='Two dumbbells'?word:fixed):word;
 if(label&&new RegExp('\\b'+label+'\\b','i').test(n))label='';
 n=n.replace(/\s*\(([^()]*)\)$/,(m,inner)=>label?', '+inner:m);
 n=n.charAt(0).toUpperCase()+n.slice(1);
 return label?n+' ('+label+')':n;
}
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
function validRepdb(r){return Array.isArray(r)&&r.length>=300&&r.every(x=>x&&typeof x.name_en==='string'&&x.id)}
async function fetchRepdbSource(url){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
 try{
  const response=await fetch(url,{mode:'cors',credentials:'omit',signal:controller.signal});
  if(!response.ok)throw Error('RepDB request failed: '+response.status);
  const records=repdbRecords(await response.clone().json());
  if(!validRepdb(records))throw Error('Unexpected RepDB schema or incomplete catalogue');
  try{if('caches'in window){const c=await caches.open(REPDB_CACHE);await c.put(url,response)}}catch(e){}
  return records;
 }finally{clearTimeout(timeout)}
}
async function cachedRepdb(){
 try{if(!('caches'in window))return null;const c=await caches.open(REPDB_CACHE);for(const u of REPDB_SOURCES){const hit=await c.match(u);if(hit){const r=repdbRecords(await hit.json());if(validRepdb(r))return r}}}catch(e){}
 return null;
}
function useRepdb(records){exerciseVisualData={exercises:records};repdbIndex=null;libraryCache=null;exerciseVisualStatus='ready';renderLibrary()}
async function loadExerciseVisualData(){
 if(exerciseVisualStatus==='ready')return;
 exerciseVisualStatus='loading';renderLibrary();
 const cached=await cachedRepdb();if(cached)return useRepdb(cached);
 let lastError=null;
 for(const source of REPDB_SOURCES){try{return useRepdb(await fetchRepdbSource(source))}catch(e){lastError=e;console.warn('GYMLOG RepDB source failed:',source,e)}}
 exerciseVisualData=null;exerciseVisualStatus='unavailable';console.warn('GYMLOG RepDB library unavailable:',lastError);renderLibrary();
}

if(activeSession&&activeSession.dayId){const found=days.findIndex(d=>d.id===activeSession.dayId);if(found>=0)day=found;else activeSession=null;}
if(activeSession&&activeSession.status==='running')sessionStart=Number(activeSession.startedAt)||Date.now();
const unit=()=>state.settings.unit||'kg';
function save(){
 leagueCache=null;state.day=day;noteLocalChange();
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
function renderMissions(){const {points,rank,next,progress,g}=gamificationData(),m=missionProgress();$('missionPoints').textContent=points.toLocaleString()+' XP';$('missionRank').textContent=rank.name;$('missionRankNext').textContent=next?(next-points).toLocaleString()+' XP to next rank':'Top rank reached';$('missionRankBar').style.width=progress+'%';if($('rankLadder'))$('rankLadder').innerHTML=[['Rookie',0],['Bronze',300],['Silver',800],['Gold',1600],['Elite',3000],['Legend',5000]].map(r=>'<span class="'+(points>=r[1]?'reached':'')+'">'+r[0]+'</span>').join('');const cards=(items,period)=>items.map(q=>missionCard(q,q.id+':'+(period==='daily'?m.dayKey:m.weekKey),false)).join('');$('dailyMissions').innerHTML=cards(m.daily,'daily');$('weeklyMissions').innerHTML=cards(m.weekly,'weekly');$('unlockedMissions').innerHTML=m.milestones.map(q=>missionCard(q,q.id,points<q.unlock)).join('');renderLeague();const L=leagueData();$('homeMissionSummary').textContent=DIVISIONS[L.div].name+' division · '+L.current.score.total+' points this week · '+rank.name+' rank'}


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
function renderToday(){renderBackupNudge();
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
 $('workoutContent').querySelectorAll('[data-set]').forEach(el=>el.onchange=async()=>{const e=+el.dataset.exercise,si=+el.dataset.set,prop=el.dataset.prop;let value=prop==='done'?el.checked:el.value;if((prop==='rir'&&value!==''&&(Number(value)<0||Number(value)>10))||(prop==='rpe'&&value!==''&&(Number(value)<1||Number(value)>10))){showToast('RIR and RPE must be between 0 and 10.');el.value='';value=''}if(prop==='type'&&value==='custom'){const v=await askSheet({title:'Custom set type',body:'Name it the way you would say it in the gym.',fields:[{label:'Name',value:'Cluster',max:24}],confirm:'Use it'});if(!v){el.value='working';value='working'}else updateSet(day,e,si,{customType:v[0]||'Custom',type:'custom'})}updateSet(day,e,si,{[prop]:value});renderToday();renderWorkoutProgress()});
 $('workoutContent').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editExercise(+b.dataset.edit));$('workoutContent').querySelectorAll('[data-swap-open]').forEach(b=>b.onclick=()=>openPlanEditor(+b.dataset.swapOpen,'swap'));$('workoutContent').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>removeExercise(+b.dataset.remove));$('workoutContent').querySelectorAll('[data-timer]').forEach(b=>b.onclick=()=>startTimer(+b.dataset.timer));$('workoutContent').querySelectorAll('[data-tutorial]').forEach(b=>b.onclick=()=>openExerciseTutorial(b.dataset.tutorial));$('workoutContent').querySelectorAll('[data-next-superset]').forEach(b=>b.onclick=()=>{const i=+b.dataset.nextSuperset,group=days[day].items[i].superset,partner=days[day].items.findIndex((x,j)=>j!==i&&x.superset===group);if(partner<0)return showToast('Add another exercise to this superset group.');const card=$('exercise-'+partner);card.scrollIntoView({behavior:'smooth',block:'center'});card.style.borderColor='var(--accent)';setTimeout(()=>card.style.borderColor='',1200)});
 $('dayDone').textContent=(items.reduce((a,x,e)=>a+Array.from({length:x.sets},(_,i)=>getSet(day,e,i).done?1:0).reduce((p,v)=>p+v,0),0))+'/'+items.reduce((a,x)=>a+x.sets,0)+' sets done';
}
function exerciseCard(x,e){
 const advice=progressionAdvice(x),hint=advice.title+': '+advice.message,prior=latestFor(x.name).slice(-x.sets),previous=prior.length?prior.map(z=>(z.weight||'—')+' '+unit()+' × '+(z.reps||'—')).join(' · '):'Nothing logged yet for this exercise',group=x.superset?'<div class="superset-strip"><span>'+ic('swap')+'Superset '+escapeHtml(x.superset)+', alternate sets</span><button class="text-btn" data-next-superset="'+e+'">Partner'+ic('chevron')+'</button></div>':'';
 const rows=Array.from({length:x.sets},(_,si)=>{const v=getSet(day,e,si),type=v.type||'working';return '<div class="set-row '+(v.done?'is-complete':'')+'"><b>'+(si+1)+'</b><input aria-label="Load" type="number" min="0" step=".5" inputmode="decimal" placeholder="—" value="'+escapeHtml(v.w)+'" data-set="'+si+'" data-exercise="'+e+'" data-prop="w"><input aria-label="Reps" type="number" min="0" step="1" inputmode="numeric" placeholder="—" value="'+escapeHtml(v.r)+'" data-set="'+si+'" data-exercise="'+e+'" data-prop="r"><input aria-label="RIR" type="number" min="0" max="10" step=".5" inputmode="decimal" placeholder="RIR" value="'+escapeHtml(v.rir)+'" data-set="'+si+'" data-exercise="'+e+'" data-prop="rir"><input aria-label="RPE" type="number" min="1" max="10" step=".5" inputmode="decimal" placeholder="RPE" value="'+escapeHtml(v.rpe)+'" data-set="'+si+'" data-exercise="'+e+'" data-prop="rpe"><select aria-label="Set type" data-set="'+si+'" data-exercise="'+e+'" data-prop="type">'+SET_TYPES.map(t=>'<option value="'+t[0]+'" '+(type===t[0]?'selected':'')+'>'+(t[0]==='custom'&&v.customType?escapeHtml(v.customType):t[1])+'</option>').join('')+'</select><label class="done-toggle"><input type="checkbox" '+(v.done?'checked':'')+' data-set="'+si+'" data-exercise="'+e+'" data-prop="done"><span></span></label></div>'}).join('');
 return '<article class="lift-card" id="exercise-'+e+'"><div class="lift-head"><div><div class="muscle-tag">'+escapeHtml(x.muscle)+' · '+escapeHtml(x.equipment)+(x.superset?' · Superset '+escapeHtml(x.superset):'')+'</div><h3>'+escapeHtml(x.name)+'</h3><div class="lift-sub">'+x.sets+' sets · '+x.min+'–'+x.max+' '+escapeHtml(x.unit)+' · '+x.rest+'s rest</div></div><button class="icon-btn" data-edit="'+e+'" aria-label="Edit exercise">'+ic('more')+'</button></div>'+group+'<div class="set-head" aria-hidden="true"><span>Set</span><span>'+unit()+'</span><span>'+(x.unit==='sec'?'Seconds':'Reps')+'</span><span>RIR</span><span>RPE</span><span>Set type</span><span>'+ic('check')+'</span></div>'+rows+'<div class="coach-note progression-note progression-'+advice.status+'"><span>Last time</span><p>'+escapeHtml(previous)+'</p><span>Next step</span><b>'+escapeHtml(advice.title)+'</b><p>'+escapeHtml(advice.message)+'</p></div><div class="lift-actions"><button class="text-btn" data-tutorial="'+escapeHtml(x.name)+'">'+ic('play',1)+'Tutorial</button><button class="text-btn" data-timer="'+x.rest+'">'+ic('timer')+'Rest '+formatTime(x.rest)+'</button><button class="text-btn" data-swap-open="'+e+'">'+ic('swap')+'Swap</button><button class="text-btn" data-remove="'+e+'">'+ic('trash')+'Remove</button></div></article>';
}
function renderWorkoutProgress(){const d=days[day],n=d.items.reduce((a,x)=>a+x.sets,0),done=d.items.reduce((a,x,e)=>a+Array.from({length:x.sets},(_,i)=>getSet(day,e,i).done?1:0).reduce((p,v)=>p+v,0),0);$('dayDone').textContent=done+'/'+n+' sets done';}
function addExercise(){
 if(days[day].rest)return showToast('Choose a training day before adding an exercise.');
 planAddIntent=true;setTab('library');showToast('Tap an exercise, then “Add to '+dayTitle()+'”. For your own, tap Custom.');
}
function editExercise(i){openPlanEditor(i,'settings')}
async function removeExercise(i){if(!days[day].items[i])return;if(!await askConfirm({title:'Remove '+days[day].items[i].name+'?',body:'It comes out of '+dayTitle()+'. Your logged history stays.',confirm:'Remove',danger:true}))return;days[day].items.splice(i,1);save();render()}
async function addDay(){const v=await askSheet({title:'New training day',body:'It goes right after '+dayTitle()+' in your cycle.',fields:[{label:'Name',placeholder:'e.g. Upper body',max:40}],confirm:'Add day',validate:x=>x[0]?'':'Give the day a name.'});if(!v)return;const name=v[0];days.splice(day+1,0,{id:uid(),name:name.trim(),rest:false,items:[]});day++;save();render()}
async function editDay(){const v=await askSheet({title:'Rename training day',fields:[{label:'Name',value:days[day].name,max:40}],confirm:'Save',validate:x=>x[0]?'':'Give the day a name.'});if(!v)return;days[day].name=v[0]||days[day].name;save();render()}
async function deleteDay(){if(days.length<=1)return showToast('Keep at least one training day.');if(!await askConfirm({title:'Delete '+dayTitle()+'?',body:'The day and its exercises leave your cycle. Your logged history stays.',confirm:'Delete day',danger:true}))return;days.splice(day,1);day=Math.min(day,days.length-1);save();render()}
function formatTime(n){n=Math.max(0,Math.floor(Number(n)||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function elapsedSession(){if(!activeSession)return 0;return Math.max(0,Number(activeSession.elapsedMs)||0)+(activeSession.status==='running'&&activeSession.startedAt?Date.now()-Number(activeSession.startedAt):0)}
function updateSessionUI(){const status=$('sessionStatus'),clock=$('sessionClock');if(!status||!clock)return;const active=!!activeSession;clock.textContent=formatTime(elapsedSession()/1000);status.textContent=!active?'Not started':activeSession.status==='paused'?'Paused':'In progress';status.className='session-state '+(active?activeSession.status:'');$('pauseWorkout').classList.toggle('hidden',!active||activeSession.status!=='running');$('resumeWorkout').classList.toggle('hidden',!active||activeSession.status!=='paused');$('discardWorkout').classList.toggle('hidden',!active);$('footerStart').classList.toggle('hidden',active);$('finishWorkout').classList.toggle('primary',active)}
function persistSession(){state.activeSession=activeSession;save();updateSessionUI()}
function startClock(){clearInterval(sessionTicker);sessionTicker=setInterval(updateSessionUI,1000);updateSessionUI()}
async function startWorkout(){if(activeSession&&activeSession.dayId!==days[day].id){if(!await askConfirm({title:'Start a new session?',body:'A session is already running on another training day. Starting this one ends it without saving it to your history.',confirm:'Start this one'}))return;activeSession=null}if(!activeSession)activeSession={dayId:days[day].id,dayIndex:day,startedAt:Date.now(),elapsedMs:0,status:'running',createdAt:Date.now()};else if(activeSession.status==='paused'){activeSession.status='running';activeSession.startedAt=Date.now()}sessionStart=activeSession.startedAt;persistSession();startClock();setTab('workout')}
function pauseWorkout(){if(!activeSession||activeSession.status!=='running')return;activeSession.elapsedMs=elapsedSession();activeSession.status='paused';delete activeSession.startedAt;clearInterval(sessionTicker);sessionStart=null;persistSession();showToast('Session paused. Your work is saved.')}
function resumeWorkout(){if(!activeSession||activeSession.status!=='paused')return;activeSession.status='running';activeSession.startedAt=Date.now();sessionStart=activeSession.startedAt;persistSession();startClock();showToast('Session resumed.')}
async function discardWorkout(){if(!activeSession)return;if(!await askConfirm({title:'Discard this session?',body:'Nothing is added to your history. The weights and reps you entered stay in your plan.',confirm:'Discard',danger:true}))return;activeSession=null;sessionStart=null;sessionSeconds=0;clearInterval(sessionTicker);persistSession();showToast('Session discarded. Logged sets were kept.')}
function restoreSessionClock(){if(activeSession){if(activeSession.status==='running'){if(!activeSession.startedAt)activeSession.startedAt=Date.now();startClock()}else updateSessionUI()}else updateSessionUI()}
async function finishWorkout(){
 const d=days[day],details=[];d.items.forEach((x,e)=>{for(let si=0;si<x.sets;si++){const v=getSet(day,e,si);if(v.w!==''||v.r!==''||v.done)details.push({exercise:x.name,set:si+1,weight:v.w,reps:v.r,done:!!v.done,muscle:x.muscle,rir:v.rir===''?null:Number(v.rir),rpe:v.rpe===''?null:Number(v.rpe),setType:v.type||'working',customType:v.customType||'',superset:x.superset||''})}});
 if(!d.rest&&!details.length)return showToast('Log at least one set before finishing.');
 {const ticked=details.filter(x=>x.done).length,mins=Math.max(1,Math.round(elapsedSession()/60000));if(!await askConfirm({title:'Finish workout?',body:ticked+' set'+(ticked===1?'':'s')+' ticked'+(activeSession?' in '+mins+' min':'')+'. The session is saved to your history.',confirm:'Finish and save'}))return}
 const timestamp=Date.now(),duration=Math.floor(elapsedSession()/1000);state.history.unshift({id:uid(),timestamp,tzo:-new Date(timestamp).getTimezoneOffset(),date:new Date(timestamp).toLocaleString(),day:day+1,name:d.name,details,duration});
 const reward=awardWorkoutSession(state.history[0]);
 activeSession=null;sessionStart=null;sessionSeconds=0;clearInterval(sessionTicker);state.activeSession=null;save();render();updateSessionUI();syncSoon(1500);showToast(reward.rankUp?'RANK UP — '+reward.rankUp+'! +'+reward.earned+' XP earned.':'Workout saved · +'+reward.earned+' XP. Strong work.');
}
function startTimer(n){clearInterval(timer);remaining=n;timerTotal=Math.max(1,n);$('timerOverlay').classList.remove('hidden','is-done');tick();timer=setInterval(()=>{remaining--;tick();if(remaining<=0){clearInterval(timer);$('timerValue').textContent='GO';$('timerOverlay').classList.add('is-done');if(navigator.vibrate)navigator.vibrate([180,100,180])}},1000)}
function tick(){$('timerValue').textContent=formatTime(Math.max(0,remaining));if(remaining>0)$('timerOverlay').classList.remove('is-done');if(remaining>timerTotal)timerTotal=remaining;const r=$('timerRing');if(r)r.style.strokeDashoffset=String(339.29*(1-Math.max(0,remaining)/timerTotal))}
let libraryCache=null,libraryCacheKey='';
function usedExerciseNames(){
 const s=new Set(allExercises().map(x=>x.name));(state.libraryFavorites||[]).forEach(n=>s.add(n));Object.keys(state.exerciseRatings||{}).forEach(n=>s.add(n));Object.keys(state.exerciseTutorials||{}).forEach(n=>s.add(n));
 (state.history||[]).forEach(h=>(h.details||[]).forEach(d=>{if(d&&d.exercise)s.add(d.exercise)}));return s;
}
function coreTimed(c){return c.m==='Mobility'||c.m==='Cardio'||/plank|hold|stretch|pose|circles/i.test(c.n)}
function libraryItems(){
 const custom=state.customExercises||[],key=exerciseVisualStatus+'|'+allExercises().map(x=>x.name).join('|')+'|'+custom.map(x=>x.name).join('|')+'|'+(state.libraryFavorites||[]).join('|')+'|'+(state.history||[]).length;
 if(libraryCache&&key===libraryCacheKey)return libraryCache;
 const map=new Map(),used=usedExerciseNames(),core=window.GYMLOG_LIBRARY||[],coreRids=new Set(core.map(c=>c.rid).filter(Boolean)),dup=MEDIA.dup||{};
 // Core library: every exercise has a demo video and full coaching text (bundled, works offline).
 core.forEach(c=>{const k=normalizeExerciseName(c.n);if(map.has(k))return;const timed=coreTimed(c),cardio=c.m==='Cardio';
  map.set(k,{id:'core-'+c.id,name:c.n,muscle:c.m,equipment:c.q,sets:cardio?1:3,min:cardio?300:timed?20:8,max:cardio?900:timed?45:12,unit:timed?'sec':'reps',rest:timed?30:90,difficulty:c.d||'Intermediate',primary:c.t?[c.t]:[c.m],secondary:c.sec||[],instructions:c.steps||[],mistakes:c.mis||[],alternatives:[],source:'core',core:c,repdbId:c.rid||null})});
 // RepDB's illustrated catalogue (start and end pictures, steps and tips). Downloaded once, then kept on the phone.
 // Exercises that are the same movement as a video exercise are listed once, under the video version.
 if(exerciseVisualStatus==='ready'&&exerciseVisualData)exerciseVisualData.exercises.forEach(a=>{
  if(coreRids.has(a.id)||dup[a.id])return;let name=repdbDisplayName(a),k=normalizeExerciseName(name);
  if(map.has(k)){name=String(a.name_en||'').trim();k=normalizeExerciseName(name)}if(!name||map.has(k))return;
  const timed=a.force_type==='static'||a.category==='stretching';
  map.set(k,{id:'repdb-'+a.id,name,muscle:repdbMuscleGroup(a),equipment:repdbEquipment(a),sets:3,min:timed?20:8,max:timed?45:12,unit:timed?'sec':'reps',rest:timed?30:90,difficulty:String(a.difficulty||'intermediate').replace(/^\w/,c=>c.toUpperCase()),primary:(a.primary_muscles||[]).map(muscleDisplay),secondary:(a.secondary_muscles||[]).map(muscleDisplay),instructions:Array.isArray(a.instructions_en)?a.instructions_en:[],mistakes:Array.isArray(a.tips_en)?a.tips_en:[],alternatives:[],source:'repdb',repdbId:a.id,asset:a});
 });
 // Older built-in entries stay only where you have used them (plan, history, favorites, notes).
 (window.GYMLOG_EXERCISES||[]).forEach(x=>{if(!used.has(x.name))return;const k=normalizeExerciseName(x.name);if(!map.has(k))map.set(k,Object.assign({},x,{source:'catalog'}))});
 allExercises().forEach(x=>{const k=normalizeExerciseName(x.name);map.set(k,Object.assign(map.get(k)||{},x,{source:'routine'}))});
 custom.forEach(x=>{const k=normalizeExerciseName(x.name);map.set(k,Object.assign({sets:3,min:8,max:12,unit:'reps',rest:90},map.get(k)||{},x,{source:'custom'}))});
 libraryCacheKey=key;
 return libraryCache=Array.from(map.values()).map(x=>{const meta=exerciseMeta(x);return x.source==='repdb'||x.source==='core'?Object.assign(meta,x):Object.assign(x,meta)});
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

function toggleLibraryFavorite(name){state.libraryFavorites=state.libraryFavorites||[];const i=state.libraryFavorites.indexOf(name);if(i>=0)state.libraryFavorites.splice(i,1);else state.libraryFavorites.push(name);save();renderLibrary()}
function addLibraryExercise(name){
 const x=libraryItems().find(z=>z.name===name);if(!x)return;
 if(days[day].rest){showToast('Choose a training day before adding an exercise.');return}
 const ex={id:uid(),name:x.name,sets:x.sets||3,min:x.min||8,max:x.max||12,initial:[],muscle:x.muscle,equipment:x.equipment,unit:x.unit||'reps',rest:x.rest||90,superset:''};
 days[day].items.push(ex);planAddIntent=false;save();render();showToast(x.name+' added to '+dayTitle()+'.');
 $('exerciseModal').classList.add('hidden');setTab('workout');
}
function createCustomExercise(){openCustomCreator()}
// ---------- V19 Library: 311 exercises with demo videos + coaching text, optional RepDB extras, one exercise sheet ----------
const MEDIA=window.GYMLOG_MEDIA||{g:{},i:{},x:{},s:{},rpBase:'',ekBase:''};
const VIDEO_HOST='https://pub-585d42eb1aa64a67aedf483ec328d3fe.r2.dev/';
const MUSCLE_ORDER=['Chest','Back','Shoulders','Biceps','Triceps','Forearms','Quadriceps','Hamstrings','Glutes','Calves','Core','Full body','Cardio','Mobility','Other'];
const EQUIP_CLASSES=['All','Barbell','Dumbbell','Cable','Machine','Kettlebell','Bands','Bodyweight'];
let libEquip='All',libPlan=false,libVideo=false,libShown=36,libObserver=null,sheet=null,coreIndex=null,mediaKeys=null;
function movementOf(name){return String(name||'').split(' — ')[0]}
function equipClass(e){const s=String(e||'').toLowerCase();return !s?'Bodyweight':/dumbbell/.test(s)?'Dumbbell':/kettlebell/.test(s)?'Kettlebell':/cable/.test(s)?'Cable':/band/.test(s)?'Bands':/machine|smith|lever|sled|leg press|leg curl|leg extension|hack squat|treadmill|elliptical|bike|bicycle|skierg|rower/.test(s)?'Machine':/pull.?up|dip|ring|suspension|trx|bench|box|body|ball|wheel|none|captain|roman|chair|hanging/.test(s)?'Bodyweight':/barbell|ez|trap bar|bar\b/.test(s)?'Barbell':'Other'}
function coreIdx(){if(coreIndex)return coreIndex;const byName=new Map(),byId=new Map();(window.GYMLOG_LIBRARY||[]).forEach(c=>{byId.set(c.id,c);[c.n,c.o].forEach(n=>{const k=normalizeExerciseName(n);if(k&&!byName.has(k))byName.set(k,c)})});return coreIndex={byName,byId}}
function coreByName(name){return name?coreIdx().byName.get(normalizeExerciseName(name))||null:null}
function coreModel(c){const pref=state.settings.videoModel==='female'?'f':'m';return c.g.includes(pref)?(pref==='f'?'female':'male'):(c.g.includes('m')?'male':'female')}
function coreVideoUrl(c,model){return VIDEO_HOST+'exercise-videos/'+model+'/'+c.s+'.mp4'}
function corePoster(c,model){return VIDEO_HOST+'exercise-posters/'+(model||coreModel(c))+'/'+c.s+'.jpg'}
// Older versions saved demo-video names; every one of those names is a core exercise's original name.
function videoRecord(name){return coreByName(name)}
function mediaRecord(name){
 const own=MEDIA.i&&MEDIA.i[name];
 if(own&&(own.r||own.e||own.v))return own;
 const g=MEDIA.g&&MEDIA.g[(own&&own.g)||movementOf(name)];
 if(g)return g;
 // Custom or renamed exercises borrow the media of a movement named inside them, e.g. "Paused Lat Pulldown".
 if(!mediaKeys)mediaKeys=Object.keys(MEDIA.g||{}).map(k=>[k,normalizeExerciseName(k)]).sort((a,b)=>b[1].length-a[1].length);
 const n=' '+normalizeExerciseName(name)+' ',hit=mediaKeys.find(([,kn])=>kn&&n.includes(' '+kn+' '));
 return hit?Object.assign({vClose:1},MEDIA.g[hit[0]]):null;
}
// The core exercise a plan/custom exercise belongs to (same name, or its curated demo when that is an exact match).
function coreFor(x){
 if(x.core)return x.core;const direct=coreByName(x.name);if(direct)return direct;
 if(x.source==='repdb')return null;const r=mediaRecord(x.name);if(r&&r.v&&!r.vClose)return coreByName(r.v);
 const a=repdbMatch(x);return a?coreOwning(a.id):null;
}
// The video exercise that already covers a RepDB exercise (same movement), if any.
function coreOwning(rid){const i=coreIdx();if(!i.byRid){i.byRid=new Map();(window.GYMLOG_LIBRARY||[]).forEach(c=>{if(c.rid&&!i.byRid.has(c.rid))i.byRid.set(c.rid,c)})}return i.byRid.get(rid)||(MEDIA.dup&&MEDIA.dup[rid]?i.byId.get(MEDIA.dup[rid]):null)||null}
function exerciseMedia(x){
 const c=coreFor(x),a=c&&c.rid&&repdbIdx()?repdbIdx().byId.get(c.rid):repdbMatch(x),xr=a&&MEDIA.x?MEDIA.x[a.id]:null,rec=x.source==='repdb'||x.source==='core'?null:mediaRecord(x.name);
 const out={core:c,frames:[],line:[],video:null,videoClose:false,steps:null,sources:[]};
 if(c&&c.rp)out.frames=c.rp.map(s=>MEDIA.rpBase+s+'.webp');else if(a)out.frames=repdbFrames(a);else if(rec&&rec.r)out.frames=rec.r.map(s=>MEDIA.rpBase+s+'.webp');
 if(out.frames.length)out.sources.push('repdb');
 const e=(c&&c.e)||(rec&&rec.e&&rec.e.length?rec.e:null)||(xr&&xr.e&&xr.e.length?xr.e:null);
 if(e){out.line=e.map(s=>MEDIA.ekBase+s+'.svg');out.steps=(MEDIA.s||{})[e[0].slice(0,4)]||null;out.sources.push('everkinetic')}
 let v=c;
 if(!v&&rec&&rec.v){v=coreByName(rec.v);out.videoClose=true}
 if(!v&&xr&&xr.v){v=coreByName(xr.v);out.videoClose=!!xr.vClose}
 if(v){const model=coreModel(v);out.video={core:v,name:v.n,model,url:coreVideoUrl(v,model),poster:corePoster(v,model)};out.sources.push('video')}
 return out;
}
function tileFallback(g){return g.core&&g.core.rp?MEDIA.rpBase+g.core.rp[0]+'.webp':''}
function tileImage(g){
 if(g.core)return corePoster(g.core);
 if(g.asset)return repdbImage(g.asset,'start');
 for(const x of g.variants){const r=mediaRecord(x.name);if(r&&r.r&&r.r.length)return MEDIA.rpBase+r.r[0]+'.webp'}
 return '';
}
// The name a RepDB exercise has in the library (its library-style name, or RepDB's own when two would clash).
let assetNames=null,assetNamesFor=null;
function assetItemName(a){const items=libraryItems();if(assetNamesFor!==items){assetNames=new Map();items.forEach(y=>{if(y.asset)assetNames.set(y.asset.id,y.name)});assetNamesFor=items}return assetNames.get(a.id)||repdbDisplayName(a)}
function libraryGroups(){
 const groups=new Map(),plan=new Set(allExercises().map(x=>x.name)),favs=state.libraryFavorites||[],rank={core:0,repdb:0,routine:1,custom:2,catalog:3};
 libraryItems().forEach((x,i)=>{
  const c=coreFor(x),asset=c?null:(x.source==='repdb'?x.asset:repdbMatch(x));
  const key=c?'c:'+c.id:asset?'r:'+asset.id:'n:'+normalizeExerciseName(x.name),name=c?c.n:asset?(x.source==='repdb'?x.name:assetItemName(asset)):x.name;
  let g=groups.get(key);if(!g){g={key,name,core:c,asset,muscle:c?c.m:asset?repdbMuscleGroup(asset):(x.muscle||'Other'),variants:[],equipment:new Set(),fav:false,plan:false,video:!!c};groups.set(key,g)}
  x._i=i;g.variants.push(x);g.equipment.add(equipClass(c?c.q:x.equipment));
  if(favs.includes(x.name))g.fav=true;if(plan.has(x.name))g.plan=true;
  if(!g.video){const r=x.source==='repdb'?null:mediaRecord(x.name),xr=asset&&MEDIA.x?MEDIA.x[asset.id]:null;if((r&&r.v&&!r.vClose)||(xr&&xr.v&&!xr.vClose))g.video=true}
 });
 groups.forEach(g=>g.variants.sort((a,b)=>(rank[a.source]??4)-(rank[b.source]??4)||a._i-b._i));
 return [...groups.values()];
}
function baseWords(name){return normalizeExerciseName(String(name).replace(/\(.*?\)/g,' ')).split(' ').filter(w=>w&&!['the','with','on','and','a','one','arm','single','seated','standing','lying','incline','decline'].includes(w))}
function relatedFor(g){
 if(g.core){const t=new Set(baseWords(g.core.n));if(!t.size)return [];
  return (window.GYMLOG_LIBRARY||[]).filter(c=>c.id!==g.core.id&&c.m===g.core.m).map(c=>[c,baseWords(c.n).filter(w=>t.has(w)).length]).filter(p=>p[1]>=Math.min(2,t.size)).sort((p,q)=>q[1]-p[1]||p[0].n.localeCompare(q[0].n)).map(p=>({name:p[0].n,img:corePoster(p[0]),fb:p[0].rp?MEDIA.rpBase+p[0].rp[0]+'.webp':'',video:true}))}
 const idx=repdbIdx();if(!g.asset||!idx||!g.asset.variation_group)return [];
 const t=new Set(normalizeExerciseName(g.asset.name_en).split(' '));
 return (idx.byGroup.get(g.asset.variation_group)||[]).filter(a=>a.id!==g.asset.id&&!coreOwning(a.id)).map(a=>[a,normalizeExerciseName(a.name_en).split(' ').filter(w=>t.has(w)).length]).sort((p,q)=>q[1]-p[1]||p[0].name_en.localeCompare(q[0].name_en)).map(p=>({name:assetItemName(p[0]),img:repdbImage(p[0],'start'),video:false}));
}
function findGroup(name){const n=normalizeExerciseName(name),gs=libraryGroups();return gs.find(g=>normalizeExerciseName(g.name)===n)||gs.find(g=>g.variants.some(v=>normalizeExerciseName(v.name)===n))||gs.find(g=>g.core&&normalizeExerciseName(g.core.o)===n)||gs.find(g=>g.asset&&normalizeExerciseName(g.asset.name_en)===n)||null}
function variantLabel(x,g){if(x.source==='routine'||x.source==='custom')return x.name===g.name?'Your plan':x.name;return x.name}
function libraryTile(g){
 const img=tileImage(g),c=g.core,fb=tileFallback(g);
 return '<button type="button" class="lib-tile'+(c?' is-video':'')+'" data-open="'+escapeHtml(g.name)+'"><span class="lib-media"><b class="lib-mono" aria-hidden="true">'+escapeHtml(g.muscle.slice(0,2).toUpperCase())+'</b>'+(img?'<img src="'+escapeHtml(img)+'"'+(fb?' data-fallback="'+escapeHtml(fb)+'"':'')+' alt="" loading="lazy" decoding="async">':'')+(g.video?'<span class="lib-badge" aria-label="Has a video">'+ic('play',1)+'</span>':'')+(g.fav?'<span class="lib-fav" aria-label="Favorite">'+ic('star')+'</span>':'')+'</span><span class="lib-name">'+escapeHtml(g.name)+'</span><span class="lib-sub">'+escapeHtml(c?c.q:g.asset?repdbEquipment(g.asset):(g.variants[0].equipment||g.muscle))+(g.plan?' · <em>In your plan</em>':'')+'</span></button>';
}
function renderLibrary(){
 if(tab!=='library')return; // rebuilt when the Library tab opens
 const q=$('librarySearch').value.trim().toLowerCase(),sort=$('librarySort').value||'alpha',favOnly=$('favoritesOnly').classList.contains('active'),all=libraryGroups();
 const counts={};all.forEach(g=>counts[g.muscle]=(counts[g.muscle]||0)+1);
 const muscles=['All',...MUSCLE_ORDER.filter(m=>counts[m]),...Object.keys(counts).filter(m=>!MUSCLE_ORDER.includes(m)).sort()];
 if(!muscles.includes(filter))filter='All';
 $('muscleFilters').innerHTML=muscles.map(m=>'<button type="button" class="filter-chip '+(filter===m?'active':'')+'" data-filter="'+escapeHtml(m)+'" aria-pressed="'+(filter===m)+'">'+escapeHtml(m)+'<span class="chip-count">'+(m==='All'?all.length:counts[m])+'</span></button>').join('');
 $('muscleFilters').querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;libShown=36;renderLibrary()});
 $('equipmentChips').innerHTML=EQUIP_CLASSES.map(e=>'<button type="button" class="filter-chip sm '+(libEquip===e?'active':'')+'" data-equip="'+e+'" aria-pressed="'+(libEquip===e)+'">'+(e==='All'?'Any equipment':e)+'</button>').join('');
 $('equipmentChips').querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>{libEquip=b.dataset.equip;libShown=36;renderLibrary()});
 $('planOnly').classList.toggle('active',libPlan);$('planOnly').setAttribute('aria-pressed',String(libPlan));
 $('favoritesOnly').setAttribute('aria-pressed',String(favOnly));
 $('videoOnly').classList.toggle('active',libVideo);$('videoOnly').setAttribute('aria-pressed',String(libVideo));
 const hit=g=>!q||g.name.toLowerCase().includes(q)||g.muscle.toLowerCase().includes(q)||(g.core&&(g.core.o.toLowerCase().includes(q)||String(g.core.t).toLowerCase().includes(q)))||(g.asset&&String(g.asset.name_en).toLowerCase().includes(q))||g.variants.some(v=>v.name.toLowerCase().includes(q)||String(v.equipment||'').toLowerCase().includes(q)||(v.primary||[]).some(m=>String(m).toLowerCase().includes(q)));
 const list=all.filter(g=>(filter==='All'||g.muscle===filter)&&(libEquip==='All'||g.equipment.has(libEquip))&&(!favOnly||g.fav)&&(!libPlan||g.plan)&&(!libVideo||g.video)&&hit(g));
 const fit=new Map();if(sort==='fit')list.forEach(g=>fit.set(g,Math.max(...g.variants.map(v=>exerciseEvidence(v).fit))+(g.core?5:0)));
 const byName=(a,b)=>sort==='fit'?fit.get(b)-fit.get(a)||a.name.localeCompare(b.name):a.name.localeCompare(b.name);
 const sectioned=!q&&filter==='All',mRank=m=>{const i=MUSCLE_ORDER.indexOf(m);return i<0?99:i};
 list.sort((a,b)=>sectioned?mRank(a.muscle)-mRank(b.muscle)||a.muscle.localeCompare(b.muscle)||byName(a,b):byName(a,b));
 const shown=list.slice(0,libShown),inList={};list.forEach(g=>inList[g.muscle]=(inList[g.muscle]||0)+1);
 let html='',last='';
 shown.forEach(g=>{if(sectioned&&g.muscle!==last){if(last)html+='</div>';html+='<h3 class="lib-section"><span>'+escapeHtml(g.muscle)+'</span><small>'+inList[g.muscle]+'</small></h3><div class="lib-grid">';last=g.muscle}else if(!sectioned&&!last){html+='<div class="lib-grid">';last='-'}html+=libraryTile(g)});
 if(last)html+='</div>';
 if(list.length>libShown)html+='<div class="lib-more" id="libraryMore"><button type="button" class="btn" id="libraryMoreBtn">Show '+Math.min(36,list.length-libShown)+' more</button></div>';
 const active=filter!=='All'||libEquip!=='All'||favOnly||libPlan||libVideo||!!q;
 $('libraryList').innerHTML=html||'<div class="empty-state v7-empty"><b>No exercises match</b><span>Try another search or clear the filters.</span><button type="button" class="btn" id="resetLibraryEmpty">Clear search and filters</button></div>';
 const vids=list.filter(g=>g.video).length;
 $('libraryCount').textContent=list.length+' exercise'+(list.length===1?'':'s')+(vids===list.length?', all with video and coaching notes':' · '+vids+' with video');
 const note=$('libraryNote');note.classList.toggle('hidden',exerciseVisualStatus==='ready');
 note.textContent=exerciseVisualStatus==='loading'?'Adding about 590 illustrated exercises. This happens once, then they stay on your phone.':'About 590 illustrated exercises download the first time you are online. The ones with video are all here.';
 $('clearLibrarySearch').classList.toggle('hidden',!q);$('clearLibraryFilters').classList.toggle('hidden',!active);
 $('libraryList').querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openExerciseDetails(b.dataset.open));
 $('resetLibraryEmpty')?.addEventListener('click',resetLibraryFilters);
 const moreEl=$('libraryMore');if(libObserver){libObserver.disconnect();libObserver=null}
 if(moreEl){$('libraryMoreBtn').onclick=()=>{libShown+=36;renderLibrary()};if('IntersectionObserver'in window){libObserver=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)&&tab==='library'){libObserver.disconnect();libObserver=null;libShown+=36;renderLibrary()}},{rootMargin:'400px'});libObserver.observe(moreEl)}}
}
function toggleVideoOnly(){libVideo=!libVideo;libShown=36;renderLibrary()}
function resetLibraryFilters(){
 filter='All';libEquip='All';libPlan=false;libVideo=false;libShown=36;$('librarySearch').value='';$('favoritesOnly').classList.remove('active');renderLibrary();
}
function openExerciseTutorial(name){openExerciseDetails(name,{mode:'video',variant:name})}
function openExerciseDetails(name,opts){
 opts=opts||{};const g=findGroup(name);if(!g){showToast('That exercise is not in the library.');return}
 const x=g.variants.find(v=>v.name===(opts.variant||name))||g.variants[0];
 sheet={group:g.name,variant:x.name,mode:opts.mode||null,relAll:false};
 renderExerciseSheet();$('exerciseModal').classList.remove('hidden');$('exerciseModal').querySelector('.exercise-dialog').scrollTop=0;
}
const MUSCLE_WORDS={delts:'shoulders',deltoids:'shoulders','anterior deltoid':'front deltoid','rear deltoids':'rear deltoid','posterior deltoid':'rear deltoid',quads:'quadriceps',abdominals:'abs','rectus abdominis':'abs',pectorals:'chest','upper pectorals':'chest','upper back':'back','middle back':'back',erectors:'erector spinae','spinal erectors':'erector spinae','lower back':'erector spinae',glutes:'glute'};
function renderExerciseSheet(){
 const g=findGroup(sheet.group);if(!g)return;const x=g.variants.find(v=>v.name===sheet.variant)||g.variants[0];sheet.variant=x.name;
 const media=exerciseMedia(x),c=media.core,asset=c?null:(repdbMatch(x)||g.asset),saved=(state.exerciseTutorials||{})[x.name]||'',yt=youtubeVideoId(saved),isFav=(state.libraryFavorites||[]).includes(x.name),ev=exerciseEvidence(x),inPlan=allExercises().some(z=>z.name===x.name);
 const modes=[];if(yt)modes.push(['yt','Your video']);if(media.video&&!media.videoClose)modes.push(['video','Video']);if(media.frames.length)modes.push(['anim','Illustration']);if(media.line.length)modes.push(['line','Line drawing']);if(media.video&&media.videoClose)modes.push(['video','Similar video']);
 let mode=modes.some(m=>m[0]===sheet.mode)?sheet.mode:(modes[0]||[''])[0];sheet.mode=mode;
 const anim=(frames,cls)=>'<div class="ex-anim '+cls+(frames.length>1?' is-looping':'')+'">'+frames.map((f,i)=>'<img src="'+escapeHtml(f)+'" alt="'+escapeHtml(x.name)+(i?' — end position':' — start position')+'"'+(i?' class="ex-frame-b"':'')+'>').join('')+'</div>';
 const ytSearch='https://www.youtube.com/results?search_query='+encodeURIComponent((c?c.o:x.name)+' exercise form tutorial');
 let stage='';
 if(mode==='yt')stage='<div class="ex-video"><iframe src="https://www.youtube-nocookie.com/embed/'+yt+'?rel=0" title="'+escapeHtml(x.name)+' tutorial" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>';
 else if(mode==='video'){const v=media.video,both=v.core.g.length>1;stage='<div class="ex-video is-wide"><video id="sheetVideo" src="'+escapeHtml(v.url)+'" poster="'+escapeHtml(v.poster)+'" autoplay muted loop playsinline controls preload="auto"></video></div><div class="ex-caption-row"><p class="ex-caption">'+(media.videoClose?'Closest demo: ':'Demo: ')+escapeHtml(v.name)+'</p>'+(both?'<div class="ex-model" role="group" aria-label="Demo model"><button type="button" data-model="male" class="'+(v.model==='male'?'active':'')+'">Male</button><button type="button" data-model="female" class="'+(v.model==='female'?'active':'')+'">Female</button></div>':'')+'</div>'}
 else if(mode==='anim')stage=anim(media.frames,'is-art')+'<p class="ex-caption">Start and end position, looping</p>';
 else if(mode==='line')stage=anim(media.line,'is-line')+'<p class="ex-caption">Line drawing: start and end position</p>';
 else stage='<div class="ex-empty"><b class="lib-mono">'+escapeHtml(g.muscle.slice(0,2).toUpperCase())+'</b><p>No picture or video for this one yet.</p><a class="btn sm" href="'+ytSearch+'" target="_blank" rel="noopener">Find a tutorial on YouTube'+ic('external')+'</a></div>';
 const tabs=modes.length>1?'<div class="ex-tabs" role="tablist">'+modes.map(m=>'<button type="button" role="tab" aria-selected="'+(m[0]===mode)+'" class="'+(m[0]===mode?'active':'')+'" data-mode="'+m[0]+'">'+(m[0]==='video'||m[0]==='yt'?ic('play',1):'')+m[1]+'</button>').join('')+'</div>':'';
 const variants=g.variants.length>1?'<div class="ex-block"><h3>Versions <small>'+g.variants.length+'</small></h3><div class="ex-variants">'+g.variants.map(v=>'<button type="button" class="filter-chip sm '+(v.name===x.name?'active':'')+'" data-variant="'+escapeHtml(v.name)+'" aria-pressed="'+(v.name===x.name)+'">'+(v.source==='routine'?'<i class="plan-dot" aria-label="In your plan"></i>':'')+escapeHtml(variantLabel(v,g))+'</button>').join('')+'</div></div>':'';
 const list=(t,items,cls)=>items&&items.length?'<div class="ex-block"><h3>'+t+'</h3><'+(cls==='ex-steps'?'ol':'ul')+' class="'+cls+'">'+items.map(s=>'<li>'+escapeHtml(s)+'</li>').join('')+'</'+(cls==='ex-steps'?'ol':'ul')+'></div>':'';
 let coaching='';
 if(c)coaching=(c.desc?'<p class="ex-lead">'+escapeHtml(c.desc)+'</p>':'')+list('How to do it',c.steps,'ex-steps')+list('Form cues',c.cues,'ex-cues')+list('Common mistakes',c.mis,'ex-cues is-warn')+(c.br?'<div class="ex-block"><h3>Breathing</h3><p class="ex-text">'+escapeHtml(c.br)+'</p></div>':'');
 else{const steps=(asset&&asset.instructions_en&&asset.instructions_en.length?asset.instructions_en:null)||media.steps||x.instructions||[],cues=(asset&&asset.tips_en&&asset.tips_en.length?asset.tips_en:null)||x.mistakes||[];coaching=(asset&&asset.description_en?'<p class="ex-lead">'+escapeHtml(asset.description_en)+'</p>':'')+list('How to do it',steps,'ex-steps')+list(asset&&asset.tips_en&&asset.tips_en.length?'Coaching cues':'Avoid',cues,'ex-cues')}
 const primary=c?[c.t].filter(Boolean):asset?asset.primary_muscles.map(muscleDisplay):(x.primary||[x.muscle]),secondary=c?(c.sec||[]):asset?asset.secondary_muscles.map(muscleDisplay):(x.secondary||[]);
 const mapWords=arr=>arr.map(m=>MUSCLE_WORDS[String(m).toLowerCase()]||m);
 const rel=relatedFor(g),relShown=sheet.relAll?rel:rel.slice(0,8);
 const related=rel.length?'<div class="ex-block"><h3>Related exercises <small>'+rel.length+'</small></h3><div class="ex-related">'+relShown.map(r=>'<button type="button" class="ex-rel" data-related="'+escapeHtml(r.name)+'"><span class="ex-rel-img">'+(r.img?'<img src="'+escapeHtml(r.img)+'"'+(r.fb?' data-fallback="'+escapeHtml(r.fb)+'"':'')+' alt="" loading="lazy">':'')+(r.video?'<span class="lib-badge">'+ic('play',1)+'</span>':'')+'</span><span class="ex-rel-name">'+escapeHtml(r.name)+'</span></button>').join('')+'</div>'+(rel.length>relShown.length?'<button type="button" class="text-btn" data-rel-all>Show all '+rel.length+'</button>':'')+'</div>':'';
 const credits=[media.video?'Video'+(c?' and coaching notes':'')+': <a href="https://github.com/harshvishu/free-exercise-db-with-videos" target="_blank" rel="noopener">free-exercise-db-with-videos</a> (MIT)':'',media.sources.includes('repdb')?'Illustrations: <a href="https://repdb.co" target="_blank" rel="noopener">RepDB (repdb.co)</a>':'',media.sources.includes('everkinetic')?'Line drawings: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>':''].filter(Boolean).join(' · ');
 $('exerciseModalTitle').textContent=x.name;$('exerciseModalSubtitle').textContent=(c?c.m:x.muscle)+' · '+(c?c.q:(x.equipment||'Bodyweight'))+(c&&c.d?' · '+c.d:asset&&asset.difficulty?' · '+String(asset.difficulty).replace(/^\w/,ch=>ch.toUpperCase()):'')+(inPlan?' · In your plan':'');
 $('exerciseModalBody').innerHTML='<div class="ex-stage">'+stage+'</div>'+tabs+
  '<div class="ex-actions"><button type="button" class="btn primary" data-sheet-add>'+ic('plus')+(inPlan?'Add again':'Add to '+escapeHtml(days[day].rest?'plan':days[day].name.toLowerCase().replace(/\b\w/g,ch=>ch.toUpperCase())))+'</button><button type="button" class="btn'+(isFav?' is-saved':'')+'" data-sheet-fav aria-pressed="'+isFav+'">'+ic('star')+(isFav?'Saved':'Save')+'</button><a class="btn ghost" href="'+ytSearch+'" target="_blank" rel="noopener">YouTube'+ic('external')+'</a></div>'+
  variants+
  '<div class="ex-cols"><div>'+coaching+'</div><div><div class="ex-block"><h3>Muscles worked</h3>'+muscleMapSvg({primary:mapWords(primary),secondary:mapWords(secondary)})+'<div class="v6-muscle-tags">'+primary.map(m=>'<span class="primary">'+escapeHtml(muscleDisplay(m))+'</span>').join('')+secondary.map(m=>'<span>'+escapeHtml(muscleDisplay(m))+'</span>').join('')+'</div></div></div></div>'+
  related+
  '<details class="ex-more"><summary>Selection guide<span>'+ev.fit+'/100</span></summary><p>'+escapeHtml(ev.label)+'. '+escapeHtml(ev.explanation)+'</p><p class="tiny muted">'+escapeHtml(ev.confidence)+'</p></details>'+
  '<details class="ex-more"><summary>Your rating<span>'+((state.exerciseRatings||{})[x.name]?(state.exerciseRatings[x.name]+'/5'):'Not rated')+'</span></summary><div class="v6-rate-row"><label for="exerciseRating">How well does it work for you?</label><select id="exerciseRating"><option value="">Choose</option>'+[5,4,3,2,1].map(n=>'<option value="'+n+'"'+((state.exerciseRatings||{})[x.name]==n?' selected':'')+'>'+n+' · '+['','Poor','Fair','Good','Very good','Excellent'][n]+'</option>').join('')+'</select></div><button type="button" class="btn sm" id="saveExerciseRating">Save rating</button></details>'+
  '<details class="ex-more"><summary>Your own video<span>'+(yt?'Saved':'Optional')+'</span></summary><div class="v10-video-link"><label for="tutorialUrl">YouTube link</label><div><input id="tutorialUrl" type="url" inputmode="url" autocomplete="url" placeholder="https://www.youtube.com/shorts/…" value="'+escapeHtml(saved)+'"><button type="button" class="btn primary" id="saveTutorialUrl">Save link</button></div><small>Shorts, standard and youtu.be links work. Your link shows first.</small>'+(yt?'<button type="button" class="text-btn" id="removeTutorialUrl">'+ic('trash')+'Remove saved link</button>':'')+'</div></details>'+
  (credits?'<p class="ex-credits">'+credits+'</p>':'');
 const body=$('exerciseModalBody');
 body.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{sheet.mode=b.dataset.mode;renderExerciseSheet()});
 body.querySelectorAll('[data-model]').forEach(b=>b.onclick=()=>{state.settings.videoModel=b.dataset.model;save();renderExerciseSheet()});
 body.querySelectorAll('[data-variant]').forEach(b=>b.onclick=()=>{sheet.variant=b.dataset.variant;renderExerciseSheet()});
 body.querySelectorAll('[data-related]').forEach(b=>b.onclick=()=>openExerciseDetails(b.dataset.related));
 body.querySelector('[data-rel-all]')?.addEventListener('click',()=>{sheet.relAll=true;renderExerciseSheet()});
 body.querySelector('[data-sheet-add]').onclick=()=>addLibraryExercise(x.name);
 body.querySelector('[data-sheet-fav]').onclick=()=>{toggleLibraryFavorite(x.name);renderExerciseSheet()};
 const vid=$('sheetVideo');if(vid)vid.addEventListener('error',()=>{if(sheet.mode!=='video')return;sheet.mode=media.frames.length?'anim':media.line.length?'line':'none';renderExerciseSheet();showToast('The video could not load. Showing the illustration instead.')});
 body.querySelectorAll('.ex-rel img').forEach(im=>im.addEventListener('error',()=>{const f=im.dataset.fallback;if(f){im.removeAttribute('data-fallback');im.src=f}else im.remove()}));
 body.querySelectorAll('.ex-anim img').forEach(im=>im.addEventListener('error',()=>{const box=im.closest('.ex-anim');if(!box)return;box.classList.remove('is-looping');if(im.classList.contains('ex-frame-b')){im.remove();return}if(!box.querySelector('.ex-img-error'))box.insertAdjacentHTML('beforeend','<p class="ex-img-error">Picture unavailable offline. It loads once you are online.</p>')}));
 $('saveExerciseRating').onclick=()=>{const v=Number($('exerciseRating').value);if(!v)return showToast('Choose a rating first.');state.exerciseRatings=state.exerciseRatings||{};state.exerciseRatings[x.name]=v;save();renderExerciseSheet();showToast('Rating saved.')};
 $('saveTutorialUrl').onclick=()=>{const raw=$('tutorialUrl').value.trim();if(!raw)return showToast('Paste a YouTube link first.');if(!youtubeVideoId(raw))return showToast('Enter a valid YouTube link.');state.exerciseTutorials=state.exerciseTutorials||{};state.exerciseTutorials[x.name]=raw;if(!save())return;sheet.mode='yt';renderExerciseSheet();showToast('Video saved for '+x.name+'.')};
 $('removeTutorialUrl')?.addEventListener('click',()=>{delete state.exerciseTutorials[x.name];save();sheet.mode=null;renderExerciseSheet();showToast('Saved video removed.')});
}

// ---------- V21 Exercise settings, swap and custom exercises: one sheet instead of pop-up questions ----------
let planEdit=null,planAddIntent=false;
const REST_CHOICES=[30,45,60,90,120,150,180,240],SUPERSETS=['','A','B','C','D'];
const EQUIP_CHOICES=['Barbell','Dumbbell','Cable','Machine','Smith machine','EZ bar','Kettlebell','Band','Bodyweight','Other'];
function dayTitle(){return days[day].name.toLowerCase().replace(/\b\w/g,ch=>ch.toUpperCase())}
function planEntryPrefix(x){return days[day].id+'_'+x.id+'_'}
function loggedSetCount(i){const x=days[day].items[i];if(!x)return 0;let n=0;for(let s=0;s<x.sets;s++){const v=state.entries[planEntryPrefix(x)+s];if(v&&v.done)n++}return n}
function planSnapshot(x){const {id,prev,...rest}=x;return JSON.parse(JSON.stringify(rest))}
function showPlanModal(){$('planModal').classList.remove('hidden');$('planModal').querySelector('.exercise-dialog').scrollTop=0}
function closePlanEditor(){$('planModal').classList.add('hidden');planEdit=null}
function openPlanEditor(i,tab){
 const x=days[day]&&days[day].items[i];if(!x)return;
 planEdit={mode:'edit',i,tab:tab||'settings',equip:'All',all:false,confirmRemove:false,draft:{name:x.name,muscle:x.muscle||'Other',equipment:x.equipment||'Other',sets:x.sets,min:x.min,max:x.max,unit:x.unit==='sec'?'sec':'reps',rest:x.rest||90,superset:x.superset||''}};
 renderPlanEditor();showPlanModal();
}
function openCustomCreator(){
 planEdit={mode:'custom',tab:'settings',draft:{name:'',muscle:filter!=='All'&&MUSCLE_ORDER.includes(filter)?filter:'Chest',equipment:'Dumbbell',sets:3,min:8,max:12,unit:'reps',rest:90,superset:'',addToDay:planAddIntent&&!days[day].rest}};
 renderPlanEditor();showPlanModal();setTimeout(()=>{const n=$('peName');if(n)n.focus()},60);
}
function planFormHtml(dr){
 const edit=planEdit.mode==='edit',timed=dr.unit==='sec';
 const opts=(list,cur)=>(list.includes(cur)?list:[cur,...list]).map(v=>'<option'+(v===cur?' selected':'')+'>'+escapeHtml(v)+'</option>').join('');
 const rests=REST_CHOICES.includes(+dr.rest)?REST_CHOICES:[...REST_CHOICES,+dr.rest].sort((a,b)=>a-b);
 return '<div class="pe-form">'+
  '<label class="pe-field"><span class="pe-label">Name</span><input id="peName" type="text" data-pe="name" value="'+escapeHtml(dr.name)+'" autocomplete="off" placeholder="e.g. Paused Box Squat">'+(edit?'<small class="pe-help">Your logged history stays under the name you used when you logged it.</small>':'')+'</label>'+
  '<div class="pe-two"><label class="pe-field"><span class="pe-label">Muscle</span><select data-pe="muscle">'+opts(MUSCLE_ORDER,dr.muscle)+'</select></label><label class="pe-field"><span class="pe-label">Equipment</span><select data-pe="equipment">'+opts(EQUIP_CHOICES,dr.equipment)+'</select></label></div>'+
  '<div class="pe-two"><div class="pe-field"><span class="pe-label" id="peSetsLabel">Sets</span><div class="stepper" role="group" aria-labelledby="peSetsLabel"><button type="button" class="icon-btn" data-step="-1" aria-label="One set fewer"><span aria-hidden="true">−</span></button><output id="peSets" aria-live="polite">'+dr.sets+'</output><button type="button" class="icon-btn" data-step="1" aria-label="One set more">'+ic('plus')+'</button></div></div>'+
  '<div class="pe-field"><span class="pe-label">Target</span><div class="seg" role="group" aria-label="Count reps or seconds"><button type="button" data-unit="reps" class="'+(timed?'':'active')+'" aria-pressed="'+!timed+'">Reps</button><button type="button" data-unit="sec" class="'+(timed?'active':'')+'" aria-pressed="'+timed+'">Seconds</button></div></div></div>'+
  '<div class="pe-field"><span class="pe-label">'+(timed?'Seconds per set':'Reps per set')+'</span><div class="pe-range"><input type="number" inputmode="numeric" min="1" step="1" data-pe="min" value="'+escapeHtml(dr.min)+'" aria-label="From"><span>to</span><input type="number" inputmode="numeric" min="1" step="1" data-pe="max" value="'+escapeHtml(dr.max)+'" aria-label="To"></div></div>'+
  '<div class="pe-field"><span class="pe-label">Rest between sets</span><div class="pe-chips">'+rests.map(r=>'<button type="button" class="filter-chip sm'+(+dr.rest===r?' active':'')+'" data-rest="'+r+'" aria-pressed="'+(+dr.rest===r)+'">'+formatTime(r)+'</button>').join('')+'</div></div>'+
  (edit?'<div class="pe-field"><span class="pe-label">Superset</span><div class="pe-chips">'+SUPERSETS.map(s=>'<button type="button" class="filter-chip sm'+(dr.superset===s?' active':'')+'" data-superset="'+s+'" aria-pressed="'+(dr.superset===s)+'">'+(s||'None')+'</button>').join('')+'</div><small class="pe-help">Exercises with the same letter alternate sets.</small></div>'
   :(days[day].rest?'':'<label class="pe-check"><input type="checkbox" data-pe="addToDay"'+(dr.addToDay?' checked':'')+'>Also add to '+escapeHtml(dayTitle())+'</label>'))+
  '<p class="pe-error" id="peError" role="alert"></p>'+
  '<div class="pe-actions"><button type="button" class="btn primary" data-pe-save>'+(edit?'Save changes':'Save to library')+'</button>'+
  (edit?'<button type="button" class="btn danger" data-pe-remove>'+ic('trash')+(planEdit.confirmRemove?(loggedSetCount(planEdit.i)?'Remove, logged sets too':'Tap again to remove'):'Remove')+'</button>':'')+'</div></div>';
}
function swapCandidates(x){
 const groups=libraryGroups(),g0=findGroup(x.name),m=g0?g0.muscle:(x.muscle||'Other'),base=new Set(baseWords(g0?g0.name:x.name));
 const inPlan=new Set(days[day].items.map(z=>normalizeExerciseName(z.name)));
 return groups.filter(g=>g!==g0&&g.muscle===m&&!inPlan.has(normalizeExerciseName(g.name))).map(g=>{const same=baseWords(g.name).filter(t=>base.has(t)).length;return {g,same,score:same*10+(g.video?4:0)+(g.core?1:0)}}).sort((a,b)=>b.score-a.score||a.g.name.localeCompare(b.g.name));
}
function swapHtml(x){
 const all=swapCandidates(x),kept=loggedSetCount(planEdit.i);
 const classes=['All',...EQUIP_CLASSES.slice(1).filter(e=>all.some(c=>c.g.equipment.has(e)))];if(!classes.includes(planEdit.equip))planEdit.equip='All';
 const list=all.filter(c=>planEdit.equip==='All'||c.g.equipment.has(planEdit.equip)),shown=planEdit.all?list:list.slice(0,12);
 const row=c=>{const g=c.g,img=tileImage(g),fb=tileFallback(g),eq=g.core?g.core.q:g.asset?repdbEquipment(g.asset):(g.variants[0].equipment||'');
  return '<button type="button" class="swap-row" data-swap="'+escapeHtml(g.name)+'"><span class="swap-img"><b class="lib-mono" aria-hidden="true">'+escapeHtml(g.muscle.slice(0,2).toUpperCase())+'</b>'+(img?'<img src="'+escapeHtml(img)+'"'+(fb?' data-fallback="'+escapeHtml(fb)+'"':'')+' alt="" loading="lazy">':'')+'</span><span><span class="swap-name">'+escapeHtml(g.name)+'</span><span class="swap-sub">'+escapeHtml(eq)+(g.video?' · Video':'')+(c.same?' · Same movement':'')+'</span></span>'+ic('chevron')+'</button>'};
 return (x.prev?'<button type="button" class="btn sm swap-back" data-swap="'+escapeHtml(x.prev.name)+'">'+ic('swap')+'Back to '+escapeHtml(x.prev.name)+'</button>':'')+
  '<p class="swap-intro">Other '+escapeHtml((findGroup(x.name)||{muscle:x.muscle}).muscle.toLowerCase())+' exercises, closest first. Pick the equipment that is free, then tap to swap. Sets, reps and rest stay the same.</p>'+
  (kept?'<p class="swap-note">You have ticked '+kept+' set'+(kept>1?'s':'')+' of '+escapeHtml(x.name)+'. Swapping keeps '+(kept>1?'them':'it')+' and adds the new exercise below.</p>':'')+
  '<div class="pe-chips swap-equip">'+classes.map(e=>'<button type="button" class="filter-chip sm'+(planEdit.equip===e?' active':'')+'" data-swap-equip="'+e+'" aria-pressed="'+(planEdit.equip===e)+'">'+(e==='All'?'Any equipment':e)+'</button>').join('')+'</div>'+
  (list.length?'<div class="swap-list">'+shown.map(row).join('')+'</div>'+(list.length>shown.length?'<button type="button" class="text-btn" data-swap-all>Show all '+list.length+'</button>':'')
   :'<p class="swap-intro">No other exercises for this muscle with that equipment. Try another chip.</p>');
}
function renderPlanEditor(){
 if(!planEdit)return;const edit=planEdit.mode==='edit',x=edit?days[day].items[planEdit.i]:null;if(edit&&!x)return closePlanEditor();
 const dlg=$('planModal').querySelector('.exercise-dialog'),top=dlg.scrollTop;
 $('planModalTitle').textContent=edit?x.name:'New custom exercise';
 $('planModalSubtitle').textContent=edit?dayTitle()+' · exercise '+(planEdit.i+1)+' of '+days[day].items.length:'Saved to your library on this phone';
 const tabs=edit?'<div class="ex-tabs pe-tabs" role="tablist">'+[['settings','Settings'],['swap','Swap']].map(t=>'<button type="button" role="tab" aria-selected="'+(planEdit.tab===t[0])+'" class="'+(planEdit.tab===t[0]?'active':'')+'" data-pe-tab="'+t[0]+'">'+(t[0]==='swap'?ic('swap'):'')+t[1]+'</button>').join('')+'</div>':'';
 const body=$('planModalBody');body.innerHTML=tabs+(edit&&planEdit.tab==='swap'?swapHtml(x):planFormHtml(planEdit.draft));
 dlg.scrollTop=top;
 const dr=planEdit.draft;
 body.querySelectorAll('[data-pe-tab]').forEach(b=>b.onclick=()=>{planEdit.tab=b.dataset.peTab;renderPlanEditor();dlg.scrollTop=0});
 body.querySelectorAll('[data-pe]').forEach(el=>{const p=el.dataset.pe;el.addEventListener(el.type==='checkbox'||el.tagName==='SELECT'?'change':'input',()=>{dr[p]=el.type==='checkbox'?el.checked:el.value})});
 body.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{dr.sets=Math.min(20,Math.max(1,(+dr.sets||1)+ +b.dataset.step));$('peSets').textContent=dr.sets});
 body.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{if(dr.unit===b.dataset.unit)return;dr.unit=b.dataset.unit;if(dr.unit==='sec'&&+dr.max<15){dr.min=30;dr.max=45}else if(dr.unit==='reps'&&+dr.min>=15){dr.min=8;dr.max=12}renderPlanEditor()});
 body.querySelectorAll('[data-rest]').forEach(b=>b.onclick=()=>{dr.rest=+b.dataset.rest;renderPlanEditor()});
 body.querySelectorAll('[data-superset]').forEach(b=>b.onclick=()=>{dr.superset=b.dataset.superset;renderPlanEditor()});
 body.querySelector('[data-pe-save]')?.addEventListener('click',savePlanEditor);
 body.querySelector('[data-pe-remove]')?.addEventListener('click',()=>{if(!planEdit.confirmRemove){planEdit.confirmRemove=true;renderPlanEditor();return}removePlanItem(planEdit.i)});
 body.querySelectorAll('[data-swap-equip]').forEach(b=>b.onclick=()=>{planEdit.equip=b.dataset.swapEquip;planEdit.all=false;renderPlanEditor()});
 body.querySelector('[data-swap-all]')?.addEventListener('click',()=>{planEdit.all=true;renderPlanEditor()});
 body.querySelectorAll('[data-swap]').forEach(b=>b.onclick=()=>swapPlanExercise(planEdit.i,b.dataset.swap));
 body.querySelectorAll('.swap-img img').forEach(im=>im.addEventListener('error',()=>{const f=im.dataset.fallback;if(f){im.removeAttribute('data-fallback');im.src=f}else im.remove()}));
}
function planError(msg){const el=$('peError');if(el)el.textContent=msg;else showToast(msg)}
function savePlanEditor(){
 const dr=planEdit.draft,name=String(dr.name||'').trim(),sets=+dr.sets,min=+dr.min,max=+dr.max,rest=+dr.rest||90,unit=dr.unit==='sec'?'sec':'reps';
 if(!name)return planError('Give the exercise a name.');
 if(!Number.isInteger(sets)||sets<1||sets>20)return planError('Sets must be between 1 and 20.');
 if(!Number.isInteger(min)||min<1||!Number.isInteger(max)||max<min)return planError('Use whole numbers, with the second at least as high as the first.');
 const fields={name,muscle:dr.muscle||'Other',equipment:dr.equipment||'Other',sets,min,max,unit,rest};
 if(planEdit.mode==='custom'){
  if(libraryItems().some(z=>normalizeExerciseName(z.name)===normalizeExerciseName(name)))return planError('That name is already in the library. Search for it there, or pick another name.');
  state.customExercises=state.customExercises||[];state.customExercises.push(Object.assign({id:uid(),initial:[]},fields));
  const added=dr.addToDay&&!days[day].rest;if(added){days[day].items.push(Object.assign({id:uid(),initial:[],superset:''},fields));planAddIntent=false}
  save();closePlanEditor();render();showToast(added?name+' saved and added to '+dayTitle()+'.':name+' saved to your library.');return;
 }
 const x=days[day].items[planEdit.i];if(!x)return closePlanEditor();
 Object.assign(x,fields,{superset:dr.superset||''});
 save();closePlanEditor();render();showToast('Saved.');
}
function removePlanItem(i){
 const d=days[day],x=d.items[i];if(!x)return;
 Object.keys(state.entries).forEach(k=>{if(k.startsWith(planEntryPrefix(x)))delete state.entries[k]});
 d.items.splice(i,1);save();closePlanEditor();render();showToast(x.name+' removed from '+dayTitle()+'.');
}
function swapPlanExercise(i,name){
 const d=days[day],x=d.items[i];if(!x)return;let next;
 if(x.prev&&x.prev.name===name)next=Object.assign({},x.prev,{id:uid(),superset:x.superset||''});
 else{
  const g=findGroup(name);if(!g)return showToast('That exercise is not in the library.');
  const it=libraryItems().find(z=>z.name===g.name)||g.variants[0],timed=(it.unit||'reps')==='sec',same=timed===(x.unit==='sec');
  next={id:uid(),name:g.name,muscle:it.muscle||x.muscle,equipment:(g.core?g.core.q:it.equipment)||x.equipment,unit:timed?'sec':'reps',sets:x.sets,min:same?x.min:(it.min||8),max:same?x.max:(it.max||12),rest:x.rest,superset:x.superset||'',initial:[],prev:planSnapshot(x)};
 }
 const kept=loggedSetCount(i),at=kept?i+1:i;
 if(kept)d.items.splice(i+1,0,next);
 else{Object.keys(state.entries).forEach(k=>{if(k.startsWith(planEntryPrefix(x)))delete state.entries[k]});d.items[i]=next}
 save();closePlanEditor();render();
 showToast(kept?'Kept your '+kept+' logged set'+(kept>1?'s':'')+' of '+x.name+'. Added '+next.name+' below.':'Swapped in '+next.name+'.');
 requestAnimationFrame(()=>{const el=$('exercise-'+at);if(el)el.scrollIntoView({block:'center',behavior:'smooth'})});
}

// ---------- V22 Compete: weekly divisions with fair scoring, and friends by share code ----------
// Fair by design: the weight on the bar never scores. Points come from completed working sets (with
// diminishing returns per muscle), training days, new bests against your own record, and muscle balance.
// The league engine lives in league-core.js, shared with the server so both score a week the same way.
const LG=window.GymlogLeague,DIVISIONS=LG.DIVISIONS,SCORE_MAX=LG.SCORE_MAX,SCORE_TOTAL=LG.SCORE_TOTAL,BALANCE_GROUPS=LG.BALANCE_GROUPS;
const LEAGUE_XP={up:150,hold:60,pass:30,down:0},CHAMPION_HOLD_XP=100,DAY_MS=86400000;
var leagueCache=null,leagueCacheKey=''; // var: save() may clear it before this line runs
function localOffset(t){return -new Date(t).getTimezoneOffset()}
function weekKeyOf(t){return LG.weekKey(t,localOffset(t))}
function weekStartOf(t){return new Date(LG.weekStartMs(weekKeyOf(t),localOffset(t)))}
function arenaState(){const a=state.arena||(state.arena={});if(!a.id)a.id=uid()+uid().slice(0,2);if(!a.rivals||typeof a.rivals!=='object')a.rivals={};if(!a.since)a.since=weekKeyOf(Date.now());if(typeof a.name!=='string')a.name='';return a}
function leagueData(){
 const key=weekKeyOf(Date.now()); // save() clears the cache whenever data changes
 if(leagueCache&&key===leagueCacheKey)return leagueCache;
 leagueCacheKey=key;return leagueCache=LG.computeLeague(state.history,Date.now(),localOffset);
}
function weekStatus(L){
 const d=DIVISIONS[L.div],s=L.current.score.total;
 if(d.up!==null&&s>=d.up)return {kind:'up',text:'Promotion secured. Anything more is a bonus.'};
 if(d.up!==null&&s>=d.keep)return {kind:'safe',text:(d.up-s)+' points to move up to '+DIVISIONS[L.div+1].name+(L.div?'. '+d.name+' is safe.':'.')};
 if(L.div===0)return {kind:'safe',text:(d.up-s)+' points to move up to '+DIVISIONS[1].name+'.'};
 if(s>=d.keep)return {kind:'up',text:'You are holding Champion. Keep it going.'};
 const left=Math.ceil((weekStartOf(Date.now()).getTime()+7*DAY_MS-Date.now())/DAY_MS);
 return {kind:left<=2&&!L.pass?'risk':'safe',text:(d.keep-s)+' points to hold '+d.name+' this week'+(L.pass?'. If it falls short, your rest pass covers it.':'.')};
}
// Weekly results earn XP from the week the feature arrived (older weeks only decide your starting division).
function settleLeague(){
 const L=leagueData(),a=arenaState(),g=gamificationData().g;g.awards=g.awards||{};let earned=0,lastNew=null;const oldRank=rankNameFor(Number(g.points)||0);
 L.results.forEach(r=>{if(r.key<a.since)return;const id='league:'+r.key;if(g.awards[id]!==undefined)return;const xp=r.outcome==='hold'&&r.before===DIVISIONS.length-1?CHAMPION_HOLD_XP:LEAGUE_XP[r.outcome];g.awards[id]=xp;g.points=(Number(g.points)||0)+xp;earned+=xp;lastNew=r});
 if(!lastNew)return;save();
 const word={up:'Promoted to '+DIVISIONS[lastNew.after].name,hold:'Held '+DIVISIONS[lastNew.after].name,pass:'Rest pass kept you in '+DIVISIONS[lastNew.after].name,down:'Dropped to '+DIVISIONS[lastNew.after].name}[lastNew.outcome];
 const newRank=rankNameFor(Number(g.points)||0);
 setTimeout(()=>showToast('Last week: '+lastNew.score.total+' points. '+word+(earned?'. +'+earned+' XP':'')+(newRank!==oldRank?'. Rank up: '+newRank+'!':'.')),400);
}
function divPlate(i,size){
 const d=DIVISIONS[i],s=size||64,dark=i===2||i===5;
 return '<svg class="div-plate" width="'+s+'" height="'+s+'" viewBox="0 0 76 76" role="img" aria-label="'+d.name+' division"><circle cx="38" cy="38" r="37" fill="'+d.color+'"/><circle cx="38" cy="38" r="31" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="2"/><circle cx="38" cy="38" r="12" fill="rgba(0,0,0,.22)"/><circle cx="38" cy="38" r="6" fill="#1b1f24"/>'+
  (d.plate?'<text x="38" y="23" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="13" fill="'+(dark?'#1a1505':'#fff')+'" opacity=".9">'+d.plate+'</text>':'<path d="M38 13l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="#1a160e" opacity=".85"/>')+'</svg>';
}
// ---------- friend codes: no accounts, no server. A code is a signed-off snapshot of someone's week. ----------
function hash6(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36).padStart(6,'0').slice(-6)}
function b64url(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function unb64url(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return decodeURIComponent(escape(atob(s)))}
function myLeagueCode(){
 const a=arenaState(),L=leagueData(),c=L.current.score;
 const json=JSON.stringify({v:1,i:a.id,n:a.name.trim().slice(0,24),w:L.current.key,s:c.total,d:L.div,b:[c.work,c.days,c.prs,c.balance],k:L.streak,t:Date.now()});
 return 'GL1-'+b64url(json)+'-'+hash6(json);
}
function parseLeagueCode(text){
 const m=String(text||'').match(/GL1-([A-Za-z0-9_-]+)-([a-z0-9]{6})/);if(!m)return null;
 let o;try{const json=unb64url(m[1]);if(hash6(json)!==m[2])return null;o=JSON.parse(json)}catch(e){return null}
 const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 if(!o||o.v!==1||typeof o.i!=='string'||!/^[a-z0-9]{6,12}$/.test(o.i)||typeof o.n!=='string'||!o.n.trim()||o.n.length>24||typeof o.w!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(o.w))return null;
 if(!int(o.s,0,SCORE_TOTAL)||!int(o.d,0,DIVISIONS.length-1)||!Array.isArray(o.b)||o.b.length!==4||!int(o.k||0,0,1000)||!Number.isFinite(o.t))return null;
 const maxes=[SCORE_MAX.work,SCORE_MAX.days,SCORE_MAX.prs,SCORE_MAX.balance];if(!o.b.every((v,i)=>int(v,0,maxes[i]))||o.b.reduce((x,y)=>x+y,0)!==o.s)return null;
 return {id:o.i,name:o.n.trim(),week:o.w,score:o.s,div:o.d,parts:o.b,streak:o.k||0,at:o.t};
}
function addRivalFromText(text,quiet){
 const r=parseLeagueCode(text),a=arenaState();
 if(!r){if(!quiet)showToast('That code did not work. Ask your friend to share it again.');return false}
 if(r.id===a.id){if(!quiet)showToast('That is your own code. Send it to a friend instead.');return false}
 const old=a.rivals[r.id];if(old&&old.at>r.at){if(!quiet)showToast('You already have a newer update from '+old.name+'.');return false}
 if(!old&&Object.keys(a.rivals).length>=30){showToast('Your league is full (30 friends). Remove someone first.');return false}
 a.rivals[r.id]=r;save();showToast(old?r.name+' updated: '+r.score+' points.':r.name+' joined your league.');return true;
}
function handleLeagueLink(){
 const m=location.hash.match(/rival=([^&]+)/);if(!m)return;
 const ok=addRivalFromText(decodeURIComponent(m[1]));
 try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
 if(ok)setTab('missions');
}
async function shareLeagueCode(){
 const a=arenaState();if(!a.name.trim()){const el=$('leagueName');if(el){el.focus();el.classList.add('is-error')}return showToast('Add the name your friends will see first.')}
 const code=myLeagueCode(),url=location.origin+location.pathname+'#rival='+encodeURIComponent(code),L=leagueData(),text=a.name.trim()+' on GYMLOG: '+L.current.score.total+' points this week, '+DIVISIONS[L.div].name+' division. Tap to add me to your league, or paste this code in Compete: '+code;
 try{if(navigator.share){await navigator.share({title:'GYMLOG league',text,url});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text+'\n'+url);showToast('Copied. Paste it to a friend.');return}catch(e){}
 const box=$('leagueCodeOut');if(box){box.value=code;box.classList.remove('hidden');box.select();showToast('Copy this code and send it to a friend.')}
}
function renderLeague(){
 if(!$('leagueHero'))return;
 const L=leagueData(),a=arenaState(),c=L.current.score,d=DIVISIONS[L.div],st=weekStatus(L),left=Math.max(0,Math.ceil((weekStartOf(Date.now()).getTime()+7*DAY_MS-Date.now())/DAY_MS));
 const pct=v=>Math.min(100,v/SCORE_TOTAL*100);
 $('leagueHero').innerHTML='<div class="league-top">'+divPlate(L.div,76)+'<div class="league-id"><span class="label">Division</span><h2>'+d.name+'</h2><p class="league-status is-'+st.kind+'">'+escapeHtml(st.text)+'</p></div><div class="league-score"><b>'+c.total+'</b><span>points this week</span></div></div>'+
  '<div class="league-track" role="img" aria-label="'+c.total+' of '+SCORE_TOTAL+' points'+(L.div?', '+d.keep+' to stay':'')+(d.up!==null?', '+d.up+' to move up':'')+'"><span class="league-fill" style="width:'+pct(c.total)+'%"></span>'+(L.div?'<i class="league-mark is-keep" style="left:'+pct(d.keep)+'%"><em>Stay '+d.keep+'</em></i>':'')+(d.up!==null?'<i class="league-mark is-up" style="left:'+pct(d.up)+'%"><em>Up '+d.up+'</em></i>':'')+'</div>'+
  '<div class="league-foot"><span>'+(left<=1?'Last day of the week':left+' days left this week')+'</span><span>'+(L.pass?ic('check')+'Rest pass ready':'Rest pass after 4 weeks in a row')+'</span>'+(L.streak>1?'<span>'+ic('flame')+L.streak+' weeks without dropping</span>':'')+(auth&&state.sync&&state.sync.server&&state.sync.server.week===L.current.key?(state.sync.server.score===c.total?'<span class="is-verified">'+ic('check')+'Score checked by the server</span>':'<span>Server score '+state.sync.server.score+', syncing</span>'):'')+'</div>';
 const tip={work:(()=>{return c.work>=SCORE_MAX.work?'Maxed. More sets will not add points.':c.sets?'Sets 1 to 10 for each muscle earn the most.':'Each completed working set scores.'})(),
  days:c.trainingDays>=4?'Maxed at 4 days.':'A day counts once it has 3 completed sets.',
  prs:c.prList.length?c.prList.slice(0,3).map(p=>p.name+' ('+p.kind.toLowerCase()+')').join(', ')+(c.prList.length>3?' and '+(c.prList.length-3)+' more':''):'Beat your own best on any exercise you have done before.',
  balance:(()=>{const miss=BALANCE_GROUPS.map(([g])=>g).filter(g=>c.groupSets[g]<4);return miss.length?'Still open: '+miss.map(g=>g.toLowerCase()+' ('+(4-c.groupSets[g])+' more set'+(4-c.groupSets[g]>1?'s':'')+')').join(', ')+'.':'All four covered.'})()};
 const rows=[['work','Work','Completed working sets'],['days','Training days','Up to 4 days'],['prs','New bests','Against your own record'],['balance','Balance','Push, pull, legs, core']];
 $('leagueBreakdown').innerHTML=rows.map(([k,t,sub])=>'<div class="score-row"><div class="score-row-top"><b>'+t+'</b><span>'+c[k]+' / '+SCORE_MAX[k]+'</span></div><div class="score-bar"><span style="width:'+(c[k]/SCORE_MAX[k]*100)+'%"></span></div><small>'+escapeHtml(tip[k])+'</small></div>').join('')+
  (c.typos.length?'<p class="league-typo">Not counted, it looks like a typo: '+escapeHtml(c.typos.slice(0,2).join(', '))+'. Fix it in History if it was real.</p>':'');
 // This week's table: you, friends who shared this week, and your own past weeks as pace-setters.
 const me={me:true,name:a.name.trim()||'You',score:c.total,div:L.div,sub:'Live'},nowKey=L.current.key,fresh=[],stale=[];
 Object.values(a.rivals).forEach(r=>{if(!r||typeof r!=='object')return;(r.week===nowKey?fresh:stale).push(r)});
 const ghosts=[];if(L.last)ghosts.push({ghost:true,name:'You, last week',score:L.last.score.total,div:L.last.before,sub:'Pace to beat'});if(L.best&&L.last&&L.best.score.total>L.last.score.total)ghosts.push({ghost:true,name:'You, best week',score:L.best.score.total,div:L.best.before,sub:'Week of '+new Date(L.best.key+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'short'})});
 const table=[me,...fresh.map(r=>({id:r.id,name:r.name,score:r.score,div:r.div,sub:'Updated '+new Date(r.at).toLocaleDateString(undefined,{weekday:'short'})+' '+new Date(r.at).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})})),...ghosts].sort((x,y)=>y.score-x.score||(x.me?-1:y.me?1:0));
 let place=0;
 $('leagueTable').innerHTML=table.map(r=>{if(!r.ghost)place++;return '<div class="league-row'+(r.me?' is-me':'')+(r.ghost?' is-ghost':'')+'"><span class="league-place">'+(r.ghost?'':place)+'</span>'+divPlate(Math.max(0,Math.min(DIVISIONS.length-1,r.div|0)),32)+'<span class="league-who"><b>'+escapeHtml(r.name)+'</b><small>'+escapeHtml(r.sub)+'</small></span><span class="league-pts">'+r.score+'</span>'+(r.id?'<button type="button" class="icon-btn" data-rival-remove="'+escapeHtml(r.id)+'" aria-label="Remove '+escapeHtml(r.name)+'">'+ic('close')+'</button>':'')+'</div>'}).join('')+
  (stale.length?'<p class="league-stale">Waiting for this week\'s update from '+stale.map(r=>escapeHtml(r.name)).join(', ')+'. Ask them to share again.</p>':'')+
  (!fresh.length&&!stale.length?'<p class="league-stale">Add friends below to race them each week. Until then, beat your own pace.</p>':'');
 $('leagueTable').querySelectorAll('[data-rival-remove]').forEach(b=>b.onclick=()=>{const r=a.rivals[b.dataset.rivalRemove];if(!r)return;delete a.rivals[b.dataset.rivalRemove];save();renderLeague();showToast(r.name+' removed from your league.')});
 if(document.activeElement!==$('leagueName'))$('leagueName').value=a.name;
 // Division path: the last 8 finished weeks
 const path=L.results.slice(-8);
 $('leaguePath').innerHTML=path.length?path.map(r=>'<div class="path-week is-'+r.outcome+'" title="'+r.key+'">'+divPlate(r.after,30)+'<b>'+r.score.total+'</b><small>'+({up:'Up',hold:'Held',pass:'Pass',down:'Down'})[r.outcome]+'</small></div>').join(''):'<p class="league-stale">Finish your first week to start your path.</p>';
 $('leagueLadder').innerHTML=DIVISIONS.map((x,i)=>'<div class="ladder-step'+(i===L.div?' is-current':'')+(i<=L.bestDiv?' is-reached':'')+'">'+divPlate(i,28)+'<span><b>'+x.name+'</b><small>'+(x.up!==null?'Up at '+x.up:'Top division')+(i?' · stay at '+x.keep:'')+'</small></span></div>').join('');
}

// ---------- V23 In-app questions: one sheet in place of the browser's prompt() and confirm() pop-ups ----------
let askState=null;
function askSheet(o){
 return new Promise(resolve=>{
  if(askState)askState.finish(null);
  const fields=o.fields||[],m=$('askModal'),body=$('askModalBody');
  $('askModalTitle').textContent=o.title;
  body.innerHTML=(o.body?'<p class="ask-body">'+escapeHtml(o.body).replace(/\n/g,'<br>')+'</p>':'')+
   (fields.length?'<form class="ask-form" novalidate>'+fields.map((f,i)=>'<label class="pe-field"><span class="pe-label">'+escapeHtml(f.label)+'</span><span class="ask-input"><input id="askF'+i+'" type="'+(f.type==='password'?'password':f.type==='email'?'email':'text')+'"'+(f.type==='number'?' inputmode="decimal"':'')+(f.autocomplete?' autocomplete="'+f.autocomplete+'"':'')+(f.type==='email'?' autocapitalize="off" spellcheck="false"':'')+' value="'+escapeHtml(f.value==null?'':f.value)+'" placeholder="'+escapeHtml(f.placeholder||'')+'" maxlength="'+(f.max||60)+'"'+(f.autocomplete?'':' autocomplete="off"')+'>'+(f.unit?'<em>'+escapeHtml(f.unit)+'</em>':'')+'</span></label>').join('')+'<button type="submit" hidden></button></form>':'')+
   '<p class="pe-error" id="askError" role="alert"></p><div class="pe-actions"><button type="button" class="btn '+(o.danger?'danger-solid':'primary')+'" id="askOk">'+escapeHtml(o.confirm||'OK')+'</button><button type="button" class="btn" id="askCancel">'+escapeHtml(o.cancel||'Cancel')+'</button></div>';
  const finish=v=>{if(!askState||askState.finish!==finish)return;askState=null;m.classList.add('hidden');if(o.returnFocus&&o.returnFocus.focus)try{o.returnFocus.focus()}catch(e){}resolve(v)};
  const ok=()=>{if(!fields.length)return finish(true);const vals=fields.map((f,i)=>f.type==='password'?String($('askF'+i).value||''):String($('askF'+i).value||'').trim()),err=o.validate?o.validate(vals):'';if(err){$('askError').textContent=err;return}finish(vals)};
  askState={finish,cancel:()=>finish(fields.length?null:false)};
  $('askOk').onclick=ok;$('askCancel').onclick=askState.cancel;
  const form=body.querySelector('form');if(form)form.onsubmit=e=>{e.preventDefault();ok()};
  body.querySelectorAll('input').forEach(i=>i.addEventListener('input',()=>{$('askError').textContent=''}));
  o.returnFocus=document.activeElement;m.classList.remove('hidden');
  setTimeout(()=>{const first=$('askF0');if(first){first.focus();first.select()}else(o.danger?$('askCancel'):$('askOk')).focus()},60);
 });
}
function askConfirm(o){return askSheet(Object.assign({},o,{fields:[]}))}
// ---------- V23 Backups: a nudge until cloud sync exists, share straight to Drive, ask the browser to keep the data ----------
let storagePersisted=null;
function protectStorage(){
 try{if(!navigator.storage||!navigator.storage.persisted)return;navigator.storage.persisted().then(p=>{storagePersisted=p;if(!p&&(state.history||[]).length&&navigator.storage.persist)return navigator.storage.persist().then(r=>{storagePersisted=r})}).then(()=>renderSettings()).catch(()=>{})}catch(e){}
}
function backupDue(){
 const s=state.settings||{},h=state.history||[],last=Number(s.lastBackupAt)||0,now=Date.now();
 if(h.length<3||now<(Number(s.backupSnoozeUntil)||0))return false;
 return !last||(now-last>14*DAY_MS&&(Number(h[0].timestamp)||0)>last);
}
function renderBackupNudge(){
 const el=$('backupNudge');if(!el)return;const due=backupDue();el.classList.toggle('hidden',!due);if(!due)return;
 const last=Number(state.settings.lastBackupAt)||0,n=(state.history||[]).filter(x=>(Number(x.timestamp)||0)>last).length;
 $('backupNudgeText').textContent=(last?n+' workout'+(n>1?'s':'')+' since your last backup on '+new Date(last).toLocaleDateString(undefined,{day:'numeric',month:'short'})+'.':'You have '+n+' workouts and no backup yet.')+' Save a copy to Google Drive or Files in case this phone is lost or its browser data is cleared.';
}
function snoozeBackup(){state.settings.backupSnoozeUntil=Date.now()+7*DAY_MS;save();renderBackupNudge();showToast('We will remind you again next week.')}
async function exportBackup(){
 state.settings=state.settings||{};const prev=state.settings.lastBackupAt;state.settings.lastBackupAt=Date.now();state.settings.backupSnoozeUntil=0;
 const name='gymlog-backup-'+new Date().toISOString().slice(0,10)+'.json',json=JSON.stringify({version:4,state:Object.assign({},state,{sync:undefined}),days},null,2);
 const done=msg=>{save();renderSettings();renderBackupNudge();showToast(msg)};
 try{
  const file=new File([json],name,{type:'application/json'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'GYMLOG backup'});return done('Backup shared. Keep it somewhere safe, like Google Drive.')}
 }catch(e){if(e&&e.name==='AbortError'){state.settings.lastBackupAt=prev;return}}
 const url=URL.createObjectURL(new Blob([json],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);done('Backup saved to your downloads.');
}

// ---------- V24 Account and cloud sync (PocketBase) ----------
// Workouts sync one by one (deletions travel as tombstones). Plan, settings, measurements, favourites, XP and league
// name sync as one bundle: the newest wins, and lists are merged so nothing logged on either phone is lost.
// The sign-in token lives in its own storage key, never in backups.
// var, not const: save() may run before this block, and then sees no server and does nothing.
var SYNC_URL=String((window.GYMLOG_CONFIG&&window.GYMLOG_CONFIG.server)||'').replace(/\/+$/,'');
const AUTH_KEY='gymlog_auth_v1',SYNC_PAGE=500;
const SYNC_DEVICE_ONLY=['history','entries','activeSession','day','routine','sync'],SETTINGS_DEVICE_ONLY=['lastBackupAt','backupSnoozeUntil'];
var auth=readAuth(),syncBusy=false,syncAgain=false,syncSoonTimer=null,syncInfo={state:'idle',msg:''};
function readAuth(){try{const a=JSON.parse(localStorage.getItem(AUTH_KEY)||'null');return a&&a.token&&a.user&&a.user.id?a:null}catch(e){return null}}
function writeAuth(a){auth=a;try{if(a)localStorage.setItem(AUTH_KEY,JSON.stringify(a));else localStorage.removeItem(AUTH_KEY)}catch(e){}}
function tokenExpiry(t){try{const p=t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(p+'==='.slice((p.length+3)%4))).exp*1000}catch(e){return 0}}
function syncHash(s){return hash6(s)+s.length.toString(36)}
function histId(h){if(!h.id)h.id='t'+(Number(h.timestamp)||Date.parse(h.date)||Date.now());return String(h.id)}
function freshSync(){return {pushed:{},rids:{},lastPull:'',stateHash:'',stateAt:0,stateRid:'',lastSyncAt:0,localEditedAt:0,blobHash:'',server:null}}
function syncMeta(){if(!state.sync||typeof state.sync!=='object')state.sync=freshSync();return state.sync}
async function api(p,o){
 o=o||{};const headers={};if(o.body!==undefined)headers['Content-Type']='application/json';if(auth&&o.auth!==false)headers.Authorization=auth.token;
 let res;try{res=await fetch(SYNC_URL+p,{method:o.method||'GET',headers,body:o.body!==undefined?JSON.stringify(o.body):undefined})}catch(e){const err=new Error('No connection.');err.offline=true;throw err}
 if(res.status===204)return null;let data=null;try{data=await res.json()}catch(e){}
 if(!res.ok){const err=new Error((data&&data.message)||('The server answered '+res.status+'.'));err.status=res.status;err.data=(data&&data.data)||{};throw err}
 return data;
}
// What syncs as the bundle: the plan and everything but this phone's own session and history.
function syncBlob(){
 const st={};Object.keys(state).forEach(k=>{if(!SYNC_DEVICE_ONLY.includes(k))st[k]=state[k]});
 st.settings=Object.assign({},state.settings||{});SETTINGS_DEVICE_ONLY.forEach(k=>delete st.settings[k]);
 return {v:1,days,state:st};
}
function applyBlob(b){
 if(!b||typeof b!=='object'||!b.state)return;
 if(Array.isArray(b.days)&&b.days.length&&b.days.every(d=>d&&Array.isArray(d.items))){days=b.days;if(day>=days.length)day=0}
 const keep={};SETTINGS_DEVICE_ONLY.forEach(k=>{if(state.settings&&state.settings[k]!==undefined)keep[k]=state.settings[k]});
 Object.keys(b.state).forEach(k=>{if(!SYNC_DEVICE_ONLY.includes(k))state[k]=b.state[k]});
 state.settings=Object.assign({},state.settings||{},keep);applyTheme();
}
// Both phones changed the bundle since the last sync: start from the newer one and merge the lists.
function mergeBlobs(remote,local,localNewer){
 const base=JSON.parse(JSON.stringify(localNewer?local:remote)),other=localNewer?remote:local,S=base.state,O=(other&&other.state)||{};
 const union=(a,b,key)=>{const out=(a||[]).slice(),seen=new Set(out.map(key));(b||[]).forEach(x=>{const k=key(x);if(!seen.has(k)){seen.add(k);out.push(x)}});return out};
 S.measurements=union(S.measurements,O.measurements,m=>String(m.timestamp)).sort((a,b)=>(a.timestamp||0)-(b.timestamp||0));
 S.customExercises=union(S.customExercises,O.customExercises,x=>normalizeExerciseName(x.name));
 if(O.libraryFavorites&&typeof O.libraryFavorites==='object')S.libraryFavorites=Object.assign({},O.libraryFavorites,S.libraryFavorites||{});
 if(O.exerciseRatings&&typeof O.exerciseRatings==='object')S.exerciseRatings=Object.assign({},O.exerciseRatings,S.exerciseRatings||{});
 if(O.exerciseTutorials&&typeof O.exerciseTutorials==='object')S.exerciseTutorials=Object.assign({},O.exerciseTutorials,S.exerciseTutorials||{});
 if(O.gamification){const g=S.gamification=S.gamification||{},og=O.gamification;g.points=Math.max(Number(g.points)||0,Number(og.points)||0);g.awards=Object.assign({},og.awards||{},g.awards||{});g.claimed=Object.assign({},og.claimed||{},g.claimed||{})}
 if(O.arena&&O.arena.rivals){const a=S.arena=S.arena||{};a.rivals=a.rivals||{};Object.keys(O.arena.rivals).forEach(id=>{const r=O.arena.rivals[id];if(!a.rivals[id]||(r&&r.at>a.rivals[id].at))a.rivals[id]=r})}
 return base;
}
function setSync(stateName,msg){syncInfo={state:stateName,msg:msg||''};renderAccount()}
function syncSoon(ms){if(!SYNC_URL||!auth)return;clearTimeout(syncSoonTimer);syncSoonTimer=setTimeout(()=>syncNow(),ms==null?15000:ms)}
// Called by save(): notes when the bundle changed, so the newest edit wins and a sync follows.
function noteLocalChange(){
 if(!SYNC_URL||!auth)return;const S=syncMeta(),h=syncHash(JSON.stringify(syncBlob()));
 if(h!==S.blobHash){S.blobHash=h;S.localEditedAt=Date.now();syncSoon()}
}
async function refreshToken(){
 if(tokenExpiry(auth.token)-Date.now()>3*86400000)return;
 const r=await api('/api/collections/users/auth-refresh',{method:'POST',body:{}});
 writeAuth({token:r.token,user:{id:r.record.id,email:r.record.email,name:r.record.name||''}});
}
async function upsertWorkout(S,sid,body){
 const rid=S.rids[sid];
 if(rid){try{await api('/api/collections/workouts/records/'+rid,{method:'PATCH',body:{ts:body.ts,tzo:body.tzo,data:body.data,deleted:false}});return}catch(e){if(e.status!==404)throw e;delete S.rids[sid]}}
 try{const r=await api('/api/collections/workouts/records',{method:'POST',body});S.rids[sid]=r.id}
 catch(e){
  if(e.status!==400||!e.data||!(e.data.sid||e.data.owner))throw e;
  const found=await api('/api/collections/workouts/records?perPage=1&skipTotal=1&filter='+encodeURIComponent('sid="'+sid+'"'));const r=found.items&&found.items[0];if(!r)throw e;
  S.rids[sid]=r.id;await api('/api/collections/workouts/records/'+r.id,{method:'PATCH',body:{ts:body.ts,tzo:body.tzo,data:body.data,deleted:false}});
 }
}
async function syncAppState(S){
 const blob=syncBlob(),hLocal=syncHash(JSON.stringify(blob)),dirty=hLocal!==S.stateHash;
 const res=await api('/api/collections/app_state/records?perPage=1&skipTotal=1&filter='+encodeURIComponent('owner="'+auth.user.id+'"'));
 const remote=res&&res.items&&res.items[0];let changed=false;
 const push=async id=>{const b=syncBlob(),at=Date.now();
  if(id)await api('/api/collections/app_state/records/'+id,{method:'PATCH',body:{data:b,changedAt:at}});
  else{const r=await api('/api/collections/app_state/records',{method:'POST',body:{owner:auth.user.id,data:b,changedAt:at}});S.stateRid=r.id}
  S.stateHash=syncHash(JSON.stringify(b));S.stateAt=at};
 if(!remote){await push(null);return false}
 S.stateRid=remote.id;const remoteNewer=Number(remote.changedAt)>Number(S.stateAt||0);
 if(remoteNewer&&!dirty){applyBlob(remote.data);S.stateHash=syncHash(JSON.stringify(syncBlob()));S.stateAt=Number(remote.changedAt);return true}
 if(remoteNewer&&dirty){applyBlob(mergeBlobs(remote.data,blob,(S.localEditedAt||0)>Number(remote.changedAt)));changed=true}
 if(dirty||remoteNewer)await push(remote.id);
 return changed;
}
async function syncNow(opts){
 opts=opts||{};if(!SYNC_URL||!auth)return false;
 if(syncBusy){syncAgain=true;return false}
 if(navigator.onLine===false){setSync('offline');return false}
 syncBusy=true;setSync('syncing');let pulledChanges=false;
 try{
  await refreshToken();const S=syncMeta(),me=auth.user.id;
  // 1. Pull workouts that changed on the server since the last pull.
  let page=1,maxSeen=S.lastPull;
  for(;;){
   const f='owner="'+me+'"'+(S.lastPull?' && updated>="'+S.lastPull+'"':'');
   const res=await api('/api/collections/workouts/records?perPage='+SYNC_PAGE+'&page='+page+'&skipTotal=1&sort=updated&filter='+encodeURIComponent(f));
   const items=(res&&res.items)||[];
   items.forEach(r=>{
    if(r.updated>maxSeen)maxSeen=r.updated;S.rids[r.sid]=r.id;
    const i=state.history.findIndex(h=>histId(h)===r.sid);
    if(r.deleted){if(i>=0){state.history.splice(i,1);pulledChanges=true}delete S.pushed[r.sid];return}
    const entry=r.data;if(!entry||!Array.isArray(entry.details))return;
    if(!entry.id)entry.id=r.sid;if(typeof entry.tzo!=='number'&&typeof r.tzo==='number')entry.tzo=r.tzo;
    const hr=syncHash(JSON.stringify(entry));
    if(i>=0){const hl=syncHash(JSON.stringify(state.history[i]));if(hl===hr){S.pushed[r.sid]=hr;return}if(S.pushed[r.sid]&&S.pushed[r.sid]!==hl)return;state.history[i]=entry}
    else{if(S.pushed[r.sid]===hr)return; // deleted on this phone since the last sync: the deletion goes out below
     state.history.push(entry)}
    S.pushed[r.sid]=hr;pulledChanges=true;
   });
   if(items.length<SYNC_PAGE)break;page++;
  }
  S.lastPull=maxSeen;
  if(pulledChanges)state.history.sort((a,b)=>(Number(b.timestamp)||0)-(Number(a.timestamp)||0));
  // 2. Push new or changed workouts, then deletions made on this phone.
  const here=new Set();
  for(const h of state.history){
   const sid=histId(h),hh=syncHash(JSON.stringify(h));here.add(sid);if(S.pushed[sid]===hh)continue;
   const ts=Number(h.timestamp)||Date.parse(h.date)||Date.now();
   await upsertWorkout(S,sid,{owner:me,sid,ts,tzo:typeof h.tzo==='number'?h.tzo:-new Date(ts).getTimezoneOffset(),data:h,deleted:false});
   S.pushed[sid]=hh;
  }
  for(const sid of Object.keys(S.pushed)){
   if(here.has(sid))continue;const rid=S.rids[sid];
   if(rid)await api('/api/collections/workouts/records/'+rid,{method:'PATCH',body:{deleted:true,data:{}}}).catch(e=>{if(e.status!==404)throw e});
   delete S.pushed[sid];
  }
  // 3. Plan, settings and the rest.
  if(await syncAppState(S))pulledChanges=true;
  // 4. The server's own score for this week.
  try{const wk=weekKeyOf(Date.now()),r=await api('/api/collections/league_weeks/records?perPage=1&skipTotal=1&filter='+encodeURIComponent('week="'+wk+'"'));const it=r&&r.items&&r.items[0];S.server=it?{week:wk,score:it.score,at:Date.now()}:{week:wk,score:0,at:Date.now()}}catch(e){}
  S.lastSyncAt=Date.now();S.blobHash=syncHash(JSON.stringify(syncBlob()));
  save();if(pulledChanges)render();else renderLeague();
  setSync('done');if(opts.toast)showToast('Synced.');return true;
 }catch(e){
  if(e.status===401){writeAuth(null);setSync('signedout','Your sign-in expired. Sign in again to keep syncing.')}
  else setSync(e.offline?'offline':'error',e.offline?'':e.message);
  if(opts.toast)showToast(e.offline?'No connection. Your workouts are safe on this phone and will sync later.':'Sync failed: '+e.message);
  return false;
 }finally{syncBusy=false;if(syncAgain){syncAgain=false;setTimeout(()=>syncNow(),400)}}
}
function friendlyAuthError(e,signUp){
 if(e.offline)return 'No connection. Try again when you are online.';
 const d=e.data||{};
 if(d.email&&d.email.code==='validation_not_unique')return 'That email already has an account. Sign in instead.';
 if(d.email)return 'Enter a valid email address.';
 if(d.password)return 'Use a password of 8 to 71 characters.';
 if(e.status===429)return 'Too many attempts. Wait a minute and try again.';
 if(!signUp&&e.status===400)return 'Email or password is wrong.';
 return e.message||'Something went wrong. Try again.';
}
async function signIn(email,password){
 const r=await api('/api/collections/users/auth-with-password',{method:'POST',body:{identity:email,password},auth:false});
 writeAuth({token:r.token,user:{id:r.record.id,email:r.record.email,name:r.record.name||''}});
 // A fresh sign-in is not an edit: the account's plan and settings win over this phone's defaults.
 state.sync=freshSync();state.sync.blobHash=syncHash(JSON.stringify(syncBlob()));save();renderAccount();
 const n=(state.history||[]).length;const ok=await syncNow();
 showToast(ok?'Signed in. '+(state.history||[]).length+' workouts are on this phone and in your account.':'Signed in. Sync will finish when you are online.');
 return n;
}
async function openSignIn(){
 const v=await askSheet({title:'Sign in',body:'Your workouts sync between this phone and your account.',fields:[{label:'Email',type:'email',autocomplete:'username',max:120},{label:'Password',type:'password',autocomplete:'current-password',max:71}],confirm:'Sign in',
  validate:x=>!x[0]||!x[1]?'Enter your email and password.':''});
 if(!v)return;
 try{await signIn(v[0],v[1])}catch(e){showToast(friendlyAuthError(e,false));if(!e.offline)setTimeout(openSignIn,300)}
}
async function openSignUp(){
 const v=await askSheet({title:'Create account',body:'Free. Your workouts are backed up and you can use them on any phone. The workouts already on this phone are kept and uploaded.',
  fields:[{label:'Name (shown in leagues)',max:24,value:(state.arena&&state.arena.name)||''},{label:'Email',type:'email',autocomplete:'username',max:120},{label:'Password (at least 8 characters)',type:'password',autocomplete:'new-password',max:71}],confirm:'Create account',
  validate:x=>!x[1]?'Enter your email.':x[2].length<8?'Use at least 8 characters for the password.':''});
 if(!v)return;
 try{
  await api('/api/collections/users/records',{method:'POST',auth:false,body:{name:v[0],email:v[1],password:v[2],passwordConfirm:v[2],emailVisibility:false}});
  if(v[0]){arenaState().name=v[0]}
  await signIn(v[1],v[2]);
 }catch(e){showToast(friendlyAuthError(e,true))}
}
async function openPasswordReset(){
 const v=await askSheet({title:'Reset your password',body:'We will email you a link to choose a new password.',fields:[{label:'Email',type:'email',autocomplete:'username',max:120}],confirm:'Send link',validate:x=>x[0]?'':'Enter your email.'});
 if(!v)return;
 try{await api('/api/collections/users/request-password-reset',{method:'POST',auth:false,body:{email:v[0]}});showToast('If that email has an account, a reset link is on its way.')}
 catch(e){showToast(friendlyAuthError(e,false))}
}
function signOut(){writeAuth(null);delete state.sync;save();setSync('idle');showToast('Signed out. Your workouts stay on this phone.')}
async function deleteAccount(){
 if(!auth)return;
 if(!await askConfirm({title:'Delete your account?',body:'Your account and everything stored in it are deleted from the server. The workouts on this phone stay here.',confirm:'Delete account',danger:true}))return;
 try{await api('/api/collections/users/records/'+auth.user.id,{method:'DELETE'});signOut();showToast('Account deleted. Your workouts stay on this phone.')}
 catch(e){showToast(e.offline?'No connection. Try again when you are online.':'Could not delete the account: '+e.message)}
}
function syncAgo(t){if(!t)return 'not yet';const s=Math.round((Date.now()-t)/1000);return s<60?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'})}
function renderAccount(){
 const box=$('accountCard');if(!box)return;box.classList.toggle('hidden',!SYNC_URL);if(!SYNC_URL)return;
 if(!auth){
  box.innerHTML='<div class="setting-row"><div><b>Account</b><small>'+escapeHtml(syncInfo.state==='signedout'&&syncInfo.msg?syncInfo.msg:'Sign in to back up your workouts and use them on any phone. Free.')+'</small></div><div class="account-actions"><button class="btn sm primary" id="acctSignUp">Create account</button><button class="btn sm" id="acctSignIn">Sign in</button></div></div><button class="text-btn account-forgot" id="acctReset">Forgot your password?</button>';
  $('acctSignUp').onclick=openSignUp;$('acctSignIn').onclick=openSignIn;$('acctReset').onclick=openPasswordReset;return;
 }
 const S=state.sync||{},st=syncInfo.state;
 const line=st==='syncing'?'Syncing…':st==='offline'?'Offline. Your workouts will sync when you are back online.':st==='error'?'Last sync failed: '+syncInfo.msg:'Synced '+syncAgo(S.lastSyncAt)+'. '+(state.history||[]).length+' workouts in your account.';
 box.innerHTML='<div class="setting-row"><div><b>Signed in as '+escapeHtml(auth.user.email)+'</b><small class="sync-line is-'+st+'">'+escapeHtml(line)+'</small></div><div class="account-actions"><button class="btn sm primary" id="acctSync"'+(st==='syncing'?' disabled':'')+'>Sync now</button><button class="btn sm" id="acctOut">Sign out</button></div></div><button class="text-btn account-delete" id="acctDelete">Delete account</button>';
 $('acctSync').onclick=()=>syncNow({toast:true});$('acctOut').onclick=signOut;$('acctDelete').onclick=deleteAccount;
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
async function addMeasurement(){
 const fields=[['bodyWeight','Body weight','kg'],['waist','Waist','cm'],['chest','Chest','cm'],['arm','Arm','cm']],entry={timestamp:Date.now(),date:new Date().toLocaleDateString()};
 const num=x=>Number(String(x).replace(',','.'));
 const v=await askSheet({title:'Add measurements',body:'Fill in the ones you have and leave the rest blank.',fields:fields.map(f=>({label:f[1],unit:f[2],type:'number',max:6})),confirm:'Save',
  validate:x=>x.every(y=>y==='')?'Enter at least one measurement.':x.some(y=>y!==''&&!(num(y)>0&&num(y)<=500))?'Use positive numbers up to 500.':''});
 if(!v)return;
 fields.forEach(([key],i)=>{if(v[i]!=='')entry[key]=Math.round(num(v[i])*10)/10});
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
function renderSettings(){renderAccount();$('unitSetting').textContent=unit().toUpperCase();$('themeSetting').textContent=state.settings.theme==='light'?'Light':'Dark';const lastBackup=Number(state.settings.lastBackupAt)||0;$('plateSetting').textContent=(PLATES.find(p=>p[0]===(state.settings.plate||'yellow'))||PLATES[0])[1];$('backupStatus').textContent=(lastBackup?'Last backup '+new Date(lastBackup).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})+'.':'No backup yet.')+(storagePersisted===true?' This phone keeps your data protected.':storagePersisted===false?' The browser may clear data when space runs low, so back up regularly.':'');}
async function switchUnit(){const old=unit(),next=old==='kg'?'lb':'kg',factor=old==='kg'?2.20462262:1/2.20462262;if(!await askConfirm({title:'Switch to '+next+'?',body:'Every saved weight is converted from '+old+' to '+next+'.',confirm:'Convert to '+next}))return;Object.values(state.entries).forEach(v=>{if(v&&v.w!==''&&v.w!=null)v.w=Math.round(Number(v.w)*factor*10)/10});state.history.forEach(h=>(h.details||[]).forEach(x=>{if(x.weight!==''&&x.weight!=null)x.weight=Math.round(Number(x.weight)*factor*10)/10}));days.forEach(d=>d.items.forEach(x=>x.initial.forEach(v=>{if(v[0]!=null&&v[0]!=='')v[0]=Math.round(Number(v[0])*factor*10)/10})));state.settings.unit=next;save();render();showToast('Converted to '+next.toUpperCase())}
function switchTheme(){state.settings.theme=state.settings.theme==='light'?'dark':'light';save();applyTheme();renderSettings()}
function applyTheme(){const light=state.settings.theme==='light';document.body.classList.toggle('light-theme',light);document.documentElement.dataset.plate=PLATES.some(p=>p[0]===state.settings.plate)?state.settings.plate:'yellow';const m=document.querySelector('meta[name=theme-color]');if(m)m.content=light?'#eceef1':'#12161b'}
function switchPlate(){const i=PLATES.findIndex(p=>p[0]===(state.settings.plate||'yellow')),next=PLATES[(i+1)%PLATES.length];state.settings.plate=next[0];save();applyTheme();renderSettings();showToast(next[1]+' plate colour applied.')}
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
 reader.onload=async()=>{
  let data,version;
  try{data=JSON.parse(reader.result);version=validateBackup(data)}catch(error){showToast('Backup rejected: '+(error.message||'invalid format'));return}
  const exerciseCount=data.days.reduce((n,d)=>n+d.items.length,0),sessionCount=(data.state.history||[]).length;
  if(!await askConfirm({title:'Restore this backup?',body:data.days.length+' training days, '+exerciseCount+' exercises and '+sessionCount+' saved workouts.\n\nEverything on this phone now is replaced. Back up first if you want to keep it.',confirm:'Replace and restore',danger:true}))return;
  const oldState=state,oldDays=days,oldDay=day,oldSession=activeSession;
  try{
   state=JSON.parse(JSON.stringify(data.state));delete state.sync;state.entries=state.entries||{};state.history=state.history||[];state.settings=state.settings||{};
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
 $('librarySearch').oninput=()=>{libShown=36;renderLibrary()};$('clearLibrarySearch').onclick=()=>{$('librarySearch').value='';renderLibrary();$('librarySearch').focus()};$('clearLibraryFilters').onclick=resetLibraryFilters;$('librarySort').onchange=()=>{libShown=36;renderLibrary()};$('favoritesOnly').onclick=()=>{$('favoritesOnly').classList.toggle('active');libShown=36;renderLibrary()};$('planOnly').onclick=()=>{libPlan=!libPlan;libShown=36;renderLibrary()};$('videoOnly').onclick=toggleVideoOnly;$('leagueName').oninput=e=>{arenaState().name=e.target.value.slice(0,24);e.target.classList.remove('is-error');save()};$('leagueShare').onclick=shareLeagueCode;$('leagueAdd').onclick=()=>{if(addRivalFromText($('leagueCodeIn').value)){$('leagueCodeIn').value='';renderLeague()}};$('leagueCodeIn').onkeydown=e=>{if(e.key==='Enter')$('leagueAdd').click()};window.addEventListener('hashchange',()=>{if(/rival=/.test(location.hash))handleLeagueLink()});$('libraryList').addEventListener('error',e=>{const im=e.target;if(im.tagName!=='IMG')return;const f=im.dataset.fallback;if(f){im.removeAttribute('data-fallback');im.src=f}else im.remove()},true);window.addEventListener('online',()=>{if(exerciseVisualStatus==='unavailable'&&state.settings.libraryMore)loadExerciseVisualData()});$('createCustomExercise').onclick=createCustomExercise;$('closeExerciseModal').onclick=()=>$('exerciseModal').classList.add('hidden');$('closePlanModal').onclick=closePlanEditor;$('askModal').onclick=e=>{if(e.target===$('askModal')&&askState)askState.cancel()};$('planModal').onclick=e=>{if(e.target===$('planModal'))closePlanEditor()};$('exerciseModal').onclick=e=>{if(e.target===$('exerciseModal'))$('exerciseModal').classList.add('hidden')};$('progressSelect').onchange=renderProgress;$('addMeasurement').onclick=addMeasurement;$('measurementMetric').onchange=renderMeasurementTrend;$('monthlyReport').onclick=exportMonthlyReport;$('exportBtn').onclick=exportBackup;$('exportBtn2').onclick=exportBackup;$('backupNudgeGo').onclick=exportBackup;$('backupNudgeLater').onclick=snoozeBackup;$('importInput').onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value=''};$('unitBtn').onclick=switchUnit;$('themeBtn').onclick=switchTheme;$('plateBtn').onclick=switchPlate;$('footerStart').onclick=startWorkout;document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(askState){askState.cancel();return}if(!$('planModal').classList.contains('hidden')){closePlanEditor();return}if(!$('exerciseModal').classList.contains('hidden'))$('exerciseModal').classList.add('hidden');else if(!$('timerOverlay').classList.contains('hidden')){$('timerOverlay').classList.add('hidden');clearInterval(timer)}});$('clearHistory').onclick=async()=>{const n=(state.history||[]).length;if(!n)return showToast('Your history is already empty.');if(await askConfirm({title:'Clear all workout history?',body:'All '+n+' saved workout'+(n===1?'':'s')+' are deleted from this phone'+(auth?' and from your account':'')+'. This cannot be undone. Back up first if you might want them.',confirm:'Delete '+n+' workout'+(n===1?'':'s'),danger:true})){state.history=[];save();render();syncSoon(1500);showToast('History cleared.')}};
 $('timerClose').onclick=()=>{$('timerOverlay').classList.add('hidden');clearInterval(timer)};$('timerPlus').onclick=()=>{remaining+=15;tick()};$('timerMinus').onclick=()=>{remaining=Math.max(0,remaining-15);tick()};
}
function migrate(){
 // Preserve V1 numeric set keys by translating them to stable V3 exercise IDs.
 let changed=false;days.forEach((d,di)=>d.items.forEach((x,ei)=>{for(let si=0;si<x.sets;si++){const old=state.entries[di+'_'+ei+'_'+si];const fresh=d.id+'_'+x.id+'_'+si;if(old&&!state.entries[fresh]){state.entries[fresh]=old;changed=true}}}));
 if(changed)save();
}
arenaState();migrate();save();bind();applyTheme();render();restoreSessionClock();handleLeagueLink();settleLeague();protectStorage();if(auth)setTimeout(()=>syncNow(),1200);window.addEventListener('online',()=>syncSoon(500));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&auth&&Date.now()-((state.sync&&state.sync.lastSyncAt)||0)>120000)syncSoon(300)});setTimeout(loadExerciseVisualData,800);
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();