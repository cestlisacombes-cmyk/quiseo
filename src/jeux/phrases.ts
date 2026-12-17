import { BANDE } from '../copains'

export type Phrase = { texte: string; auteur: string }

/** Ce que chacun a vraiment dit, recopié tel quel. La clé est le nom utilisé dans copains.json. */
const DITES: Record<string, string[]> = {
  melanie: [
    "en fait x c'est juste x",
    'Le lapus',
    "l'omelette cest vraiment la pris creation de l'homme et les betrave je pense cest juste lodeur des enfers",
    'culotte tas fait la meme il y a 2 min',
    "mettre la charité avant l'hopital",
  ],
  lisa: [
    'Genre je viens ce soir et tu installes valo ou lol ????',
    "20% c'est juste si godin a décidé d'être un enculé ou non",
    'je viens de me faire kk dessus',
    'doggy talents #fandefrigieletfluffyavanttout',
    'pch pch pch je vous en conjure',
  ],
  victor: [
    'Tkt c’est pareil mais avec des cochons dinde et des taupes au lieu que ce soit des humains',
    'Qui est assez sadique selon toi ?',
    "Les places de concert on s'en fout",
    'Tu m’achètes des obligations pour je sois en capacité de financement ?',
    'J’ai pas cours mardi btw',
  ],
  adrien: [
    "c'est dans notre galère que la go Antou nous a quittés oh",
    "tfaçons jsuis tellement lent que j'aurais même pas eu le temps de le commencer",
    'A côté de Tatie Mireille et Prince Ali',
    'Faites le questionnaire de satisfaction de Tchoupi Tunnelmachine',
    'Cachez les yeux à Kicéo svp il doit pas lire ça',
  ],
  elouan: [
    "J'trouve pas mes clés de voiture elles sont NULLE PART",
    'Go être commes les vidéos des soeurs qui maquille les frères',
    'La charrue qui se moque des boeufs',
    'Tu pollues le tchat de conversation',
    "C'est pas des points fictif qui vont modéliser ma vision de toi",
  ],
  lucien: [
    'demande à claude à quelle heure on mange',
    'Commet ça pose de gros daron ?',
    'je vais cliqué sur "culot" tu vas voir',
    'on smash ta mère ?',
    'Kk sur la chemise à Marine du rendu',
  ],
  jeremie: [
    'puis boh il doit etre bresilien',
    "il m'en reste sur le coin de la bouche quoi",
    'qui met le paf qui met pas le paf',
    'moi je mange je suis gourmand carrre',
    'Je voulais écrire : grogu sous ia',
  ],
  evan: [
    "A ce niveau y a qu'une explication",
    "A bah merci pour le rappel j'avais oublié le 1v1 eco",
    'Tu te gare par dessus lui en vrai',
    'Bon bah je suis anglais',
    'Minimiser le temps passer à réviser les maths pour avoir 12/20',
  ],
  mael: [
    'Vous en pensez quoi de ma signature ?',
    'On me chope a quimper',
    'Mais met un AirTag sur t’es clef par pitié',
    'Tu préfère : ne plus jouer a lol ou regarder one piece',
    'acheter ce livre de françois merciol',
  ],
}

export const PHRASES: Phrase[] = Object.entries(DITES).flatMap(([auteur, textes]) =>
  textes.map((texte) => ({ texte, auteur })),
)

/** Tire les phrases dans le désordre, sans en revoir une avant d'avoir vu toutes les autres. */
export class Pioche {
  private tas: Phrase[] = []

  tirer(): Phrase {
    if (!this.tas.length) {
      this.tas = [...PHRASES]
      for (let i = this.tas.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[this.tas[i], this.tas[j]] = [this.tas[j], this.tas[i]]
      }
    }
    return this.tas.pop()!
  }
}

/** Sans majuscules, accents ni espaces : "  maël " et "Mael" sont pareils. */
const simplifier = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')

/** Vrai si le prénom écrit est celui de l'auteur. */
export const bonPrenom = (ecrit: string, auteur: string) =>
  simplifier(ecrit) !== '' &&
  [auteur, BANDE[auteur]?.prenom ?? auteur].some((p) => simplifier(p) === simplifier(ecrit))

export type Verdict = 'gagne' | 'trop' | 'faux' | 'personne'

/** Ce qu'on pense des copains reconnus devant la caméra, quand il fallait montrer l'auteur seul. */
export function juger(reconnus: string[], auteur: string): Verdict {
  const differents = [...new Set(reconnus)]
  if (!differents.length) return 'personne'
  if (!differents.includes(auteur)) return 'faux'
  return differents.length === 1 ? 'gagne' : 'trop'
}
