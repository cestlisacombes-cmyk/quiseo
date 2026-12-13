# Quiséo

Une appli entre copains. On allume la caméra, Quiséo reconnaît les copains à l'écran et met un cadre autour de leur tête avec leur prénom. La mascotte s'appelle Kicéo, c'est un tricératops en peluche.

Tout se passe dans le navigateur, les images de la caméra ne sont envoyées nulle part.

## Lancer l'appli

```bash
npm install
npm run dev
```

Pour essayer sur le téléphone, il faut être sur le même wifi et lancer plutôt cette commande.

```bash
npm run dev:telephone
```

Il faut ouvrir l'adresse "Network" affichée dans le terminal. Le navigateur dit que le site n'est pas sûr, c'est normal, le certificat est fait maison.

`npm test` lance les tests et `npm run build` prépare la version à mettre en ligne.

## Activer la reconnaissance

Il faut récupérer deux fichiers dans le Drive, dossier ChipieGang/modele_kiceo, et les mettre dans `public/modeles`.

- `kiceo_visage.onnx`
- `copains.json`

Ensuite on recharge la page. Sans ces fichiers l'appli marche quand même, mais tout le monde est "Inconnu".

Ces fichiers ne vont pas sur GitHub, ils sont dans le `.gitignore`. Les empreintes de visage sont des données personnelles.

## Régler la reconnaissance

En ajoutant `?reglage` à la fin de l'adresse, on voit le score de chaque visage et un curseur qui agrandit la découpe. On garde la valeur qui donne les meilleurs scores et on la met dans `AGRANDISSEMENT`, dans `src/camera/reconnaissance.ts`.

## Les photos prises avec la caméra

On voit les cadres et les prénoms dessus, et on les retrouve toutes dans la Galerie, où on peut trier par personne. Elles sont gardées dans le navigateur, sur l'appareil, et restent là quand on ferme l'appli. Pour les avoir dans la galerie du téléphone, il faut utiliser Partager ou Enregistrer. Elles disparaissent si on efface les données du site.

## Les gestes

Le ✌️ se fait d'une main et il faut le tenir une petite demi-seconde. On entend notre son et Kicéo arrive en bas à droite. Il reste tant qu'on garde la pose.

Pour le 67, il faut monter et descendre les deux mains chacune son tour devant soi. Kicéo fait le 67 aussi, tant qu'on continue.

Pour le scuba, il faut se pincer le nez d'une main et faire des vagues avec l'autre bras. La musique se lance pour toute sa durée, avec une bannière qui dit qui l'a lancé si la personne est reconnue. On peut couper la musique en touchant "Scuba en cours".

Si Kicéo est à l'écran quand on prend une photo, il est dessus. Le bouton Gestes permet de l'enlever des photos, ou de couper un geste.

Le 67 et le scuba utilisent la position du corps, le ✌️ celle des mains. Les réglages sont en haut de `src/gestes/six7.ts` et `src/gestes/scuba.ts`. Avec `?reglage` dans l'adresse, on voit les chiffres du 67 en direct.

Les sons sont dans `public/sons`. Pour en changer un, il suffit de remplacer le fichier en gardant son nom.

## Ajouter un copain au générique

Les prénoms et les phrases sont dans `src/copains.ts`. Le nom à gauche doit être le même que dans `copains.json`, c'est ce qui met les bons accents sur les cadres de la caméra.

## Où j'en suis

- [x] Thème, écran de chargement et accueil avec Kicéo en 3D
- [x] Caméra, détection des visages et cadres
- [x] Code de la reconnaissance, à régler avec les vrais fichiers
- [x] Générique des copains
- [x] Appareil photo avec retardateur et galerie
- [x] Le signe du gang, le 67 et le scuba
- [ ] Les autres gestes, comme le coucou et le coeur
- [ ] Mini-jeux, en commençant par le morpion
- [ ] Écran du score
- [ ] Installation sur téléphone et mise en ligne
