import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Page, TOAST } from './page.base';

// Régions avec recherche, filtres, tri et pagination
@Component({
  selector: 'app-regions-page',
  imports: [CommonModule, FormsModule],
  template: `
  <header><div><h1>Régions</h1><p class="sub">Gestion des zones et priorités</p></div>@if (auth.canWrite()) { <button (click)="open()">Ajouter</button> }</header>${TOAST}
  <div class="gestion">
    <div class="metrics">
      <span>Besoin total <b>{{ besoinTotal | number:'1.0-0' }} m³</b></span>
      <span>Attribué <b>{{ attribueTotal | number:'1.0-0' }} m³</b></span>
      <span>Manque <b [class.alerte]="manqueTotal > 0">{{ manqueTotal | number:'1.0-0' }} m³</b></span>
    </div>
    <div class="toolbar">
      <input type="search" placeholder="Chercher nom…" [(ngModel)]="q" (ngModelChange)="filtrer()">
      <div class="filtres">
        @for (f of [{id: 'T', label: 'Tous'}, {id: '1', label: 'Priorité 1'}, {id: '2', label: 'Priorité 2'}, {id: '3', label: 'Priorité 3'}, {id: 'NC', label: 'Besoin non couvert'}]; track f.id) {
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
          <th (click)="tri = tri === 'nom' ? '-nom' : 'nom'">Nom {{ tri.endsWith('nom') ? (tri === 'nom' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'sup' ? '-sup' : 'sup'" class="num">Superficie {{ tri.endsWith('sup') ? (tri === 'sup' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'bes' ? '-bes' : 'bes'" class="num">Besoin (m³) {{ tri.endsWith('bes') ? (tri === 'bes' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'att' ? '-att' : 'att'" class="num">Attribué (m³) {{ tri.endsWith('att') ? (tri === 'att' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'cou' ? '-cou' : 'cou'">Couverture {{ tri.endsWith('cou') ? (tri === 'cou' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'pri' ? '-pri' : 'pri'">Priorité {{ tri.endsWith('pri') ? (tri === 'pri' ? '↑' : '↓') : '' }}</th>
          <th></th>
        </tr></thead>
        <tbody>
          @for (row of sorted; let i = $index; track row.id) {
            @if (i >= (page - 1) * perpage && i < page * perpage) {
              <tr>
                <td data-label="Nom">{{ row.nom }}</td>
                <td data-label="Superficie" class="num">{{ row.superficieAgricole | number:'1.0-0' }}</td>
                <td data-label="Besoin" class="num">{{ row.besoinEau | number:'1.0-0' }}</td>
                <td data-label="Attribué" class="num">{{ row.alloue | number:'1.0-0' }}</td>
                <td data-label="Couverture"><div class="barremin"><div [style.--w.%]="couv(row)"></div><span>{{ couv(row) | number:'1.0-0' }}%</span></div></td>
                <td data-label="Priorité"><span class="badge">Priorité {{ row.priorite }}</span></td>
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
      <p class="empty">{{ loading ? 'Chargement…' : 'Aucune région ne correspond. Ajustez vos filtres.' }}</p>
    }
  </div>
  @if (form) {
    <div class="overlay">
      <form #frm="ngForm" (ngSubmit)="save()">
        <h2>{{ form.id ? 'Modifier' : 'Ajouter' }} : région</h2>${TOAST}
        <label>Nom<input type="text" name="nom" [(ngModel)]="form.nom" required></label>
        <label>Superficie agricole<input type="number" name="sup" min="0" [(ngModel)]="form.superficieAgricole" required></label>
        <label>Besoin en eau (m³)<input type="number" name="bes" min="0" [(ngModel)]="form.besoinEau" required></label>
        <label>Priorité (1 = la plus haute)<input type="number" name="pri" min="1" [(ngModel)]="form.priorite" required></label>
        <div class="actions"><button type="button" class="ghost" (click)="fermer()">Annuler</button><button [disabled]="frm.invalid">Enregistrer</button></div>
      </form>
    </div>
  }
  @if (toDelete) {
    <div class="overlay" (click)="toDelete = null">
      <div class="confirm" (click)="$event.stopPropagation()">
        <h2>Supprimer cette région ?</h2>
        <p>{{ toDelete.nom }}</p>
        <div class="actions">
          <button class="ghost" (click)="toDelete = null">Annuler</button>
          <button class="danger" (click)="remove(toDelete)">Supprimer</button>
        </div>
      </div>
    </div>
  }
  `
})
export class RegionsPage extends Page implements OnInit {
  rows: any[] = []; plans: any[] = []; form: any = null; toDelete: any = null;
  q = ''; filtre = 'T'; tri = 'pri'; page = 1; perpage = 10;
  
  get filtered() {
    let r = this.rows;
    if (this.q) r = r.filter(x => x.nom.toLowerCase().includes(this.q.toLowerCase()));
    if (this.filtre === '1') r = r.filter(x => x.priorite === 1);
    else if (this.filtre === '2') r = r.filter(x => x.priorite === 2);
    else if (this.filtre === '3') r = r.filter(x => x.priorite === 3);
    else if (this.filtre === 'NC') r = r.filter(x => x.alloue < x.besoinEau);
    return r;
  }
  
  get sorted() {
    const k = this.tri.replace('-', '');
    const asc = !this.tri.startsWith('-');
    return [...this.filtered].sort((a, b) => {
      let va = k === 'cou' ? this.couv(a) : k === 'att' ? a.alloue : k === 'bes' ? a.besoinEau : k === 'sup' ? a.superficieAgricole : k === 'pri' ? a.priorite : a.nom;
      let vb = k === 'cou' ? this.couv(b) : k === 'att' ? b.alloue : k === 'bes' ? b.besoinEau : k === 'sup' ? b.superficieAgricole : k === 'pri' ? b.priorite : b.nom;
      return asc ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
    });
  }
  
  get totalPages() { return Math.ceil(this.sorted.length / this.perpage); }
  get besoinTotal() { return this.rows.reduce((s, r) => s + r.besoinEau, 0); }
  get attribueTotal() { return this.rows.reduce((s, r) => s + r.alloue, 0); }
  get manqueTotal() { return Math.max(0, this.besoinTotal - this.attribueTotal); }
  
  ngOnInit() { this.load(); }
  load() {
    forkJoin([this.dist.getAllRegions(), this.dist.getAllPlans()]).subscribe({
      next: ([regions, plans]) => {
        this.plans = plans;
        this.rows = regions.map((r: any) => ({
          ...r,
          alloue: plans.filter((p: any) => p.regionId === r.id).reduce((s: number, p: any) => s + p.volumeAttribue, 0)
        }));
        this.loading = false;
      },
      error: this.fail
    });
  }
  
  filtrer() { this.page = 1; }
  couv(r: any) { return r.besoinEau ? Math.round(r.alloue / r.besoinEau * 100) : 0; }
  open(row?: any) { this.msg = ''; this.form = row ? { ...row } : {}; }
  fermer() { this.form = null; }
  confirmer(row: any) { this.toDelete = row; }
  
  save() {
    const v = this.form, id = v.id;
    const req = id ? this.dist.updateRegion(id, v) : this.dist.createRegion(v);
    req.subscribe({ next: () => { this.form = null; this.notify('Enregistrement réussi.'); this.load(); }, error: this.fail });
  }
  
  remove(row: any) {
    this.dist.deleteRegion(row.id).subscribe({ next: () => { this.toDelete = null; this.notify('Suppression réussie.'); this.load(); }, error: this.fail });
  }
  
  exportCSV() {
    const csv = [['Nom', 'Superficie', 'Besoin (m³)', 'Attribué (m³)', 'Couverture (%)', 'Priorité']];
    this.sorted.forEach(r => csv.push([r.nom, r.superficieAgricole, r.besoinEau, r.alloue, this.couv(r), r.priorite]));
    const bom = '\ufeff';
    const data = bom + csv.map(row => row.map(v => typeof v === 'string' && v.includes(';') ? `"${v}"` : v).join(';')).join('\n');
    const blob = new Blob([data], { type: 'text/csv; charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'regions.csv';
    link.click();
  }
}
