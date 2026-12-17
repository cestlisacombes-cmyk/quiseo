"""Fabrique les cartes du memory à partir des photos de src/jeux/images.

Une photo par carte, en petit, pour que le jeu charge vite.
À relancer après avoir ajouté ou changé une photo :  python3 scripts/cartes-memory.py
"""
import glob
import os
import unicodedata

from PIL import Image, ImageOps

SOURCE = 'src/jeux/images'
CIBLE = 'src/jeux/cartes'
LARGEUR, HAUTEUR = 300, 400
# Les visages sont souvent dans le haut de la photo, on coupe plutôt le bas.
HAUT = 0.35


def sans_accents(texte):
    return ''.join(c for c in unicodedata.normalize('NFD', texte) if not unicodedata.combining(c))


os.makedirs(CIBLE, exist_ok=True)
for ancien in glob.glob(f'{CIBLE}/*.webp'):
    os.remove(ancien)
for dossier in sorted(glob.glob(f'{SOURCE}/*/')):
    nom = sans_accents(os.path.basename(dossier.rstrip('/'))).lower()
    photos = sorted(f for f in glob.glob(f'{dossier}*') if os.path.isfile(f))
    for i, photo in enumerate(photos, 1):
        image = ImageOps.exif_transpose(Image.open(photo)).convert('RGB')
        carte = ImageOps.fit(image, (LARGEUR, HAUTEUR), Image.LANCZOS, centering=(0.5, HAUT))
        carte.save(f'{CIBLE}/{nom}-{i}.webp', quality=82)
    print(nom, len(photos), 'photos')
