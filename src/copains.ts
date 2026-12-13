type Fiche = { prenom: string; phrase: string }

/** La bande, dans l'ordre du générique. La clé est le nom utilisé dans copains.json. */
export const BANDE: Record<string, Fiche> = {
  kiceo: { prenom: 'Kicéo', phrase: 'Gros bébé' },
  melanie: { prenom: 'Mélanie', phrase: 'Écrit beaucoup de lapus' },
  lisa: { prenom: 'Lisa', phrase: 'Maman de Kicéo' },
  adrien: {
    prenom: 'Adrien',
    phrase: "Carry les blind tests en donnant le nom + artiste + année + album d'une chanson",
  },
  elouan: {
    prenom: 'Elouan',
    phrase: 'Se balade en chaussures de sport trouées sans chaussettes',
  },
  jeremie: { prenom: 'Jérémie', phrase: 'Fan absolu du produit à bulles' },
  lucien: {
    prenom: 'Lucien',
    phrase: 'Vole les téléphones pour faire des selfies (créateur de la pose ✌️😗)',
  },
  victor: { prenom: 'Victor', phrase: 'Photographe officiel du groupe' },
  mael: {
    prenom: 'Maël',
    phrase: "Intelligent mais a besoin qu'on lui explique les choses très longtemps",
  },
  evan: { prenom: 'Evan', phrase: 'Quasi-major de promo tous les semestres impairs' },
}

/** Le prénom avec ses accents, à partir du nom de copains.json. */
export const prenom = (nom: string) =>
  BANDE[nom]?.prenom ?? nom.charAt(0).toUpperCase() + nom.slice(1)
