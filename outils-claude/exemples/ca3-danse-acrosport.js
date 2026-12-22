/* Exemple 1.10 · CA3 : inducteurs, enchaînement, jury. */
window.APP_CONFIG = {
  id:'ex-ca3-acro-danse', name:'Acrosport et danse', short:'Acro danse', sub:'CA3 · Composer et présenter', author:'Exemple du kit N\'EPS', color:'#204DB9', accent:'#2C9468', version:'1.0.0', url:'',
  mode:'cycle', lessons:8, attempts:1, maxGroups:6, sexe:true,
  fields:[ { id:'por', label:'Pilier : porter en sécurité', type:'criteres', per:'lesson', criteres:['Dos plat', 'Appuis sur le bassin et les épaules', 'Montée et descente contrôlées'], conseils:['Serre le ventre.', 'Jamais au milieu du dos.', 'On compte à voix haute.'],
      exercices:[ { n:'Table solide', faire:'Tenir la position 10 s, un partenaire vérifie avec une latte.', reussi:'La latte ne tombe pas.' }, { n:'Les bons appuis', faire:'Montrer les zones d\'appui, puis monter un genou à la fois.', reussi:'3 montées bien placées.' }, { n:'Monter, descendre', faire:'Monter en 4 temps, descendre en 4 temps.', reussi:'3 fois sans sauter.' } ] } ],
  boucle:{ titre:'Notre enchaînement devant un public', but:'Présenter sans arrêt et sans chute.' }, maison:{ situation:{ titre:'Notre idée de composition' } },
  tools:{ inducteurs:{ on:true, el:true, tirages:2 },
    enchainement:{ on:true, el:true, min:4, dur:1, items:[ { id:'a1', n:'Planche à deux', niv:'A', pts:1 }, { id:'a2', n:'Chaise', niv:'A', pts:1 }, { id:'a3', n:'Pyramide à trois', niv:'A', pts:1 }, { id:'b1', n:'Debout sur les cuisses', niv:'B', pts:2 }, { id:'b2', n:'Avion porté', niv:'B', pts:2 }, { id:'b3', n:'Pyramide à quatre', niv:'B', pts:2 }, { id:'c1', n:'Appui renversé aidé', niv:'C', pts:3 }, { id:'c2', n:'Debout sur les épaules', niv:'C', pts:3 } ] },
    jury:{ on:true, el:true, max:4, cible:'groupe', criteres:['Composition', 'Occupation de l\'espace', 'Qualité des gestes', 'Présence face au public'] } },
};
