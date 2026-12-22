/* Exemple 1.10 · CA2 : voies validées et feu vert sécurité. */
window.APP_CONFIG = {
  id:'ex-ca2-escalade', name:'Escalade en moulinette', short:'Escalade', sub:'CA2 · Grimper et assurer', author:'Exemple du kit N\'EPS', color:'#204DB9', accent:'#2C9468', version:'1.0.0', url:'',
  mode:'cycle', lessons:8, attempts:2, maxGroups:8, sexe:true,
  fields:[ { id:'gri', label:'Pilier : grimper avec les jambes', type:'criteres', per:'lesson', criteres:['Bras tendus au repos', 'Pousser sur les jambes', 'Regarder ses pieds'], conseils:['Tends les bras pour souffler.', 'Monte les pieds avant les mains.', 'Regarde la prise jusqu\'à ce que le pied soit posé.'],
      exercices:[ { n:'Statue', materiel:'Pan bas', faire:'S\'arrêter 5 s bras tendus toutes les 3 prises.', reussi:'3 arrêts sans secouer les bras.' }, { n:'Une main', materiel:'Voie facile', faire:'Monter les pieds avant de bouger une main.', reussi:'5 mouvements de suite.' }, { n:'Pieds silencieux', faire:'Poser chaque pied sans bruit.', reussi:'8 poses silencieuses.' } ] } ],
  boucle:{ titre:'Une voie complète', but:'Atteindre le relais sans s\'arrêter dans la corde.' }, maison:true,
  catalogue:{ titre:'Voies', un:'Voie', niveaux:['Facile', 'Moyen', 'Difficile'], points:[10, 20, 40], items:[ { id:'v1', n:'Voie 1', d:'4a', niv:1 }, { id:'v2', n:'Voie 2', d:'4b', niv:1 }, { id:'v3', n:'Voie 3', d:'4c', niv:1 }, { id:'v4', n:'Voie 4', d:'5a', niv:2 }, { id:'v5', n:'Voie 5', d:'5b', niv:2 }, { id:'v6', n:'Voie 6', d:'5c', niv:2 }, { id:'v7', n:'Voie 7', d:'6a', niv:3 }, { id:'v8', n:'Voie 8', d:'6b', niv:3 } ] },
  securite:{ titre:'Feu vert avant de grimper', assureur:'Assureur', code:false, checks:['Nœud de huit bien fait et serré', 'Baudrier fermé et ajusté', 'Mousqueton de l\'assureur verrouillé', 'Corde bien placée dans l\'appareil'] },
  roles:[ { n:'Grimpeur' }, { n:'Assureur' }, { n:'Contre-assureur' } ], tools:{ timer:{ on:true, el:true } },
};
