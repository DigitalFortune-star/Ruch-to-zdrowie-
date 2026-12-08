const exercise = (name, group, tip, poses, equipment = '', timed = false) =>
  ({name, group, tip, poses, equipment, timed});

// Coordinates follow head, shoulders, hips, knees, heels, elbows and wrists.
export const exercises = {
  squat: exercise('Przysiady','Nogi','Cofnij biodra, ugnij kolana i wróć do stania. Trzymaj całe stopy na podłodze.',[
    [117,25,117,43,117,76,115,100,115,124,132,52,146,56],
    [132,49,126,64,101,95,132,100,115,124,147,66,167,65]]),
  chair: exercise('Półprzysiady','Nogi','Ugnij lekko kolana i cofnij biodra tylko na tyle, na ile czujesz się stabilnie.',[
    [117,25,117,43,117,76,115,100,115,124,132,52,146,56],
    [121,37,116,54,104,82,125,101,115,124,142,58,158,55]]),
  wall: exercise('Pompki przy ścianie','Ręce i klatka','Oprzyj dłonie na ścianie na wysokości klatki. Zbliż klatkę do ściany, potem się odepchnij.',[
    [133,31,124,48,107,79,97,103,87,124,146,52,170,54],
    [157,32,144,48,119,79,102,102,87,124,145,72,170,54]]),
  push: exercise('Pompki','Ręce i klatka','Utrzymuj ciało w jednej linii. Ugnij łokcie i odepchnij się od podłogi.',[
    [159,58,145,74,108,87,72,106,47,122,151,98,154,124],
    [163,92,145,100,110,107,75,114,47,122,132,117,154,124]]),
  crunch: exercise('Brzuszki','Brzuch','Unieś łopatki, patrząc w górę. Nie ciągnij głowy rękami.',[
    [53,114,72,119,110,122,142,89,163,124,88,103,63,106],
    [61,83,77,97,110,122,142,89,163,124,92,87,67,76]]),
  twist: exercise('Skręty tułowia','Mobilność','Stań stabilnie. Obracaj klatkę lekko w obie strony, utrzymując biodra skierowane do przodu.',[
    [120,26,118,45,120,77,108,100,99,124,84,54,104,65],
    [120,26,122,45,120,77,108,100,99,124,132,62,151,52]],'',true),
  plank: exercise('Deska na kolanach','Brzuch','Oprzyj się na przedramionach i kolanach. Napnij brzuch, oddychaj spokojnie.',[
    [162,60,145,80,100,93,65,123,45,111,135,124,164,124],
    [162,60,145,80,100,93,65,123,45,111,135,124,164,124]],'',true),
  march: exercise('Marsz w miejscu','Kondycja','Maszeruj w swoim tempie, unosząc naprzemiennie kolana. Poruszaj swobodnie rękami.',[
    [115,25,115,43,115,76,142,86,138,109,96,59,103,72],
    [115,25,115,43,115,76,113,102,110,124,130,59,144,50]],'',true),
  curl: exercise('Uginanie ramion','Ręce','Trzymaj łokcie przy bokach. Unieś hantle płynnie i powoli je opuść.',[
    [115,25,115,43,115,76,115,101,115,124,120,68,124,88],
    [115,25,115,43,115,76,115,101,115,124,120,68,139,49]],'Hantle'),
  band: exercise('Rozciąganie gumy','Plecy','Trzymaj gumę przed klatką i rozsuń dłonie na boki. Powoli wróć.',[
    [120,25,120,43,120,76,104,101,98,124,106,52,113,49],
    [120,25,120,43,120,76,104,101,98,124,87,47,63,43]],'Guma'),
  bench: exercise('Brzuszki na ławeczce','Brzuch','Ustaw ławkę poziomo i stabilnie podeprzyj stopy. Unieś łopatki i spokojnie wróć.',[
    [55,88,75,93,114,96,151,93,164,124,85,80,62,80],
    [63,58,83,72,114,96,151,93,164,124,97,59,72,54]],'Ławeczka'),
};

export const groups = [
  ['Przysiady','squat','chair'], ['Pompki','wall','push'],
  ['Brzuszki','crunch'], ['Skręty tułowia','twist'], ['Deska','plank'], ['Marsz w miejscu','march'],
];

function draw(canvas, id, progress) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / 230, 0, 0, canvas.height / 150, 0, 0);
  ctx.fillStyle = '#eaf1de';
  ctx.fillRect(0, 0, 230, 150);
  const [start,end] = exercises[id].poses;
  const points = start.map((value,i) => value + (end[i] - value) * progress);
  const [head, shoulder, hip, knee, heel, elbow, wrist] = Array.from({length:7},(_,i) => points.slice(i*2,i*2+2));
  function line(color,width,...coords) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.beginPath();
    coords.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.stroke();
  }
  line('#c4d2b7',2,[24,128],[207,128]);
  if(id==='wall') line('#a0b294',4,[173,20],[173,128]);
  if(id==='bench') {
    line('#a0b294',5,[41,102],[149,102]);
    for (const x of [55,134]) line('#a0b294',4,[x,103],[x,127]);
  }
  if(id==='march') line('#749270',5,hip,[255-knee[0],226-knee[1]],[249-heel[0],233-heel[1]]);
  if(id==='twist'||id==='band') {
    line('#749270',5,hip,[240-knee[0],knee[1]],[240-heel[0],heel[1]]);
    line('#749270',5,shoulder,[240-elbow[0],elbow[1]],[240-wrist[0],wrist[1]]);
  }
  if(id==='band') line('#a86d33',3,wrist,[240-wrist[0],wrist[1]]);
  line('#243f31',7,hip,knee,heel);
  line('#50875d',11,shoulder,hip);
  line('#38573f',6,shoulder,elbow,wrist);
  ctx.fillStyle='#be805e';
  ctx.beginPath();
  ctx.arc(...head,8,0,Math.PI*2);
  ctx.fill();
  if(id==='curl') line('#243f31',7,[wrist[0]-7,wrist[1]],[wrist[0]+7,wrist[1]]);
}

export function paintFigures(root) {
  root.querySelectorAll('canvas[data-move]').forEach(canvas => {
    const id = canvas.dataset.move;
    draw(canvas,id,.2);
    if (!canvas.hasAttribute('data-animate') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let start;
    function frame(time) {
      if (!canvas.isConnected) return;
      start ??= time;
      draw(canvas,id,(1-Math.cos((time-start)*Math.PI/1250))/2);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}
