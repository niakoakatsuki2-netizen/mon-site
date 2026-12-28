# Mon site

Base vide, prête à remplir. Tout est en HTML, CSS et JavaScript simples.

## Structure

- `index.html` : page d'accueil vide, avec des emplacements commentés
- `styles.css` : styles et couleurs (change les couleurs dans `:root`)
- `script.js` : JavaScript (vide pour l'instant)
- `README.md` : ce fichier

## Ajouter du contenu

Ouvre `index.html`. Copie le modèle de section commenté dans `<main>` et remplis-le :

```html
<section class="section">
  <h1>Titre</h1>
  <p>Texte.</p>
</section>
```

Pour ajouter une page, copie `index.html` sous un autre nom (ex. `a-propos.html`) et ajoute un lien dans `<nav>`.

## Voir le site sur ton ordinateur

Double-clique sur `index.html`, ou lance dans ce dossier :

```bash
python3 -m http.server 8000
```

Puis ouvre `http://localhost:8000` dans ton navigateur.

## Le site est en ligne (GitHub Pages, gratuit)

Adresse : https://niakoakatsuki2-netizen.github.io/mon-site/

Dépôt : https://github.com/niakoakatsuki2-netizen/mon-site

Après chaque modification, envoie-la sur GitHub pour mettre le site à jour :

```bash
git add -A
git commit -m "Description du changement"
git push
```

Le site en ligne se met à jour tout seul après une minute environ.

Plus tard, tu peux ajouter un nom de domaine, des statistiques ou un formulaire de contact.
