import { inject } from '@angular/core';
import { ReservoirService } from '../services/reservoir.service';
import { DistributionService } from '../services/distribution.service';
import { AuthService } from '../services/auth.service';

export function erreur(e: any): string {
  const m: string = e?.error?.message ?? (typeof e?.error === 'string' ? e.error : '');
  if (e.status === 409) {
    if (/priority/i.test(m)) return 'Niveau bas : seules les régions de priorité 1 peuvent recevoir de l’eau.';
    if (/critical|critique/i.test(m)) return 'Niveau critique : aucune allocation possible sur ce réservoir.';
    return 'Volume insuffisant ou opération impossible sur ce réservoir.';
  }
  if (e.status === 503) return 'Service Réservoirs indisponible : allocation refusée, les plans existants sont conservés.';
  if (e.status === 404) return 'Élément introuvable.';
  if (e.status === 400) return m || 'Données invalides : vérifiez le formulaire.';
  if (e.status === 401) return 'Authentification requise. Veuillez vous connecter.';
  if (e.status === 403) return 'Accès refusé : droits insuffisants pour cette opération.';
  return 'Opération impossible. Vérifiez que les services sont démarrés.';
}

export abstract class Page {
  api = inject(ReservoirService);
  dist = inject(DistributionService);
  auth = inject(AuthService);
  msg = ''; ok = true; loading = true;
  notify(text: string, ok = true) {
    this.msg = text; this.ok = ok;
    setTimeout(() => this.msg = '', 6000);
  }
  fail = (e: any) => { this.loading = false; this.notify(erreur(e), false); };
  pct(r: any) { return r.capacite ? Math.round(r.niveauActuel / r.capacite * 100) : 0; }
  etat(r: any) { return this.pct(r) <= 20 ? 'Critique' : this.pct(r) < 40 ? 'Priorité' : 'Normal'; }
}

export const TOAST = `@if (msg) { <div class="toast" [class.bad]="!ok" role="alert">{{ msg }}</div> }`;
