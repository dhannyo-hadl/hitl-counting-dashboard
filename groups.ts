import { SPECIES } from "./species"

export const GROUP_ORDER = [
  "Diatoms",
  "Dinoflagellates",
  "Cyanobacteria",
  "Green algae",
  "Euglenoids",
  "Cryptophytes",
  "Haptophytes",
  "Chrysophytes",
  "Raphidophytes",
  "Ciliates",
  "Amoebozoa",
  "Choanoflagellates",
  "Rotifers & Metazoa",
  "Other",
] as const

export type Group = (typeof GROUP_ORDER)[number]

const GENUS_TO_GROUP: Record<string, Group> = {
  // Diatoms (Bacillariophyta)
  Cerataulina: "Diatoms",
  Skeletonema: "Diatoms",
  Chaetoceros: "Diatoms",
  Phaeodactylum: "Diatoms",
  Cymbella: "Diatoms",
  Eunotia: "Diatoms",
  Amphiprora: "Diatoms",
  Pinnularia: "Diatoms",
  Navicula: "Diatoms",
  Bacteriastrum: "Diatoms",
  Synedra: "Diatoms",
  Fragilaria: "Diatoms",
  Coscinodiscus: "Diatoms",
  Nitzschia: "Diatoms",
  Nitzchia: "Diatoms",
  Amphora: "Diatoms",
  "Pseudo-Nitzschia": "Diatoms",
  Rhizosolenia: "Diatoms",
  Climacosphenia: "Diatoms",
  Eucampia: "Diatoms",
  Leptocylindrus: "Diatoms",
  Gomphonema: "Diatoms",
  Thalassiosira: "Diatoms",

  // Dinoflagellates
  Gymnodinium: "Dinoflagellates",
  Peridinium: "Dinoflagellates",
  Prorocentrum: "Dinoflagellates",
  Heterocapsa: "Dinoflagellates",
  Karenia: "Dinoflagellates",
  Gonyaulax: "Dinoflagellates",
  Amphidinium: "Dinoflagellates",
  Scrippsiella: "Dinoflagellates",
  Gyrodinium: "Dinoflagellates",
  Oxyrrhis: "Dinoflagellates",

  // Cyanobacteria
  Oscillatoria: "Cyanobacteria",
  Microcystis: "Cyanobacteria",
  Spirulina: "Cyanobacteria",
  Anabaena: "Cyanobacteria",
  Merismopedia: "Cyanobacteria",
  Pseudoanabaena: "Cyanobacteria",
  Aphanocapsa: "Cyanobacteria",
  Chroococcus: "Cyanobacteria",
  Coelosphaerium: "Cyanobacteria",
  Pleurocapsa: "Cyanobacteria",
  Lyngbya: "Cyanobacteria",
  Stigonema: "Cyanobacteria",
  Hyella: "Cyanobacteria",
  Gomphosphaeria: "Cyanobacteria",
  Apanothece: "Cyanobacteria",

  // Green algae (Chlorophyta)
  Chlorella: "Green algae",
  Chlamydomonas: "Green algae",
  Pyramimonas: "Green algae",
  Tetraselmis: "Green algae",
  Oocystis: "Green algae",
  Dictyosphaerium: "Green algae",
  Microspora: "Green algae",
  Tetraedron: "Green algae",
  Closterium: "Green algae",
  Scenedesmus: "Green algae",
  Dunaliella: "Green algae",
  Bracteacoccus: "Green algae",
  Radiosphaera: "Green algae",
  Golenkinia: "Green algae",

  // Euglenoids
  Euglena: "Euglenoids",
  Entosiphon: "Euglenoids",
  Anisonema: "Euglenoids",
  Phacus: "Euglenoids",
  Heteronema: "Euglenoids",
  Trachelomonas: "Euglenoids",
  Bodo: "Euglenoids",

  // Cryptophytes
  Hemiselmis: "Cryptophytes",
  Cryptomonas: "Cryptophytes",
  Chilomonas: "Cryptophytes",

  // Haptophytes
  Chrysochromulina: "Haptophytes",
  Prymnesium: "Haptophytes",

  // Chrysophytes
  Ochromonas: "Chrysophytes",
  Chromulina: "Chrysophytes",

  // Raphidophytes
  Heterosigma: "Raphidophytes",

  // Ciliates
  Cyclidium: "Ciliates",
  Strombidium: "Ciliates",
  Euplotes: "Ciliates",
  Zoothamnium: "Ciliates",
  Coleps: "Ciliates",
  Glaucoma: "Ciliates",
  Litonotus: "Ciliates",
  Acineta: "Ciliates",
  Climacostomum: "Ciliates",
  Chilodonella: "Ciliates",
  Pseudovorticella: "Ciliates",
  Vorticella: "Ciliates",
  Mesodinium: "Ciliates",
  Tintinnopsis: "Ciliates",
  Lithotrichon: "Ciliates",
  Epistylis: "Ciliates",
  Stylonychia: "Ciliates",
  Askenesia: "Ciliates",
  Diophrys: "Ciliates",

  // Amoebozoa
  Amoeba: "Amoebozoa",
  Centrophyxis: "Amoebozoa",
  Vampirella: "Amoebozoa",
  Vampyrella: "Amoebozoa",
  Actynophrys: "Amoebozoa",
  Actinophrys: "Amoebozoa",

  // Choanoflagellates
  Desmarella: "Choanoflagellates",
  Salpingoeca: "Choanoflagellates",

  // Rotifers & Metazoa
  Mytilina: "Rotifers & Metazoa",
  Brachionus: "Rotifers & Metazoa",
  Dicranophorus: "Rotifers & Metazoa",
  Asplanchna: "Rotifers & Metazoa",
  Trichocerca: "Rotifers & Metazoa",
  Epiphanes: "Rotifers & Metazoa",
  Euchlanis: "Rotifers & Metazoa",
  Nauplius: "Rotifers & Metazoa",
  Strongyloides: "Rotifers & Metazoa",
  Ichtyobodo: "Rotifers & Metazoa",
}

export function groupOf(species: string): Group {
  const first = species.split(" ")[0]
  return GENUS_TO_GROUP[first] ?? "Other"
}

export const SPECIES_BY_GROUP: Record<Group, string[]> = (() => {
  const out = {} as Record<Group, string[]>
  for (const g of GROUP_ORDER) out[g] = []
  for (const s of SPECIES) out[groupOf(s)].push(s)
  return out
})()
