type Fiche = { prenom: string; phrase: string }

/** La bande, dans l'ordre du générique. La clé est le nom utilisé dans copains.json. */
export const BANDE: Record<string, Fiche> = {
  kiceo: { prenom: 'Kicéo', phrase: 'Gros bébé officiel de Chipie Gang' },
  melanie: { prenom: 'Mélanie', phrase: 'Professeure officielle de Chipie Gang' },
  lisa: { prenom: 'Lisa', phrase: 'Kk officielle de Chipie Gang' },
  adrien: {
    prenom: 'Adrien',
    phrase: 'Blind testeur officiel de Chipie Gang',
  },
  elouan: {
    prenom: 'Elouan',
    phrase: 'Anti-chaussettes officiel de Chipie Gang',
  },
  jeremie: { prenom: 'Jérémie', phrase: 'Fournisseur de produit à bulles officiel de Chipie Gang' },
  lucien: {
    prenom: 'Lucien',
    phrase: 'Créateur de la pose ✌️😗 officiel de Chipie Gang',
  },
  victor: { prenom: 'Victor', phrase: 'Photographe officiel de Chipie Gang' },
  mael: {
    prenom: 'Maël',
    phrase: 'Gingembreur officiel de Chipie Gang',
  },
  evan: { prenom: 'Evan', phrase: 'Codeur sur Geany officiel de Chipie Gang' },
}

/** Le prénom avec ses accents, à partir du nom de copains.json. */
export const prenom = (nom: string) =>
  BANDE[nom]?.prenom ?? nom.charAt(0).toUpperCase() + nom.slice(1)
