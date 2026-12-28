# Pixel libre

Toile de pixels infinie. Chaque visiteur entre un pseudo, dessine, et le nom
du dessinateur est attaché à chaque pixel.

## Adresse

https://niakoakatsuki2-netizen.github.io/mon-site/

## Structure

- `index.html` : page du canevas
- `styles.css` : styles de l'interface
- `script.js` : dessin, zoom, déplacement, pseudo, enregistrement
- `config.js` : adresse et clé du stockage en ligne (Supabase)
- `supabase-setup.sql` : script SQL à lancer une fois dans Supabase
- `README.md` : ce fichier

## Comment ça marche

- **Sans configuration** (`config.js` vide) : le site fonctionne en « mode local ».
  Les pixels restent dans le navigateur de chaque personne.
- **Avec Supabase** : les pixels sont partagés entre tous les visiteurs en direct.
  C'est le mode prévu pour le site en ligne.

## Stockage partagé (Supabase, gratuit)

1. Créer un projet sur https://supabase.com (offre Free, sans carte bancaire).
2. Dans **SQL Editor**, exécuter le contenu de `supabase-setup.sql`.
3. Dans **Project Settings > API Keys**, copier l'URL du projet et la clé
   `anon public`, puis les coller dans `config.js`.
4. Envoyer les fichiers sur GitHub : le site partagé est en ligne.

Note : un projet Supabase gratuit se met en pause après une semaine sans
visite. Il suffit alors de le réactiver depuis le tableau de bord Supabase.

## Mettre le site à jour

```bash
git add -A
git commit -m "Description du changement"
git push
```

Le site en ligne se met à jour seul après une minute environ.
