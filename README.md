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

Quand quelqu'un fait ✌️ devant la caméra pendant une petite demi-seconde, on entend notre son et Kicéo arrive en bas à droite. Il reste tant qu'on garde la pose. Pour relancer le son, il faut baisser la main puis recommencer.

Pour le 67, il faut mettre les deux mains devant soi et les monter et descendre chacune son tour. Kicéo fait le 67 aussi, tant qu'on continue. Les réglages de la détection sont en haut de `src/gestes/six7.ts`.

Si on prend une photo à ce moment-là, Kicéo est dessus. Le bouton Gestes permet de l'enlever des photos, ou de couper un geste complètement.

Le son du ✌️ est dans `public/sons/sonchipigang.wav`. Pour le changer, il suffit de remplacer le fichier.

## Ajouter un copain au générique

Les prénoms et les phrases sont dans `src/copains.ts`. Le nom à gauche doit être le même que dans `copains.json`, c'est ce qui met les bons accents sur les cadres de la caméra.

## Où j'en suis

- [x] Thème, écran de chargement et accueil avec Kicéo en 3D
- [x] Caméra, détection des visages et cadres
- [x] Code de la reconnaissance, à régler avec les vrais fichiers
- [x] Générique des copains
- [x] Appareil photo avec retardateur et galerie
- [x] Le signe du gang et le 67
- [ ] Les autres gestes, comme le scuba
- [ ] Mini-jeux, en commençant par le morpion
- [ ] Écran du score
- [ ] Installation sur téléphone et mise en ligne
