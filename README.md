# Pixel libre

Toile de pixels infinie. Chaque visiteur entre un pseudo, dessine, et le nom
du dessinateur est attaché à chaque pixel. Tous les visiteurs voient la même
toile en direct.

## Adresse

https://niakoakatsuki2-netizen.github.io/mon-site/

## Structure

- `index.html` : page du canevas
- `styles.css` : styles de l'interface
- `script.js` : dessin, zoom, déplacement, pseudo, enregistrement
- `config.js` : adresse et clé publique du stockage en ligne (Supabase)
- `supabase-setup.sql` : script SQL de la table `pixels` (déjà exécuté)
- `README.md` : ce fichier

## Comment ça marche

- **Stockage partagé (Supabase, offre gratuite)** : les pixels sont enregistrés
  dans la table `pixels` du projet Supabase `mon-site` et diffusés en direct
  aux autres visiteurs.
  - Tableau de bord : https://supabase.com/dashboard/project/ylpljjcjhpjwcmbsihnl
  - Le mot de passe de la base est dans le fichier `.supabase-db-password`
    (ne pas le partager ni l'envoyer sur GitHub).
  - `config.js` contient l'URL du projet et la clé publique `publishable`.
    Ces valeurs sont normales à rendre publiques : la sécurité est assurée par
    les règles RLS de la table (couleur valide, pseudo de 1 à 24 caractères).
  - Un projet Supabase gratuit se met en pause après une semaine sans visite.
    Il suffit de le réactiver depuis le tableau de bord.
- **Sans configuration** (`config.js` vide) : le site repasse en « mode local ».
  Les pixels restent alors dans le navigateur de chaque personne.

## Utilisation

- Clic gauche (ou glisser) : dessiner ; Gomme : effacer un pixel.
- Clic droit, molette enfoncée ou Espace + glisser : déplacer la toile.
- Molette ou touches + / - : zoomer ; touche 0 ou « Recentrer » : revenir au départ.
- Survoler un pixel : voir son auteur et ses coordonnées.
- Bouton « Pseudo » : changer de pseudo à tout moment.

## Mettre le site à jour

```bash
git add -A
git commit -m "Description du changement"
git push
```

Le site en ligne se met à jour seul après une minute environ. Si tu changes
`styles.css`, `config.js` ou `script.js`, augmente aussi le numéro `?v=2`
dans `index.html` pour que les navigateurs prennent la nouvelle version.
