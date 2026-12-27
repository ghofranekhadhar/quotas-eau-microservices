export interface Reservoir {
  id: number;
  nom: string;
  localisation: string;
  capacite: number;
  niveauActuel: number;
}

export interface MesureNiveau {
  id: number;
  reservoirId: number;
  volume: number;
  dateMesure: string;
}
