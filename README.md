# Pixel libre

Toile de pixels infinie. Chaque visiteur crée un compte (nom de compte + mot de
passe), dessine, et son nom de compte est attaché à chaque pixel. Tous les
visiteurs voient la même toile en direct.

## Adresse

https://niakoakatsuki2-netizen.github.io/mon-site/

## Structure

- `index.html` : page d'accueil (menu des plateformes) et canevas
- `styles.css` : styles de l'interface
- `script.js` : dessin, zoom, déplacement, comptes, discussion anonyme, enregistrement
- `config.js` : adresse et clé publique du stockage en ligne (Supabase)
- `supabase-setup.sql` : script SQL de la table `pixels` (déjà exécuté)
- `accounts-setup.sql` : script SQL des comptes et de la protection des pixels
  (déjà exécuté)
- `chat-setup.sql` : script SQL des salons et des messages de la discussion
  anonyme (déjà exécuté)
- `souvenirs-setup.sql` : script SQL des amis, du tableau des souvenirs et du
  stockage des photos et des sons (déjà exécuté)
- `html-setup.sql` : script SQL des pages HTML (déjà exécuté)
- `creativite-setup.sql` : script SQL des logos des expériences du panneau de
  créativité (déjà exécuté)
- `ameliorations-setup.sql` : script SQL des réactions sur les souvenirs, du
  changement de mot de passe, du compteur de pixels et des repères partagés
  (déjà exécuté)
- `README.md` : ce fichier

## Comment ça marche

- **Menu des plateformes** : à l'arrivée, le site (Platfull, « Le réseau social
  créé par vous. ») affiche un tableau de bord fixe sur toute la fenêtre, en
  trois colonnes : à gauche le titre et les plateformes (Pixel, Discussion
  anonyme, Le tableau des souvenirs) avec le compte ; au centre la recherche
  et la liste des expériences ; à droite le panneau de créativité et les amis.
  Chaque colonne défile seule si son contenu dépasse, la page ne bouge pas
  (sur téléphone, les colonnes se placent l'une sous l'autre). On y trouve les plateformes disponibles :
  « Pixel » (la toile), « Discussion anonyme », « Le tableau des souvenirs »,
  une barre de recherche des expériences publiées, puis un bouton
  « Panneau de créativité ».
  Le compte est pour tout le site : la fenêtre de compte s'ouvre dès
  l'arrivée (avant le choix de la plateforme) et le compte sert pour toutes
  les plateformes. Un bouton de compte est aussi dans le menu.
  Le bouton « Plateformes » en haut à gauche ramène au menu.
- **Expériences sur la page d'accueil** : la page de bienvenue affiche toutes
  les expériences publiées (les plus récentes en premier) en blocs, dans le
  même style que les cartes des plateformes, dans une zone à hauteur fixe avec
  sa propre barre de défilement : la page d'accueil ne s'allonge pas. Chaque
  bloc montre le logo, le nom, l'auteur, la date et « Ouvrir → ». Un clic
  ouvre l'expérience. La barre de recherche filtre ces blocs par nom ou par
  pseudo de l'auteur (sans tenir compte des accents) ; quand elle est vide,
  tous les blocs sont affichés.
- **Menu latéral** : le bouton « Menu » en haut à droite ouvre un panneau qui
  glisse depuis le côté droit. Il contient « Panneau de créativité », les
  plateformes, le compte et « Amis » (qui ramène au menu, sur la recherche
  d'amis). Un clic sur le fond ou la touche Échap le referme.
- **Amis (dans le menu d'accueil)** : avec un compte, on peut chercher
  d'autres comptes par leur pseudo, leur envoyer une demande d'ami (une seule
  demande toutes les 5 secondes), accepter ou refuser les demandes reçues, et
  retirer un ami. Les amis servent à écrire des lettres secrètes sur le
  tableau des souvenirs.
- **Le tableau des souvenirs** : un tableau infini (comme Pixel) pour
  accrocher des souvenirs. Il faut un compte pour ajouter un souvenir.
  Les outils du haut :
  - « Curseur » : cliquer sur un trait de crayon ou sur un souvenir pour
    l'ouvrir (photo en grand, texte du post-it, lecture du son, ouverture
    d'une lettre). Une fenêtre s'ouvre avec le bouton « Supprimer » si le
    souvenir ou le trait est à toi (le trait s'illumine quand on le survole).
  - « Crayon » : dessiner à main levée avec un trait blanc lumineux.
  - « Photo » : envoyer une photo (JPG, PNG, WEBP ou GIF, sans limite de taille
    dans le site ; seule la limite du serveur Supabase s'applique). Elle est
    affichée comme un polaroïd.
  - « Post-it » : écrire un texte (300 caractères max) sur un post-it coloré.
  - « Lettre » : écrire une lettre à un ami. Seul cet ami peut l'ouvrir ; les
    autres voient une enveloppe scellée.
  - « Son » : envoyer un fichier son (MP3, WAV, OGG, M4A, WEBM ou AAC, sans
    limite de taille dans le site).
  - « Micro » : enregistrer un vocal (20 s max) avec le micro du navigateur.
  Chaque souvenir a une inclinaison (« Inclinaison » de -30° à +30°, ou
  « Au hasard ») pour un rendu plus humain. Clic droit ou Espace + glisser :
  déplacer le tableau ; molette, boutons + / − ou touches + / − : zoomer ;
  « Recentrer » : revenir au départ. Le tableau se met à jour toutes les
  3 secondes environ. Chaque personne peut supprimer ses propres souvenirs
  (un administrateur peut tous les supprimer).
- **Discussion anonyme** : il faut un compte pour y aller (sans compte, la
  fenêtre de compte s'ouvre, puis on entre après s'être connecté).
  On crée un salon avec un nom (3 à 24 caractères)
  et un code secret (4 à 32 caractères). Pour inviter quelqu'un, il faut lui
  donner le nom et le code du salon ; il choisit « Rejoindre un salon ».
  Le navigateur retient les salons déjà visités (« Mes salons ») avec leur
  code, pour ce compte : un clic sur le salon permet d'y retourner sans
  retaper le code. Si le salon n'existe plus, il disparaît de la liste.
  Dans le salon, on apparaît sous un surnom au hasard (« Anonyme 123 ») :
  les autres ne voient pas le nom du compte. Les messages sont lus toutes
  les 3 secondes environ. Un salon sans activité depuis 7 jours est supprimé
  avec ses messages. Les codes des salons sont chiffrés (bcrypt).
  Pour ajouter une plateforme plus tard : ajouter une carte avec
  `data-platform="nom"` dans `#platform-menu` (index.html) et traiter ce nom
  dans `enterPlatform` (script.js).
- **Panneau de créativité** : un tableau de bord qui rassemble les
  expériences publiées (les tiennes en premier, puis celles des autres).
  Chaque carte montre le logo (ou l'initiale du nom), le nom, l'auteur et la
  date, avec les boutons « Ouvrir » et « Supprimer » (seul l'auteur ou un
  administrateur peut supprimer). Le bouton « + Poster une nouvelle
  expérience » ouvre une fenêtre : un nom (60 caractères max), un logo
  facultatif (PNG, JPG, WEBP ou GIF, gardé avec l'expérience) et un fichier
  `.html` ou `.htm`, sans limite de taille dans le site. Un compte est obligatoire pour
  poster. L'expérience s'affiche dans un grand cadre isolé (`iframe` avec
  `sandbox`), sous la barre du site : « Plateformes » et « Quitter
  l'expérience » permettent de sortir quand on veut (on revient alors au
  panneau de créativité). Le code et le logo sont gardés dans la table
  `html_pages` (pas dans le stockage de fichiers). Les scripts des
  expériences marchent dans le cadre, mais elles ne peuvent pas lire le
  compte ni les données de Platfull.
- **Stockage partagé (Supabase, offre gratuite)** : les pixels, les comptes,
  les sessions, les salons, les amis et les souvenirs (textes et dessins) sont
  enregistrés dans le projet Supabase `mon-site` et diffusés aux autres
  visiteurs. Les photos et les sons sont dans le dossier de stockage
  `souvenirs` (public, sans limite de taille dans le site ; la limite du
  tableau de bord Supabase s'applique encore).
  - Tableau de bord : https://supabase.com/dashboard/project/ylpljjcjhpjwcmbsihnl
  - Les mots de passe de la base et du compte admin sont dans les fichiers
    `.supabase-db-password` et `.admin-password` (ne pas les partager ni les
    envoyer sur GitHub).
  - `config.js` contient l'URL du projet et la clé publique `publishable`.
    Ces valeurs sont normales à rendre publiques. Les écritures passent
    seulement par des fonctions SQL qui vérifient le compte connecté.
  - Un projet Supabase gratuit se met en pause après une semaine sans visite.
    Il suffit de le réactiver depuis le tableau de bord.
- **Comptes** : inscription avec un nom de compte (3 à 24 caractères : lettres,
  chiffres, `_` ou `-`) et un mot de passe (6 caractères minimum). Les mots de
  passe sont chiffrés (bcrypt) et ne sont jamais lisibles. La session reste
  ouverte 30 jours dans le navigateur.
- **Protection des pixels** : il faut être connecté pour dessiner. Un compte
  peut modifier ou effacer seulement ses propres pixels. Les autres visiteurs
  voient un message « Ce pixel appartient à … ».
- **Administrateur** : le compte `nils` est administrateur. Il peut effacer ou
  modifier les pixels de tout le monde. Pour changer son mot de passe ou créer
  un autre admin, il suffit de modifier la table `accounts` dans Supabase.
- **Sans configuration** (`config.js` vide) : le site repasse en « mode local ».
- **Réactions sur les souvenirs** : dans la fenêtre d'un souvenir (photo,
  post-it, son ou dessin), deux boutons ❤️ et 👍 permettent de réagir. Un clic
  ajoute la réaction, un second clic la retire ; on ne peut en avoir qu'une par
  souvenir. Les nombres sont visibles sur le tableau, au-dessus de chaque
  souvenir. Il faut un compte pour réagir. Les lettres n'ont pas de réaction.
- **Repères partagés (waypoints)** : sur la toile Pixel, le bouton « Repère »
  ouvre un panneau pour poser un point nommé (30 caractères max) au centre de
  l'écran. Tous les visiteurs voient les repères de tout le monde sur la toile,
  avec leur nom et celui de leur auteur. Le panneau liste tous les repères :
  « Aller » recentre la vue sur l'un d'eux, « Supprimer » retire les siens (un
  administrateur peut tous les retirer). Chaque compte peut poser 30 repères au
  plus, avec 2 secondes entre deux. Les repères arrivent en direct.
- **Compteur de pixels** : en haut à gauche de la toile, un petit panneau
  affiche ton nombre de pixels, le total et le classement des 10 premiers.
  Il se met à jour toutes les 15 secondes environ.
- **Changement de mot de passe** : dans la fenêtre de compte (bouton avec ton
  pseudo), « Changer mon mot de passe » demande l'ancien mot de passe puis le
  nouveau (6 caractères minimum).
- **Notifications** : quand tu reçois une demande d'ami, un petit chiffre rouge
  apparaît sur le bouton « Menu » et sur « Amis » dans le menu latéral. Il
  s'efface dès que la demande est acceptée ou refusée (vérification toutes les
  20 secondes).
- **Photos compressées** : avant l'envoi sur le tableau, une photo est réduite
  dans le navigateur (1600 pixels au plus grand côté, qualité 0,82). Les GIF ne
  changent pas, pour garder l'animation.
- **Sans configuration** (`config.js` vide) : le site repasse en « mode local ».
  Les pixels restent alors dans le navigateur de chaque personne.

## Utilisation

- Clic gauche (ou glisser) : dessiner ; Gomme : effacer un pixel.
- Clic droit, molette enfoncée ou Espace + glisser : déplacer la toile.
- Molette ou touches + / - : zoomer ; touche 0 ou « Recentrer » : revenir au départ.
- Survoler un pixel : voir son auteur et ses coordonnées.
- Bouton en haut à droite : créer un compte, se connecter, voir son compte ou
  se déconnecter.

## Mettre le site à jour

```bash
git add -A
git commit -m "Description du changement"
git push
```

Le site en ligne se met à jour seul après une minute environ. Si tu changes
`styles.css`, `config.js` ou `script.js`, augmente aussi le numéro `?v=19`
dans `index.html` pour que les navigateurs prennent la nouvelle version.
