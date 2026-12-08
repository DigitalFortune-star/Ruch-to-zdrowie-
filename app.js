import { exercises, groups, paintFigures } from './exercises.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#instruction');
const storageKey = 'zacznij-trening-v1';
const defaults = {age:'',height:'',weight:'',goal:'kondycja',level:'prosty',moves:groups.map(([,id])=>id),equipment:[]};
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
const data = {theme:'system',profile:null,history:[],audio:{voice:true,beeps:true,coach:true},...saved};
let session = null;
let audioContext;
let todayOverride = false;
let storageFailed = false;
const save = () => {
  try {
    localStorage.setItem(storageKey,JSON.stringify(data));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
};
const themes = {
  system:{name:'Jak w telefonie',description:'Dopasowuje się do ustawień urządzenia.'},
  sage:{name:'Pastelowa szałwia',description:'Jasna zieleń i kremowe tło.'},
  lavender:{name:'Pastelowa lawenda',description:'Miękki fiolet i jasne tło.'},
  dark:{name:'Ciemny las',description:'Ciemna zieleń i jasny tekst.'},
};
const systemColors = matchMedia('(prefers-color-scheme: dark)');

function systemIsDark() {
  return window.WorkoutAndroid?.systemIsDark?.() ?? systemColors.matches;
}

function applyTheme() {
  const selected = Object.prototype.hasOwnProperty.call(themes,data.theme) ? data.theme : 'system';
  const theme = selected==='system' ? (systemIsDark()?'dark':'sage') : selected;
  document.documentElement.dataset.theme = theme;
  const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  document.querySelector('meta[name="theme-color"]').content = background;
  window.WorkoutAndroid?.setChrome?.(background,theme==='dark');
}

if (systemColors.addEventListener) systemColors.addEventListener('change',applyTheme);
else systemColors.addListener(applyTheme);
window.addEventListener('workout-system-theme',applyTheme);
applyTheme();

const audioLabels = {voice:'Odliczanie głosowe',beeps:'Sygnały dźwiękowe',coach:'Motywacja głosowa'};
const goals = {kondycja:'Lepsza kondycja',sila:'Więcej siły',sylwetka:'Poprawa sylwetki'};
const dateKey = (date = new Date()) => [date.getFullYear(),date.getMonth()+1,date.getDate()].join('-');
const dayNumber = () => new Set(data.history.filter(entry=>!entry.mobility).map(entry=>entry.day)).size + 1;
function needsRecovery() {
  const priorDays = [1,2].map(offset => {
    const date = new Date();
    date.setDate(date.getDate()-offset);
    return dateKey(date);
  });
  return priorDays.every(day=>data.history.some(entry=>entry.day===day && !entry.mobility));
}
const clock = seconds => `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
const canvas = (id,animate=false) => `<canvas width="460" height="300" data-move="${id}" ${animate?'data-animate':''} aria-hidden="true"></canvas>`;
const dose = item => item.timed ? `${item.amount} sek.` : `${item.amount} powt.`;
const stopSpeech = () => {
  if (window.WorkoutAndroid) window.WorkoutAndroid.stop();
  else window.speechSynthesis?.cancel();
};

function speech(message,kind='voice') {
  if (!data.audio[kind]) return;
  if (window.WorkoutAndroid) {
    window.WorkoutAndroid.speak(message);
    return;
  }
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang='pl-PL';
  utterance.rate=1.1;
  speechSynthesis.speak(utterance);
}

function beep(end=false) {
  if (!data.audio.beeps || !audioContext || audioContext.state !== 'running') return;
  const oscillator=audioContext.createOscillator();
  const volume=audioContext.createGain();
  const now=audioContext.currentTime;
  oscillator.frequency.value=end?820:520;
  volume.gain.setValueAtTime(.065,now);
  volume.gain.exponentialRampToValueAtTime(.001,now+.11);
  oscillator.connect(volume);
  volume.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now+.12);
}

function enableAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  audioContext ??= new Audio();
  audioContext.resume().catch(()=>{});
}

function plan(profile = data.profile ?? defaults, mobility=false) {
  const {age,height,weight,goal,level,moves,equipment} = profile;
  const recent = data.history.find(entry=>entry.rating && !entry.mobility)?.rating;
  const adjustment = recent==='easy'?1:recent==='hard'?-1:0;
  // Measurements only inform conservative defaults. Effort feedback drives progression.
  const conservative = Number(age)>=65 || (Number(height)>0 && weight/(height/100)**2>=32);
  const base = (level==='spokojny'?8:6)+(goal==='sila'?1:0)+adjustment;
  const preferred = goal==='kondycja' ? ['march','squat','wall','twist','plank','crunch'] :
    goal==='sila' ? ['squat','wall','plank','crunch','march','twist'] : ['squat','crunch','wall','plank','march','twist'];
  const ids = mobility ? ['march','twist'] : preferred.filter(id=>moves.includes(id));
  const items = ids.map(id=>{
    const chosen = id==='squat' && conservative ? 'chair' :
      id==='wall' && level==='spokojny' && !conservative && recent==='easy' ? 'push' : id;
    const exercise=exercises[chosen];
    return {id:chosen,timed:exercise.timed,amount:exercise.timed?(mobility?25:(goal==='kondycja'?22:17)+adjustment*3):Math.max(3,base-(chosen==='wall'?1:0)-(conservative?1:0))};
  });
  const extras=Object.entries(exercises).filter(([,exercise])=>exercise.equipment && equipment.includes(exercise.equipment));
  if(!mobility) extras.forEach(([id])=>items.push({id,timed:false,amount:Math.max(3,base-1)}));
  const rest=mobility?25:(goal==='kondycja'?40:50)+(conservative?10:0)-adjustment*10;
  const minutes=Math.max(1,Math.ceil((items.reduce((sum,item)=>sum+item.amount*(item.timed?1:3)+(item.timed?0:4)+4,0)+Math.max(0,items.length-1)*rest)/60));
  return {items,rest,minutes,mobility,equipment:!mobility && extras.length>0,title:mobility?'Lekka mobilność':goal==='kondycja'?'Kondycja całego ciała':goal==='sila'?'Siła całego ciała':'Trening całego ciała'};
}

function audioSettings() {
  return `<fieldset class="audio-options"><legend>Dźwięk</legend><div class="choices">${Object.entries(audioLabels).map(([id,label])=>
    `<label class="option"><input type="checkbox" data-audio="${id}" ${data.audio[id]?'checked':''}>${label}</label>`).join('')}</div></fieldset>`;
}

function card(item) {
  const move=exercises[item.id];
  return `<button class="card exercise-card" type="button" data-instruction="${item.id}">${canvas(item.id)}
    <span><strong>${move.name}</strong><br><span class="muted">${dose(item)} · ${move.group}</span></span><span class="arrow" aria-hidden="true">↗</span></button>`;
}

function home() {
  const completed = data.history.some(entry=>entry.day===dateKey() && !entry.mobility);
  const mobility = (completed || needsRecovery()) && !todayOverride;
  const training = plan(data.profile ?? defaults,mobility);
  const day = mobility ? 'Dzień odpoczynku' : `Dzień ${completed ? dayNumber()-1 : dayNumber()}`;
  return `<section class="hero"><div><p class="eyebrow">${day}</p><h1>${training.title}</h1>
    <p>Ok. ${training.minutes} min &nbsp;·&nbsp; ${training.equipment?'Z wybranym sprzętem':'Bez sprzętu'} &nbsp;·&nbsp; ${data.profile?.level==='spokojny' && !mobility?'Podstawowy':'Najprostszy poziom'}</p>
    <button class="button lime" data-action="start">${data.profile ? (mobility?'Zacznij mobilność':'Zacznij trening'):'Ustaw profil i zacznij'} <span aria-hidden="true">→</span></button>
  </div></section>
  <div class="section-title"><div><h2>${mobility?'Rozruszaj się lekko':'Ćwiczenia na dziś'}</h2><p class="muted">${mobility?(completed?'Trening na dziś jest już zapisany.':'Po dwóch dniach treningu zrób lżejszą sesję.'):'Wybierz ćwiczenie, aby zobaczyć, jak je wykonać.'}</p></div></div>
  <div class="cards">${training.items.map(card).join('')}</div>
  ${mobility?'<div class="meta"><button class="button clear" data-action="repeat">Pokaż pełny trening</button></div>':''}`;
}

function profile() {
  const current=data.profile ?? defaults;
  return `<div class="narrow"><div class="page-head"><h1>Twój profil</h1><p class="muted">Dopasuj trening do swojego celu. Dane zapisują się w tej przeglądarce.</p></div>
  <form id="profile-form" class="panel">
  <h2>Cel i poziom</h2><div class="fields">
    <label>Wiek<input name="age" type="number" inputmode="numeric" min="13" max="120" required value="${current.age}"></label>
    <label>Wzrost (cm)<input name="height" type="number" inputmode="numeric" min="100" max="250" required value="${current.height}"></label>
    <label>Waga (kg)<input name="weight" type="number" inputmode="decimal" min="25" max="400" step="0.1" required value="${current.weight}"></label>
  </div>
  <div class="fields">
    <label>Mój cel<select name="goal">${Object.entries(goals).map(([id,title])=>`<option value="${id}" ${current.goal===id?'selected':''}>${title}</option>`).join('')}</select></label>
    <label>Poziom<select name="level"><option value="prosty">Najprostszy</option><option value="spokojny" ${current.level==='spokojny'?'selected':''}>Podstawowy</option></select></label>
  </div>
  <h2>Ćwiczenia</h2><p class="muted">Wybierz ćwiczenia, które chcesz mieć w planie.</p>
  <div class="choices">${groups.map(([label,id])=>`<div class="choice"><label class="option"><input type="checkbox" name="moves" value="${id}" ${current.moves.includes(id)?'checked':''}>${label}</label><button type="button" data-instruction="${id}" aria-label="Pokaż technikę: ${label}">↗</button></div>`).join('')}</div>
  <h2>Sprzęt opcjonalny</h2><div class="choices">${['Hantle','Guma','Ławeczka'].map(label=>`<label class="option"><input name="equipment" type="checkbox" value="${label}" ${current.equipment.includes(label)?'checked':''}>${label}</label>`).join('')}</div>
  ${audioSettings()}<div class="meta"><button class="button" type="submit">Zapisz profil</button><p class="error" id="profile-error" role="alert"></p></div></form></div>`;
}

function settings() {
  return `<div class="narrow"><div class="page-head"><h1>Ustawienia</h1></div>
    <fieldset class="panel appearance"><legend>Wygląd</legend>
      <p class="muted">Wybierz motyw kolorystyczny aplikacji.</p>
      <div class="theme-grid">${Object.entries(themes).map(([id,theme])=>`
        <label class="theme-option">
          <input type="radio" name="theme" value="${id}" ${data.theme===id?'checked':''}>
          <span class="theme-swatch" data-swatch="${id}" aria-hidden="true"></span>
          <span><strong>${theme.name}</strong><small class="muted">${theme.description}</small></span>
        </label>`).join('')}</div>
      <p class="error" id="theme-error" role="status"></p>
    </fieldset></div>`;
}

function history() {
  const formatDate=new Intl.DateTimeFormat('pl-PL',{dateStyle:'long'});
  const total=data.history.reduce((sum,entry)=>sum+entry.duration,0);
  return `<div class="narrow"><div class="page-head"><h1>Historia treningów</h1><p class="muted">Ukończone sesje zapisują się automatycznie.</p></div>
  ${data.history.length?`<div class="meta"><span class="pill">Sesje: ${data.history.length}</span><span class="pill">Łączny czas: ${Math.round(total/60)} min</span></div>`:''}
  <section class="panel">${data.history.length?data.history.map(entry=>`<div class="history-row"><div><h3>${entry.title}</h3><span class="muted">${formatDate.format(entry.timestamp)}</span></div><strong>${clock(entry.duration)}</strong></div>`).join(''):
    '<h2>Tu pojawi się pierwszy trening</h2><p class="muted">Po zakończeniu sesji znajdziesz ją właśnie tutaj.</p><div class="meta"><a class="button light" href="#dzisiaj">Przejdź do dzisiejszego planu</a></div>'}</section></div>`;
}

function workout() {
  const {stage,index,items,paused} = session;
  if(stage==='done') return `<div class="narrow panel session"><p class="eyebrow">Sesja zakończona</p><h1>Świetna robota!</h1>
    <p class="muted">${storageFailed?'Przeglądarka zablokowała zapis. Wynik jest dostępny do zamknięcia strony.':'Twój trening jest już w historii.'}</p>
    ${session.entry.mobility?'':'<p class="meta" style="justify-content:center">Jak odczuwasz wysiłek?</p><div class="actions"><button class="button clear" data-rating="easy">Za lekko</button><button class="button" data-rating="right">W sam raz</button><button class="button clear" data-rating="hard">Za ciężko</button></div>'}
    <div class="actions"><a class="button light" href="#historia">Zobacz historię</a></div></div>`;
  const item=items[index];
  const move=exercises[item.id];
  const rest=stage==='rest';
  const timing=stage==='prep'||rest||(stage==='work'&&(item.timed||data.audio.voice||data.audio.beeps));
  return `<section class="narrow panel session"><p class="eyebrow">Ćwiczenie ${rest?index:index+1} z ${items.length}</p>
    <progress class="progress" max="${items.length}" value="${index}" aria-label="Postęp treningu"></progress>
    <h1>${{ready:move.name,prep:'Przygotuj się',work:move.name,rest:'Odpocznij'}[stage]}</h1>
    <p class="muted">${rest?`Następne: ${move.name}`:stage==='prep'?move.name:dose(item)}</p>
    ${stage==='ready'?canvas(item.id,true):''}
    ${timing?'<div class="timer" id="timer" aria-label="Minutnik"></div>':''}
    ${stage==='ready'? `<p>${move.tip}</p>`:stage==='work' && !item.timed?'<p>Ćwicz we własnym tempie. Naciśnij Gotowe po ostatnim powtórzeniu.</p>':''}
    <div class="actions">
    ${stage==='ready'?'<button class="button" data-action="prepare">Zacznij ćwiczenie</button>':''}
    ${stage==='work'?'<button class="button" data-action="complete">Gotowe</button>':''}
    ${rest?'<button class="button" data-action="next">Dalej</button><button class="button light" data-action="plus">+15 s</button>':''}
    ${timing && (stage!=='work'||item.timed||paused)?`<button class="button clear" data-action="pause">${paused?'Wznów':'Pauza'}</button>`:''}
    ${stage==='work'||stage==='prep'?`<button class="button clear" data-instruction="${item.id}">Pokaż ruch</button>`:''}
    ${stage==='ready'?'<button class="button clear" data-action="easier">Łatwiejszy wariant</button>':''}
    </div>${audioSettings()}<div class="actions"><button class="button clear" data-action="quit">Przerwij trening</button></div></section>`;
}

function render() {
  const route=location.hash.slice(1);
  const page=['historia','profil','ustawienia'].includes(route)?route:'dzisiaj';
  document.querySelectorAll('nav a').forEach(link=>{
    if(link.hash==='#'+page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  app.innerHTML=session?workout():({dzisiaj:home,historia:history,profil:profile,ustawienia:settings}[page])();
  paintFigures(app);
  showTime();
}

function showTime() {
  const display=document.querySelector('#timer');
  if(!display || !session) return;
  const {stage,paused,deadline,remaining,items,index,started}=session;
  const left=Math.max(0,Math.ceil((paused?remaining:deadline-Date.now())/1000));
  const item=items[index];
  const count=Math.max(1,Math.min(item.amount,Math.floor(((paused?remaining:Date.now()-started))/3000)+1));
  display.textContent=stage==='work'&&!item.timed?`${count} / ${item.amount}`:stage==='prep'?left:clock(left);
}

function changeStage(stage,seconds=0) {
  stopSpeech();
  Object.assign(session,{stage,paused:false,deadline:Date.now()+seconds*1000,started:Date.now(),remaining:0,announced:null});
  render();
  tick();
}

function tick() {
  if(!session || session.paused || ['ready','done'].includes(session.stage) || dialog.open) return;
  const {stage,deadline,index,items}=session;
  const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  const item=items[index];
  if(stage==='prep' && !left) {
    changeStage('work',item.timed?item.amount:0);
    stopSpeech();
    beep(true);
    speech(item.timed?'Start':'Start. Raz.');
    return;
  }
  if(stage==='work' && item.timed && !left) {
    complete();
    return;
  }
  if(stage==='rest' && !left) {
    prepare();
    return;
  }
  const cue=stage==='work' && !item.timed?Math.min(item.amount,Math.floor((Date.now()-session.started)/3000)+1):left;
  if(cue!==session.announced) {
    session.announced=cue;
    if(stage==='prep') {
      beep();
      speech(cue===4?'Przygotuj się. Cztery.':String(cue));
    }
    if(stage==='work' && !item.timed && cue>1) {
      beep();
      speech(String(cue));
    }
    if(stage==='work' && item.timed && cue===5) speech('Jeszcze pięć sekund. Dasz radę!','coach');
  }
  showTime();
}
setInterval(tick,120);

function prepare() {
  enableAudio();
  changeStage('prep',4);
  if(session.index===session.items.length-1 && session.index>0 && data.audio.coach && !data.audio.voice) {
    speech('Ostatnie ćwiczenie. W swoim tempie.','coach');
  }
}

function complete() {
  beep(true);
  if(session.index+1 >= session.items.length) {
    const timestamp=Date.now();
    session.entry={timestamp,day:dateKey(new Date(timestamp)),title:session.title,mobility:session.mobility,duration:Math.round((timestamp-session.began)/1000)};
    data.history.unshift(session.entry);
    save();
    changeStage('done');
    speech('Świetna robota! Trening zakończony.','coach');
  } else {
    session.index++;
    changeStage('rest',session.rest);
    speech(session.index===session.items.length-1?'Dobra robota! Odpocznij. Zostało ostatnie ćwiczenie.':'Dobra robota. Teraz chwila odpoczynku.','coach');
  }
}

function togglePause() {
  if(session.paused) {
    if(session.stage==='work' && !session.items[session.index].timed) session.started=Date.now()-session.remaining;
    else session.deadline=Date.now()+session.remaining;
  } else {
    session.remaining=session.stage==='work' && !session.items[session.index].timed ? Date.now()-session.started : Math.max(0,session.deadline-Date.now());
    stopSpeech();
  }
  session.paused=!session.paused;
  render();
}

function start() {
  if(!data.profile) {
    location.hash='profil';
    return;
  }
  const mobility=(needsRecovery()||data.history.some(entry=>entry.day===dateKey()&&!entry.mobility))&&!todayOverride;
  enableAudio();
  session={...plan(data.profile,mobility),index:0,began:Date.now()};
  changeStage('ready');
  window.scrollTo(0,0);
}

function easier() {
  const item=session.items[session.index];
  const id={squat:'chair',push:'wall',bench:'crunch',curl:null,band:null}[item.id];
  if(id) item.id=id;
  item.amount=Math.max(item.timed?5:2,item.amount-(item.timed?5:2));
  render();
}

function showInstruction(id) {
  const move=exercises[id];
  if(session && !session.paused && ['work','prep'].includes(session.stage)) togglePause();
  const alternative={squat:'chair',push:'wall',wall:'push',bench:'crunch'}[id];
  dialog.innerHTML=`<h2 id="instruction-title">${move.name}</h2>${canvas(id,true)}
    <p>${move.tip}</p><div class="actions">${alternative && !session?`<button class="button light" data-instruction="${alternative}">${exercises[alternative].name}</button>`:''}
    <form method="dialog"><button class="button">Zamknij</button></form></div>`;
  if(!dialog.open) dialog.showModal();
  paintFigures(dialog);
}

function quit() {
  if(!confirm('Przerwać bieżący trening?')) return;
  stopSpeech();
  session=null;
  render();
}

const actions={start,prepare,complete,next:prepare,pause:togglePause,easier,quit,
  repeat:()=>{todayOverride=true;render();},
  plus:()=>{if(session.paused)session.remaining+=15000;else session.deadline+=15000;showTime();}};

document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button?.dataset.instruction) showInstruction(button.dataset.instruction);
  if(button?.dataset.action) actions[button.dataset.action]();
  if(button?.dataset.rating && session?.entry) {
    session.entry.rating=button.dataset.rating;
    save();
    location.hash='historia';
  }
  const link=event.target.closest('a[href^="#"]');
  if(link && session && session.stage!=='done') {
    event.preventDefault();
    if(confirm('Przerwać bieżący trening i otworzyć inną zakładkę?')) {
      session=null;
      stopSpeech();
      if(location.hash===link.hash) render();
      else location.hash=link.hash;
    }
  } else if(link && session?.stage==='done' && link.hash===location.hash) {
    session=null;
    render();
  }
});
document.addEventListener('change',event=>{
  if (event.target.name==='theme' && Object.prototype.hasOwnProperty.call(themes,event.target.value)) {
    data.theme=event.target.value;
    applyTheme();
    save();
    document.querySelector('#theme-error').textContent=storageFailed
      ? 'Przeglądarka zablokowała zapis. Motyw pozostanie aktywny do zamknięcia strony.' : '';
    return;
  }
  const key=event.target.dataset.audio;
  if(!key) return;
  data.audio[key]=event.target.checked;
  if(event.target.checked) enableAudio();
  else if(key!=='beeps') stopSpeech();
  save();
  if(session){
    const focus = event.target;
    render();
    if (!focus.isConnected) app.querySelector(`[data-audio="${key}"]`)?.focus();
  }
});
app.addEventListener('submit',event=>{
  if(event.target.id!=='profile-form') return;
  event.preventDefault();
  const values=new FormData(event.target);
  const moves=values.getAll('moves');
  if(!moves.length) {
    document.querySelector('#profile-error').textContent='Wybierz przynajmniej jedno ćwiczenie.';
    return;
  }
  data.profile=Object.fromEntries(['age','height','weight','goal','level'].map(key=>[key,values.get(key)]));
  Object.assign(data.profile,{moves,equipment:values.getAll('equipment')});
  save();
  if(storageFailed) {
    document.querySelector('#profile-error').textContent='Przeglądarka zablokowała zapis. Profil będzie dostępny do zamknięcia strony.';
    return;
  }
  location.hash='dzisiaj';
});
dialog.addEventListener('close',()=>{
  dialog.replaceChildren();
  if(session?.paused && session.stage==='work' && !session.items[session.index].timed) togglePause();
});
window.addEventListener('hashchange',()=>{
  if(session?.stage==='done') session=null;
  render();
  window.scrollTo(0,0);
});
render();
