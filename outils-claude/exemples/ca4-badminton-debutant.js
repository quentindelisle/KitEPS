/* Exemple 1.10 · CA4 : terrain à toucher, mode débutant (support:'boxe' pour la boxe). Pour aller plus loin : Nuage de points (badminton), BF (boxe). */
window.APP_CONFIG = {
  id:'ex-ca4-bad-debutant', name:'Badminton débutant', short:'Bad débutant', sub:'CA4 · Viser les espaces libres', author:'Exemple du kit N\'EPS', color:'#204DB9', accent:'#2C9468', version:'1.0.0', url:'',
  mode:'cycle', lessons:8, attempts:1, maxGroups:8, sexe:true,
  fields:[ { id:'pts', label:'Points marqués', type:'counter', per:'lesson', min:0, max:21, better:'high' },
    { id:'rep', label:'Pilier : se replacer', type:'criteres', per:'lesson', criteres:['Retour au centre', 'Raquette haute', 'Regard sur l\'adversaire'], conseils:['Reviens après chaque frappe.', 'Garde la raquette devant toi.', 'Regarde son bras.'] } ],
  boucle:{ titre:'Match en 11 points', but:'Marquer dans l\'espace libre.' }, maison:true,
  tools:{ terrain:{ on:true, el:true, support:'badminton' }, score:{ on:true, el:true } },
};
