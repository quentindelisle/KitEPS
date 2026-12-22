/* Exemple 1.10 · CA1 : allure aux plots, résultat d'équipe, boucles, PDF. À copier dans socle/activite.js pour l'essayer. */
window.APP_CONFIG = {
  id:'ex-ca1-demi-fond', name:'Demi-fond et relais', short:'Demi-fond', sub:'CA1 · Course à allure choisie', author:'Exemple du kit N\'EPS', color:'#204DB9', accent:'#2C9468', version:'1.0.0', url:'',
  mode:'cycle', lessons:6, attempts:2, maxGroups:6, sexe:true,
  perso:[ { id:'vma', label:'VMA', unit:'km/h', def:12, min:6, max:22, step:0.5 }, { id:'rec', label:'Record sur 50 m', unit:'s', def:8.5, min:5, max:15, step:0.01 } ],
  fields:[
    { id:'tps', label:'Temps sur 400 m', type:'chrono', per:'try', agg:'best', better:'low', target:true, prevu:true },
    { id:'vit', label:'Vitesse', type:'calc', per:'try', formula:'SI({tps} > 0 ; ARRONDI(400 / {tps} * 3,6 ; 1) ; 0)', unit:'km/h', agg:'best', dec:1 },
    { id:'pct', label:'% de ma VMA', type:'calc', per:'try', formula:'SI({tps} > 0 ; ARRONDI(400 / {tps} * 3,6 / {vma} * 100 ; 0) ; 0)', unit:'%', agg:'best', dec:0 },
    { id:'fou', label:'Pilier : ma foulée', type:'criteres', per:'lesson', criteres:['Regard loin devant', 'Appuis sous le corps', 'Bras qui équilibrent'], conseils:['Fixe un plot à 20 m.', 'Pose le pied sous le bassin.', 'Coudes à 90°, mains relâchées.'],
      exercices:[ 'gammes', { n:'Lattes', materiel:'8 lattes espacées de 1,20 m', faire:'Un appui entre chaque latte, à allure lente puis à mon allure.', reussi:'Aucune latte touchée sur 3 passages.' }, { n:'Bras', faire:'30 s sur place, puis 50 m en gardant les coudes à 90°.', reussi:'Mon partenaire voit mes mains passer à hauteur de hanche.' } ] } ],
  boucle:{ titre:'400 m à mon allure', but:'Passer à chaque plot au bon moment.' },
  fiches:[ { id:'gammes', titre:'Gammes, regard loin', icone:'👀', but:'Courir grand', materiel:['2 plots à 20 m'], deroulement:['Montées de genoux jusqu\'au plot, regard fixé dessus.'], reussite:['4 passages sans baisser la tête'] } ],
  maison:{ situation:{ titre:'Ma séance de travail' } },
  roles:[ { n:'Coureur' }, { n:'Observateur' } ],
  tools:{ allure:{ on:true, el:true, distance:400, plots:50, pct:[70, 75, 80, 85, 90], vma:'vma', field:'tps' }, relais:{ on:true, el:true, record:'rec', nb:4 }, interval:{ on:true, el:true }, chrono:{ on:true, el:true } },
};
