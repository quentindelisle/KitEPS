/* Exemple 1.10 · CA2 : tableau des sorties, avec la classe de démonstration. */
window.APP_CONFIG = {
  id:'ex-ca2-orientation', name:'Course d\'orientation', short:'Orientation', sub:'CA2 · Choisir et gérer son circuit', author:'Exemple du kit N\'EPS', color:'#204DB9', accent:'#2C9468', version:'1.0.0', url:'',
  mode:'cycle', lessons:6, attempts:1, maxGroups:8, sexe:true,
  fields:[ { id:'bal', label:'Balises justes', type:'counter', per:'lesson', min:0, max:20, better:'high', target:true },
    { id:'car', label:'Pilier : lire ma carte', type:'criteres', per:'lesson', criteres:['Carte orientée', 'Pouce sur ma position', 'Je sais où est la prochaine balise'], conseils:['Tourne la carte, pas ton corps.', 'Déplace ton pouce à chaque repère.', 'Dis le chemin avant de courir.'] } ],
  boucle:{ titre:'Mon circuit', but:'Revenir dans le temps avec toutes les balises.' }, maison:true,
  catalogue:{ titre:'Circuits', un:'Circuit', niveaux:['Facile', 'Moyen', 'Difficile'], points:[10, 20, 40], items:[ { id:'A', n:'Circuit A', d:'800 m · 5 balises', niv:1 }, { id:'B', n:'Circuit B', d:'1 km · 6 balises', niv:1 }, { id:'C', n:'Circuit C', d:'1,4 km · 7 balises', niv:2 }, { id:'D', n:'Circuit D', d:'2 km · 9 balises', niv:3 } ] },
  tools:{ sorties:{ on:true, el:true, duree:15 }, chrono:{ on:true, el:true } },
};
