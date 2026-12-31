import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Page, TOAST } from './page.base';

// Réservoirs avec recherche, filtres, tri et pagination
@Component({
  selector: 'app-reservoirs-page',
  imports: [CommonModule, FormsModule],
  template: `
  <header><div><h1>Réservoirs</h1><p class="sub">Gestion du stock d'eau</p></div>@if (auth.canWrite()) { <button (click)="open()">Ajouter</button> }</header>${TOAST}
  <div class="gestion">
    <div class="metrics">
      <span>Stock total <b>{{ totalStock | number:'1.0-0' }} m³</b></span>
      <span>Remplissage moyen <b>{{ tauxMoyen | number:'1.0-0' }} %</b></span>
      <span>À surveiller <b [class.alerte]="surv > 0">{{ surv }}</b></span>
    </div>
    <div class="toolbar">
      <input type="search" placeholder="Chercher nom ou localisation…" [(ngModel)]="q" (ngModelChange)="filtrer()">
      <div class="filtres">
        @for (f of [{id: 'T', label: 'Tous'}, {id: 'C', label: 'Critique ≤ 20%'}, {id: 'P', label: 'Priorité 20-40%'}, {id: 'N', label: 'Normal ≥ 40%'}]; track f.id) {
          <button [class.on]="etat2 === f.id" (click)="etat2 = f.id; filtrer()">{{ f.label }}</button>
        }
      </div>
      <button class="ghost" (click)="etat2 = 'T'; q = ''; filtrer()">Réinitialiser</button>
      <span class="cnt">{{ filtered.length }} / {{ rows.length }}</span>
      <button class="ghost" (click)="exportCSV()">Export CSV</button>
    </div>
  </div>
  <div class="panel">
    @if (filtered.length) {
      <table>
        <thead><tr>
          <th (click)="tri = tri === 'nom' ? '-nom' : 'nom'">Nom {{ tri.endsWith('nom') ? (tri === 'nom' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'loc' ? '-loc' : 'loc'">Localisation {{ tri.endsWith('loc') ? (tri === 'loc' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'cap' ? '-cap' : 'cap'" class="num">Capacité (m³) {{ tri.endsWith('cap') ? (tri === 'cap' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'niv' ? '-niv' : 'niv'" class="num">Niveau (m³) {{ tri.endsWith('niv') ? (tri === 'niv' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'pct' ? '-pct' : 'pct'">Remplissage {{ tri.endsWith('pct') ? (tri === 'pct' ? '↑' : '↓') : '' }}</th>
          <th>État</th>
          <th></th>
        </tr></thead>
        <tbody>
          @for (row of sorted; let i = $index; track row.id) {
            @if (i >= (page - 1) * perpage && i < page * perpage) {
              <tr>
                <td>{{ row.nom }}</td>
                <td>{{ row.localisation }}</td>
                <td class="num">{{ row.capacite | number:'1.0-0' }}</td>
                <td class="num">{{ row.niveauActuel | number:'1.0-0' }}</td>
                <td><div class="barremin"><div [style.--w.%]="pct(row)" [attr.data-etat]="etatStr(row)"></div><span>{{ pct(row) | number:'1.0-0' }}%</span></div></td>
                <td><span class="badge" [attr.data-etat]="etatStr(row)">{{ etatStr(row) }}</span></td>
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
      <p class="empty">{{ loading ? 'Chargement…' : 'Aucun réservoir ne correspond. Ajustez vos filtres.' }}</p>
    }
  </div>
  @if (form) {
    <div class="overlay">
      <form #frm="ngForm" (ngSubmit)="save()">
        <h2>{{ form.id ? 'Modifier' : 'Ajouter' }} : réservoir</h2>${TOAST}
        <label>Nom<input type="text" name="nom" [(ngModel)]="form.nom" required></label>
        <label>Localisation<input type="text" name="loc" [(ngModel)]="form.localisation" required></label>
        <label>Capacité (m³)<input type="number" name="cap" min="0" [(ngModel)]="form.capacite" required></label>
        <label>Niveau actuel (m³)<input type="number" name="niv" min="0" [(ngModel)]="form.niveauActuel" required></label>
        <div class="actions"><button type="button" class="ghost" (click)="fermer()">Annuler</button><button [disabled]="frm.invalid">Enregistrer</button></div>
      </form>
    </div>
  }
  @if (toDelete) {
    <div class="overlay" (click)="toDelete = null">
      <div class="confirm" (click)="$event.stopPropagation()">
        <h2>Supprimer ce réservoir ?</h2>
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
export class ReservoirsPage extends Page implements OnInit {
  rows: any[] = []; form: any = null; toDelete: any = null;
  q = ''; etat2 = 'T'; tri = 'nom'; page = 1; perpage = 10;
  
  get filtered() {
    let r = this.rows;
    if (this.q) r = r.filter(x => x.nom.toLowerCase().includes(this.q) || x.localisation.toLowerCase().includes(this.q));
    if (this.etat2 !== 'T') r = r.filter(x => this.etat2 === 'C' ? this.pct(x) <= 20 : this.etat2 === 'P' ? this.pct(x) > 20 && this.pct(x) < 40 : this.pct(x) >= 40);
    return r;
  }
  
  get sorted() {
    const k = this.tri.replace('-', '');
    const asc = !this.tri.startsWith('-');
    return [...this.filtered].sort((a, b) => {
      let va = k === 'pct' ? this.pct(a) : k === 'niv' ? a.niveauActuel : k === 'cap' ? a.capacite : k === 'loc' ? a.localisation : a.nom;
      let vb = k === 'pct' ? this.pct(b) : k === 'niv' ? b.niveauActuel : k === 'cap' ? b.capacite : k === 'loc' ? b.localisation : b.nom;
      return asc ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
    });
  }
  
  get totalPages() { return Math.ceil(this.sorted.length / this.perpage); }
  get totalStock() { return this.rows.reduce((s, r) => s + r.niveauActuel, 0); }
  get tauxMoyen() { return this.rows.length ? this.rows.reduce((s, r) => s + this.pct(r), 0) / this.rows.length : 0; }
  get surv() { return this.rows.filter(r => this.pct(r) < 40).length; }
  
  ngOnInit() { this.load(); }
  load() {
    this.api.getAllReservoirs().subscribe({ next: d => { this.rows = d; this.loading = false; }, error: this.fail });
  }
  
  filtrer() { this.page = 1; }
  etatStr(r: any) { return this.pct(r) <= 20 ? 'Critique' : this.pct(r) < 40 ? 'Priorité' : 'Normal'; }
  open(row?: any) { this.msg = ''; this.form = row ? { ...row } : {}; }
  fermer() { this.form = null; }
  confirmer(row: any) { this.toDelete = row; }
  
  save() {
    const v = this.form, id = v.id;
    const req = id ? this.api.updateReservoir(id, v) : this.api.createReservoir(v);
    req.subscribe({ next: () => { this.form = null; this.notify('Enregistrement réussi.'); this.load(); }, error: this.fail });
  }
  
  remove(row: any) {
    this.api.deleteReservoir(row.id).subscribe({ next: () => { this.toDelete = null; this.notify('Suppression réussie.'); this.load(); }, error: this.fail });
  }
  
  exportCSV() {
    const csv = [['Nom', 'Localisation', 'Capacité (m³)', 'Niveau (m³)', 'Remplissage (%)', 'État']];
    this.sorted.forEach(r => csv.push([r.nom, r.localisation, r.capacite, r.niveauActuel, this.pct(r), this.etatStr(r)]));
    const bom = '\ufeff';
    const data = bom + csv.map(row => row.map(v => typeof v === 'string' && v.includes(';') ? `"${v}"` : v).join(';')).join('\n');
    const blob = new Blob([data], { type: 'text/csv; charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'reservoirs.csv';
    link.click();
  }
}
