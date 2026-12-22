# Kit EPS

Le Kit N'EPS : la base commune pour construire une appli EPS « tablette enseignant ↔ tablettes élèves » (QR codes, hors-ligne).

| Élément | Rôle |
|---|---|
| `LISEZMOI.md` | Mode d'emploi rapide |
| `KIT-NEPS.md` | Mode d'emploi complet, lu par Claude pour construire une appli |
| `socle/` | L'appli de base ; seul `activite.js` change d'une appli à l'autre |
| `kit-neps-vX.Y.Z.zip` | Le kit complet à télécharger |
| `outils-claude/` | Test automatique d'une appli |
| `icons/CA1` à `icons/CA5` | Banque d'icônes des APSA (512 px) |
| `fiches-exemple-biathlon.pdf` | Exemple de fiches d'exercices |

## Lien avec Script EPS

Script EPS (dépôt `quentindelisle/ScriptEPS`) lit le kit et les icônes ici, en ligne, sur la branche `main`. Le dépôt doit donc rester **public**, et ces emplacements ne doivent pas changer : `KIT-NEPS.md`, `socle/activite.js`, `icons/CA1` à `icons/CA5` et le zip à la racine.

## Publier une nouvelle version du kit

1. Modifier le kit et son numéro de version dans `KIT-NEPS.md`.
2. Créer le nouveau zip `kit-neps-vX.Y.Z.zip` et retirer l'ancien (les anciennes versions restent dans l'historique GitHub).
3. Envoyer sur `main` : Script EPS renvoie vers la nouvelle version sans aucune modification.

Quentin Delisle · N'EPS numérique
