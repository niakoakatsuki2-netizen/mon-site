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

## Mettre le site en ligne gratuitement

- **Netlify Drop** : va sur `https://app.netlify.com/drop` et glisse le dossier `mon-site` dans la page. Pas de compte requis pour un aperçu.
- **GitHub Pages** : crée un dépôt GitHub, ajoute ces fichiers, puis active Pages dans les réglages du dépôt.
- **Cloudflare Pages** : compte gratuit, connecte un dépôt ou envoie le dossier.

Plus tard, tu peux ajouter un nom de domaine, des statistiques ou un formulaire de contact.
