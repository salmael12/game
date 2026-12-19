# Zellige Tetris 🇲🇦

Un jeu Tetris dans un style inspiré du zellige marocain, réalisé avec HTML, CSS et JavaScript natif.

## Fichiers
- `index.html` : structure de la page.
- `style.css` : design responsive.
- `script.js` : logique du jeu, commandes, boutique et sauvegarde.

## Lancer le jeu
Télécharge les trois fichiers dans le même dossier, puis ouvre `index.html` dans ton navigateur.

## Commandes
- `←` et `→` : déplacer le bloc.
- `↑` : tourner le bloc.
- `↓` : descendre plus vite.
- `Espace` : chute rapide.
- `P` : pause / reprendre.
- Sur téléphone : utiliser les boutons tactiles sous le plateau.

## Boutique
Complète des lignes pour gagner des flous :
- 1 ligne : 10 flous
- 2 lignes : 25 flous
- 3 lignes : 45 flous
- 4 lignes : 80 flous

Les skins disponibles sont Classique, Zellige, Néon et Or. Les flous, le record et les skins achetés sont enregistrés dans le navigateur avec `localStorage`.

## Publier sur GitHub Pages
1. Crée un nouveau dépôt GitHub, par exemple `zellige-tetris`.
2. Ajoute `index.html`, `style.css`, `script.js` et `README.md` à la racine du dépôt.
3. Va dans **Settings → Pages**.
4. Dans **Build and deployment**, choisis **Deploy from a branch**.
5. Sélectionne la branche `main` et le dossier `/ (root)`, puis clique sur **Save**.
6. Après publication, GitHub affichera l'adresse de ton jeu dans la section Pages.

## Note
Les flous sont des points virtuels dans le jeu, sans valeur monétaire réelle. La progression est sauvegardée sur le navigateur et l'appareil utilisés.
