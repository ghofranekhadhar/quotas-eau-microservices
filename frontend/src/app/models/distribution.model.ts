export interface Region {
  id: number;
  nom: string;
  superficieAgricole: number;
  besoinEau: number;
  priorite: number;
}

export interface PlanDistribution {
  id: number;
  regionId: number;
  reservoirId: number;
  volumeAttribue: number;
  datePlanifiee: string;
}

export interface RestrictionReservoir {
  id: number;
  reservoirId: number;
  active: boolean;
  raison: string;
  dateCreation: string;
  dateUndone?: string;
}
