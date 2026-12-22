# Kit N'EPS — mode d'emploi rapide

**Pour créer une nouvelle appli** : envoie ce dossier zippé à Claude (ou laisse-le dans « Repository KitEPS »)
avec une phrase du type : *« Nouvelle appli avec le Kit N'EPS : course d'orientation en 2nde, 6 leçons. »*

Claude lit `KIT-NEPS.md`, te pose les questions qui découlent de ton activité (forme de pratique, observation,
cibles, groupes, fils rouges, note, outils), écrit le fichier `activite.js`, prépare les icônes, teste l'appli
et la range dans ton dossier.

**Ce qui est commun à toutes les applis (le socle)** : QR automatiques en série, aller-retour tablette enseignant ↔
tablettes élèves, paramètres du cycle et appel, retour des cibles / historique / bilan vers les tablettes, sauvegarde
et export Excel, groupes automatiques (hétérogènes, par besoin, aléatoire, mixité F/G), bilans (par leçon, collectif,
projection), fil rouge (investissement) et fil bleu (méthodo) — chacun facultatif, activable dans Paramètres du cycle —,
QR d'accès à l'appli (adresse saisie une fois dans l'espace enseignant), bascule Élève / Prof, classe de démonstration,
fonctions masquables, nouveau cycle, sauvegarde codée (.neps) avec rappel, réglages de l'activité par l'enseignant,
feedback élève (graphiques, conseils, ressources), double évaluation élève / enseignant, évaluation de l'observateur,
groupes variés, rattrapage d'une leçon pour un absent, vidéo différée d'un passage (critères cochables sur la vidéo,
rien n'est enregistré) et miroir différé, outils de séance, signature et logo.

**Côté enseignant** (v1.5, comme Musculation) : un menu en trois entrées — Préparer le cycle · Mes leçons (une tuile par leçon,
qui ouvre les outils de la leçon dans l'ordre : appel → rôles → QR → saisie → récupérer → bilan, avec un bouton « Suivant ») · Suivi et bilans.

**Version 1.6** : couleurs du site EPS académique, bascule élève ⇄ prof toujours visible (🧑‍🏫 ➜ 🧒), boutons en icônes sans texte,
aucune phrase d'explication, fiches d'exercices imprimables en PDF (rien dans les en-têtes et pieds de page), mise en ligne
GitHub → La Forge (groupe N'EPS) en un double-clic sur `publier.cmd`.

**Version 1.8** : le bandeau du haut indique toujours l'interface ouverte, « Interface PROF » (blanc) ou « Interface ÉLÈVE » (jaune).

**Version 1.9** :
- **Séances minutées** (outil 🔁) : Tabata, EMOM, AMRAP ou blocs. Tu règles la séance côté prof, elle part avec le QR de la leçon.
- **Prévu et réalisé** (🔮), utile en demi-fond : l'élève annonce son projet, court, puis compare. Tu suis les écarts dans Suivi et bilans.
- Le bouton ℹ️, dans l'interface prof, explique chaque fonction.

**Version 1.10** :
- **Grande boucle / petite boucle** (🔁), dans tous les champs : l'élève part d'un critère raté, fait l'exercice, puis revient dans la situation de référence. Claude te le propose dès le début de la conception.
- **PDF par Pronote** (📄) : un PDF par élève avec ses résultats ; il écrit sa situation chez lui et te la rend en PDF ; tu la récupères dans l'appli et tu donnes ton avis.
- **CA1** : allure aux plots, résultat d'équipe. **CA2** : voies et parcours, tableau des sorties, feu vert sécurité. **CA3** : jury, enchaînement, inducteurs. **CA4** : terrain à toucher, pour débuter.
- Un exemple par champ dans `outils-claude/exemples/`.

**Ce qui change** : uniquement `socle/activite.js`. L'exemple fourni est un Biathlon 5 s complet : ouvre
`socle/index.html` depuis un serveur (ou en ligne) pour le voir fonctionner.

**Faire évoluer le socle** : si une fonction utile apparaît dans une appli (comme les groupes automatiques dans
Biathlon), demande à Claude de l'intégrer au socle et d'augmenter la version du kit.
