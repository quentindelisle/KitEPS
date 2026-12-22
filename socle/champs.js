/* =====================================================================
   Modules par forme de travail — socle N'EPS v1.10
   Tous les champs : grande boucle / petite boucle, données propres à l'élève
   CA1 : allure aux plots, résultat d'équipe
   CA2 : voies et parcours validés, tableau des sorties, feu vert sécurité
   CA3 : jury de plusieurs élèves, enchaînement, tirage d'inducteurs
   CA4 : terrain à toucher (mode débutant)
   Chaque module ne s'affiche que si sa clé est présente dans activite.js.
   Ce que saisit l'élève est rangé dans sa fiche de leçon, une case par information (_bc, _ct_…, _so, _j_…) :
   les QR, la fusion case par case et la sauvegarde du socle s'en occupent. Les réglages du prof sont dans S.params (envoyés avec la leçon).
   ===================================================================== */
'use strict';

/* ---------- Outils communs ---------- */
const lessonsUpTo = n => Array.from({ length:n }, (_, i) => i + 1);
const cell = (n, sid, k) => res(n, sid)?.v?.[k] ?? null;
const setCell = (n, sids, k, v) => [].concat(sids).forEach(sid => setRes(n, sid, r => { r.v[k] = typeof v === 'function' ? v(r.v[k]) : v; touch(r, k); }));
const cellKeys = (n, sid, pre) => Object.keys(res(n, sid)?.v || {}).filter(k => k.startsWith(pre));
const profOpen = () => isProf() && UI.profUnlocked;
const setParam = (k, v) => { S.params = S.params || {}; S.params[k] = v; save(); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sgn = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + fmtN(Math.abs(v), d);
const tagC = (c, t) => `<span class="mx-g ${c}">${t}</span>`;
const mxChips = (L, action, cur, attr = 'v') => `<div class="filters">${L.map(([v, t]) => `<button class="chip ${v === cur ? 'on' : ''}" data-action="${action}" data-${attr}="${esc(v)}" aria-pressed="${v === cur}">${t}</button>`).join('')}</div>`;
const mxStep = (action, k, disp, label) => `<div class="stepper"><button class="cbtn" data-action="${action}" data-k="${k}" data-d="-1" aria-label="${esc(label)} : moins">−</button><b>${disp}</b><button class="cbtn" data-action="${action}" data-k="${k}" data-d="1" aria-label="${esc(label)} : plus">+</button></div>`;
const mxTable = (H, R) => `<div class="card scroll-x"><table class="tbl"><thead><tr>${H.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${R.map(r => `<tr>${r.map((c, i) => `<td${i ? '' : ' class="nm"'}>${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${H.length}" class="muted">—</td></tr>`}</tbody></table></div>`;
const nmCell = sid => band(sid) + esc(nameOf(sid));
const present = g => sortedStudents().filter(s => !isOff(attOf(curLesson(), s.id)) && (g == null || (s.grp || 0) === g));
/* groupe de travail d'un outil (danse, acrosport…) : la couleur choisie, sinon celle de la tablette */
const MX = { g:null };
const mxGroup = () => clamp(MX.g ?? ROOT.grp ?? 0, 0, nbGroups() - 1);
const mxGroupChips = () => nbGroups() < 2 ? '' : `<div class="filters">${Array.from({ length:nbGroups() }, (_, g) => `<button class="chip ${g === mxGroup() ? 'on' : ''}" data-action="mxG" data-g="${g}"><span class="dot" style="background:${groupColor(g).c}"></span>${groupColor(g).n}</button>`).join('')}</div>`;
const mxIds = () => present(mxGroup()).map(s => s.id);
const mxPick = (action, cur, L) => `<div class="filters">${L.map(s => `<button class="chip ${[].concat(cur || []).includes(s.id) ? 'on' : ''}" data-action="${action}" data-sid="${s.id}">${esc(nameOf(s.id))}</button>`).join('')}</div>`;

/* ---------- Explications (ℹ️), seulement dans l'interface prof ---------- */
const AIDE = {
  boucles:{ t:'Grande boucle et petite boucle', p:'La grande boucle est la situation de référence. La petite boucle est l\'exercice choisi à partir d\'un critère raté.',
    o:'L\'élève sait pourquoi il fait un exercice, puis il vérifie dans la situation de référence si cela a servi. Le format marche dans tous les champs d\'apprentissage.',
    r:['L\'observateur coche les critères pendant la situation de référence.', 'L\'élève choisit un critère ✗ : son exercice s\'ouvre.', 'Il note s\'il a réussi l\'exercice, puis revient dans la grande boucle : le critère est-il gagné ?', 'Les exercices se modifient dans Préparer ➜ 🔁.'],
    e:'Haies : « Franchir en rasant » est ✗. L\'élève part sur l\'exercice de l\'élastique, réussit 4 passages sur 5, puis refait la course complète.',
    a:'Un seul critère à la fois. Garder du temps pour revenir dans la grande boucle : c\'est là qu\'on voit le progrès.' },
  perso:{ t:'Données de chaque élève', p:'Une valeur propre à chacun : VMA, record, charge maximale.', o:'Les outils et les calculs utilisent la valeur de l\'élève et non une valeur commune à la classe.',
    r:['Remplis la colonne, puis envoie la leçon : les valeurs partent avec le QR.', 'Une case vide prend la valeur par défaut, si l\'appli en prévoit une.'], e:'VMA 14 : à 80 %, l\'allure visée est 11,2 km/h.', a:'Ces valeurs s\'affichent sur les tablettes du groupe.' },
  allure:{ t:'Allure aux plots', p:'L\'observateur touche l\'écran à chaque plot. L\'appli compare avec l\'allure visée, calculée avec la VMA du coureur.', o:'Apprendre à partir à la bonne vitesse et à la garder.',
    r:['Distance et écart entre les plots se règlent dans l\'outil.', 'La VMA de chacun se règle dans Préparer ➜ 🧍.', 'L\'élève choisit son % de VMA et part.', '↩ enlève un plot touché par erreur.'], e:'400 m, un plot tous les 50 m, 80 % de VMA.', a:'L\'observateur touche quand le coureur passe le plot, pas avant. À moins de 1 s, on est dans l\'allure.' },
  relais:{ t:'Résultat d\'équipe', p:'Le temps de l\'équipe est saisi une seule fois et rangé dans la fiche de chaque coureur. Il est comparé au total des records individuels.', o:'Montrer ce que valent les passages : une équipe moins rapide peut avoir le meilleur indice.',
    r:['Les records de chacun se règlent dans Préparer ➜ 🧍.', 'Le groupe choisit ses coureurs, puis chronomètre ou écrit son temps.'], e:'Total des records 31,3 s, relais 30,8 s : indice 101,6. Les passages font gagner du temps.', a:'Au-dessus de 100, l\'équipe fait mieux que le total de ses records. Mesurer records et relais sur la même distance par coureur.' },
  catalogue:{ t:'Voies et parcours validés', p:'La liste des voies ou des parcours, avec leur difficulté. L\'élève voit ce qu\'il a validé et ce qui lui reste.', o:'Donner des buts à la portée de chacun et garder la trace d\'une leçon à l\'autre.',
    r:['La liste et les difficultés se règlent dans Préparer ➜ 🗂️.', 'L\'élève touche une fois : essayé ; deux fois : validé.', 'Une ligne validée le reste aux leçons suivantes.'], e:'Voie 4, cotée 5a, niveau moyen.', a:'Avec le feu vert sécurité, une voie se valide seulement après les vérifications.' },
  sorties:{ t:'Tableau des sorties', p:'Qui est dehors, sur quel circuit, depuis combien de temps.', o:'Surveiller toute la classe d\'un coup d\'œil en orientation, trail ou VTT.',
    r:['🚀 Départ : les élèves touchent leur prénom, puis leur circuit. Le compteur démarre.', '🗺️ Qui est où : un tableau par circuit, avec le temps de chacun. Vert, puis orange, puis rouge quand le temps prévu est dépassé.', '📋 Récapitulatif : nombre de sorties, circuits faits et temps total de chaque élève.', 'Temps prévu et heure de fin se règlent en bas. Après l\'heure limite, les départs sont fermés.'],
    e:'15 minutes prévues, tout le monde rentré à 11 h 05 : plus de départ après 10 h 50.', a:'Garder une seule tablette au point de départ. L\'appli compte le temps, elle ne sait pas où est l\'élève : prévoir les consignes de sécurité habituelles.' },
  securite:{ t:'Feu vert sécurité', p:'Des vérifications obligatoires à deux avant de commencer. Le feu passe au vert quand tout est coché.', o:'Rendre le contrôle mutuel systématique et garder le nom de l\'assureur.',
    r:['L\'élève choisit son assureur, puis ils vérifient ensemble.', 'Tu contrôles et tu touches le bouton. Si l\'appli le prévoit, ton code est demandé.', 'À la fin : validé, essayé ou défaut de sécurité.', 'Le journal garde chaque passage.'], e:'Nœud, baudrier, mousqueton, corde dans l\'appareil.', a:'L\'appli aide à y penser. Elle ne remplace pas ton contrôle.' },
  jury:{ t:'Jury de plusieurs élèves', p:'Chaque juge note sans voir les autres. L\'appli garde chaque avis, donne la moyenne et montre les désaccords.', o:'Former des spectateurs : un désaccord lance la discussion sur ce qu\'on a vu.',
    r:['Le juge choisit qui il regarde, puis son prénom.', 'Il note chaque critère et valide.', 'Les juges peuvent passer l\'un après l\'autre sur la même tablette, ou en avoir une chacun : tes QR réunissent les avis.', '💬 signale au moins 2 points d\'écart.'], e:'Occupation de l\'espace : 1, 3 et 4. On demande à chacun ce qu\'il a regardé.', a:'Un juge ne note pas son propre groupe.' },
  enchainement:{ t:'Construire son enchaînement', p:'Le groupe choisit ses figures et leur ordre. L\'appli additionne la difficulté. Le jour J, le juge touche ce qui est réussi.', o:'Choisir une difficulté qu\'on peut tenir plutôt que la plus grande.',
    r:['Nombre de figures et figures difficiles demandées se règlent dans le tableau.', 'Le projet suit le groupe d\'une leçon à l\'autre.', '🎬 Jour J s\'ouvre quand le projet est complet.'], e:'4 figures dont une de niveau B ou C.', a:'La parade et les règles de sécurité se travaillent avant de choisir les figures.' },
  inducteurs:{ t:'Tirage d\'inducteurs', p:'Un mot tiré au sort dans chaque famille : thème, espace, énergie, contrainte.', o:'Lancer la création sans la page blanche et sortir des habitudes.',
    r:['Ajoute ou retire des mots.', 'Le groupe peut garder une carte et tirer les autres, un nombre de fois limité.'], e:'La tempête, au sol, saccadé, un canon.', a:'Laisser chercher quelques minutes avant un nouveau tirage.' },
  terrain:{ t:'Terrain à toucher', p:'L\'observateur touche l\'endroit de l\'impact. L\'appli montre la répartition par zone.', o:'Un premier outil simple pour débuter l\'observation.',
    r:['Choisir l\'élève observé, le résultat, puis toucher le terrain.', '↩ enlève le dernier impact.'], e:'Badminton : 6 volants sur 10 au milieu. But suivant : viser le fond.', a:'Mode débutant. Pour aller plus loin : Nuage de points en badminton, BF en boxe.' } };
const aideBtn = k => profOpen() ? icoBtn('ℹ️', 'Explications', `data-action="aide" data-k="${k}"`) : '';
function aide(k){
  const X = AIDE[k], m = modal(`<div class="btn-row spread"><h2 style="margin:0">ℹ️ ${X.t}</h2><button class="btn ghost" data-x>Fermer</button></div>
    <div class="sm-info"><p>${X.p}</p><h4>À quoi ça sert</h4><p>${X.o}</p><h4>Comment faire</h4><ul>${X.r.map(x => `<li>${x}</li>`).join('')}</ul><h4>Exemple</h4><p>${X.e}</p><h4>À surveiller</h4><p>${X.a}</p></div>`, { wide:true });
  m.querySelector('[data-x]').onclick = closeModal;
}
const mxHead = (k, left = '') => { const b = aideBtn(k); return left || b ? `<div class="btn-row spread mx-head"><div class="mx-hl">${left}</div>${b}</div>` : ''; };
Object.assign(ACT, { aide: d => aide(d.k), mxG: d => { MX.g = +d.g; rerender(); } });
/* onglet prof : rubrique (prep / bilans), nom, icône, vue */
const addTab = (sec, k, n, ico, after) => { PTABS[k] = { n, ico }; const t = PSECT[sec].tabs, i = t.indexOf(after); t.splice(i < 0 ? t.length : i + 1, 0, k); };
/* fenêtre de saisie à plusieurs champs : [[clé, nom, valeur, grand]] → objet ou null */
function formBox(title, F){
  return new Promise(ok => { const m = modal(`<h2>${title}</h2>${F.map(([k, l, v, big]) => `<label class="mx-f"><span>${l}</span>${big ? `<textarea rows="2" data-k="${k}">${esc(v || '')}</textarea>` : `<input type="text" data-k="${k}" value="${esc(v || '')}">`}</label>`).join('')}
      <div class="btn-row spread" style="margin-top:14px"><button class="btn ghost" data-c="x">Annuler</button><button class="btn primary" data-c="ok">Valider</button></div>`);
    m.querySelector('[data-c="x"]').onclick = () => { closeModal(); ok(null); };
    m.querySelector('[data-c="ok"]').onclick = () => { const o = {}; m.querySelectorAll('[data-k]').forEach(i => o[i.dataset.k] = i.value.trim()); closeModal(); ok(o); }; });
}

/* =====================================================================
   DONNÉES PROPRES À L'ÉLÈVE (config `perso`)
   ===================================================================== */
if (CFG.perso.length) {
  addTab('prep', 'perso', 'Données des élèves', '🧍', 'cibles');
  MODS.push({ tabs:{ perso:() => mxHead('perso') + `<div class="card scroll-x"><table class="tbl"><thead><tr><th>Élève</th>${CFG.perso.map(p => `<th>${esc(p.label)}${p.unit ? ` (${esc(p.unit)})` : ''}</th>`).join('')}</tr></thead><tbody>
      ${sortedStudents().map(s => `<tr><td class="nm">${nmCell(s.id)}</td>${CFG.perso.map(p => `<td><input type="number" inputmode="decimal" class="tg-in pe-in" step="${p.step}" min="${p.min}" max="${p.max}" data-sid="${s.id}" data-p="${p.id}" aria-label="${esc(p.label)} de ${esc(nameOf(s.id))}" placeholder="${p.def ?? ''}" value="${S.perso[s.id]?.[p.id] ?? ''}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>` },
    build:(p, n, list) => { p.pe = Object.fromEntries(list.filter(s => S.perso[s.id]).map(s => [s.id, S.perso[s.id]])); },
    apply:p => { S.perso = p.pe || {}; },
    demoEnd:() => S.students.forEach((s, i) => { S.perso[s.id] = Object.fromEntries(CFG.perso.map(p => { const a = p.def ?? (p.min + Math.min(p.max, p.min + 20)) / 2, v = a * (0.88 + (i * 7 % 13) / 50); return [p.id, r10(clamp(Math.round(v / p.step) * p.step, p.min, p.max), 2)]; })); }) });
  document.addEventListener('change', e => { const t = e.target; if (!t.classList || !t.classList.contains('pe-in')) return;
    const p = CFG.perso.find(x => x.id === t.dataset.p), v = parseFloat(String(t.value).replace(',', '.')), o = S.perso[t.dataset.sid] = S.perso[t.dataset.sid] || {};
    if (isFinite(v)) { o[p.id] = clamp(v, p.min, p.max); t.value = o[p.id]; } else delete o[p.id]; save(); });
}

/* =====================================================================
   GRANDE BOUCLE / PETITE BOUCLE (tous les champs)
   config `boucle:{ titre, but, fiche, champs }` + sur chaque saisie criteres : exercices:[{ n, materiel, faire, reussi, fiche } | 'id de fiche']
   case _bc = [{ f, i, ok, nb, ap }] : critère choisi, exercice réussi, nombre d'essais de l'exercice, critère gagné au retour
   ===================================================================== */
const BC = CRIT_F.length && CFG.boucle !== false && (CFG.boucle || CRIT_F.some(f => f.exercices.length)) ? { titre:'Situation de référence', but:'', fiche:'', ...(CFG.boucle || {}) } : null;
const bcRef = () => ({ ...BC, ...(S.params?.bcl?._ref || {}) });
const bcFields = () => CRIT_F.filter(f => (!BC.champs || BC.champs.includes(f.id)) && f.show && shownF(f));
/* exercice d'un critère : texte du prof, sinon celui de l'appli, sinon le conseil */
function bcEx(f, i){
  const d = f.exercices[i], fi = ficheById(typeof d === 'string' ? d : d && d.fiche), o = S.params?.bcl?.[f.id]?.[i];
  return { n:fi ? fi.titre : f.criteres[i], materiel:'', faire:(f.conseils || [])[i] || '', reussi:'', ...(d && typeof d === 'object' ? d : {}), ...(o || {}), fiche:fi ? fi.id : '' };
}
/* critères à travailler, d'après la dernière observation de la leçon */
function bcNeeds(n, sid){
  return bcFields().flatMap(f => { const v = res(n, sid)?.v?.[f.id]; if (v == null) return [];
    const last = f.per === 'try' ? [...v].reverse().find(a => Array.isArray(a) ? a.some(x => x != null) : a != null) : v;
    if (last == null) return [];
    if (Array.isArray(last)) return last.map((x, i) => x === 0 ? { f, i } : null).filter(Boolean);
    return last < 75 ? f.criteres.map((_, i) => ({ f, i })) : []; });
}
const bcSeen = (n, sid) => bcFields().some(f => { const v = res(n, sid)?.v?.[f.id]; return v != null && (!Array.isArray(v) || v.flat().some(x => x != null)); });
const bcLoops = (n, sid) => cell(n, sid, '_bc') || [];
/* où en est l'élève : g = grande boucle, p = petite boucle, r = retour en grande boucle */
const bcPhase = (n, sid) => { const l = bcLoops(n, sid).slice(-1)[0]; return !l || l.ap != null ? 'g' : l.ok == null ? 'p' : 'r'; };
const bcSVG = ph => `<svg class="bc-svg" viewBox="0 0 190 110" role="img" aria-label="${ph === 'p' ? 'Petite boucle' : 'Grande boucle'}"><g fill="none" stroke-width="${10}"><circle cx="60" cy="55" r="46" stroke="${ph === 'p' ? '#CBD5E6' : 'var(--navy)'}"/><circle cx="146" cy="55" r="30" stroke="${ph === 'p' ? 'var(--orange)' : '#CBD5E6'}"/></g>
  <text x="60" y="62" text-anchor="middle" font-size="22">🏟️</text><text x="146" y="62" text-anchor="middle" font-size="20">🎯</text></svg>`;
function bcExCard(x){
  return `<div class="bc-ex"><h4>🎯 ${esc(x.n)}</h4>${x.materiel ? `<p><b>Matériel :</b> ${esc(x.materiel)}</p>` : ''}${x.faire ? `<p><b>À faire :</b> ${esc(x.faire)}</p>` : ''}${x.reussi ? `<p><b>Réussi si :</b> ${esc(x.reussi)}</p>` : ''}${x.fiche ? `<button class="btn small keep-txt" data-action="fiches" data-id="${esc(x.fiche)}">📖 Fiche</button>` : ''}</div>`;
}
function bcCard(n, sid){
  if (!BC || !on('boucle') || !bcFields().length) return '';
  const R = bcRef(), L = bcLoops(n, sid), l = L[L.length - 1], ph = bcPhase(n, sid), need = bcNeeds(n, sid), f = l && fieldById(l.f), won = L.filter(x => x.ap === 1).length;
  let b = '';
  if (ph === 'p') b = bcExCard(bcEx(f, l.i)) + `<div class="btn-row"><button class="btn small keep-txt" data-action="bcMore">↻ Encore un essai · ${l.nb || 1}</button><button class="btn green keep-txt" data-action="bcEx" data-ok="1">✓ Réussi</button><button class="btn keep-txt" data-action="bcEx" data-ok="0">✗ Pas encore</button></div>`;
  else if (ph === 'r') b = `<h4>De retour : « ${esc(f.criteres[l.i])} » ?</h4><div class="btn-row"><button class="btn green keep-txt" data-action="bcBack" data-ok="1">✓ Gagné</button><button class="btn keep-txt" data-action="bcBack" data-ok="0">✗ À retravailler</button></div>`;
  else if (need.length) b = `<h4>Je choisis mon critère</h4><div class="bc-need">${need.map(x => `<button class="btn keep-txt" data-action="bcGo" data-f="${x.f.id}" data-i="${x.i}">✗ ${esc(x.f.criteres[x.i])} <span aria-hidden="true">➜ 🎯</span></button>`).join('')}</div>`;
  else b = `<b class="bc-st">${bcSeen(n, sid) ? '✅ Tous les critères sont réussis' : '👀 Critères à observer'}</b>`;
  return `<div class="card field-card bc-card ph-${ph}"><div class="bc-top">${bcSVG(ph)}<div><h3>${ph === 'p' ? 'Petite boucle' : 'Grande boucle'}${ph === 'p' ? '' : ` · ${esc(R.titre)}`}</h3>${ph === 'p' ? `<p>${esc(f.criteres[l.i])}</p>` : R.but ? `<p>${esc(R.but)}</p>` : ''}
    ${L.length ? `<div class="btn-row"><span class="pill">🔁 ${L.length}</span>${won ? `<span class="pill strong">🏅 ${won}</span>` : ''}</div>` : ''}${ph !== 'p' && R.fiche && ficheById(R.fiche) ? `<button class="btn small keep-txt" data-action="fiches" data-id="${esc(R.fiche)}">📖 Fiche</button>` : ''}</div></div>${b}</div>`;
}
const bcUpd = fn => { setCell(curLesson(), UI.sid, '_bc', a => { a = [...(a || [])]; fn(a); return a; }); rerender(); };
/* tableau du prof : groupes de besoin, puis chaque élève */
function profBoucles(){
  const n = curLesson(), st = present(null), G = bcFields().flatMap(f => f.criteres.map((c, i) => ({ f, i, c, L:st.filter(s => bcNeeds(n, s.id).some(x => x.f === f && x.i === i)) }))).filter(g => g.L.length).sort((a, b) => b.L.length - a.L.length);
  const ici = st.filter(s => bcSeen(n, s.id) || bcLoops(n, s.id).length);
  return mxHead('boucles', `<b>Leçon ${n}</b>`) + `<div class="mx-duo">${G.map(g => `<div class="card"><h3>🎯 ${esc(bcEx(g.f, g.i).n)}</h3><p class="muted">✗ ${esc(g.c)}</p><div class="mx-tags">${g.L.map(s => tagC('b', esc(nameOf(s.id)))).join('')}</div><b>👥 ${g.L.length}</b></div>`).join('') || '<div class="card center"><b>👀 —</b></div>'}</div>`
    + mxTable(['Élève', 'En ce moment', 'Boucles', 'Critères gagnés'], ici.map(s => { const L = bcLoops(n, s.id), l = L[L.length - 1], ph = bcPhase(n, s.id), f = l && fieldById(l.f);
      return [nmCell(s.id), ph === 'p' && f ? tagC('o', '🎯 ' + esc(bcEx(f, l.i).n)) : tagC('b', '🏟️ Grande boucle'), L.length || '–', L.filter(x => x.ap === 1).map(x => tagC('v', esc(fieldById(x.f)?.criteres[x.i] || ''))).join(' ') || '–']; }));
}
function profExos(){
  const R = bcRef(), mod = !!S.params?.bcl;
  return mxHead('boucles') + `<div class="card strong"><div class="btn-row spread"><h3 style="margin:0">🏟️ ${esc(R.titre)}</h3>${icoBtn('✎', 'Modifier la situation de référence', 'data-action="bcRef"')}</div>${R.but ? `<p>${esc(R.but)}</p>` : ''}</div>`
    + bcFields().map(f => `<div class="card"><h3>👀 ${esc(f.label)}</h3>${f.criteres.map((c, i) => { const x = bcEx(f, i); return `<div class="form-row"><span>✗ ${esc(c)}<br><b>🎯 ${esc(x.n)}</b>${x.faire ? `<br><small class="muted">${esc(x.faire)}</small>` : ''}</span>${icoBtn('✎', 'Modifier l\'exercice', `data-action="bcEdit" data-f="${f.id}" data-i="${i}"`)}</div>`; }).join('')}</div>`).join('')
    + (mod ? `<div class="btn-row">${icoBtn('↺', 'Textes d\'origine', 'data-action="bcReset"')}</div>` : '');
}
if (BC) {
  addTab('bilans', 'boucles', 'Grande et petite boucle', '🔁', 'bilanL'); addTab('prep', 'exos', 'Exercices des boucles', '🔁', 'piliers');
  Object.assign(ACT, {
    bcGo: d => bcUpd(a => a.push({ f:d.f, i:+d.i, ok:null, nb:1, ap:null })),
    bcMore: () => bcUpd(a => { a[a.length - 1] = { ...a[a.length - 1], nb:(a[a.length - 1].nb || 1) + 1 }; }),
    bcEx: d => bcUpd(a => { a[a.length - 1] = { ...a[a.length - 1], ok:+d.ok }; }),
    bcBack: d => { const n = curLesson(), l = bcLoops(n, UI.sid).slice(-1)[0], f = fieldById(l.f), v = rawVal(n, UI.sid, f);
      if (f.per === 'lesson' && Array.isArray(v)) setVal(n, UI.sid, f, null, f.criteres.map((_, i) => i === l.i ? +d.ok : v[i] ?? null));   // par essai : l'essai suivant porte la nouvelle observation
      bcUpd(a => { a[a.length - 1] = { ...a[a.length - 1], ap:+d.ok }; }); if (+d.ok) toast('🏅'); },
    bcRef: async () => { const R = bcRef(), o = await formBox('🏟️ Situation de référence', [['titre', 'Nom', R.titre], ['but', 'But', R.but, 1]]); if (!o) return; setParam('bcl', { ...(S.params.bcl || {}), _ref:{ titre:o.titre || BC.titre, but:o.but } }); rerender(); },
    bcEdit: async d => { const f = fieldById(d.f), x = bcEx(f, +d.i), o = await formBox('🎯 ' + esc(f.criteres[d.i]), [['n', 'Nom de l\'exercice', x.n], ['materiel', 'Matériel', x.materiel], ['faire', 'À faire', x.faire, 1], ['reussi', 'Réussi si', x.reussi, 1]]); if (!o) return;
      const b = { ...(S.params.bcl || {}) }; b[d.f] = { ...(b[d.f] || {}), [d.i]:{ ...o, n:o.n || x.n } }; setParam('bcl', b); rerender(); },
    bcReset: async () => { if (await confirmBox('Textes d\'origine ?', 'Tes exercices modifiés seront effacés.', 'Remettre', true)) { delete S.params.bcl; save(); rerender(); } } });
  MODS.push({ entryEnd:bcCard, tabs:{ boucles:profBoucles, exos:profExos }, hide:[['boucle', '🔁 Grande et petite boucle']],
    demo:(v, s, l, i) => { const f = bcFields()[0], a = v[f.id], x = Array.isArray(a) && (f.per === 'try' ? a[a.length - 1] : a), k = Array.isArray(x) ? x.indexOf(0) : -1; if (k >= 0) v._bc = [{ f:f.id, i:k, ok:1, nb:1 + i % 4, ap:i % 3 ? 1 : 0 }]; },
    demoEnd:() => { const n = curLesson(); S.students.forEach((s, i) => { if (SEANCE || i % 3 === 2) return; const v = {}; bcFields().forEach(f => { const a = f.criteres.map((_, j) => (i + j) % 3 ? 1 : 0); v[f.id] = f.per === 'try' ? [a] : a; }); S.results[n] = S.results[n] || {}; S.results[n][s.id] = { v, ts:now(), d:'demo' };
      const q = bcNeeds(n, s.id)[0]; if (q && i % 2) v._bc = [{ f:q.f.id, i:q.i, ok:null, nb:1, ap:null }]; }); },
    sheet:() => { const R = [['Élève', 'Leçon', 'Critère', 'Exercice', 'Essais de l\'exercice', 'Exercice réussi', 'Critère gagné']]; lessonsUpTo(S.settings.nbLessons).forEach(n => sortedStudents().forEach(s => bcLoops(n, s.id).forEach(l => { const f = fieldById(l.f); if (f) R.push([nameOf(s.id), n, f.criteres[l.i], bcEx(f, l.i).n, l.nb || 1, l.ok == null ? '' : l.ok ? 'oui' : 'non', l.ap == null ? '' : l.ap ? 'oui' : 'non']); }))); return [['Boucles', R]]; } });
}

/* =====================================================================
   CA2 · VOIES ET PARCOURS VALIDÉS (config `catalogue:{ titre, un, items:[{ id, n, d, niv }], niveaux:[…], points:[…] }`)
   case _ct_<id> = 1 essayé · 2 validé ; ce qui est validé le reste
   ===================================================================== */
const CAT = CFG.catalogue && CFG.catalogue.on !== false ? { titre:'Voies', un:'Voie', items:[], niveaux:['Facile', 'Moyen', 'Difficile'], points:[10, 20, 40], ...CFG.catalogue } : null;
const NIVC = ['#1E8E3E', '#1E5FD8', '#D0161B', '#1A1A1A'];
const catItems = () => (S.params?.cat || CAT.items).map((x, i) => ({ id:x.id || 'v' + (i + 1), n:x.n, d:x.d || '', niv:clamp(+x.niv || 1, 1, CAT.niveaux.length) }));
const catPrev = (sid, id, n = curLesson()) => Math.max(S.ct?.[sid]?.[id] || 0, ...lessonsUpTo(n - 1).map(l => cell(l, sid, '_ct_' + id) || 0));
const catSt = (sid, id, n = curLesson()) => Math.max(catPrev(sid, id, n), cell(n, sid, '_ct_' + id) || 0);
const catPts = sid => catItems().reduce((t, x) => t + (catSt(sid, x.id) === 2 ? CAT.points[x.niv - 1] || 0 : 0), 0);
const CT_ST = ['○', '↻ Essayé', '✓ Validé'];
const catBtn = (x, st, action, on_) => `<button class="mx-it e${st} ${on_ ? 'sel' : ''}" data-action="${action}" data-id="${esc(x.id)}"><b>${esc(x.n)}</b><small>${esc(x.d)}</small><b class="s">${CT_ST[st]}</b></button>`;
function catCard(n, sid){
  if (!CAT || !on('catalogue')) return '';
  const I = catItems();
  return `<div class="card field-card"><div class="fc-head"><h3>🗂️ ${esc(CAT.titre)}</h3><div class="fc-info"><span class="pill strong">✓ ${I.filter(x => catSt(sid, x.id) === 2).length} / ${I.length}</span><span class="pill">${catPts(sid)} points</span></div></div>
    ${CAT.niveaux.map((nv, k) => { const L = I.filter(x => x.niv === k + 1); return L.length ? `<div class="mx-nv"><b><span class="dot" style="background:${NIVC[k]}"></span>${esc(nv)} · ${CAT.points[k] || 0} points</b><div class="mx-mur">${L.map(x => catBtn(x, catSt(sid, x.id), 'ctTap', SEC && MX.fv && MX.fv.sid === sid && MX.fv.v === x.id)).join('')}</div></div>` : ''; }).join('')}</div>`;
}
function profCat(){
  const I = catItems(), st = sortedStudents();
  return mxHead('catalogue') + mxTable(['Élève', ...I.map(x => `<span title="${esc(x.d)}"><span class="dot" style="background:${NIVC[x.niv - 1]}"></span>${esc(x.n)}</span>`), 'Points'], [...st.map(s => [nmCell(s.id), ...I.map(x => ['·', tagC('o', '↻'), tagC('v', '✓')][catSt(s.id, x.id)]), `<b>${catPts(s.id)}</b>`]),
    ...(st.length ? [['<b>✓</b>', ...I.map(x => `<b>${st.filter(s => catSt(s.id, x.id) === 2).length}/${st.length}</b>`), '']] : [])]);
}
function profCatSet(){
  return mxHead('catalogue') + `<div class="card">${catItems().map((x, i) => `<div class="form-row"><span><b>${esc(x.n)}</b> ${esc(x.d)}</span><span class="btn-row"><button class="chip" data-action="ctNiv" data-i="${i}" style="border-color:${NIVC[x.niv - 1]}" aria-label="Difficulté de ${esc(x.n)} : ${esc(CAT.niveaux[x.niv - 1])}"><span class="dot" style="background:${NIVC[x.niv - 1]}"></span>${esc(CAT.niveaux[x.niv - 1])}</button>${icoBtn('✎', 'Modifier', `data-action="ctEdit" data-i="${i}"`)}${icoBtn('🗑', 'Retirer', `data-action="ctDel" data-i="${i}"`)}</span></div>`).join('')}</div>
    <div class="btn-row"><button class="btn primary keep-txt" data-action="ctAdd">＋ ${esc(CAT.un)}</button></div>`;
}
const catSave = fn => { const L = catItems(); fn(L); setParam('cat', L); rerender(); };
if (CAT) {
  addTab('bilans', 'catalogue', CAT.titre, '🗂️', 'bilanL'); addTab('prep', 'catset', CAT.titre, '🗂️', 'cibles');
  Object.assign(ACT, {
    ctTap: d => { const n = curLesson(), sid = UI.sid; if (SEC && on('securite') && !profOpen()) { fvState(sid).v = d.id; return rerender(); }
      if (catPrev(sid, d.id) === 2) return toast('✓ Déjà validé'); setCell(n, sid, '_ct_' + d.id, v => ((v || 0) + 1) % 3); rerender(); },
    ctNiv: d => catSave(L => { L[d.i].niv = L[d.i].niv % CAT.niveaux.length + 1; }),
    ctDel: async d => { if (await confirmBox('Retirer ' + esc(catItems()[d.i].n) + ' ?', 'Elle disparaît de la liste.', 'Retirer', true)) catSave(L => L.splice(d.i, 1)); },
    ctEdit: async d => { const x = catItems()[d.i], o = await formBox('✎ ' + esc(CAT.un), [['n', 'Nom', x.n], ['d', 'Cotation ou détail', x.d]]); if (o && o.n) catSave(L => Object.assign(L[d.i], o)); },
    ctAdd: async () => { const o = await formBox('＋ ' + esc(CAT.un), [['n', 'Nom', ''], ['d', 'Cotation ou détail', '']]); if (o && o.n) catSave(L => L.push({ id:'v' + rnd(4), n:o.n, d:o.d, niv:1 })); } });
  MODS.push({ entry:(n, sid) => fvCard(n, sid) + catCard(n, sid), tabs:{ catalogue:profCat, catset:profCatSet }, hide:[['catalogue', '🗂️ ' + CAT.titre]],
    build:(p, n, list) => { const o = {}; list.forEach(s => { const x = {}; catItems().forEach(i => { const v = catPrev(s.id, i.id, n); if (v) x[i.id] = v; }); if (Object.keys(x).length) o[s.id] = x; }); p.ct = o; },
    apply:p => { S.ct = p.ct || {}; },
    demo:(v, s, l, i) => catItems().forEach((x, k) => { if (k < l + i % 4 && k >= l - 1) v['_ct_' + x.id] = (i + k) % 4 ? 2 : 1; }),
    sheet:() => [[CAT.titre, [['Élève', ...catItems().map(x => `${x.n} ${x.d}`.trim()), 'Points'], ...sortedStudents().map(s => [nameOf(s.id), ...catItems().map(x => ['', 'essayé', 'validé'][catSt(s.id, x.id)]), catPts(s.id)])]]] });
}

/* =====================================================================
   CA2 · FEU VERT SÉCURITÉ (config `securite:{ titre, checks:[…], assureur:'Assureur', code:false }`)
   case _fv = [{ a, v, r:'v'|'o'|'d', h }] : assureur, voie, validé / essayé / défaut, heure
   ===================================================================== */
const SEC = CFG.securite && CFG.securite.on !== false ? { titre:'Feu vert', assureur:'Assureur', code:false, checks:['Nœud de huit bien fait et serré', 'Baudrier fermé et ajusté', 'Mousqueton de l\'assureur verrouillé', 'Corde bien placée dans l\'appareil'], ...CFG.securite } : null;
const FV_R = { v:['v', '✓ Validé'], o:['o', '↻ Essayé'], d:['r', '⚠️ Défaut de sécurité'] };
function fvState(sid){ if (!MX.fv || MX.fv.sid !== sid) MX.fv = { sid, a:null, v:null, ck:SEC.checks.map(() => false), go:false }; return MX.fv; }
function fvCard(n, sid){
  if (!SEC || !on('securite')) return '';
  const F = fvState(sid), I = CAT ? catItems().find(x => x.id === F.v) : null, left = F.ck.filter(x => !x).length, miss = (F.a ? 0 : 1) + (CAT && on('catalogue') && !I ? 1 : 0), ok = !left && !miss;
  if (F.go) return `<div class="card field-card"><div class="fv go">🧗 ${esc(nameOf(sid))}${I ? ' · ' + esc(I.n) : ''}</div><p class="center"><b>${esc(SEC.assureur)} : ${esc(nameOf(F.a))}</b></p><div class="btn-row center-row"><button class="btn green big keep-txt" data-action="fvEnd" data-r="v">✓ Validé</button><button class="btn big keep-txt" data-action="fvEnd" data-r="o">↻ Essayé</button><button class="btn red big keep-txt" data-action="fvEnd" data-r="d">⚠️ Défaut</button></div></div>`;
  return `<div class="card field-card"><h3>🚦 ${esc(SEC.titre)}${I ? ' · ' + esc(I.n) : ''}</h3><div class="fv ${ok ? 'go' : ''}">${ok ? '🟢 Prêts : montrez au prof' : `🔴 Stop · encore ${left + miss}`}</div>
    <h4>${esc(SEC.assureur)}</h4>${mxPick('fvA', F.a, present(nbGroups() > 1 ? student(sid)?.grp || 0 : null).filter(s => s.id !== sid))}
    ${CAT && on('catalogue') && !I ? `<p><b>🗂️ ${esc(CAT.un)} ?</b></p>` : ''}
    <div class="fv-l">${SEC.checks.map((c, i) => `<button class="mx-ck" data-action="fvCk" data-i="${i}" aria-pressed="${F.ck[i]}"><i>${F.ck[i] ? '✓' : ''}</i>${esc(c)}</button>`).join('')}</div>
    <button class="btn primary big keep-txt" data-action="fvGo" ${ok ? '' : 'disabled'}>🧑‍🏫 Contrôlé par le prof</button></div>`;
}
const fvAll = () => lessonsUpTo(S.settings.nbLessons).flatMap(n => S.students.flatMap(s => (cell(n, s.id, '_fv') || []).map(x => ({ ...x, n, sid:s.id })))).sort((a, b) => b.h - a.h);
const itemName = id => { const x = CAT && catItems().find(i => i.id === id); return x ? x.n : id || '–'; };
function profSec(){
  const J = fvAll(), D = {}; J.filter(j => j.r === 'd').forEach(j => D[j.a] = (D[j.a] || 0) + 1);
  return mxHead('securite', `<b>${J.length} passage(s)</b>${Object.keys(D).length ? tagC('r', '⚠️ ' + J.filter(j => j.r === 'd').length) : ''}`)
    + (Object.keys(D).length ? `<div class="card"><h3>⚠️ ${esc(SEC.assureur)} : à revoir</h3><div class="mx-tags">${Object.entries(D).map(([id, k]) => tagC('r', `${esc(nameOf(id))} · ${k}`)).join('')}</div></div>` : '')
    + mxTable(['Élève', ...(SEANCE ? [] : ['Leçon']), ...(CAT ? [esc(CAT.un)] : []), esc(SEC.assureur), 'Résultat'], J.map(j => [nmCell(j.sid), ...(SEANCE ? [] : [j.n]), ...(CAT ? [esc(itemName(j.v))] : []), esc(nameOf(j.a)), tagC(...FV_R[j.r] || ['n', '–'])]));
}
if (SEC) {
  addTab('bilans', 'securite', 'Journal de sécurité', '🚦', CAT ? 'catalogue' : 'bilanL');
  Object.assign(ACT, {
    fvA: d => { const F = fvState(UI.sid); F.a = d.sid; F.ck = SEC.checks.map(() => false); rerender(); },
    fvCk: d => { const F = fvState(UI.sid); F.ck[d.i] = !F.ck[d.i]; rerender(); },
    fvGo: () => { const go_ = () => { fvState(UI.sid).go = true; rerender(); }; SEC.code && !profOpen() ? pinPad(go_) : go_(); },
    fvEnd: d => { const n = curLesson(), sid = UI.sid, F = fvState(sid); setCell(n, sid, '_fv', a => [...(a || []), { a:F.a, v:F.v, r:d.r, h:now() }]);
      if (F.v && d.r !== 'd') setCell(n, sid, '_ct_' + F.v, v => Math.max(v || 0, d.r === 'v' ? 2 : 1)); MX.fv = null; toast('✓'); rerender(); } });
  MODS.push({ entry:CAT ? null : fvCard, tabs:{ securite:profSec }, hide:[['securite', '🚦 Feu vert sécurité']],
    demo:(v, s, l, i) => { const m = S.students.filter(x => x.grp === s.grp && x.id !== s.id)[i % 4]; if (m) v._fv = [{ a:m.id, v:CAT ? catItems()[(l + i) % catItems().length]?.id : null, r:i % 7 === 3 ? 'd' : i % 3 ? 'v' : 'o', h:now() - 6e5 * (i + 1) }]; },
    sheet:() => [['Sécurité', [['Élève', 'Leçon', CAT ? CAT.un : '', SEC.assureur, 'Résultat'], ...fvAll().map(j => [nameOf(j.sid), j.n, itemName(j.v), nameOf(j.a), (FV_R[j.r] || ['', ''])[1].replace(/^\S+ /, '')])]]] });
}

/* =====================================================================
   CA2 · TABLEAU DES SORTIES (outil `sorties:{ on, el, circuits:[…], duree:15 }` ; sans circuits : ceux du catalogue)
   case _so = [{ c, d, r, w }] : circuit, départ et retour (secondes), camarades partis ensemble
   ===================================================================== */
const SO = { mode:'go', sel:[], sig:'' };
const secs = () => Math.floor(now() / 1000);
const soCirc = () => { const c = TCFG('sorties').circuits; return c && c.length ? c.map(x => typeof x === 'string' ? { id:x, n:x } : { id:x.id || x.n, n:x.n }) : CAT ? catItems() : ['A', 'B', 'C', 'D'].map(x => ({ id:x, n:'Circuit ' + x })); };
const soCn = id => (soCirc().find(x => x.id === id) || { n:id }).n;
const soP = () => ({ p:+TCFG('sorties').duree || 15, f:'', ...(S.params?.so || {}) });
const soOf = (sid, n = curLesson()) => cell(n, sid, '_so') || [];
const soOut = sid => { const l = soOf(sid).slice(-1)[0]; return l && !l.r ? l : null; };
const soLate = l => { const m = (secs() - l.d) / 60, p = soP().p; return m >= p ? 'r' : m >= p * .8 ? 'o' : 'v'; };
/* secondes avant la fermeture des départs (null : pas d'heure de fin) */
function soLeft(){ const f = soP().f; if (!/^\d\d:\d\d$/.test(f)) return null; const d = new Date(); d.setHours(+f.slice(0, 2), +f.slice(3), 0, 0); return Math.floor(d / 1000) - soP().p * 60 - secs(); }
const soClosed = () => { const l = soLeft(); return l != null && l < 0; };
/* équipes dehors : même départ, même circuit */
function soTeams(){ const T = {}; present(null).forEach(s => { const l = soOut(s.id); if (l) (T[l.c + '|' + l.d] = T[l.c + '|' + l.d] || { l, ids:[] }).ids.push(s.id); }); return Object.values(T).sort((a, b) => a.l.d - b.l.d); }
const soSig = () => soTeams().map(t => soLate(t.l)).join() + soClosed();
function sortiesView(){
  const T = soTeams(), base = present(null).filter(s => !soOut(s.id)), out = T.reduce((k, t) => k + t.ids.length, 0), late = T.filter(t => soLate(t.l) === 'r').reduce((k, t) => k + t.ids.length, 0), P = soP(), closed = soClosed(); SO.sig = soSig();
  SO.sel = SO.sel.filter(id => base.some(s => s.id === id));
  const row = t => `<div class="so-r ${soLate(t.l)}"><b>${t.ids.map(id => esc(nameOf(id))).join(', ')}</b><span class="so-t" data-so="${t.l.d}">${mmss(secs() - t.l.d)}</span><button class="btn small keep-txt" data-action="soBack" data-ids="${t.ids.join(' ')}">🏁 Retour</button></div>`;
  let h = mxHead('sorties', `<span class="pill strong">🧭 ${out} dehors</span><span class="pill">🏠 ${base.length}</span>${late ? tagC('r', `⏰ ${late} en retard`) : ''}`)
    + mxChips([['go', '🚀 Départ'], ['ou', '🗺️ Qui est où'], ['rec', '📋 Récapitulatif']], 'soMode', SO.mode);
  if (SO.mode === 'go') h += (closed ? '<div class="fv">⛔ Départs fermés</div>' : '') + `<div class="card"><h3>Qui part ?</h3>${mxPick('soSel', SO.sel, base) || ''}${base.length ? '' : '<b>🏠 0</b>'}</div>
      <div class="card"><h3>Sur quel circuit ?</h3><div class="mx-mur">${soCirc().map(c => `<button class="mx-it so-c" data-action="soGo" data-c="${esc(c.id)}" ${SO.sel.length && !closed ? '' : 'disabled'}><b>${esc(c.n)}</b><small>${esc(c.d || '')}</small><b class="s">🧭 ${T.filter(t => t.l.c === c.id).reduce((k, t) => k + t.ids.length, 0)}</b></button>`).join('')}</div></div>`;
  else if (SO.mode === 'ou') h += `<div class="mx-duo">${soCirc().map(c => ({ c, L:T.filter(t => t.l.c === c.id) })).filter(x => x.L.length).map(x => `<div class="card"><h3>${esc(x.c.n)} · 👥 ${x.L.reduce((k, t) => k + t.ids.length, 0)}</h3>${x.L.map(row).join('')}</div>`).join('')}
      <div class="card"><h3>🏠 Au départ · 👥 ${base.length}</h3><div class="mx-tags">${base.map(s => tagC('n', esc(nameOf(s.id)))).join('')}</div></div></div>`;
  else h += mxTable(['Élève', 'En ce moment', 'Sorties', ...soCirc().map(c => esc(c.n)), 'Temps total'], present(null).map(s => { const L = soOf(s.id), o = soOut(s.id), done = L.filter(l => l.r);
      return [nmCell(s.id), o ? tagC(soLate(o), `🧭 ${esc(soCn(o.c))}`) : '🏠', `<b>${L.length}</b>`, ...soCirc().map(c => { const k = done.filter(l => l.c === c.id); return k.length ? `${k.length > 1 ? k.length + ' × ' : ''}${mmss(Math.min(...k.map(l => l.r - l.d)))}` : '·'; }), done.length ? mmss(done.reduce((t, l) => t + l.r - l.d, 0)) : '–']; }));
  if (profOpen()) h += `<div class="card"><div class="form-row"><span>Temps prévu</span>${mxStep('soPrev', 'p', P.p + ' min', 'Temps prévu')}</div><div class="form-row"><span>Tout le monde rentré à</span><span class="btn-row"><input type="time" id="so-fin" class="big-input" style="width:auto" aria-label="Heure de fin" value="${esc(P.f)}">${P.f ? icoBtn('✕', 'Sans heure de fin', 'data-action="soNoEnd"') : ''}</span></div></div>`;
  return h;
}
function sortiesTick(){ if (now() - (SO.at || 0) < 500) return; SO.at = now(); const s = soSig();
  if (s !== SO.sig && document.activeElement?.id !== 'so-fin') { if (s.split('r').length > SO.sig.split('r').length) beepShort(); return rerender(); }
  $$('[data-so]').forEach(e => { e.textContent = mmss(secs() - +e.dataset.so); }); }
if (TOOLS_ON.sorties) {
  TOOL_DEFS.sorties = { n:'Tableau des sorties', ico:'🧭', view:sortiesView, tick:sortiesTick, bind:() => { const f = $('#so-fin'); if (f) f.onchange = () => { setParam('so', { ...soP(), f:f.value }); rerender(); }; } };
  const back = (ids, ok) => { const r = secs(); ids.forEach(id => { const l = soOut(id); if (!l) return; setCell(curLesson(), id, '_so', a => a.map((x, i) => i === a.length - 1 ? { ...x, r } : x)); if (ok != null && CAT && catItems().some(x => x.id === l.c)) setCell(curLesson(), id, '_ct_' + l.c, v => Math.max(v || 0, ok ? 2 : 1)); }); rerender(); toast('🏁 ' + ids.map(nameOf).join(', ')); };
  Object.assign(ACT, {
    soMode: d => { SO.mode = d.v; rerender(); },
    soSel: d => { const i = SO.sel.indexOf(d.sid); if (i < 0) SO.sel.push(d.sid); else SO.sel.splice(i, 1); rerender(); },
    soGo: d => { if (soClosed()) return rerender(); const t = secs(), ids = [...SO.sel]; ids.forEach(id => setCell(curLesson(), id, '_so', a => [...(a || []), { c:d.c, d:t, r:0, w:ids.filter(x => x !== id) }])); SO.sel = []; rerender(); toast(`🧭 ${soCn(d.c)} : ${ids.map(nameOf).join(', ')}`); },
    soBack: async d => { const ids = d.ids.split(' '), l = soOut(ids[0]); if (!l) return rerender();
      if (CAT && on('catalogue') && catItems().some(x => x.id === l.c)) { const v = await choiceBox('🏁 ' + esc(soCn(l.c)), esc(ids.map(nameOf).join(', ')), [{ label:'✓ Validé', value:1, cls:'green keep-txt' }, { label:'↻ Essayé', value:0, cls:'keep-txt' }]); if (v == null) return; return back(ids, v); }
      back(ids, null); },
    soPrev: d => { const P = soP(); setParam('so', { ...P, p:clamp(P.p + 5 * +d.d, 5, 120) }); rerender(); },
    soNoEnd: () => { setParam('so', { ...soP(), f:'' }); rerender(); } });
  MODS.push({ demoEnd:() => { const n = curLesson(), C = soCirc(), t = secs(); S.students.forEach((s, i) => { const k = Math.floor(i / 2), w = S.students.filter((x, j) => Math.floor(j / 2) === k && x.id !== s.id).map(x => x.id), r = (S.results[n] = S.results[n] || {})[s.id] = S.results[n][s.id] || { v:{}, ts:now(), d:'demo' };
      r.v._so = [{ c:C[k % C.length].id, d:t - 2400, r:t - 1500 + k * 40, w }]; if (k < 6) r.v._so.push({ c:C[(k + 1) % C.length].id, d:t - [1080, 780, 540, 420, 200, 60][k], r:0, w }); }); },
    sheet:() => [['Sorties', [['Élève', 'Leçon', 'Circuit', 'Départ', 'Retour', 'Durée (min)'], ...lessonsUpTo(S.settings.nbLessons).flatMap(n => sortedStudents().flatMap(s => soOf(s.id, n).map(l => { const h = x => x ? new Date(x * 1000).toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' }) : ''; return [nameOf(s.id), n, soCn(l.c), h(l.d), h(l.r), l.r ? r10((l.r - l.d) / 60, 1) : '']; })))]]] });
}

/* =====================================================================
   CA1 · ALLURE AUX PLOTS (outil `allure:{ on, el, distance:400, plots:50, pct:[70,75,80,85,90], vma:'vma', field }`)
   case _al = [{ p, v, d, q, e }] : % de VMA, VMA, distance, écart entre plots, avance (−) ou retard (+) en dixièmes de seconde
   ===================================================================== */
const AL = { sid:null, pct:null, run:false, t0:0, t:[], end:null };
const alP = () => ({ d:+TCFG('allure').distance || 400, q:+TCFG('allure').plots || 50, ...(S.params?.al || {}) });
const alV = sid => persoVal(TCFG('allure').vma || 'vma', sid);
const alNb = () => Math.max(1, Math.round(alP().d / alP().q));
const alStep = () => alP().q / (alV(AL.sid) * AL.pct / 100 / 3.6);
const alNow = () => (performance.now() - AL.t0) / 1000;
const alEc = () => AL.t.map((t, i) => t - (i + 1) * alStep());
const alSt = e => Math.abs(e) <= 1 ? ['v', '🎯 Dans l\'allure'] : e > 0 ? ['o', '🐢 En retard'] : ['b', '🐇 En avance'];
const alMean = E => avg(E.map(Math.abs));
const alBars = (E, nb, q) => `<div class="al-b">${Array.from({ length:nb }, (_, i) => { const e = E[i], h = e == null ? 0 : clamp(Math.abs(e) * 11, 4, 44); return `<div>${e == null ? '' : `<i style="${e < 0 ? 'bottom:58%' : 'top:42%'};height:${h}px;background:${Math.abs(e) <= 1 ? '#1E8E3E' : e > 0 ? '#C25A00' : 'var(--navy)'}"></i>`}<span>${(i + 1) * q}</span></div>`; }).join('')}</div>`;
const alLast = sid => { for (let n = curLesson(); n >= 1; n--) { const a = cell(n, sid, '_al'); if (a && a.length) return { ...a[a.length - 1], n }; } return null; };
function allureView(){
  const L = present(isProf() ? null : ROOT.grp ?? null), P = alP(), PC = TCFG('allure').pct || [70, 75, 80, 85, 90]; AL.pct = AL.pct || PC[Math.floor(PC.length / 2)];
  if (!L.some(s => s.id === AL.sid)) AL.sid = L[0]?.id || null; if (!AL.sid) return '<div class="card center">👥 0</div>';
  const v = alV(AL.sid), E = v ? alEc() : [], nb = alNb(), fin = E.length >= nb, d = E[E.length - 1], idle = !AL.run && !E.length, last = alLast(AL.sid);
  if (!v) return mxHead('allure') + mxPick('alSid', AL.sid, L) + '<div class="card center"><b>🧍 VMA ?</b></div>';
  const [c, t] = d == null ? ['n', `${fmtN(v * AL.pct / 100)} km/h · ${fmtN(alStep())} s par plot`] : alSt(d);
  return mxHead('allure', `<span class="pill strong">🏃 ${esc(nameOf(AL.sid))}</span><span class="pill">VMA ${fmtN(v)}</span><span class="pill">${P.d} m</span>`) + (idle ? mxPick('alSid', AL.sid, L) + mxChips(PC.map(p => [String(p), p + ' %']), 'alPct', String(AL.pct)) : '')
    + `<div class="mx-verdict ${c}">${t}${d == null ? '' : ` (${sgn(d)} s)`}</div><div class="card center"><div class="big-time" id="al-t">${mmss(AL.run ? alNow() : AL.end || 0)}</div>
      ${fin ? `<p><b>Écart moyen : ${fmtN(alMean(E))} s</b></p><div class="btn-row center-row"><button class="btn primary big keep-txt" data-action="alSave">💾 Dans la fiche</button><button class="btn big" data-action="alReset" aria-label="Recommencer">↺</button></div>`
        : AL.run ? `<button class="btn green al-go keep-txt" data-action="alPlot">📍 Plot ${E.length + 1} / ${nb}</button><div class="btn-row center-row"><button class="btn" data-action="alUndo" ${E.length ? '' : 'disabled'} aria-label="Enlever le dernier plot">↩</button><button class="btn" data-action="alReset" aria-label="Annuler la course">↺</button></div>`
        : '<button class="btn green al-go keep-txt" data-action="alStart">▶ Départ</button>'}</div>
    ${E.length ? `<div class="card">${alBars(E, nb, P.q)}</div>` : last ? `<div class="card"><h3>${SEANCE ? '' : `Leçon ${last.n} · `}${last.p} % · écart moyen ${fmtN(alMean(last.e) / 10)} s</h3>${alBars(last.e.map(x => x / 10), last.e.length, last.q)}</div>` : ''}
    ${profOpen() && idle ? `<div class="card"><div class="form-row"><span>Distance</span>${mxStep('alSet', 'd', P.d + ' m', 'Distance')}</div><div class="form-row"><span>Un plot tous les</span>${mxStep('alSet', 'q', P.q + ' m', 'Écart entre les plots')}</div></div>` : ''}`;
}
function alBilan(E){ const e = E.map(x => x / 10), m = Math.max(...e.map(Math.abs)), a = e[0], z = e[e.length - 1]; return m <= 1.5 ? tagC('v', '🎯 Régulier') : Math.min(...e) < -1 && z > 1 ? tagC('r', 'Parti trop vite') : z > 1 ? tagC('o', 'Allure trop haute') : z < -1 ? tagC('b', 'Peut viser plus haut') : tagC('n', 'Irrégulier'); }
function profAllure(){
  return mxHead('allure') + mxTable(['Élève', 'VMA', 'Leçon', 'Allure', 'Écart moyen', 'À l\'arrivée', 'Bilan'], sortedStudents().map(s => { const l = alLast(s.id); return l ? [nmCell(s.id), fmtN(l.v), l.n, `${l.p} % · ${fmtN(l.v * l.p / 100)} km/h`, fmtN(alMean(l.e) / 10) + ' s', sgn(l.e[l.e.length - 1] / 10) + ' s', alBilan(l.e)] : [nmCell(s.id), fmtN(alV(s.id)), '–', '–', '–', '–', '–']; }));
}
/* prochain essai libre d'une saisie, sinon le dernier */
const nextTry = (n, sid, f) => { if (f.per !== 'try') return null; const k = lessonsUpTo(tries(n)).map(x => x - 1).find(j => rawVal(n, sid, f, j) == null); return k == null ? tries(n) - 1 : k; };
if (TOOLS_ON.allure) {
  TOOL_DEFS.allure = { n:'Allure aux plots', ico:'📍', view:allureView, tick:() => { if (AL.run) setTxt('al-t', mmss(Math.floor(alNow()))); } };
  addTab('bilans', 'allure', 'Allures', '📍', 'bilanL');
  const reset = () => { Object.assign(AL, { run:false, t:[], end:null }); keepAwake(false); };
  Object.assign(ACT, {
    alSid: d => { AL.sid = d.sid; reset(); rerender(); }, alPct: d => { AL.pct = +d.v; rerender(); }, alReset: () => { reset(); rerender(); },
    alStart: () => { AL.t = []; AL.end = null; AL.t0 = performance.now(); AL.run = true; beepGo(); keepAwake(true); rerender(); },
    alPlot: () => { const t = alNow(); if (!AL.run || t - (AL.t[AL.t.length - 1] || 0) < 1) return; AL.t.push(t); if (AL.t.length >= alNb()) { AL.run = false; AL.end = t; keepAwake(false); beepEnd(); } rerender(); },
    alUndo: () => { AL.t.pop(); rerender(); },
    alSave: () => { const n = curLesson(), P = alP(), f = fieldById(TCFG('allure').field); setCell(n, AL.sid, '_al', a => [...(a || []), { p:AL.pct, v:alV(AL.sid), d:P.d, q:P.q, e:alEc().map(x => Math.round(x * 10)) }]);
      if (f) setVal(n, AL.sid, f, nextTry(n, AL.sid, f), r10(AL.end, 2)); toast('✓ ' + nameOf(AL.sid)); reset(); rerender(); },
    alSet: d => { const P = alP(); if (d.k === 'd') P.d = clamp(P.d + 100 * +d.d, 100, 5000); else P.q = clamp(P.q + (P.q + (+d.d > 0 ? 0 : -1) >= 50 ? 50 : 25) * +d.d, 25, 500); P.q = Math.min(P.q, P.d); setParam('al', P); rerender(); } });
  MODS.push({ tabs:{ allure:profAllure },
    demo:(v, s, l, i) => { const k = i % 4; v._al = [{ p:80, v:alV(s.id) || 13, d:400, q:50, e:Array.from({ length:8 }, (_, j) => Math.round([(j % 3 - 1) * 5, (j - 3) * 11 - 10, j * 7, -j * 5][k] / (l * .5 + .5))) }]; },
    sheet:() => [['Allures', [['Élève', 'Leçon', 'VMA', '% VMA', 'Distance', 'Écart moyen (s)', 'Écart à l\'arrivée (s)'], ...lessonsUpTo(S.settings.nbLessons).flatMap(n => sortedStudents().flatMap(s => (cell(n, s.id, '_al') || []).map(a => [nameOf(s.id), n, a.v, a.p, a.d, r10(alMean(a.e) / 10, 1), a.e[a.e.length - 1] / 10])))]]] });
}

/* =====================================================================
   CA1 · RÉSULTAT D'ÉQUIPE (outil `relais:{ on, el, record:'rec', nb:4, field }`)
   case _rl = { m, s, t } : coureurs, total des records, temps de l'équipe ; la même dans la fiche de chacun
   ===================================================================== */
const RL = { m:[], run:false, t0:0, v:null };
const rlRec = sid => persoVal(TCFG('relais').record || 'rec', sid);
const rlSum = m => m.every(id => rlRec(id) != null) ? m.reduce((t, id) => t + rlRec(id), 0) : null;
const rlKey = m => [...m].sort().join('-');
const rlOf = (n, m) => { const r = m.length ? cell(n, m[0], '_rl') : null; return r && rlKey(r.m) === rlKey(m) ? r : null; };
const rlIdx = r => r.s && r.t.length ? r.s / Math.min(...r.t) * 100 : null;
function relaisView(){
  const n = curLesson(), nb = +TCFG('relais').nb || 4, L = present(isProf() ? null : ROOT.grp ?? null); RL.m = RL.m.filter(id => L.some(s => s.id === id));
  const ok = RL.m.length >= 2, sum = ok ? rlSum(RL.m) : null, r = ok ? rlOf(n, RL.m) : null, T = r ? r.t : [], best = T.length ? Math.min(...T) : null, mx = Math.max(sum || 0, ...T, 1);
  return mxHead('relais', `<span class="pill strong">🤝 ${RL.m.length} / ${nb}</span>`) + `<div class="card"><h3>Notre équipe</h3>${mxPick('rlM', RL.m, L)}${RL.m.map(id => `<div class="form-row"><span>${esc(nameOf(id))}</span><b>${rlRec(id) == null ? '🧍 ?' : fmtChrono(rlRec(id))}</b></div>`).join('')}${sum != null ? `<div class="form-row"><span><b>Total des records</b></span><b class="mx-big">${fmtChrono(sum)}</b></div>` : ''}</div>`
    + (ok ? `<div class="card center"><h3>Essai ${T.length + 1}</h3><div class="big-time" id="rl-t">${mmssc(RL.run ? (performance.now() - RL.t0) / 1000 : RL.v || 0)}</div><div class="btn-row center-row">${RL.run ? '<button class="btn red big keep-txt" data-action="rlStop">■ Arrivée</button>' : `<button class="btn green big keep-txt" data-action="rlGo">▶ Départ</button><button class="btn big" data-action="rlType" aria-label="Écrire le temps">⌨</button>${RL.v ? '<button class="btn primary big keep-txt" data-action="rlSave">💾 Pour l\'équipe</button>' : ''}`}</div></div>` : '')
    + (T.length ? `<div class="card"><div class="mx-cmp">${sum != null ? `<span>Records</span><u><i style="width:${sum / mx * 100}%;background:#8894AB"></i></u><span>${fmtChrono(sum)}</span>` : ''}${T.map((t, i) => `<span>Essai ${i + 1}</span><u><i style="width:${t / mx * 100}%${t === best ? ';background:#1E8E3E' : ''}"></i></u><span>${fmtChrono(t)}</span>`).join('')}</div>
      ${sum != null ? `<div class="mx-verdict ${best <= sum ? 'v' : 'o'}">${best <= sum ? `🤝 ${fmtChrono(sum - best)} de mieux que le total des records` : `⏳ ${fmtChrono(best - sum)} à gagner dans les passages`}</div>` : ''}<div class="btn-row"><button class="btn small" data-action="rlDel" aria-label="Retirer le dernier essai">↩</button></div></div>` : '');
}
function profRelais(){
  const n = curLesson(), T = {}; S.students.forEach(s => { const r = cell(n, s.id, '_rl'); if (r && r.t.length) T[rlKey(r.m)] = r; });
  const R = Object.values(T), rt = [...R].sort((a, b) => Math.min(...a.t) - Math.min(...b.t)), ri = R.filter(rlIdx).sort((a, b) => rlIdx(b) - rlIdx(a));
  return mxHead('relais', `<b>Leçon ${n}</b>`) + mxTable(['Équipe', 'Total des records', 'Meilleur temps', 'Rang au temps', 'Indice', 'Rang à l\'indice'], rt.map((r, i) => [r.m.map(id => esc(nameOf(id))).join(', '), r.s ? fmtChrono(r.s) : '–', fmtChrono(Math.min(...r.t)), i + 1, rlIdx(r) ? tagC(rlIdx(r) >= 100 ? 'v' : 'o', fmtN(rlIdx(r))) : '–', rlIdx(r) ? ri.indexOf(r) + 1 : '–']));
}
if (TOOLS_ON.relais) {
  TOOL_DEFS.relais = { n:'Résultat d\'équipe', ico:'🤝', view:relaisView, tick:() => { if (RL.run) setTxt('rl-t', mmssc((performance.now() - RL.t0) / 1000)); } };
  addTab('bilans', 'relais', 'Équipes', '🤝', 'bilanL');
  Object.assign(ACT, {
    rlM: d => { const i = RL.m.indexOf(d.sid); if (i >= 0) RL.m.splice(i, 1); else if (RL.m.length < (+TCFG('relais').nb || 4)) RL.m.push(d.sid); else return toast('Équipe complète'); RL.v = null; RL.run = false; rerender(); },
    rlGo: () => { RL.t0 = performance.now(); RL.run = true; beepGo(); keepAwake(true); rerender(); }, rlStop: () => { RL.v = r10((performance.now() - RL.t0) / 1000, 2); RL.run = false; keepAwake(false); rerender(); },
    rlType: async () => { const v = await numberBox('Temps de l\'équipe', RL.v, { step:0.01, min:0, unit:'s' }); if (v !== undefined) { RL.v = v; rerender(); } },
    rlSave: () => { const n = curLesson(), m = [...RL.m], r = rlOf(n, m), f = fieldById(TCFG('relais').field), v = RL.v; setCell(n, m, '_rl', { m, s:r10(rlSum(m), 2), t:[...(r ? r.t : []), v] }); if (f) m.forEach(id => setVal(n, id, f, nextTry(n, id, f), v)); RL.v = null; rerender(); toast('✓ ' + m.map(nameOf).join(', ')); },
    rlDel: () => { const n = curLesson(), r = rlOf(n, RL.m); if (r) setCell(n, RL.m, '_rl', { ...r, t:r.t.slice(0, -1) }); rerender(); } });
  MODS.push({ tabs:{ relais:profRelais },
    demoEnd:() => { const n = curLesson(), nb = +TCFG('relais').nb || 4; for (let i = 0; i + nb <= S.students.length; i += nb) { const m = S.students.slice(i, i + nb).map(s => s.id), s = rlSum(m); if (s) setCell(n, m, '_rl', { m, s:r10(s, 2), t:[r10(s * (1.03 - i / 400), 2), r10(s * (1.015 - i / 300), 2)] }); } },
    sheet:() => [['Équipes', [['Leçon', 'Équipe', 'Total des records', 'Meilleur temps', 'Indice'], ...lessonsUpTo(S.settings.nbLessons).flatMap(n => { const T = {}; S.students.forEach(s => { const r = cell(n, s.id, '_rl'); if (r && r.t.length) T[rlKey(r.m)] = r; }); return Object.values(T).map(r => [n, r.m.map(nameOf).join(', '), r.s ?? '', Math.min(...r.t), rlIdx(r) ? r10(rlIdx(r), 1) : '']); })]]] });
}

/* =====================================================================
   CA3 · JURY DE PLUSIEURS ÉLÈVES (outil `jury:{ on, el, criteres:[…], max:4, cible:'groupe'|'eleve' }`)
   case _j_<juge> = [notes] : un avis par juge, aucun n'écrase l'autre
   ===================================================================== */
const JU = { sid:null, by:null, v:[], done:null };
const juC = () => TCFG('jury').criteres || ['Composition', 'Occupation de l\'espace', 'Qualité des gestes', 'Présence face au public'];
const juMax = () => +TCFG('jury').max || 4;
const juSolo = () => TCFG('jury').cible === 'eleve';
const juTarget = () => juSolo() ? (JU.sid ? [JU.sid] : []) : mxIds();
function juAvis(n, ids){ const o = {}; ids.forEach(id => cellKeys(n, id, '_j_').forEach(k => { const v = cell(n, id, k); if (Array.isArray(v)) o[k.slice(3)] = v; })); return Object.entries(o).map(([by, v]) => ({ by, v })); }
const juGap = L => L.length > 1 ? Math.max(...L) - Math.min(...L) : 0;
function juryView(){
  const n = curLesson(), M = juMax(), C = juC();
  if (juSolo() && !present(null).some(s => s.id === JU.sid)) JU.sid = present(null)[0]?.id || null;
  const T = juTarget(), key = T.join(), J = present(null).filter(s => !T.includes(s.id)); if (!J.some(s => s.id === JU.by)) JU.by = null;
  const A = juAvis(n, T), show = JU.done === key && A.length, nm = juSolo() ? esc(nameOf(JU.sid)) : nbGroups() > 1 ? 'Groupe ' + groupColor(mxGroup()).n : 'Groupe';
  let h = mxHead('jury', `<span class="pill strong">🎭 ${nm}</span><span class="pill">⚖️ ${A.length}</span>`) + (juSolo() ? mxPick('juSid', JU.sid, present(null)) : mxGroupChips());
  if (show) h += C.map((c, i) => { const L = A.map(a => a.v[i]).filter(x => x != null), g = juGap(L);
      return `<div class="card"><h3>${esc(c)}</h3><div class="ju-l">${lessonsUpTo(M).map(x => `<div><div class="ju-p">${A.filter(a => a.v[i] === x).map(a => `<span class="${a.by === JU.by ? 'me' : ''}">${esc(nameOf(a.by))}</span>`).join('')}</div><b>${x}</b></div>`).join('')}</div><div class="btn-row spread"><b>Moyenne ${fmtN(avg(L))} / ${M}</b>${L.length < 2 ? '' : g >= 2 ? tagC('o', '💬 À discuter') : tagC('v', '✓ D\'accord')}</div></div>`; }).join('') + '<div class="btn-row"><button class="btn primary keep-txt" data-action="juNext">⚖️ Juge suivant</button></div>';
  else h += `<div class="card"><h3>Je suis le juge</h3>${J.length ? mxPick('juBy', JU.by, J) : '<b>👥 0</b>'}</div>` + (JU.by && T.length ? C.map((c, i) => `<div class="card"><h3>${esc(c)}</h3><div class="ju-n">${lessonsUpTo(M).map(x => `<button data-action="juV" data-i="${i}" data-v="${x}" aria-pressed="${JU.v[i] === x}" aria-label="${esc(c)} : ${x} sur ${M}">${x}</button>`).join('')}</div></div>`).join('')
      + `<div class="btn-row"><button class="btn primary big keep-txt" data-action="juOk" ${C.every((_, i) => JU.v[i]) ? '' : 'disabled'}>🔒 Je valide</button></div>` : '');
  return h;
}
const juRows = n => (juSolo() ? sortedStudents().map(s => ({ n:nameOf(s.id), ids:[s.id] })) : Array.from({ length:nbGroups() }, (_, g) => ({ n:groupColor(g).n, ids:S.students.filter(s => (s.grp || 0) === g).map(s => s.id) }))).map(t => ({ ...t, A:juAvis(n, t.ids) })).filter(t => t.A.length);
function profJury(){
  const n = curLesson(), C = juC();
  return mxHead('jury', `<b>Leçon ${n}</b>`) + mxTable([juSolo() ? 'Élève' : 'Groupe', '⚖️', ...C.map(esc), `Total / ${juMax() * C.length}`], juRows(n).map(t => { const M = C.map((_, i) => t.A.map(a => a.v[i]).filter(x => x != null));
    return [esc(t.n), t.A.length, ...M.map((L, i) => `<span title="${esc(t.A.map(a => nameOf(a.by) + ' : ' + a.v[i]).join(' · '))}">${tagC(juGap(L) >= 2 ? 'o' : 'n', fmtN(avg(L)) + (juGap(L) >= 2 ? ' 💬' : ''))}</span>`), `<b>${fmtN(M.reduce((s, L) => s + (avg(L) || 0), 0))}</b>`]; }))
    + juRows(n).flatMap(t => C.map((c, i) => ({ t, c, i, g:juGap(t.A.map(a => a.v[i])) })).filter(x => x.g >= 2)).map(x => `<div class="card"><h3>💬 ${esc(x.t.n)} · ${esc(x.c)}</h3><div class="mx-tags">${x.t.A.map(a => tagC('n', `${esc(nameOf(a.by))} : ${a.v[x.i]}`)).join('')}</div></div>`).join('');
}
if (TOOLS_ON.jury) {
  TOOL_DEFS.jury = { n:'Jury', ico:'⚖️', view:juryView }; addTab('bilans', 'jury', 'Avis des jurys', '⚖️', 'bilanL');
  Object.assign(ACT, { juSid: d => { JU.sid = d.sid; JU.v = []; rerender(); }, juBy: d => { JU.by = d.sid; const a = juAvis(curLesson(), juTarget()).find(x => x.by === d.sid); JU.v = a ? [...a.v] : []; rerender(); },
    juV: d => { JU.v[d.i] = +d.v; rerender(); }, juOk: () => { const T = juTarget(); setCell(curLesson(), T, '_j_' + JU.by, [...JU.v]); JU.done = T.join(); JU.v = []; toast('🔒'); rerender(); }, juNext: () => { JU.done = null; JU.by = null; JU.v = []; rerender(); } });
  { const g = ACT.mxG; ACT.mxG = d => { JU.v = []; JU.done = null; g(d); }; }
  MODS.push({ tabs:{ jury:profJury }, demoEnd:() => { const n = curLesson(); (juSolo() ? S.students.map(s => [s.id]) : Array.from({ length:nbGroups() }, (_, g) => S.students.filter(s => s.grp === g).map(s => s.id))).forEach((ids, g) => S.students.filter(s => !ids.includes(s.id)).slice(g, g + 3).forEach((j, k) => setCell(n, ids, '_j_' + j.id, juC().map((_, i) => clamp(2 + (g + k * (i % 3) + i) % 3, 1, juMax()))))); },
    sheet:() => [['Jury', [['Leçon', juSolo() ? 'Élève' : 'Groupe', 'Juge', ...juC()], ...lessonsUpTo(S.settings.nbLessons).flatMap(n => juRows(n).flatMap(t => t.A.map(a => [n, t.n, nameOf(a.by), ...a.v])))]]] });
}

/* =====================================================================
   CA3 · CONSTRUIRE SON ENCHAÎNEMENT (outil `enchainement:{ on, el, items:[{ id, n, niv:'A', pts }], min:4, dur:1 }` ; dur = figures au-dessus du premier niveau)
   case _en = { f:[ids], r:[0|1] } dans la fiche de chaque membre du groupe ; le projet suit d'une leçon à l'autre
   ===================================================================== */
const enItems = () => (TCFG('enchainement').items || []).map((x, i) => ({ id:x.id || 'f' + (i + 1), n:x.n, niv:x.niv || 'A', pts:+x.pts || 1 }));
const enNiv = () => [...new Set(enItems().map(x => x.niv))].sort();
const enC = nv => 'vbro'[enNiv().indexOf(nv)] || 'n';
const enP = () => ({ min:+(TCFG('enchainement').min ?? 4), dur:+(TCFG('enchainement').dur ?? 1), ...(S.params?.en || {}) });
function enOf(ids, n = curLesson()){ for (const id of ids) { const c = cell(n, id, '_en'); if (c) return c; }
  for (let l = n - 1; l >= 1; l--) for (const id of ids) { const c = cell(l, id, '_en'); if (c) return { f:c.f, r:[] }; }
  for (const id of ids) if (S.en?.[id]) return { f:S.en[id], r:[] }; return { f:[], r:[] }; }
const enIt = id => enItems().find(x => x.id === id) || { id, n:id, niv:'A', pts:0 };
const enSum = (E, ok) => E.f.reduce((t, id, k) => t + (!ok || E.r[k] ? enIt(id).pts : 0), 0);
const enHard = E => E.f.filter(id => enIt(id).niv !== enNiv()[0]).length;
const enOk = E => E.f.length >= enP().min && enHard(E) >= enP().dur;
const EN = { jj:false };
function enchView(){
  const ids = mxIds(), E = enOf(ids), P = enP(), T = x => tagC(enC(x.niv), `${esc(x.niv)} · ${x.pts}`);
  if (!enOk(E)) EN.jj = false;
  const h = mxHead('enchainement', `<span class="pill strong">🧩 ${E.f.length} figures</span><span class="pill">Difficulté ${enSum(E)}</span>`) + mxGroupChips(); if (!ids.length) return h;
  if (EN.jj) return h + `<div class="card">${E.f.map((id, k) => { const x = enIt(id); return `<button class="mx-ck" data-action="enR" data-k="${k}" aria-pressed="${!!E.r[k]}"><i>${E.r[k] ? '✓' : k + 1}</i><span>${esc(x.n)}</span>${T(x)}</button>`; }).join('')}</div><div class="mx-verdict ${enSum(E, 1) === enSum(E) ? 'v' : 'b'}">${enSum(E, 1)} points réussis sur ${enSum(E)}</div><div class="btn-row"><button class="btn keep-txt" data-action="enJJ">🧩 Notre projet</button></div>`;
  return h + `<div class="mx-duo"><div class="card"><h3>Figures possibles</h3>${enItems().filter(x => !E.f.includes(x.id)).map(x => `<div class="form-row"><span>${esc(x.n)}</span><span class="btn-row">${T(x)}${icoBtn('＋', 'Ajouter ' + esc(x.n), `data-action="enAdd" data-id="${esc(x.id)}"`)}</span></div>`).join('')}</div>
    <div class="card strong"><h3>Notre enchaînement</h3>${E.f.map((id, k) => { const x = enIt(id); return `<div class="form-row"><span>${k + 1}. ${esc(x.n)}</span><span class="btn-row">${T(x)}<button class="btn small" data-action="enUp" data-k="${k}" ${k ? '' : 'disabled'} aria-label="Avancer ${esc(x.n)}">↑</button><button class="btn small" data-action="enDel" data-k="${k}" aria-label="Retirer ${esc(x.n)}">✕</button></span></div>`; }).join('')}
      <div class="mx-tags">${tagC(E.f.length >= P.min ? 'v' : 'o', `${E.f.length >= P.min ? '✓' : '○'} ${P.min} figures`)}${P.dur ? tagC(enHard(E) >= P.dur ? 'v' : 'o', `${enHard(E) >= P.dur ? '✓' : '○'} ${P.dur} de niveau ${enNiv().slice(1).join(' ou ')}`) : ''}</div>
      <button class="btn primary keep-txt" data-action="enJJ" ${enOk(E) ? '' : 'disabled'}>🎬 Jour J</button></div></div>`;
}
function profEnch(){
  const P = enP(), n = curLesson();
  return mxHead('enchainement', `<b>Leçon ${n}</b>`) + `<div class="card"><div class="form-row"><span>Nombre de figures</span>${mxStep('enSet', 'min', P.min, 'Nombre de figures')}</div><div class="form-row"><span>Figures de niveau ${esc(enNiv().slice(1).join(' ou '))}</span>${mxStep('enSet', 'dur', P.dur, 'Figures difficiles')}</div></div>`
    + mxTable(['Groupe', 'Enchaînement', 'Prévu', 'Réussi', ''], Array.from({ length:nbGroups() }, (_, g) => { const ids = S.students.filter(s => (s.grp || 0) === g).map(s => s.id), E = enOf(ids); return [groupColor(g).n, E.f.map((id, k) => `${k + 1}. ${esc(enIt(id).n)}`).join('<br>') || '–', enSum(E), E.r.some(Boolean) ? `<b>${enSum(E, 1)}</b>` : '–', enOk(E) ? tagC('v', '✓ Complet') : tagC('o', '○ À compléter')]; }));
}
if (TOOLS_ON.enchainement) {
  TOOL_DEFS.enchainement = { n:'Enchaînement', ico:'🧩', view:enchView }; addTab('bilans', 'enchainement', 'Enchaînements', '🧩', 'bilanL');
  const upd = fn => { const ids = mxIds(), E = JSON.parse(JSON.stringify(enOf(ids))); fn(E); setCell(curLesson(), ids, '_en', E); rerender(); };
  Object.assign(ACT, { enAdd: d => upd(E => { E.f.push(d.id); E.r = []; }), enDel: d => upd(E => { E.f.splice(+d.k, 1); E.r = []; }), enUp: d => upd(E => { const k = +d.k; [E.f[k - 1], E.f[k]] = [E.f[k], E.f[k - 1]]; E.r = []; }),
    enR: d => upd(E => { E.r = E.f.map((_, k) => k === +d.k ? (E.r[k] ? 0 : 1) : E.r[k] || 0); }), enJJ: () => { EN.jj = !EN.jj; rerender(); },
    enSet: d => { const P = enP(); P[d.k] = clamp(P[d.k] + +d.d, d.k === 'min' ? 1 : 0, enItems().length); setParam('en', P); rerender(); } });
  MODS.push({ tabs:{ enchainement:profEnch }, build:(p, n, list) => { p.en = {}; list.forEach(s => { const E = enOf([s.id], n); if (E.f.length) p.en[s.id] = E.f; }); }, apply:p => { S.en = p.en || {}; },
    demoEnd:() => { const I = enItems(), n = curLesson(); Array.from({ length:nbGroups() }, (_, g) => { const ids = S.students.filter(s => s.grp === g).map(s => s.id), f = I.filter((_, i) => (i + g) % 2 === 0).slice(0, 4 + g % 2).map(x => x.id); if (ids.length) setCell(n, ids, '_en', { f, r:g ? f.map((_, k) => k % 3 ? 1 : 0) : [] }); }); },
    sheet:() => [['Enchaînements', [['Leçon', 'Groupe', 'Figures', 'Difficulté prévue', 'Réussi'], ...lessonsUpTo(S.settings.nbLessons).flatMap(n => Array.from({ length:nbGroups() }, (_, g) => { const id = S.students.find(s => (s.grp || 0) === g && cell(n, s.id, '_en'))?.id; if (!id) return null; const E = cell(n, id, '_en'); return [n, groupColor(g).n, E.f.map(x => enIt(x).n).join(', '), enSum(E), enSum(E, 1)]; }).filter(Boolean))]]] });
}

/* =====================================================================
   CA3 · TIRAGE D'INDUCTEURS (outil `inducteurs:{ on, el, familles:[{ n, mots:[…] }], tirages:2 }`)
   case _in = { t:[mots], g:[0|1], r } dans la fiche de chaque membre du groupe
   ===================================================================== */
const INC = ['#204DB9', '#2C7A58', '#A8480B', '#7A2E8E', '#8A0C10', '#44506A'];
const inF = () => { const F = TCFG('inducteurs').familles || [{ n:'Thème', mots:['La tempête', 'La ville la nuit', 'Le miroir', 'Le voyage'] }, { n:'Espace', mots:['En diagonale', 'Au sol', 'Très serrés', 'Tout l\'espace'] }, { n:'Énergie', mots:['Lent et continu', 'Saccadé', 'Explosif', 'Léger'] }, { n:'Contrainte', mots:['Un arrêt de 5 s', 'Un porté', 'Dos au public', 'Un canon'] }];
  return F.map((f, i) => ({ n:f.n, mots:S.params?.ind?.[i] || f.mots })); };
const inOf = (ids, n = curLesson()) => { for (const id of ids) { const c = cell(n, id, '_in'); if (c) return c; } return null; };
const inDraw = (L, not) => { const P = L.filter(x => x !== not), A = P.length ? P : L; return A[Math.floor(Math.random() * A.length)] || '—'; };
function inducView(){
  const ids = mxIds(), D = inOf(ids), F = inF(), h = mxHead('inducteurs', D ? `<span class="pill">🎴 encore ${D.r}</span>` : '') + mxGroupChips();
  return h + (ids.length ? `<div class="in-c">${F.map((f, i) => `<div style="background:${INC[i % INC.length]}"><span>${esc(f.n)}</span><b>${D ? esc(D.t[i] || '—') : '?'}</b>${D && D.r ? `<button class="btn small keep-txt" data-action="inKeep" data-i="${i}" aria-pressed="${!!D.g[i]}">${D.g[i] ? '🔒 Gardée' : 'Garder'}</button>` : '<span></span>'}</div>`).join('')}</div>
    <div class="btn-row center-row"><button class="btn primary big keep-txt" data-action="inGo" ${!D || (D.r && F.some((_, i) => !D.g[i])) ? '' : 'disabled'}>🎴 ${D ? 'Tirer les autres' : 'Tirer'}</button>${D && profOpen() ? '<button class="btn big" data-action="inReset" aria-label="Recommencer le tirage">↺</button>' : ''}</div>` : '')
    + (profOpen() ? `<div class="mx-duo">${F.map((f, i) => `<div class="card"><h3>${esc(f.n)}</h3><div class="mx-tags">${f.mots.map((m, k) => `<button class="chip" data-action="inDel" data-i="${i}" data-k="${k}" ${f.mots.length > 1 ? '' : 'disabled'} aria-label="Retirer ${esc(m)}">${esc(m)} ✕</button>`).join('')}${icoBtn('＋', 'Ajouter un mot : ' + esc(f.n), `data-action="inAdd" data-i="${i}"`)}</div></div>`).join('')}</div>`
      + mxTable(['Groupe', ...F.map(f => esc(f.n))], Array.from({ length:nbGroups() }, (_, g) => { const X = inOf(S.students.filter(s => (s.grp || 0) === g).map(s => s.id)); return [groupColor(g).n, ...F.map((_, i) => X ? esc(X.t[i] || '') : '–')]; })) : '');
}
if (TOOLS_ON.inducteurs) {
  TOOL_DEFS.inducteurs = { n:'Tirage d\'inducteurs', ico:'🎴', view:inducView };
  const words = fn => { const W = inF().map(f => [...f.mots]); fn(W); setParam('ind', W); rerender(); };
  Object.assign(ACT, {
    inGo: () => { const ids = mxIds(), D = inOf(ids), F = inF(); if (D && !D.r) return; setCell(curLesson(), ids, '_in', { t:F.map((f, i) => D && D.g[i] ? D.t[i] : inDraw(f.mots, D && D.t[i])), g:D ? D.g : F.map(() => 0), r:D ? D.r - 1 : +(TCFG('inducteurs').tirages ?? 2) }); beepShort(); rerender(); },
    inKeep: d => { const ids = mxIds(), D = inOf(ids); setCell(curLesson(), ids, '_in', { ...D, g:D.t.map((_, i) => i === +d.i ? (D.g[i] ? 0 : 1) : D.g[i] || 0) }); rerender(); },
    inReset: () => { setCell(curLesson(), mxIds(), '_in', null); rerender(); }, inDel: d => words(W => W[d.i].splice(+d.k, 1)),
    inAdd: async d => { const t = await textBox('＋ ' + esc(inF()[d.i].n), ''); if (t) words(W => W[d.i].push(t.slice(0, 40))); } });
  MODS.push({ demoEnd:() => { for (let g = 1; g < nbGroups(); g++) setCell(curLesson(), S.students.filter(s => s.grp === g).map(s => s.id), '_in', { t:inF().map((f, i) => f.mots[(g + i) % f.mots.length]), g:inF().map(() => 0), r:1 }); } });
}

/* =====================================================================
   CA4 · TERRAIN À TOUCHER, MODE DÉBUTANT (outil `terrain:{ on, el, support:'badminton'|'boxe', resultats:[…] }`)
   case _te = [[x, y, résultat]] ; dessin de 200 × 270
   ===================================================================== */
const TE = { sid:null, r:0, all:false };
const TE_S = { badminton:{ q:'Où tombe le volant ?', R:['Point gagné', 'Renvoyé', 'Faute'], Z:['Fond de court', 'Milieu', 'Près du filet'], b:[100, 180],
    svg:'<rect width="200" height="270" rx="8" fill="#2C7A58"/><g fill="none" stroke="#fff" stroke-width="3"><rect x="14" y="14" width="172" height="226"/><path d="M14 30H186M28 14V240M172 14V240M14 172H186M100 14V172"/></g><path d="M4 242H196" stroke="#0A1633" stroke-width="6"/><text x="100" y="262" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">Filet</text>' },
  boxe:{ q:'Où arrive la touche ?', R:['Touche valable', 'Bloquée', 'Non valable'], Z:['Tête', 'Buste', 'Jambes'], b:[100, 200],
    svg:'<rect width="200" height="270" rx="8" fill="#DDE7FB"/><g fill="#8FA8DC"><circle cx="100" cy="58" r="30"/><path d="M62 100Q100 88 138 100L132 196H68Z"/><path d="M60 102Q42 130 66 158L76 148Q62 130 74 112ZM140 102Q158 130 134 158L124 148Q138 130 126 112Z" fill="#7793D0"/><path d="M69 200H98L94 262H72ZM102 200H131L128 262H106Z"/></g>' } };
const teS = () => { const s = TE_S[TCFG('terrain').support] || TE_S.badminton; return { ...s, R:TCFG('terrain').resultats || s.R }; };
const TEC = ['#1E8E3E', '#C25A00', '#D0161B', '#44506A'];
const teSVG = (L, live) => `<svg class="te" ${live ? 'id="te"' : ''} viewBox="0 0 200 270" role="img" aria-label="${teS().q}">${teS().svg}${L.map(([x, y, r]) => `<circle cx="${+x}" cy="${+y}" r="7" fill="${TEC[r] || TEC[3]}" stroke="#fff" stroke-width="2.5"/>`).join('')}</svg>`;
const teZones = L => { const s = teS(); return `<div class="mx-cmp">${s.Z.map((z, i) => { const k = L.filter(p => (p[1] < s.b[0] ? 0 : p[1] < s.b[1] ? 1 : 2) === i).length; return `<span>${z}</span><u><i style="width:${L.length ? k / L.length * 100 : 0}%"></i></u><span>${k}</span>`; }).join('')}</div>`; };
const teRes = L => `<div class="mx-tags">${teS().R.map((r, i) => `<span class="mx-g n"><span class="dot" style="background:${TEC[i]}"></span>${esc(r)} · ${L.filter(p => p[2] === i).length}</span>`).join('')}</div>`;
function terrainView(){
  const P = present(isProf() ? null : ROOT.grp ?? null), s = teS(); if (!P.some(x => x.id === TE.sid)) TE.sid = P[0]?.id || null; if (!TE.sid) return '<div class="card center">👥 0</div>';
  const L = cell(curLesson(), TE.sid, '_te') || [];
  return mxHead('terrain', `<span class="pill strong">👀 ${esc(nameOf(TE.sid))}</span><span class="pill">${L.length}</span>`) + mxPick('teSid', TE.sid, P) + `<div class="mx-duo"><div class="card">${teSVG(L, true)}</div><div class="card"><h3>${s.q}</h3><div class="choices">${s.R.map((r, i) => `<button class="ch" data-action="teR" data-i="${i}" aria-pressed="${TE.r === i}" style="border-color:${TEC[i]};${TE.r === i ? `background:${TEC[i]};color:#fff` : ''}">${esc(r)}</button>`).join('')}</div>
    <div class="btn-row" style="margin:12px 0"><button class="btn" data-action="teUndo" ${L.length ? '' : 'disabled'} aria-label="Enlever le dernier impact">↩</button></div>${teZones(L)}</div></div>`;
}
function profTerrain(){
  const st = sortedStudents(); if (!st.some(s => s.id === TE.sid)) TE.sid = st[0]?.id; if (!TE.sid) return mxHead('terrain');
  const L = (TE.all ? lessonsUpTo(S.settings.nbLessons) : [curLesson()]).flatMap(n => cell(n, TE.sid, '_te') || []);
  return mxHead('terrain') + mxPick('teSid', TE.sid, st) + (SEANCE ? '' : mxChips([['0', 'Leçon ' + curLesson()], ['1', 'Tout le cycle']], 'teAll', TE.all ? '1' : '0')) + `<div class="mx-duo"><div class="card">${teSVG(L)}</div><div class="card"><h3>${esc(nameOf(TE.sid))} · ${L.length}</h3>${teZones(L)}${teRes(L)}</div></div>`;
}
if (TOOLS_ON.terrain) {
  TOOL_DEFS.terrain = { n:'Terrain à toucher', ico:'👆', view:terrainView, bind:() => { const e = $('#te'); if (e) e.onclick = ev => { const b = e.getBoundingClientRect(), k = Math.min(b.width / 200, b.height / 270), x = Math.round((ev.clientX - b.left - (b.width - 200 * k) / 2) / k), y = Math.round((ev.clientY - b.top - (b.height - 270 * k) / 2) / k); if (x < 0 || y < 0 || x > 200 || y > 270) return; setCell(curLesson(), TE.sid, '_te', a => [...(a || []), [x, y, TE.r]]); rerender(); }; } };
  addTab('bilans', 'terrain', 'Impacts', '👆', 'bilanL');
  Object.assign(ACT, { teSid: d => { TE.sid = d.sid; rerender(); }, teR: d => { TE.r = +d.i; rerender(); }, teUndo: () => { setCell(curLesson(), TE.sid, '_te', a => (a || []).slice(0, -1)); rerender(); }, teAll: d => { TE.all = d.v === '1'; rerender(); } });
  MODS.push({ tabs:{ terrain:profTerrain }, demo:(v, s, l, i) => { v._te = Array.from({ length:8 }, (_, k) => [40 + (i * 31 + k * 47) % 120, 40 + (i * 53 + k * 37 + l * 11) % 180, (i + k) % 4 ? (i + k) % 2 : 2]); },
    sheet:() => [['Impacts', [['Élève', 'Leçon', 'Zone', 'Résultat'], ...lessonsUpTo(S.settings.nbLessons).flatMap(n => sortedStudents().flatMap(s => (cell(n, s.id, '_te') || []).map(p => [nameOf(s.id), n, teS().Z[p[1] < teS().b[0] ? 0 : p[1] < teS().b[1] ? 1 : 2], teS().R[p[2]] || ''])))]]] });
}
