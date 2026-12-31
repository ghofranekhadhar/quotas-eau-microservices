import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Page, TOAST } from './page.base';

// Plans de distribution avec recherche, filtres, tri et pagination
@Component({
  selector: 'app-plans-page',
  imports: [CommonModule, FormsModule],
  template: `
  <header><div><h1>Plans de distribution</h1><p class="sub">Planification et suivi des allocations</p></div>@if (auth.canWrite()) { <button (click)="open()">Ajouter</button> }</header>${TOAST}
  <div class="gestion">
    <div class="metrics">
      <span>Nombre de plans <b>{{ rows.length }}</b></span>
      <span>Volume total <b>{{ volumeTotal | number:'1.0-0' }} m³</b></span>
      <span>Prochaine distribution <b>{{ prochaineDate || 'Aucune' }}</b></span>
    </div>
    <div class="toolbar">
      <input type="search" placeholder="Chercher région ou réservoir…" [(ngModel)]="q" (ngModelChange)="filtrer()">
      <div class="filtres">
        @for (f of [{id: 'T', label: 'Tous'}, {id: 'V', label: 'À venir'}, {id: 'P', label: 'Passés'}]; track f.id) {
          <button [class.on]="filtre === f.id" (click)="filtre = f.id; filtrer()">{{ f.label }}</button>
        }
      </div>
      <button class="ghost" (click)="filtre = 'T'; q = ''; filtrer()">Réinitialiser</button>
      <span class="cnt">{{ filtered.length }} / {{ rows.length }}</span>
      <button class="ghost" (click)="exportCSV()">Export CSV</button>
    </div>
  </div>
  <div class="panel">
    @if (filtered.length) {
      <table>
        <thead><tr>
          <th (click)="tri = tri === 'reg' ? '-reg' : 'reg'">Région {{ tri.endsWith('reg') ? (tri === 'reg' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'res' ? '-res' : 'res'">Réservoir {{ tri.endsWith('res') ? (tri === 'res' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'vol' ? '-vol' : 'vol'" class="num">Volume (m³) {{ tri.endsWith('vol') ? (tri === 'vol' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'dat' ? '-dat' : 'dat'">Date planifiée {{ tri.endsWith('dat') ? (tri === 'dat' ? '↑' : '↓') : '' }}</th>
          <th>Statut</th>
          <th></th>
        </tr></thead>
        <tbody>
          @for (row of sorted; let i = $index; track row.id) {
            @if (i >= (page - 1) * perpage && i < page * perpage) {
              <tr>
                <td data-label="Région">{{ row.regionNom }}</td>
                <td data-label="Réservoir">{{ row.reservoirNom }}</td>
                <td data-label="Volume" class="num">{{ row.volumeAttribue | number:'1.0-0' }}</td>
                <td data-label="Date">{{ row.datePlanifiee | date:'dd/MM/yyyy HH:mm' }}</td>
                <td data-label="Statut"><span class="badge" [attr.data-etat]="statutPlan(row)">{{ statutPlan(row) }}</span></td>
                <td class="actions">
                  @if (auth.canWrite()) { <button class="ghost" (click)="open(row)">Modifier</button> }
                  @if (auth.canWrite()) { <button class="danger" (click)="confirmer(row)">Supprimer</button> }
                </td>
              </tr>
            }
          }
        </tbody>
      </table>
      <div class="pagination">
        @for (p of [1, 2, 3, 4, 5]; track p) {
          @if (p <= totalPages) {
            <button [class.on]="page === p" (click)="page = p">{{ p }}</button>
          }
        }
        <select [(ngModel)]="perpage" (ngModelChange)="page = 1">
          <option [ngValue]="5">5 par page</option>
          <option [ngValue]="10">10 par page</option>
          <option [ngValue]="20">20 par page</option>
        </select>
      </div>
    } @else {
      <p class="empty">{{ loading ? 'Chargement…' : 'Aucun plan ne correspond. Ajustez vos filtres.' }}</p>
    }
  </div>
  @if (form) {
    <div class="overlay">
      <form #frm="ngForm" (ngSubmit)="save()">
        <h2>{{ form.id ? 'Modifier' : 'Ajouter' }} : plan de distribution</h2>${TOAST}
        <label>Région
          <select name="reg" [(ngModel)]="form.regionId" required>
            @for (r of regions; track r.id) { <option [ngValue]="r.id">{{ r.nom }}</option> }
          </select>
        </label>
        <label>Réservoir
          <select name="res" [(ngModel)]="form.reservoirId" required>
            @for (r of reservoirs; track r.id) { <option [ngValue]="r.id">{{ r.nom }}</option> }
          </select>
        </label>
        <label>Volume attribué (m³)<input type="number" name="vol" min="0" [(ngModel)]="form.volumeAttribue" required></label>
        <label>Date planifiée<input type="datetime-local" name="dat" [(ngModel)]="form.datePlanifiee" required></label>
        <div class="actions"><button type="button" class="ghost" (click)="fermer()">Annuler</button><button [disabled]="frm.invalid">Enregistrer</button></div>
      </form>
    </div>
  }
  @if (toDelete) {
    <div class="overlay" (click)="toDelete = null">
      <div class="confirm" (click)="$event.stopPropagation()">
        <h2>Supprimer ce plan ?</h2>
        <p>{{ toDelete.regionNom }} → {{ toDelete.reservoirNom }}</p>
        <div class="actions">
          <button class="ghost" (click)="toDelete = null">Annuler</button>
          <button class="danger" (click)="remove(toDelete)">Supprimer</button>
        </div>
      </div>
    </div>
  }
  `
})
export class PlansPage extends Page implements OnInit {
  rows: any[] = []; regions: any[] = []; reservoirs: any[] = [];
  form: any = null; toDelete: any = null;
  q = ''; filtre = 'T'; tri = 'dat'; page = 1; perpage = 10;
  
  get filtered() {
    const now = new Date();
    let r = this.rows;
    if (this.q) {
      const search = this.q.toLowerCase();
      r = r.filter(x => x.regionNom?.toLowerCase().includes(search) || x.reservoirNom?.toLowerCase().includes(search));
    }
    if (this.filtre === 'V') r = r.filter(x => new Date(x.datePlanifiee) > now);
    else if (this.filtre === 'P') r = r.filter(x => new Date(x.datePlanifiee) <= now);
    return r;
  }
  
  get sorted() {
    const k = this.tri.replace('-', '');
    const asc = !this.tri.startsWith('-');
    return [...this.filtered].sort((a, b) => {
      let va = k === 'vol' ? a.volumeAttribue : k === 'dat' ? a.datePlanifiee : k === 'res' ? a.reservoirNom : a.regionNom;
      let vb = k === 'vol' ? b.volumeAttribue : k === 'dat' ? b.datePlanifiee : k === 'res' ? b.reservoirNom : b.regionNom;
      return asc ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
    });
  }
  
  get totalPages() { return Math.ceil(this.sorted.length / this.perpage); }
  get volumeTotal() { return this.rows.reduce((s, r) => s + r.volumeAttribue, 0); }
  get prochaineDate() {
    const now = new Date();
    const avenir = this.rows.filter(r => new Date(r.datePlanifiee) > now).sort((a, b) => a.datePlanifiee.localeCompare(b.datePlanifiee));
    return avenir.length ? new Date(avenir[0].datePlanifiee).toLocaleDateString('fr-FR') : '';
  }
  
  ngOnInit() { this.load(); }
  load() {
    forkJoin([this.dist.getAllPlans(), this.dist.getAllRegions(), this.api.getAllReservoirs()]).subscribe({
      next: ([plans, regions, reservoirs]) => {
        this.regions = regions;
        this.reservoirs = reservoirs;
        this.rows = plans.map((p: any) => ({
          ...p,
          regionNom: regions.find((r: any) => r.id === p.regionId)?.nom || '?',
          reservoirNom: reservoirs.find((r: any) => r.id === p.reservoirId)?.nom || '?'
        }));
        this.loading = false;
      },
      error: this.fail
    });
  }
  
  filtrer() { this.page = 1; }
  statutPlan(r: any) { return new Date(r.datePlanifiee) > new Date() ? 'À venir' : 'Passé'; }
  open(row?: any) {
    this.msg = '';
    this.form = row ? { ...row, datePlanifiee: row.datePlanifiee.slice(0, 16) } : {};
  }
  fermer() { this.form = null; }
  confirmer(row: any) { this.toDelete = row; }
  
  save() {
    const v = this.form, id = v.id;
    const req = id ? this.dist.updatePlan(id, v) : this.dist.createPlan(v);
    req.subscribe({ next: () => { this.form = null; this.notify('Enregistrement réussi.'); this.load(); }, error: this.fail });
  }
  
  remove(row: any) {
    this.dist.deletePlan(row.id).subscribe({ next: () => { this.toDelete = null; this.notify('Suppression réussie.'); this.load(); }, error: this.fail });
  }
  
  exportCSV() {
    const csv = [['Région', 'Réservoir', 'Volume (m³)', 'Date planifiée', 'Statut']];
    this.sorted.forEach(r => csv.push([r.regionNom, r.reservoirNom, r.volumeAttribue, new Date(r.datePlanifiee).toLocaleString('fr-FR'), this.statutPlan(r)]));
    const bom = '\ufeff';
    const data = bom + csv.map(row => row.map(v => typeof v === 'string' && v.includes(';') ? `"${v}"` : v).join(';')).join('\n');
    const blob = new Blob([data], { type: 'text/csv; charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'plans-distribution.csv';
    link.click();
  }
}
