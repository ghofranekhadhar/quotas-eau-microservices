import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { Page, TOAST } from './page.base';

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
  <header><h1>{{ c.title }}</h1>@if (auth.canWrite()) { <button (click)="open()">Ajouter</button> }</header>${TOAST}
  <div class="panel">
    <table>
      <thead><tr>@for (x of c.fields; track x.key) { <th>{{ x.label }}</th> }<th></th></tr></thead>
      <tbody>
        @for (row of rows; track row.id) {
          <tr>
            @for (x of c.fields; track x.key) { <td>{{ show(row, x) }}</td> }
            <td class="actions">@if (auth.canWrite()) { <button class="ghost" (click)="open(row)">Modifier</button> }@if (auth.canWrite()) { <button class="danger" (click)="remove(row)">Supprimer</button> }</td>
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
