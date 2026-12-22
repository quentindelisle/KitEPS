/* =====================================================================
   Outils de séance — moteur N'EPS (Fabrique N'EPS)
   Minuteur, chronomètre à tours, séances minutées, rotation d'ateliers,
   tirage au sort, équipes, tableau de score, compteur de tours.
   Les outils continuent de tourner quand on revient aux saisies.
   ===================================================================== */
'use strict';

/* ---------- Son et écran ---------- */
let AC = null;
function beep(f=880, d=0.15, v=1){
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = 'square'; o.frequency.value = f;
    g.gain.setValueAtTime(0.25 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02); } catch(e){}
}
const beepShort = () => beep(880, 0.12);
const beepGo = () => { beep(1175, 0.5); };
const beepEnd = () => { beep(660, 0.25); setTimeout(() => beep(660, 0.25), 300); setTimeout(() => beep(990, 0.7), 600); if (navigator.vibrate) navigator.vibrate([200, 100, 400]); };
let wakeLock = null;
async function keepAwake(on){ try { if (on && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; } } catch(e){} }
const mmss = s => { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };
const mmssc = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return `${m ? m + ':' : ''}${(m ? String(Math.floor(r)).padStart(2, '0') : Math.floor(r))},${String(Math.floor((r % 1) * 100)).padStart(2, '0')}`; };
const nowS = () => performance.now() / 1000;
const setTxt = (id, t) => { const e = document.getElementById(id); if (e && e.textContent !== t) e.textContent = t; };

/* ---------- État des outils (en mémoire) ---------- */
const TCFG = k => TOOLS_ON[k] || {};
const TS = {
  timer:{ dur:60, endAt:0, left:60, run:false, last:null },
  chrono:{ run:false, t0:0, acc:0, laps:[] },
  interval:{ f:'fixe', phase:'idle', i:0, segs:[], endAt:0, left:0, run:false, last:null, tours:0, marges:{}, pick:null, pickKey:'' },
  rotation:{ rot:0, phase:'idle', endAt:0, left:0, run:false, last:null },
  tirage:{ drawn:[], cur:null, noRep:true, g:null, anim:false },
  equipes:{ n:+TCFG('equipes').n || 4, mode:'hasard', f:'', teams:null },
  score:{ a:0, b:0, run:false, t0:0, acc:0 },
  tours:{ run:false, t0:0, laps:{}, g:null }, miroir:{},
};
const rotAteliers = () => String(TCFG('rotation').ateliers || 'Atelier 1\nAtelier 2\nAtelier 3').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
const elTools = () => Object.keys(TOOL_DEFS).filter(k => TOOLS_ON[k] && TOOLS_ON[k].el);
const myTools = () => Object.keys(TOOL_DEFS).filter(k => TOOLS_ON[k] && (isProf() || TOOLS_ON[k].el));
function viewTools(){
  const L = myTools();
  return `<div class="tools-grid">${L.map(k => { const T = TOOL_DEFS[k], st = toolStatus(k);
    return `<button class="tool-btn" data-action="tool" data-t="${k}"><span class="ico">${T.ico}</span><b>${T.n}</b>${st ? `<span class="tool-st">${st}</span>` : ''}</button>`; }).join('')}</div>`;
}
function toolStatus(k){ const s = TS[k];
  if (k === 'timer' && s.run) return '⏳ ' + mmss(s.left); if (k === 'chrono' && s.run) return '⏱ en cours';
  if (k === 'interval' && s.run) return (s.phase === 'rest' ? '😮‍💨 ' : '💪 ') + mmss(s.left); if (k === 'rotation' && s.run) return '🔄 ' + mmss(s.left);
  if (k === 'score' && (s.a || s.b)) return `${s.a} – ${s.b}`; if (k === 'miroir') return MIR.stream ? '🔴 en cours' : ''; if (k === 'tours' && s.run) return '🏃 en cours'; return ''; }

/* ---------- Horloge commune ---------- */
setInterval(() => {
  const t = nowS();
  /* minuteur */
  const T = TS.timer; if (T.run) { T.left = T.endAt - t; const c = Math.ceil(T.left);
    if (c !== T.last) { if (c <= 3 && c > 0) beepShort(); T.last = c; }
    if (T.left <= 0) { T.run = false; T.left = 0; beepEnd(); keepAwake(false); if (UI.view === 'tool' && UI.tool === 'timer') rerender(); } }
  /* séances minutées */
  const I = TS.interval; if (I.run) { I.left = I.endAt - t; const c = Math.ceil(I.left);
    if (c !== I.last) { if (c <= 3 && c > 0) beepShort(); I.last = c; }
    if (I.left <= 0) intervalNext(); }
  /* rotation */
  const R = TS.rotation; if (R.run) { R.left = R.endAt - t; const c = Math.ceil(R.left);
    if (c !== R.last) { if (c <= 3 && c > 0) beepShort(); R.last = c; }
    if (R.left <= 0) rotationNext(t); }
  if (UI.view === 'tool') { const d = TOOL_DEFS[UI.tool]; if (d && d.tick) d.tick(t); }
}, 100);

/* ---------- Minuteur ---------- */
function timerView(){
  const T = TS.timer, pres = String(TCFG('timer').presets || '30, 60, 120, 300').split(/[,;\s]+/).map(Number).filter(x => x > 0);
  const show = T.run ? T.left : T.left || T.dur, pct = T.dur ? Math.max(0, Math.min(1, show / T.dur)) : 0;
  return `<div class="tool-full ${T.run ? 'running' : ''} ${!T.run && T.left <= 0 ? 'ended' : ''}">
    <div class="ring" style="--p:${pct}"><div class="big-time" id="tm-t">${mmss(show)}</div></div>
    <div class="btn-row center-row">${T.run ? `<button class="btn red big" data-tt="pause">⏸ Pause</button>` : `<button class="btn green big" data-tt="go">▶ ${T.left > 0 && T.left < T.dur ? 'Reprendre' : 'Départ'}</button>`}<button class="btn big" data-tt="reset">↺</button></div>
    <div class="btn-row center-row">${pres.map(p => `<button class="chip ${T.dur === p ? 'on' : ''}" data-tt="set" data-v="${p}">${p < 60 ? p + ' s' : mmss(p)}</button>`).join('')}</div>
    <div class="btn-row center-row">${[[-60,'− 1 min'],[-10,'− 10 s'],[10,'+ 10 s'],[60,'+ 1 min']].map(([v, l]) => `<button class="btn small" data-tt="add" data-v="${v}">${l}</button>`).join('')}</div></div>`;
}
function timerBind(){ $$('[data-tt]').forEach(b => b.onclick = () => { const T = TS.timer, a = b.dataset.tt;
  if (a === 'go') { if (T.left <= 0 || T.left >= T.dur) T.left = T.dur; T.endAt = nowS() + T.left; T.run = true; T.last = null; beep(1, 0.01); keepAwake(true); }
  if (a === 'pause') { T.run = false; T.left = T.endAt - nowS(); keepAwake(false); }
  if (a === 'reset') { T.run = false; T.left = T.dur; keepAwake(false); }
  if (a === 'set') { T.dur = +b.dataset.v; T.run = false; T.left = T.dur; }
  if (a === 'add') { T.dur = Math.max(5, T.dur + +b.dataset.v); if (T.run) T.endAt += +b.dataset.v; else T.left = T.dur; }
  rerender(); }); }
function timerTick(){ const T = TS.timer; if (!T.run) return; setTxt('tm-t', mmss(T.left)); const r = $('.ring'); if (r) r.style.setProperty('--p', Math.max(0, T.left / T.dur)); }

/* ---------- Chronomètre à tours ---------- */
const chrNow = () => TS.chrono.acc + (TS.chrono.run ? nowS() - TS.chrono.t0 : 0);
function chronoView(){
  const C = TS.chrono, L = C.laps;
  return `<div class="tool-full ${C.run ? 'running' : ''}"><div class="big-time mono" id="ch-t">${mmssc(chrNow())}</div>
    <div class="btn-row center-row">${C.run ? `<button class="btn red big" data-ch="stop">⏹ Stop</button><button class="btn orange big" data-ch="lap">🏁 Tour</button>` :
      `<button class="btn green big" data-ch="go">▶ ${C.acc ? 'Reprendre' : 'Départ'}</button><button class="btn big" data-ch="reset">↺ Zéro</button>`}</div>
    ${L.length ? `<table class="tbl laps"><thead><tr><th>Tour</th><th>Temps du tour</th><th>Temps total</th></tr></thead><tbody>${L.map((t, i) => { const p = i ? L[i - 1] : 0, lp = t - p, best = Math.min(...L.map((x, j) => x - (j ? L[j - 1] : 0)));
      return `<tr class="${lp === best && L.length > 1 ? 'best' : ''}"><td>${i + 1}</td><td><b>${mmssc(lp)}</b></td><td>${mmssc(t)}</td></tr>`; }).reverse().join('')}</tbody></table>` : ''}</div>`;
}
function chronoBind(){ $$('[data-ch]').forEach(b => b.onclick = () => { const C = TS.chrono, a = b.dataset.ch;
  if (a === 'go') { C.t0 = nowS(); C.run = true; keepAwake(true); beep(1175, 0.15); }
  if (a === 'stop') { C.acc = chrNow(); C.run = false; keepAwake(false); }
  if (a === 'lap') { C.laps.push(chrNow()); beepShort(); }
  if (a === 'reset') { C.acc = 0; C.laps = []; }
  rerender(); }); }
function chronoTick(){ if (TS.chrono.run) setTxt('ch-t', mmssc(chrNow())); }

/* ---------- Séances minutées (v1.9) : Tabata, EMOM, AMRAP, blocs ----------
   L'enseignant choisit le format et ses réglages (S.params.sm, envoyé aux tablettes avec le QR de la leçon) ;
   ⓘ ouvre l'explication de chaque format, seulement dans l'interface prof. L'élève choisit un format et lance.
   Une séance = une suite de temps { n, k, d, m } ; k = prep · chauf · work · rest · cool (couleur). */
const SM_F = { fixe:{ n:'Tabata · 30/30', ico:'⚡' }, emom:{ n:'EMOM', ico:'🕐' }, amrap:{ n:'AMRAP', ico:'🔁' }, blocs:{ n:'Blocs', ico:'🧱' } };
const SM_K = { chauf:'Échauffement', work:'Effort', rest:'Récupération', cool:'Retour au calme' };
const SM_PRESETS = [['Tabata', 20, 10, 8], ['30/30', 30, 30, 10], ['45/15', 45, 15, 8], ['Gainage 3×1 min', 60, 30, 3]];
const SM_INFO = {
  fixe:{ t:'Tabata et intervalles réguliers', p:'Un temps de travail et un temps de récupération, toujours les mêmes, répétés plusieurs fois.',
    o:'Tenir un effort intense par petites doses. Toute la classe démarre et s\'arrête en même temps.',
    r:['Travail : la durée de l\'effort.', 'Récupération : plus elle est courte, plus c\'est difficile.', 'Séries : le nombre de répétitions du travail.', 'Les pastilles règlent tout d\'un coup : Tabata = 20 s de travail, 10 s de récupération, 8 fois.'],
    e:'Montées de genoux, 20 s d\'effort et 10 s de récupération, 8 fois : un peu moins de 4 minutes.',
    a:'Le Tabata est très intense : échauffement avant, exercice simple et bien maîtrisé. Pour débuter, préférer 30/30 ou moins de séries.' },
  emom:{ t:'EMOM : une tâche par minute', p:'« Every Minute On the Minute » : à chaque minute, une nouvelle tâche commence. L\'élève la fait, puis récupère jusqu\'à la minute suivante.',
    o:'Apprendre à gérer son effort : aller trop vite fatigue, aller trop lentement supprime le repos.',
    r:['Durée : le nombre de minutes, donc de tâches à faire.', 'Tâches : une par ligne. L\'appli les enchaîne dans l\'ordre puis recommence.', 'L\'élève touche « J\'ai fini » : l\'appli affiche le repos qu\'il a gagné, puis sa moyenne à la fin.'],
    e:'8 minutes : 10 squats la première minute, 8 pompes la suivante, puis on recommence.',
    a:'La tâche doit tenir en 30 à 40 s. Si un élève n\'a plus de repos, baisser le nombre de répétitions.' },
  amrap:{ t:'AMRAP : le plus de tours possible', p:'« As Many Rounds As Possible » : un temps fixe et un circuit d\'exercices. L\'élève enchaîne les tours sans pause imposée.',
    o:'Se fixer un nombre de tours et garder une allure régulière. Le résultat se compare d\'une leçon à l\'autre.',
    r:['Durée : le temps total.', 'Exercices du tour : un par ligne, avec le nombre de répétitions.', 'L\'élève touche « Tour terminé » à chaque tour ; ↩ enlève un tour compté par erreur.'],
    e:'10 minutes : 10 squats, 8 pompes, 20 montées de genoux.',
    a:'La vitesse abîme vite le geste. Un observateur peut valider chaque tour : un tour mal fait ne compte pas.' },
  blocs:{ t:'Blocs : ta séance sur mesure', p:'Des temps de durées différentes, dans l\'ordre que tu choisis : échauffement, efforts, récupérations, retour au calme.',
    o:'Construire une séance entière, ou un effort qui change : pyramide, allures différentes, course en durée fractionnée.',
    r:['Touche un bouton en bas pour ajouter un bloc.', '− et + changent la durée de 15 s en 15 s.', '↑ fait monter un bloc, ✕ le retire.', 'Le nom d\'un bloc se modifie : c\'est ce que l\'élève lit pendant l\'effort.'],
    e:'Échauffement 3 min, allure soutenue 4 min, récupération 1 min 30, allure soutenue 4 min, retour au calme 2 min.',
    a:'Vérifier la durée totale affichée en haut : elle doit laisser le temps de l\'installation et du bilan.' } };
const smLines = x => (Array.isArray(x) ? x : String(x || '').split(/\r?\n/)).map(s => String(s).trim()).filter(Boolean);
const smNum = (v, d, a, b) => { v = v === '' || v == null ? NaN : +v; return Math.max(a, Math.min(b, isFinite(v) ? v : d)); };
/* réglages en cours : ceux de l'enseignant (S.params.sm), sinon ceux de activite.js, sinon des valeurs de départ */
function smCfg(){
  const c = TCFG('interval'), p = (S && S.params && S.params.sm) || {}, E = { ...(c.emom || {}), ...(p.emom || {}) }, A = { ...(c.amrap || {}), ...(p.amrap || {}) };
  const bl = (Array.isArray(p.blocs) ? p.blocs : Array.isArray(c.blocs) ? c.blocs : []).filter(b => b && SM_K[b[1]] && +b[2] > 0).map(b => [String(b[0] || SM_K[b[1]]), b[1], +b[2]]);
  return { f: SM_F[p.f] ? p.f : SM_F[c.format] ? c.format : 'fixe',
    work:smNum(p.work ?? c.work, 30, 5, 3600), rest:smNum(p.rest ?? c.rest, 15, 0, 3600), rounds:smNum(p.rounds ?? c.rounds, 8, 1, 99),
    emom:{ min:smNum(E.min, 8, 1, 60), ex: smLines(E.ex).length ? smLines(E.ex) : ['10 squats', '8 pompes'] },
    amrap:{ min:smNum(A.min, 10, 1, 60), ex: smLines(A.ex).length ? smLines(A.ex) : ['10 squats', '8 pompes', '20 montées de genoux'] },
    blocs: bl.length ? bl : [['Échauffement', 'chauf', 180], ['Allure soutenue', 'work', 240], ['Récupération', 'rest', 90], ['Allure soutenue', 'work', 240], ['Retour au calme', 'cool', 120]] };
}
const smEdit = () => isProf() && UI.profUnlocked;
/* format affiché : celui de l'enseignant, ou celui que l'élève a touché (oublié dès qu'une autre leçon ou d'autres réglages arrivent) */
const smKey = () => [S.id, curLesson(), JSON.stringify((S.params || {}).sm || 0)].join('|');
const smFmt = () => { const I = TS.interval; return !smEdit() && I.pick && I.pickKey === smKey() ? I.pick : smCfg().f; };
function smSet(fn){ const c = smCfg(); fn(c); S.params = S.params || {}; S.params.sm = c; save(); smReset(); rerender(); }
function smReset(){ Object.assign(TS.interval, { run:false, phase:'idle', i:0, left:0, last:null, segs:[], tours:0, marges:{} }); keepAwake(false); }
function smSegs(f, c){
  if (f === 'emom') return Array.from({ length:c.emom.min }, (_, i) => ({ n:c.emom.ex[i % c.emom.ex.length], k:'work', d:60, m:`Minute ${i + 1} / ${c.emom.min}` }));
  if (f === 'amrap') return [{ n:'Enchaîne les tours', k:'work', d:c.amrap.min * 60, m:'' }];
  if (f === 'blocs') return c.blocs.map(([n, k, d], i) => ({ n, k, d, m:`Bloc ${i + 1} / ${c.blocs.length}` }));
  const L = []; for (let i = 1; i <= c.rounds; i++) { L.push({ n:'TRAVAIL', k:'work', d:c.work, m:`Série ${i} / ${c.rounds}` }); if (i < c.rounds && c.rest > 0) L.push({ n:'RÉCUPÉRATION', k:'rest', d:c.rest, m:`Série ${i} / ${c.rounds}` }); }
  return L;
}
const smTotal = L => L.reduce((t, s) => t + s.d, 0);
function intervalNext(){
  const I = TS.interval;
  while (I.run && I.endAt <= nowS()) { I.i++;   // rattrape plusieurs temps si l'écran était en veille, sans décalage
    if (I.i >= I.segs.length) { I.phase = 'done'; I.run = false; I.left = 0; beepEnd(); keepAwake(false); }
    else { const s = I.segs[I.i]; I.phase = s.k; I.endAt += s.d; if (s.k === 'rest' || s.k === 'cool') beep(523, 0.5); else beepGo(); } }
  I.last = null; if (I.run) I.left = I.endAt - nowS(); if (UI.view === 'tool' && UI.tool === 'interval' && !$('#modal-root').innerHTML) rerender();
}
const smBar = (L, i) => `<div class="sm-tl" aria-hidden="true">${L.map((s, j) => `<i class="k-${s.k}${i == null ? '' : j < i ? ' past' : j === i ? ' cur' : ' next'}" style="flex:${s.d} 1 0"></i>`).join('')}</div>`;
const smStep = (k, label, val) => `<div class="iv-p"><span>${label}</span><button class="cbtn" data-iv="dec" data-k="${k}" aria-label="${label} : moins">−</button><b>${val}</b><button class="cbtn" data-iv="inc" data-k="${k}" aria-label="${label} : plus">+</button></div>`;
function smForm(f, c){
  if (f === 'fixe') return `<div class="iv-set">${smStep('work', '💪 Travail', c.work + 's')}${smStep('rest', '😮‍💨 Récupération', c.rest + 's')}${smStep('rounds', '🔁 Séries', c.rounds)}</div>
    <div class="btn-row center-row">${SM_PRESETS.map(([n, w, r, k]) => `<button class="chip ${c.work === w && c.rest === r && c.rounds === k ? 'on' : ''}" data-iv="preset" data-w="${w}" data-r="${r}" data-k="${k}">${n}</button>`).join('')}</div>`;
  if (f === 'blocs') return `<div class="sm-bl">${c.blocs.map(([n, k, d], i) => `<div class="sm-b"><span class="sm-pt k-${k}" title="${SM_K[k]}"></span><input type="text" maxlength="30" data-iv="bname" data-i="${i}" value="${esc(n)}" aria-label="Nom du bloc ${i + 1}">
      <span class="stepper"><button class="cbtn" data-iv="bdec" data-i="${i}" aria-label="Bloc ${i + 1} : moins">−</button><b>${mmss(d)}</b><button class="cbtn" data-iv="binc" data-i="${i}" aria-label="Bloc ${i + 1} : plus">+</button></span>
      <button class="btn small ghost" data-iv="bup" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Monter le bloc ${i + 1}">↑</button><button class="btn small ghost" data-iv="bdel" data-i="${i}" ${c.blocs.length > 1 ? '' : 'disabled'} aria-label="Retirer le bloc ${i + 1}">✕</button></div>`).join('')}</div>
    <div class="btn-row center-row">${Object.entries(SM_K).map(([k, n]) => `<button class="btn small" data-iv="badd" data-k="${k}"><span class="sm-pt k-${k}"></span>+ ${n}</button>`).join('')}</div>`;
  return `<div class="iv-set">${smStep('min', '⏳ Durée', c[f].min + ' min')}</div>
    <label class="sm-ex"><b>${f === 'emom' ? 'Tâches (une par minute)' : 'Exercices du tour'}</b><textarea rows="${Math.max(3, c[f].ex.length + 1)}" data-iv="ex">${esc(c[f].ex.join('\n'))}</textarea></label>`;
}
function intervalView(){
  const I = TS.interval, c = smCfg(), going = I.phase !== 'idle', f = going ? I.f : smFmt(), L = going ? I.segs : smSegs(f, c), done = I.phase === 'done', s = going && !done ? L[I.i] : null, nx = s ? L[I.i + 1] : null;
  const M = Object.values(I.marges || {}), nT = I.tours || 0;
  const cls = s ? s.k : done ? 'done' : '';
  const sub = done ? (f === 'amrap' ? `${nT} tour${nT > 1 ? 's' : ''}` : f === 'emom' && M.length ? `Repos gagné : ${Math.round(M.reduce((a, b) => a + b, 0) / M.length)} s en moyenne` : '')
    : s ? [s.m, nx ? `➜ ${esc(nx.n)} ${mmss(nx.d)}` : ''].filter(Boolean).join(' · ') : `Durée totale ${mmss(smTotal(L))}`;
  return `<div class="tool-full">
    ${going ? '' : `<div class="btn-row spread"><div class="filters" style="margin:0">${Object.entries(SM_F).map(([k, F]) => `<button class="chip ${k === f ? 'on' : ''}" data-iv="fmt" data-k="${k}">${F.ico} ${F.n}</button>`).join('')}</div>${smEdit() ? icoBtn('ℹ️', 'Explications des formats', 'data-iv="info"') : ''}</div>`}
    ${L.length > 1 ? smBar(going ? L.slice(1) : L, going ? (done ? L.length : I.i - 1) : null) : ''}
    <div class="iv ${cls}"><div class="iv-phase">${done ? 'Terminé !' : s ? esc(s.n) : SM_F[f].ico + ' ' + SM_F[f].n}</div>
      <div class="big-time" id="iv-t">${done ? '✓' : mmss(s ? I.left : smTotal(L))}</div><div class="iv-round">${sub}</div>
      ${f === 'amrap' || (f === 'emom' && !s) ? (done ? '' : `<ul class="sm-list">${c[f].ex.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`) : ''}
      ${s && s.k === 'work' && f === 'amrap' ? `<div class="btn-row center-row"><button class="btn big keep-txt sm-tap" data-iv="tour">✓ Tour terminé · ${nT}</button>${nT ? `<button class="btn big" data-iv="untour" aria-label="Enlever un tour">↩</button>` : ''}</div>` : ''}
      ${s && s.k === 'work' && f === 'emom' ? `<div class="btn-row center-row"><button class="btn big keep-txt sm-tap" data-iv="marge" ${I.marges[I.i] != null ? 'disabled' : ''}>${I.marges[I.i] != null ? `😮‍💨 Repos gagné : ${I.marges[I.i]} s` : '✓ J\'ai fini'}</button></div>` : ''}
      <div class="btn-row center-row" style="margin-top:12px">${done ? '' : I.run ? `<button class="btn red big" data-iv="pause">⏸ Pause</button>` : `<button class="btn green big" data-iv="go">▶ ${s ? 'Reprendre' : 'Départ'}</button>`}${going ? `<button class="btn big" data-iv="reset" aria-label="Remettre à zéro">↺</button>` : ''}
      ${done && f === 'amrap' && fieldById(TCFG('interval').field) ? `<button class="btn primary big" data-iv="report">💾 Reporter dans une fiche</button>` : ''}</div></div>
    ${!going && smEdit() ? `<div class="card sm-form">${smForm(f, c)}</div>` : ''}</div>`;
}
/* explications : fenêtre de l'interface prof, un onglet par format */
function smInfo(f){
  const X = SM_INFO[f], m = modal(`<div class="btn-row spread"><h2 style="margin:0">ℹ️ Séances minutées</h2><button class="btn ghost" data-x>Fermer</button></div>
    <div class="filters" style="margin:12px 0">${Object.entries(SM_F).map(([k, F]) => `<button class="chip ${k === f ? 'on' : ''}" data-if="${k}">${F.ico} ${F.n}</button>`).join('')}</div>
    <div class="sm-info"><h3>${X.t}</h3><p>${X.p}</p><h4>À quoi ça sert</h4><p>${X.o}</p><h4>Comment le régler</h4><ul>${X.r.map(x => `<li>${x}</li>`).join('')}</ul><h4>Exemple</h4><p>${X.e}</p><h4>À surveiller</h4><p>${X.a}</p>
    <p class="muted">Tes réglages partent sur les tablettes élèves avec le QR de la leçon.</p></div>`, { wide:true });
  m.querySelector('[data-x]').onclick = closeModal; m.querySelectorAll('[data-if]').forEach(b => b.onclick = () => smInfo(b.dataset.if));
}
/* AMRAP : écrire le nombre de tours dans la fiche d'un élève (activite.js : interval:{ field:'id' }) */
function smReport(){
  const f = fieldById(TCFG('interval').field), n = curLesson(), v = TS.interval.tours, L = presentIn(isProf() ? null : ROOT.grp ?? null), T = L.length ? L : presentIn(null);
  const m = modal(`<h2>💾 ${v} ➜ ${esc(f.label)}</h2><div class="filters">${T.map(s => `<button class="chip" data-sid="${s.id}">${esc(nameOf(s.id))}</button>`).join('')}</div><div class="btn-row"><button class="btn ghost" data-x>Fermer</button></div>`);
  m.querySelector('[data-x]').onclick = closeModal;
  m.querySelectorAll('[data-sid]').forEach(b => b.onclick = () => { if (b.disabled) return; const id = b.dataset.sid; let k = null;
    if (f.per === 'try') { k = Array.from({ length:tries(n) }, (_, j) => j).find(j => rawVal(n, id, f, j) == null); if (k == null) k = tries(n) - 1; }
    setVal(n, id, f, k, v); save(); b.disabled = true; b.classList.add('on'); toast(`✓ ${nameOf(id)}`); });
}
function intervalBind(){ $$('[data-iv]').forEach(b => { const I = TS.interval, a = b.dataset.iv, i = +b.dataset.i, f = smFmt();
  if (a === 'ex') return b.onchange = () => smSet(c => { c[f].ex = smLines(b.value).slice(0, 12); });
  if (a === 'bname') return b.onchange = () => smSet(c => { c.blocs[i][0] = b.value.trim() || SM_K[c.blocs[i][1]]; });
  b.onclick = () => {
    if (a === 'info') return smInfo(f);
    if (a === 'report') return smReport();
    if (a === 'fmt') { if (smEdit()) return smSet(c => { c.f = b.dataset.k; }); I.pick = b.dataset.k; I.pickKey = smKey(); }
    if (a === 'go') { if (I.phase === 'idle') { smReset(); I.f = f; I.segs = [{ n:'Préparez-vous', k:'prep', d:5, m:'' }, ...smSegs(f, smCfg())]; I.phase = 'prep'; I.left = 5; }
      I.endAt = nowS() + I.left; I.run = true; I.last = null; beep(1, 0.01); keepAwake(true); }
    if (a === 'pause') { I.left = Math.max(0, I.endAt - nowS()); I.run = false; keepAwake(false); }
    if (a === 'reset') smReset();
    if (a === 'tour') { I.tours++; beepShort(); if (navigator.vibrate) navigator.vibrate(60); }
    if (a === 'untour') I.tours = Math.max(0, I.tours - 1);
    if (a === 'marge') I.marges[I.i] = Math.max(0, Math.floor(I.left));
    if (a === 'preset') return smSet(c => { c.work = +b.dataset.w; c.rest = +b.dataset.r; c.rounds = +b.dataset.k; });
    if (a === 'inc' || a === 'dec') { const k = b.dataset.k, g = a === 'inc' ? 1 : -1; return smSet(c => { if (k === 'min') c[f].min = Math.max(1, Math.min(60, c[f].min + g)); else c[k] = Math.max(k === 'rest' ? 0 : k === 'work' ? 5 : 1, c[k] + g * (k === 'rounds' ? 1 : 5)); }); }
    if (a === 'binc' || a === 'bdec') return smSet(c => { c.blocs[i][2] = Math.max(15, Math.min(3600, c.blocs[i][2] + (a === 'binc' ? 15 : -15))); });
    if (a === 'bup') return smSet(c => { [c.blocs[i - 1], c.blocs[i]] = [c.blocs[i], c.blocs[i - 1]]; });
    if (a === 'bdel') return smSet(c => { c.blocs.splice(i, 1); });
    if (a === 'badd') return smSet(c => { if (c.blocs.length < 20) c.blocs.push([SM_K[b.dataset.k], b.dataset.k, b.dataset.k === 'work' ? 180 : 60]); });
    rerender(); }; }); }
function intervalTick(){ if (TS.interval.run) setTxt('iv-t', mmss(TS.interval.left)); }

/* ---------- Rotation d'ateliers ---------- */
function rotationNext(t){
  const R = TS.rotation, c = TCFG('rotation'), N = rotAteliers().length;
  if (R.phase === 'work' && +c.trans > 0) { R.phase = 'trans'; R.endAt = t + +c.trans; beepEnd(); }
  else { if (R.phase === 'work') beepEnd(); else beepGo(); R.rot = (R.rot + 1) % N; R.phase = 'work'; R.endAt = t + (+c.duree || 5) * 60; if (R.rot === 0) toast('🔄 Tous les groupes sont passés à chaque atelier', 4000); }
  R.last = null; R.left = R.endAt - t; if (UI.view === 'tool' && UI.tool === 'rotation') rerender();
}
function rotationView(){
  const R = TS.rotation, A = rotAteliers(), c = TCFG('rotation'), G = nbGroups(), dur = (+c.duree || 5) * 60;
  return `<div class="tool-full rot ${R.phase}"><div class="iv-phase">${R.phase === 'trans' ? '🔄 Changez d\'atelier !' : R.phase === 'work' ? `Rotation ${R.rot + 1} / ${A.length}` : `${A.length} ateliers · ${mmss(dur)} chacun`}</div>
    <div class="big-time" id="rt-t">${R.run ? mmss(R.left) : mmss(R.phase === 'idle' ? dur : R.left)}</div>
    <div class="rot-grid">${Array.from({ length:Math.max(G, 1) }, (_, g) => { const at = A[(g + R.rot + (R.phase === 'trans' ? 1 : 0)) % A.length];
      return `<div class="rot-row"><span class="rot-g" style="background:${groupColor(g).c};color:${darkTxt(groupColor(g).c) ? '#0A1633' : '#fff'}">${G > 1 ? 'Groupe ' + groupColor(g).n : 'Classe'}</span><span class="rot-arrow">${R.phase === 'trans' ? '➜' : '▸'}</span><b>${esc(at)}</b></div>`; }).join('')}</div>
    ${G < A.length ? `<p class="muted small center">${A.length - G} atelier(s) sans groupe à chaque rotation (${G} groupe(s)).</p>` : ''}
    <div class="btn-row center-row">${R.run ? `<button class="btn red big" data-rt="pause">⏸ Pause</button>` : `<button class="btn green big" data-rt="go">▶ ${R.phase === 'idle' ? 'Départ' : 'Reprendre'}</button>`}
      <button class="btn big" data-rt="next">⏭ Atelier suivant</button><button class="btn big" data-rt="reset">↺</button></div></div>`;
}
function rotationBind(){ $$('[data-rt]').forEach(b => b.onclick = () => { const R = TS.rotation, a = b.dataset.rt, c = TCFG('rotation');
  if (a === 'go') { if (R.phase === 'idle') { R.phase = 'work'; R.rot = 0; R.endAt = nowS() + (+c.duree || 5) * 60; beepGo(); } else R.endAt = nowS() + R.left; R.run = true; R.last = null; keepAwake(true); }
  if (a === 'pause') { R.run = false; R.left = R.endAt - nowS(); keepAwake(false); }
  if (a === 'next') { const t = nowS(); R.phase = 'trans'; rotationNext(t); if (!R.run) R.left = R.endAt - t; }
  if (a === 'reset') { R.run = false; R.phase = 'idle'; R.rot = 0; keepAwake(false); }
  rerender(); }); }
function rotationTick(){ if (TS.rotation.run) setTxt('rt-t', mmss(TS.rotation.left)); }

/* ---------- Tirage au sort ---------- */
const presentIn = g => sortedStudents().filter(s => !isOff(attOf(curLesson(), s.id)) && (g == null || (s.grp || 0) === g));
function tirageView(){
  const D = TS.tirage, pool = presentIn(D.g).filter(s => !D.noRep || !D.drawn.includes(s.id));
  return `<div class="tool-full">${groupChips(D.g, 'tirG')}
    <div class="draw-name" id="dr-n">${D.cur ? esc(nameOf(D.cur)) : '?'}</div>
    <div class="btn-row center-row"><button class="btn orange big" data-dr="go" ${pool.length ? '' : 'disabled'}>🎲 Tirer au sort</button>
      <label class="fld inline"><input type="checkbox" data-dr="norep" ${D.noRep ? 'checked' : ''}> Sans remise (chacun passe une fois)</label></div>
    <p class="center muted">${pool.length} élève(s) dans le chapeau${D.drawn.length ? ` · <button class="btn small ghost" data-dr="reset">↺ Remettre tout le monde</button>` : ''}</p>
    ${D.drawn.length ? `<div class="drawn">${D.drawn.map((id, i) => `<span class="tag">${i + 1}. ${esc(nameOf(id))}</span>`).join(' ')}</div>` : ''}</div>`;
}
function tirageBind(){ $$('[data-dr]').forEach(b => { const a = b.dataset.dr, D = TS.tirage;
  if (a === 'norep') return b.onchange = () => { D.noRep = b.checked; rerender(); };
  b.onclick = () => { if (a === 'reset') { D.drawn = []; D.cur = null; return rerender(); }
    const pool = presentIn(D.g).filter(s => !D.noRep || !D.drawn.includes(s.id)); if (!pool.length) return;
    let k = 0; const el = $('#dr-n'); b.disabled = true;
    const spin = () => { el.textContent = nameOf(pool[Math.floor(Math.random() * pool.length)].id); beep(440 + k * 30, 0.04, 0.5); if (++k < 18) setTimeout(spin, 40 + k * 8);
      else { const pick = pool[Math.floor(Math.random() * pool.length)]; D.cur = pick.id; D.drawn.push(pick.id); beepGo(); rerender(); } };
    spin(); }; }); }

/* ---------- Équipes ---------- */
const TEAMC = [0, 1, 3, 4, 5, 2, 6, 9, 10, 11, 8, 7];
function bestVal(sid, f){ const a = Array.from({ length:S.settings.nbLessons }, (_, i) => lessonVal(i + 1, sid, f)).filter(v => v != null); if (!a.length) return null; return f.better === 'low' ? Math.min(...a) : Math.max(...a); }
function makeTeams(){
  const E = TS.equipes, n = E.n, list = presentIn(null), f = E.mode === 'niveau' ? fieldById(E.f) || FIELDS[0] : null;
  let order = [...list].sort(() => Math.random() - 0.5);
  if (f) { const v = s => bestVal(s.id, f); order.sort((a, b) => { const x = v(a), y = v(b); if (x == null) return 1; if (y == null) return -1; return f.better === 'low' ? x - y : y - x; }); }
  const teams = Array.from({ length:n }, () => []);
  order.forEach((s, i) => { const r = Math.floor(i / n), k = i % n; teams[f ? (r % 2 ? n - 1 - k : k) : k].push(s.id); });   // serpentin si équilibré
  E.teams = teams;
}
function equipesView(){
  const E = TS.equipes;
  return `<div class="tool-full"><div class="card"><div class="btn-row"><b>Nombre d'équipes</b><button class="cbtn" data-eq="dec">−</button><b class="eq-n">${E.n}</b><button class="cbtn" data-eq="inc">+</button></div>
    <div class="btn-row" style="margin-top:8px"><b>Composition</b><button class="chip ${E.mode === 'hasard' ? 'on' : ''}" data-eq="mode" data-m="hasard">🎲 Au hasard</button>
      ${FIELDS.length ? `<button class="chip ${E.mode === 'niveau' ? 'on' : ''}" data-eq="mode" data-m="niveau">⚖️ Équilibrées selon…</button>` : ''}
      ${E.mode === 'niveau' ? `<select data-eq="f">${FIELDS.map(f => `<option value="${f.id}" ${E.f === f.id ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}</select>` : ''}</div>
    <div class="btn-row" style="margin-top:8px"><button class="btn orange" data-eq="make">👥 Former les équipes</button>${E.teams && isProf() ? `<button class="btn" data-eq="apply">↪ Utiliser comme groupes (tablettes)</button>` : ''}</div>
    <p class="muted small">Seuls les élèves présents sont répartis. « Équilibrées » : les élèves sont classés selon leur meilleur résultat puis distribués en serpentin.</p></div>
    ${E.teams ? `<div class="teams">${E.teams.map((t, i) => { const c = COLORS[TEAMC[i % 12]]; return `<div class="team" style="border-color:${c.c}"><div class="team-h" style="background:${c.c};color:${darkTxt(c.c) ? '#0A1633' : '#fff'}">Équipe ${c.n} · ${t.length}</div>${t.map(id => `<div>${esc(nameOf(id))}</div>`).join('')}</div>`; }).join('')}</div>` : ''}</div>`;
}
function equipesBind(){ $$('[data-eq]').forEach(b => { const a = b.dataset.eq, E = TS.equipes;
  if (a === 'f') return b.onchange = () => { E.f = b.value; };
  b.onclick = async () => {
    if (a === 'inc' || a === 'dec') E.n = Math.max(2, Math.min(12, E.n + (a === 'inc' ? 1 : -1)));
    if (a === 'mode') { E.mode = b.dataset.m; if (!E.f && FIELDS[0]) E.f = (TFIELDS[0] || FIELDS[0]).id; }
    if (a === 'make') { makeTeams(); beepShort(); }
    if (a === 'apply') { if (!(await confirmBox('Utiliser ces équipes comme groupes ?', `${E.n} groupes de couleur (= tablettes). Les élèves absents gardent leur groupe actuel.`, 'Appliquer'))) return;
      S.settings.nbGroups = Math.min(CFG.maxGroups, E.n); E.teams.forEach((t, i) => t.forEach(id => { const s = student(id); if (s) s.grp = i % S.settings.nbGroups; })); save(); toast('✓ Groupes mis à jour : renvoyez le QR de la ' + LECON); }
    rerender(); }; }); }

/* ---------- Tableau de score ---------- */
const scNow = () => TS.score.acc + (TS.score.run ? nowS() - TS.score.t0 : 0);
function scoreView(){
  const C = TS.score, c = TCFG('score');
  return `<div class="tool-full score"><div class="sc-board">
    <div class="sc-team a"><div class="sc-n">${esc(c.a || 'Équipe A')}</div><button class="sc-pts" data-sc="a+">${C.a}</button><button class="btn small" data-sc="a-">− 1</button></div>
    <div class="sc-mid"><div class="mono sc-time" id="sc-t">${mmss(scNow())}</div><button class="btn ${C.run ? 'red' : 'green'}" data-sc="clock">${C.run ? '⏸' : '▶'} Chrono</button><button class="btn small ghost" data-sc="reset">↺ Tout remettre à 0</button></div>
    <div class="sc-team b"><div class="sc-n">${esc(c.b || 'Équipe B')}</div><button class="sc-pts" data-sc="b+">${C.b}</button><button class="btn small" data-sc="b-">− 1</button></div></div>
    <p class="center muted">Touchez le score d'une équipe pour lui donner un point.</p></div>`;
}
function scoreBind(){ $$('[data-sc]').forEach(b => b.onclick = async () => { const C = TS.score, a = b.dataset.sc;
  if (a === 'a+') { C.a++; beepShort(); } if (a === 'b+') { C.b++; beepShort(); } if (a === 'a-') C.a = Math.max(0, C.a - 1); if (a === 'b-') C.b = Math.max(0, C.b - 1);
  if (a === 'clock') { if (C.run) { C.acc = scNow(); C.run = false; } else { C.t0 = nowS(); C.run = true; } }
  if (a === 'reset') { if (!(await confirmBox('Remettre à zéro ?', 'Score et chrono.', 'Remettre à 0'))) return; Object.assign(C, { a:0, b:0, run:false, acc:0 }); }
  rerender(); }); }
function scoreTick(){ if (TS.score.run) setTxt('sc-t', mmss(scNow())); }

/* ---------- Compteur de tours ---------- */
const trNow = () => TS.tours.run ? nowS() - TS.tours.t0 : 0;
function toursView(){
  const R = TS.tours, f = fieldById(TCFG('tours').field), list = presentIn(R.g);
  return `<div class="tool-full"><div class="btn-row spread"><div class="mono big-time small-t" id="tr-t">${mmss(trNow())}</div>
    <div class="btn-row">${R.run ? `<button class="btn red" data-tr="stop">⏹ Arrêter</button>` : `<button class="btn green" data-tr="go">▶ Départ</button>`}<button class="btn ghost" data-tr="reset">↺</button>
    ${f ? `<button class="btn primary" data-tr="save">💾 Reporter dans « ${esc(f.label)} »</button>` : ''}</div></div>
    ${groupChips(R.g, 'trG')}
    <p class="muted">Touchez un élève à chaque tour terminé. ↩ annule le dernier tour.</p>
    <div class="tiles tours">${list.map(s => { const L = R.laps[s.id] || [], last = L.length ? L[L.length - 1] - (L.length > 1 ? L[L.length - 2] : 0) : null;
      return `<div class="tile tour-t" data-tr="lap" data-sid="${s.id}">${band(s.id)}<span class="name">${esc(nameOf(s.id))}</span><span class="tour-n">${L.length}</span>
        <span class="meta">${last != null ? 'dernier tour ' + mmss(last) : '—'}</span>${L.length ? `<button class="undo" data-tr="undo" data-sid="${s.id}">↩</button>` : ''}</div>`; }).join('')}</div></div>`;
}
function toursBind(){ $$('[data-tr]').forEach(b => b.onclick = async e => { const R = TS.tours, a = b.dataset.tr; e.stopPropagation();
  if (a === 'go') { R.run = true; R.t0 = nowS() - (R.paused || 0); delete R.paused; beepGo(); keepAwake(true); }
  if (a === 'stop') { R.paused = trNow(); R.run = false; keepAwake(false); }
  if (a === 'reset') { if (Object.keys(R.laps).length && !(await confirmBox('Tout remettre à zéro ?', 'Les tours comptés sont effacés.', 'Remettre à 0', true))) return; R.laps = {}; R.run = false; delete R.paused; }
  if (a === 'lap') { if (!R.run) { R.run = true; R.t0 = nowS(); keepAwake(true); } (R.laps[b.dataset.sid] = R.laps[b.dataset.sid] || []).push(trNow()); beepShort(); if (navigator.vibrate) navigator.vibrate(30); }
  if (a === 'undo') (R.laps[b.dataset.sid] || []).pop();
  if (a === 'save') { const f = fieldById(TCFG('tours').field), n = curLesson(), ids = Object.keys(R.laps).filter(id => R.laps[id].length);
    if (!(await confirmBox('Reporter les tours ?', `${ids.length} élève(s) : le nombre de tours est écrit dans « ${esc(f.label)} »${f.per === 'try' ? ' (premier essai libre)' : ''}.`, 'Reporter'))) return;
    ids.forEach(id => { let k = null; if (f.per === 'try') { k = Array.from({ length:tries(n) }, (_, j) => j).find(j => rawVal(n, id, f, j) == null); if (k == null) k = tries(n) - 1; }
      setVal(n, id, f, k, R.laps[id].length); }); toast(`✓ ${ids.length} résultat(s) reporté(s)`); }
  rerender(); }); }
function toursTick(){ if (TS.tours.run) setTxt('tr-t', mmss(trNow())); }

/* ---------- Miroir différé : la caméra filme en continu, l'écran montre l'image d'il y a N secondes ----------
   (l'élève fait son passage puis vient se voir sur la tablette ; rien n'est enregistré) */
const MIR = { stream:null, vid:null, frames:[], cap:null, raf:null, delay: +TCFG('miroir').delai || 5, fps:12, facing:'environment', frozen:false, shown:-1 };
function mirrorStop(){ clearInterval(MIR.cap); cancelAnimationFrame(MIR.raf); if (MIR.stream) MIR.stream.getTracks().forEach(t => t.stop()); MIR.stream = null; MIR.frames = []; MIR.shown = -1; keepAwake(false); }
async function mirrorStart(){
  mirrorStop();
  try { MIR.stream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:{ ideal:MIR.facing }, width:{ ideal:1280 }, height:{ ideal:720 } }, audio:false }); }
  catch(e){ setTxt('mi-msg', '⚠️ Caméra refusée ou indisponible'); return; }
  const v = MIR.vid = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = MIR.stream; await v.play().catch(() => {});
  const cc = document.createElement('canvas'), cx = cc.getContext('2d');
  MIR.cap = setInterval(() => { if (!v.videoWidth) return; const w = 640, h = Math.round(w * v.videoHeight / v.videoWidth); cc.width = w; cc.height = h; cx.drawImage(v, 0, 0, w, h);
    const t = performance.now(); cc.toBlob(b => { if (b) MIR.frames.push({ t, b }); const lim = performance.now() - (MIR.delay + 2) * 1000; while (MIR.frames.length && MIR.frames[0].t < lim) MIR.frames.shift(); }, 'image/jpeg', 0.72); }, 1000 / MIR.fps);
  keepAwake(true);
  const draw = async () => { const out = document.getElementById('mi-cv'); if (!MIR.stream) return;
    if (out && !MIR.frozen) { const target = performance.now() - MIR.delay * 1000; let f = null;
      for (let i = MIR.frames.length - 1; i >= 0; i--) if (MIR.frames[i].t <= target) { f = MIR.frames[i]; break; }
      if (f && f.t !== MIR.shown) { MIR.shown = f.t; try { const bm = await createImageBitmap(f.b); out.width = bm.width; out.height = bm.height; out.getContext('2d').drawImage(bm, 0, 0); if (bm.close) bm.close(); } catch(e){} }
      const wait = MIR.frames.length ? MIR.delay - (performance.now() - MIR.frames[0].t) / 1000 : MIR.delay;
      setTxt('mi-msg', f ? `🔴 Image d'il y a ${MIR.delay} s` : `Mise en mémoire… ${Math.max(1, Math.ceil(wait))} s`); }
    MIR.raf = requestAnimationFrame(draw); };
  draw();
}
function miroirView(){
  const on = !!MIR.stream;
  return `<div class="tool-full"><div class="mi-stage"><canvas id="mi-cv" width="640" height="360"></canvas><div class="mi-msg" id="mi-msg">${on ? '' : 'Touchez « Démarrer » : la tablette filme en continu et montre l\'image avec un retard.'}</div>${MIR.frozen ? '<div class="mi-frozen">⏸ Image figée</div>' : ''}</div>
    <div class="btn-row center-row">${on ? `<button class="btn red big" data-mi="stop">⏹ Arrêter</button><button class="btn big ${MIR.frozen ? 'orange' : ''}" data-mi="freeze">${MIR.frozen ? '▶ Reprendre' : '⏸ Figer'}</button>` : `<button class="btn green big" data-mi="go">▶ Démarrer</button>`}
      <button class="btn big" data-mi="cam">🔄 Caméra</button></div>
    <div class="btn-row center-row"><b>Retard</b>${[2, 3, 5, 8, 10, 15].map(d => `<button class="chip ${MIR.delay === d ? 'on' : ''}" data-mi="d" data-v="${d}">${d} s</button>`).join('')}</div>
    <p class="muted center">La vidéo n'est ni enregistrée ni envoyée : seules les dernières secondes restent en mémoire.</p></div>`;
}
function miroirBind(){ $$('[data-mi]').forEach(b => b.onclick = async () => { const a = b.dataset.mi;
  if (a === 'go') await mirrorStart(); if (a === 'stop') mirrorStop(); if (a === 'freeze') MIR.frozen = !MIR.frozen;
  if (a === 'cam') { MIR.facing = MIR.facing === 'environment' ? 'user' : 'environment'; if (MIR.stream) await mirrorStart(); }
  if (a === 'd') { MIR.delay = +b.dataset.v; MIR.shown = -1; }
  rerender(); }); }

const TOOL_DEFS = {
  timer:{ n:'Minuteur', ico:'⏳', view:timerView, bind:timerBind, tick:timerTick },
  chrono:{ n:'Chronomètre', ico:'⏱️', view:chronoView, bind:chronoBind, tick:chronoTick },
  interval:{ n:'Séances minutées', ico:'🔁', view:intervalView, bind:intervalBind, tick:intervalTick },
  rotation:{ n:'Rotation d\'ateliers', ico:'🔄', view:rotationView, bind:rotationBind, tick:rotationTick },
  tirage:{ n:'Tirage au sort', ico:'🎲', view:tirageView, bind:tirageBind },
  equipes:{ n:'Équipes', ico:'👥', view:equipesView, bind:equipesBind },
  score:{ n:'Tableau de score', ico:'🏆', view:scoreView, bind:scoreBind, tick:scoreTick },
  tours:{ n:'Compteur de tours', ico:'🏃', view:toursView, bind:toursBind, tick:toursTick },
  miroir:{ n:'Miroir différé', ico:'🪞', view:miroirView, bind:miroirBind },
};
