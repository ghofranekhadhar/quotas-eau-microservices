import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { ReservoirService } from './services/reservoir.service';
import { DistributionService } from './services/distribution.service';

function erreur(e: any): string {
  const m: string = e?.error?.message ?? (typeof e?.error === 'string' ? e.error : '');
  if (e.status === 409) {
    if (/priority/i.test(m)) return 'Niveau bas : seules les régions de priorité 1 peuvent recevoir de l’eau.';
    if (/critical|critique/i.test(m)) return 'Niveau critique : aucune allocation possible sur ce réservoir.';
    return 'Volume insuffisant ou opération impossible sur ce réservoir.';
  }
  if (e.status === 503) return 'Service Réservoirs indisponible : allocation refusée, les plans existants sont conservés.';
  if (e.status === 404) return 'Élément introuvable.';
  if (e.status === 400) return 'Données invalides : vérifiez le formulaire.';
  return 'Opération impossible. Vérifiez que les services sont démarrés.';
}

abstract class Page {
  api = inject(ReservoirService);
  dist = inject(DistributionService);
  msg = ''; ok = true; loading = true;
  notify(text: string, ok = true) {
    this.msg = text; this.ok = ok;
    setTimeout(() => this.msg = '', 6000);
  }
  fail = (e: any) => { this.loading = false; this.notify(erreur(e), false); };
  pct(r: any) { return r.capacite ? Math.round(r.niveauActuel / r.capacite * 100) : 0; }
  etat(r: any) { return this.pct(r) <= 20 ? 'Critique' : this.pct(r) < 40 ? 'Priorité' : 'Normal'; }
}

const TOAST = `@if (msg) { <div class="toast" [class.bad]="!ok" role="alert">{{ msg }}</div> }`;

@Component({
  imports: [CommonModule],
  template: `
  <header><h1>Tableau de bord</h1><button class="ghost" (click)="load()">Actualiser</button></header>${TOAST}
  @if (loading) { <p class="empty">Chargement…</p> } @else {
    <section class="stats">
      <div>Volume stocké<b>{{ total | number:'1.0-0' }} m³</b></div>
      <div>Attribué<b>{{ attribue() | number:'1.0-0' }} m³</b></div>
      <div>Disponible<b>{{ total - attribue() | number:'1.0-0' }} m³</b></div>
      <div [class.bad]="restrictions.length">Restrictions actives<b>{{ restrictions.length }}</b></div>
    </section>
    <section class="cards">
      @for (r of reservoirs; track r.id) {
        <article [attr.data-etat]="etat(r)">
          <div class="tank"><i [style.height.%]="pct(r)"></i><span>{{ pct(r) }} %</span></div>
          <div>
            <h2>{{ r.nom }}</h2><p>{{ r.localisation }}</p>
            <span class="badge">{{ etat(r) }}</span>
            <dl>
              <dt>Niveau</dt><dd>{{ r.niveauActuel | number:'1.0-0' }} / {{ r.capacite | number:'1.0-0' }} m³</dd>
              <dt>Attribué</dt><dd>{{ attribue(r.id) | number:'1.0-0' }} m³</dd>
              <dt>Disponible</dt><dd>{{ max(r.niveauActuel - attribue(r.id)) | number:'1.0-0' }} m³</dd>
            </dl>
          </div>
        </article>
      } @empty { <p class="empty">Aucun réservoir. Ajoutez-en un dans la page Réservoirs.</p> }
    </section>
  }`
})
export class Dashboard extends Page implements OnInit {
  reservoirs: any[] = []; plans: any[] = []; restrictions: any[] = [];
  total = 0;
  ngOnInit() { this.load(); }
  load() {
    forkJoin([this.api.getAllReservoirs(), this.dist.getAllPlans(), this.dist.getRestrictions()]).subscribe({
      next: ([r, p, x]) => {
        this.reservoirs = r; this.plans = p; this.restrictions = x.filter(v => v.active !== false);
        this.total = r.reduce((s, v) => s + v.niveauActuel, 0); this.loading = false;
      },
      error: this.fail
    });
  }
  attribue(id?: number): number { return this.plans.filter(p => !id || p.reservoirId === id).reduce((s, p) => s + p.volumeAttribue, 0); }
  max(v: number) { return Math.max(0, v); }
}

type Field = { key: string; label: string; type: string };
const f = (key: string, label: string, type = 'number'): Field => ({ key, label, type });
const CONFIG: Record<string, { title: string; one: string; fields: Field[] }> = {
  reservoirs: { title: 'Réservoirs', one: 'réservoir', fields: [f('nom', 'Nom', 'text'), f('localisation', 'Localisation', 'text'), f('capacite', 'Capacité (m³)'), f('niveauActuel', 'Niveau actuel (m³)')] },
  regions: { title: 'Régions', one: 'région', fields: [f('nom', 'Nom', 'text'), f('superficieAgricole', 'Superficie agricole'), f('besoinEau', 'Besoin en eau (m³)'), f('priorite', 'Priorité (1 = la plus haute)')] },
  plans: { title: 'Plans de distribution', one: 'plan', fields: [f('regionId', 'Région', 'select'), f('reservoirId', 'Réservoir', 'select'), f('volumeAttribue', 'Volume attribué (m³)'), f('datePlanifiee', 'Date planifiée', 'datetime-local')] }
};

@Component({
  imports: [CommonModule, FormsModule],
  template: `
  <header><h1>{{ c.title }}</h1><button (click)="open()">Ajouter</button></header>${TOAST}
  <div class="panel">
    <table>
      <thead><tr>@for (x of c.fields; track x.key) { <th>{{ x.label }}</th> }<th></th></tr></thead>
      <tbody>
        @for (row of rows; track row.id) {
          <tr>
            @for (x of c.fields; track x.key) { <td>{{ show(row, x) }}</td> }
            <td class="actions"><button class="ghost" (click)="open(row)">Modifier</button><button class="danger" (click)="remove(row)">Supprimer</button></td>
          </tr>
        }
      </tbody>
    </table>
    @if (!rows.length) { <p class="empty">{{ loading ? 'Chargement…' : 'Aucune donnée. Utilisez « Ajouter ».' }}</p> }
  </div>
  @if (form) {
    <div class="overlay">
      <form #frm="ngForm" (ngSubmit)="save()">
        <h2>{{ form.id ? 'Modifier' : 'Ajouter' }} : {{ c.one }}</h2>${TOAST}
        @for (x of c.fields; track x.key) {
          <label>{{ x.label }}
            @if (x.type === 'select') {
              <select [name]="x.key" [(ngModel)]="form[x.key]" required>
                @for (o of options[x.key]; track o.id) { <option [ngValue]="o.id">{{ o.nom }}</option> }
              </select>
            } @else if (x.type === 'number') { <input type="number" min="0" [name]="x.key" [(ngModel)]="form[x.key]" required> }
            @else if (x.type === 'datetime-local') { <input type="datetime-local" [name]="x.key" [(ngModel)]="form[x.key]" required> }
            @else { <input type="text" [name]="x.key" [(ngModel)]="form[x.key]" required> }
          </label>
        }
        <div class="actions"><button type="button" class="ghost" (click)="form = null">Annuler</button><button [disabled]="frm.invalid">Enregistrer</button></div>
      </form>
    </div>
  }`
})
export class Crud extends Page implements OnInit {
  kind: string = inject(ActivatedRoute).snapshot.data['kind'];
  c = CONFIG[this.kind];
  rows: any[] = []; form: any = null;
  options: Record<string, any[]> = {};
  ngOnInit() {
    this.load();
    if (this.kind === 'plans') {
      this.dist.getAllRegions().subscribe({ next: d => this.options['regionId'] = d, error: this.fail });
      this.api.getAllReservoirs().subscribe({ next: d => this.options['reservoirId'] = d, error: this.fail });
    }
  }
  load() {
    const src: Observable<any[]> = this.kind === 'reservoirs' ? this.api.getAllReservoirs() : this.kind === 'regions' ? this.dist.getAllRegions() : this.dist.getAllPlans();
    src.subscribe({ next: d => { this.rows = d; this.loading = false; }, error: this.fail });
  }
  show(row: any, x: Field) {
    const v = row[x.key];
    if (x.type === 'select') return this.options[x.key]?.find(o => o.id === v)?.nom ?? '…';
    return x.type === 'datetime-local' ? new Date(v).toLocaleString('fr-FR') : v;
  }
  open(row?: any) {
    this.msg = '';
    this.form = row ? { ...row } : {};
    if (row?.datePlanifiee) this.form.datePlanifiee = row.datePlanifiee.slice(0, 16);
  }
  save() {
    const v = this.form, id = v.id;
    const req: Observable<any> =
      this.kind === 'reservoirs' ? (id ? this.api.updateReservoir(id, v) : this.api.createReservoir(v)) :
      this.kind === 'regions' ? (id ? this.dist.updateRegion(id, v) : this.dist.createRegion(v)) :
      (id ? this.dist.updatePlan(id, v) : this.dist.createPlan(v));
    req.subscribe({ next: () => { this.form = null; this.notify('Enregistrement réussi.'); this.load(); }, error: this.fail });
  }
  remove(row: any) {
    if (!confirm(`Supprimer ${row.nom ?? 'ce plan'} ?`)) return;
    const req = this.kind === 'reservoirs' ? this.api.deleteReservoir(row.id) : this.kind === 'regions' ? this.dist.deleteRegion(row.id) : this.dist.deletePlan(row.id);
    req.subscribe({ next: () => { this.notify('Suppression réussie.'); this.load(); }, error: this.fail });
  }
}

@Component({
  imports: [CommonModule, FormsModule],
  template: `
  <header><h1>Mesures de niveau</h1></header>${TOAST}
  <form class="bar" (ngSubmit)="add()">
    <label>Réservoir
      <select name="r" [(ngModel)]="id" (ngModelChange)="history()">
        @for (r of reservoirs; track r.id) { <option [ngValue]="r.id">{{ r.nom }}</option> }
      </select>
    </label>
    <label>Niveau mesuré (m³)<input name="v" type="number" min="0" [(ngModel)]="volume" required></label>
    <button [disabled]="!id || volume === null">Enregistrer la mesure</button>
  </form>
  <div class="panel">
    <table>
      <thead><tr><th>Date</th><th>Volume (m³)</th></tr></thead>
      <tbody>@for (m of mesures; track m.id) { <tr><td>{{ m.dateMesure | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ m.volume | number:'1.0-0' }}</td></tr> }</tbody>
    </table>
    @if (!mesures.length) { <p class="empty">Aucune mesure pour ce réservoir.</p> }
  </div>`
})
export class Mesures extends Page implements OnInit {
  reservoirs: any[] = []; mesures: any[] = [];
  id = 0; volume: number | null = null;
  ngOnInit() {
    this.api.getAllReservoirs().subscribe({ next: d => { this.reservoirs = d; if (d.length) { this.id = d[0].id; this.history(); } }, error: this.fail });
  }
  history() { this.api.getMesuresByReservoir(this.id).subscribe({ next: d => this.mesures = d, error: this.fail }); }
  add() {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
    this.api.addMesure(this.id, { id: 0, reservoirId: this.id, volume: this.volume!, dateMesure: local })
      .subscribe({ next: () => { this.volume = null; this.notify('Mesure enregistrée.'); this.history(); }, error: this.fail });
  }
}
