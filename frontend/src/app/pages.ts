import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { ReservoirService } from './services/reservoir.service';
import { DistributionService } from './services/distribution.service';
import { AuthService } from './services/auth.service';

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
  if (e.status === 401) return 'Authentification requise. Veuillez vous connecter.';
  if (e.status === 403) return 'Accès refusé : droits insuffisants pour cette opération.';
  return 'Opération impossible. Vérifiez que les services sont démarrés.';
}

abstract class Page {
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

const TOAST = `@if (msg) { <div class="toast" [class.bad]="!ok" role="alert">{{ msg }}</div> }`;

@Component({
  imports: [CommonModule, FormsModule],
  template: `
  <header><div><h1>Tableau de bord</h1><p class="sub">Situation de l’eau dans la région</p></div><div class="outils"><label>Cartes visibles <select [(ngModel)]="max">@for (n of [1, 2]; track n) { <option [ngValue]="n">{{ n }}</option> }</select></label><button class="ghost" (click)="load()">Actualiser</button></div></header>${TOAST}
  @if (loading) { <p class="empty">Chargement…</p> } @else {
    <section class="bassin">
      <div class="goutte" [style.--p]="taux" role="img" [attr.aria-label]="'Réservoirs remplis à ' + taux + ' %'">
        <div class="eau"></div>
        <b>{{ taux }}<small>%</small></b>
      </div>
      <div class="resume">
        <p>Volume stocké</p>
        <strong>{{ total | number:'1.0-0' }} <span>m³</span></strong>
        <p>sur {{ capacite | number:'1.0-0' }} m³ de capacité</p>
      </div>
      <div class="bulles">
        <div>Attribué<b>{{ alloue | number:'1.0-0' }} m³</b><small>{{ part(alloue, total) | number:'1.0-0' }} % du stock</small></div>
        <div>Disponible<b>{{ total - alloue | number:'1.0-0' }} m³</b><small>à répartir</small></div>
        <div [class.bad]="alertes">Restrictions<b>{{ alertes }}</b><small>{{ alertes ? 'à surveiller' : 'tout va bien' }}</small></div>
      </div>
    </section>
    <div class="charts">
      <section class="card">
        <h2>Stock et attribution par réservoir</h2>
        <div class="graphe">
        <div class="axe" aria-hidden="true">@for (n of [1, .75, .5, .25, 0]; track n) { <span [style.top.%]="(1 - n) * 100">{{ maxCap * n | number:'1.0-0' }}</span> }</div>
        <div class="bars">
          @for (r of cuves; track r.id) {
            <div class="col">
              <div class="pair">
                <em class="cap" [style.bottom.%]="part(r.capacite, maxCap)" [title]="'Capacité : ' + r.capacite + ' m³'"></em>
                <i class="stock" [style.height.%]="part(r.niveauActuel, maxCap)" [title]="'Stock : ' + r.niveauActuel + ' m³'"><span>{{ r.niveauActuel | number:'1.0-0' }}</span></i>
                <i class="attr" [style.height.%]="part(r.alloue, maxCap)" [title]="'Attribué : ' + r.alloue + ' m³'"><span>{{ r.alloue | number:'1.0-0' }}</span></i>
              </div>
              <div class="nom"><b>{{ r.nom }}</b><small>{{ pct(r) }} % rempli</small></div>
            </div>
          }
        </div>
        </div>
        <div class="legend"><span class="s">Stock (m³)</span><span class="a">Attribué (m³)</span><span class="c">Capacité</span></div>
      </section>
      <section class="card nuit">
        <h2>Couverture des besoins</h2>
        <div class="jauge">
          <svg viewBox="0 0 200 110" role="img" [attr.aria-label]="'Besoins couverts à ' + (couverture() | number:'1.0-0') + ' %'">
            <path class="piste" d="M 18 100 A 82 82 0 0 1 182 100" />
            @if (couverture() > 0) { <path class="arc" d="M 18 100 A 82 82 0 0 1 182 100" pathLength="100" [attr.stroke-dasharray]="couverture() + ' 100'" /> }
          </svg>
          <span><b>{{ couverture() | number:'1.0-0' }}%</b>des besoins couverts</span>
        </div>
        @for (g of zones; track g.id) {
          <div class="zone" [style.--p]="part(g.alloue, g.besoinEau)">
            <div class="line"><span>{{ g.nom }} <small>{{ g.alloue | number:'1.0-0' }} / {{ g.besoinEau | number:'1.0-0' }} m³</small></span><b>{{ part(g.alloue, g.besoinEau) | number:'1.0-0' }}%</b></div>
            <i></i>
          </div>
        } @empty { <p class="empty">Aucune région.</p> }
      </section>
    </div>
    <div class="cols">
      <section class="card">
        <div class="tete"><h2>Réservoirs <small>{{ cuves.length }}, les moins remplis d’abord</small></h2><button class="ghost" type="button" aria-label="Précédent" (click)="glisser(pisteR, -1)">‹</button><button class="ghost" type="button" aria-label="Suivant" (click)="glisser(pisteR, 1)">›</button></div>
        <div class="glisse" #pisteR [style.--max]="max">
        @for (r of cuves; track r.id) {
          <article class="fiche" [attr.data-etat]="r.etat">
            <div class="cuve" [style.--p]="pct(r)"><i></i><b>{{ pct(r) }}%</b></div>
            <div class="infos">
              <div class="line"><h3>{{ r.nom }}<small>{{ r.localisation }}, capacité {{ r.capacite | number:'1.0-0' }} m³</small></h3><span class="badge">{{ r.etat }}</span></div>
              <div class="chiffres">
                <span>Stock<b>{{ r.niveauActuel | number:'1.0-0' }} m³</b></span>
                <span>Attribué<b>{{ r.alloue | number:'1.0-0' }} m³</b></span>
                <span>Disponible<b>{{ (r.niveauActuel > r.alloue ? r.niveauActuel - r.alloue : 0) | number:'1.0-0' }} m³</b></span>
              </div>
            </div>
          </article>
        } @empty { <p class="empty">Ajoutez un réservoir.</p> }
        </div>
      </section>
      <section class="card">
        <div class="tete"><h2>Quotas par région <small>{{ zones.length }}, par priorité</small></h2><button class="ghost" type="button" aria-label="Précédent" (click)="glisser(pisteG, -1)">‹</button><button class="ghost" type="button" aria-label="Suivant" (click)="glisser(pisteG, 1)">›</button></div>
        <div class="glisse" #pisteG [style.--max]="max">
        @for (g of zones; track g.id) {
          <article class="fiche">
            <div class="rondelle" [style.--p]="part(g.alloue, g.besoinEau)"><b>{{ part(g.alloue, g.besoinEau) | number:'1.0-0' }}%</b></div>
            <div class="infos">
              <div class="line"><h3>{{ g.nom }}<small>part du besoin couverte</small></h3><span class="badge">Priorité {{ g.priorite }}</span></div>
              <div class="chiffres">
                <span>Besoin<b>{{ g.besoinEau | number:'1.0-0' }} m³</b></span>
                <span>Attribué<b>{{ g.alloue | number:'1.0-0' }} m³</b></span>
                <span>Reste<b>{{ (g.besoinEau > g.alloue ? g.besoinEau - g.alloue : 0) | number:'1.0-0' }} m³</b></span>
              </div>
            </div>
          </article>
        } @empty { <p class="empty">Ajoutez une région.</p> }
        </div>
      </section>
    </div>
    <section class="card">
      <div class="tete"><h2>Distributions planifiées <small>{{ agenda.length }}, par date</small></h2><button class="ghost" type="button" aria-label="Précédent" (click)="glisser(pisteD, -1)">‹</button><button class="ghost" type="button" aria-label="Suivant" (click)="glisser(pisteD, 1)">›</button></div>
      <ol class="frise glisse" #pisteD [style.--max]="max">
        @for (d of agenda; track d.id) {
          <li>
            <time><b>{{ d.datePlanifiee | date:'dd' }}</b>{{ d.datePlanifiee | date:'MM/yyyy' }}</time>
            <div class="trajet">
              <div class="chemin"><span>{{ d.reservoir }}</span><i aria-label="vers">→</i><span>{{ d.region }}</span></div>
              <small>Prévue à {{ d.datePlanifiee | date:'HH:mm' }}</small>
            </div>
            <strong>{{ d.volumeAttribue | number:'1.0-0' }} m³</strong>
          </li>
        }
      </ol>
      @if (!agenda.length) { <p class="empty">Aucun plan.</p> }
    </section>
  }`
})
export class Dashboard extends Page implements OnInit {
  cuves: any[] = []; zones: any[] = []; agenda: any[] = [];
  maxCap = 0; camembert = ''; total = 0; capacite = 0; alloue = 0; taux = 0; alertes = 0;
  ngOnInit() { this.load(); }
  max = 2;
  glisser(piste: HTMLElement, sens: number) { piste.scrollBy({ left: sens * piste.clientWidth, behavior: 'smooth' }); }
  tons = ['#c4b5fd', '#f0abfc', '#8b5cf6', '#ede9fe'];
  couverture() {
    const s = (k: string) => this.zones.reduce((t: number, z: any) => t + z[k], 0);
    return this.part(s('alloue'), s('besoinEau'));
  }
  part(v: number, max: number) { return max ? Math.min(100, Math.max(0, v / max * 100)) : 0; }
  load() {
    forkJoin([this.api.getAllReservoirs(), this.dist.getAllPlans(), this.dist.getRestrictions(), this.dist.getAllRegions()]).subscribe({
      next: ([r, p, x, g]: any[]) => {
        const somme = (l: any[], k: string) => l.reduce((s: number, v: any) => s + v[k], 0);
        this.cuves = r.map((c: any) => ({ ...c, etat: this.etat(c), alloue: somme(p.filter((v: any) => v.reservoirId === c.id), 'volumeAttribue') })).sort((a: any, b: any) => this.pct(a) - this.pct(b));
        this.zones = g.map((z: any) => ({ ...z, alloue: somme(p.filter((v: any) => v.regionId === z.id), 'volumeAttribue') })).sort((a: any, b: any) => a.priorite - b.priorite || (b.besoinEau - b.alloue) - (a.besoinEau - a.alloue));
        this.agenda = [...p].sort((a: any, b: any) => a.datePlanifiee.localeCompare(b.datePlanifiee))
          .map((d: any) => ({ ...d, region: g.find((z: any) => z.id === d.regionId)?.nom, reservoir: r.find((c: any) => c.id === d.reservoirId)?.nom }));
        this.total = somme(r, 'niveauActuel'); this.capacite = somme(r, 'capacite'); this.alloue = somme(p, 'volumeAttribue');
        this.maxCap = Math.max(0, ...r.map((c: any) => c.capacite));
        const teintes = ['#4c1d95', '#7c3aed', '#a78bfa', '#c4b5fd', '#6d28d9', '#ddd6fe'];
        let debut = 0;
        const parts = this.zones.map((z: any, i: number) => {
          z.couleur = teintes[i % teintes.length];
          const fin = debut + this.part(z.alloue, this.alloue);
          const tranche = `${z.couleur} ${debut}% ${fin}%`;
          debut = fin; return tranche;
        });
        this.camembert = this.alloue ? `conic-gradient(${parts.join(',')})` : '#ede9fe';
        this.taux = Math.round(this.part(this.total, this.capacite));
        this.alertes = x.filter((v: any) => v.active !== false).length; this.loading = false;
      },
      error: this.fail
    });
  }
}

type Field = { key: string; label: string; type: string };
const f = (key: string, label: string, type = 'number'): Field => ({ key, label, type });
const CONFIG: Record<string, { title: string; one: string; fields: Field[] }> = {
  reservoirs: { title: 'Réservoirs', one: 'réservoir', fields: [f('nom', 'Nom', 'text'), f('localisation', 'Localisation', 'text'), f('capacite', 'Capacité (m³)'), f('niveauActuel', 'Niveau actuel (m³)')] },
  regions: { title: 'Régions', one: 'région', fields: [f('nom', 'Nom', 'text'), f('superficieAgricole', 'Superficie agricole'), f('besoinEau', 'Besoin en eau (m³)'), f('priorite', 'Priorité (1 = la plus haute)')] },
  plans: { title: 'Plans de distribution', one: 'plan', fields: [f('regionId', 'Région', 'select'), f('reservoirId', 'Réservoir', 'select'), f('volumeAttribue', 'Volume attribué (m³)'), f('datePlanifiee', 'Date planifiée', 'datetime-local')] }
};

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

// Mesures avec formulaire, filtres et export CSV
@Component({
  selector: 'app-mesures-page',
  imports: [CommonModule, FormsModule],
  template: `
  <header><div><h1>Mesures de niveau</h1><p class="sub">Historique et suivi des réservoirs</p></div></header>${TOAST}
  <form class="bar" (ngSubmit)="add()">
    <label>Réservoir
      <select name="r" [(ngModel)]="id" (ngModelChange)="charger()" required>
        @for (r of reservoirs; track r.id) { <option [ngValue]="r.id">{{ r.nom }}</option> }
      </select>
    </label>
    @if (auth.canWrite()) {
      <label>Niveau mesuré (m³)<input name="v" type="number" min="0" [(ngModel)]="volume" required></label>
      <button [disabled]="!id || volume === null">Enregistrer la mesure</button>
    }
  </form>
  <div class="gestion">
    <div class="metrics">
      <span>Dernière mesure <b>{{ derniere | number:'1.0-0' }} m³</b></span>
      <span>Minimum <b>{{ minimum | number:'1.0-0' }} m³</b></span>
      <span>Maximum <b>{{ maximum | number:'1.0-0' }} m³</b></span>
    </div>
    <div class="toolbar">
      <label style="flex:1; min-width:200px;">Du
        <input type="date" [(ngModel)]="dateDebut" (ngModelChange)="filtrer()">
      </label>
      <label style="flex:1; min-width:200px;">Au
        <input type="date" [(ngModel)]="dateFin" (ngModelChange)="filtrer()">
      </label>
      <button class="ghost" (click)="dateDebut = ''; dateFin = ''; filtrer()">Réinitialiser</button>
      <span class="cnt">{{ filtered.length }} / {{ mesures.length }}</span>
      <button class="ghost" (click)="exportCSV()">Export CSV</button>
    </div>
  </div>
  <div class="panel">
    @if (filtered.length) {
      <table>
        <thead><tr>
          <th (click)="tri = tri === 'dat' ? '-dat' : 'dat'">Date {{ tri.endsWith('dat') ? (tri === 'dat' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'vol' ? '-vol' : 'vol'" class="num">Volume (m³) {{ tri.endsWith('vol') ? (tri === 'vol' ? '↑' : '↓') : '' }}</th>
          <th (click)="tri = tri === 'var' ? '-var' : 'var'" class="num">Variation {{ tri.endsWith('var') ? (tri === 'var' ? '↑' : '↓') : '' }}</th>
        </tr></thead>
        <tbody>
          @for (row of sorted; let i = $index; track row.id) {
            @if (i >= (page - 1) * perpage && i < page * perpage) {
              <tr>
                <td data-label="Date">{{ row.dateMesure | date:'dd/MM/yyyy HH:mm' }}</td>
                <td data-label="Volume" class="num">{{ row.volume | number:'1.0-0' }}</td>
                <td data-label="Variation" class="num">
                  @if (row.variation !== null) {
                    <span [style.color]="row.variation > 0 ? '#16a34a' : row.variation < 0 ? '#dc2626' : '#6b6787'">
                      {{ row.variation > 0 ? '+' : '' }}{{ row.variation | number:'1.0-0' }} m³
                    </span>
                  } @else {
                    <span style="color:#6b6787">—</span>
                  }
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
      <p class="empty">{{ loading ? 'Chargement…' : mesures.length === 0 ? 'Aucune mesure pour ce réservoir. Ajoutez-en une ci-dessus.' : 'Aucune mesure dans cette période.' }}</p>
    }
  </div>
  `
})
export class MesuresPage extends Page implements OnInit {
  reservoirs: any[] = []; mesures: any[] = [];
  id = 0; volume: number | null = null;
  dateDebut = ''; dateFin = ''; tri = '-dat'; page = 1; perpage = 10;
  
  get filtered() {
    let r = this.mesures;
    if (this.dateDebut) {
      const debut = new Date(this.dateDebut);
      r = r.filter(m => new Date(m.dateMesure) >= debut);
    }
    if (this.dateFin) {
      const fin = new Date(this.dateFin + 'T23:59:59');
      r = r.filter(m => new Date(m.dateMesure) <= fin);
    }
    return r;
  }
  
  get sorted() {
    const k = this.tri.replace('-', '');
    const asc = !this.tri.startsWith('-');
    return [...this.filtered].sort((a, b) => {
      let va = k === 'vol' ? a.volume : k === 'var' ? (a.variation ?? -Infinity) : a.dateMesure;
      let vb = k === 'vol' ? b.volume : k === 'var' ? (b.variation ?? -Infinity) : b.dateMesure;
      return asc ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
    });
  }
  
  get totalPages() { return Math.ceil(this.sorted.length / this.perpage); }
  get derniere() { return this.mesures.length > 0 ? this.mesures[0].volume : 0; }
  get minimum() { return this.mesures.length > 0 ? Math.min(...this.mesures.map(m => m.volume)) : 0; }
  get maximum() { return this.mesures.length > 0 ? Math.max(...this.mesures.map(m => m.volume)) : 0; }
  
  ngOnInit() {
    this.api.getAllReservoirs().subscribe({
      next: d => {
        this.reservoirs = d;
        if (d.length) {
          this.id = d[0].id;
          this.charger();
        } else {
          this.loading = false;
        }
      },
      error: this.fail
    });
  }
  
  charger() {
    this.loading = true;
    this.api.getMesuresByReservoir(this.id).subscribe({
      next: d => {
        // Trier par date décroissante et calculer les variations
        const sorted = [...d].sort((a, b) => b.dateMesure.localeCompare(a.dateMesure));
        this.mesures = sorted.map((m, i) => ({
          ...m,
          variation: i < sorted.length - 1 ? m.volume - sorted[i + 1].volume : null
        }));
        this.loading = false;
        this.page = 1;
      },
      error: this.fail
    });
  }
  
  filtrer() { this.page = 1; }
  
  add() {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
    this.api.addMesure(this.id, { id: 0, reservoirId: this.id, volume: this.volume!, dateMesure: local }).subscribe({
      next: () => {
        this.volume = null;
        this.notify('Mesure enregistrée.');
        this.charger();
      },
      error: this.fail
    });
  }
  
  exportCSV() {
    const csv = [['Date', 'Volume (m³)', 'Variation (m³)']];
    this.sorted.forEach(m => csv.push([
      new Date(m.dateMesure).toLocaleString('fr-FR'),
      m.volume,
      m.variation !== null ? m.variation : ''
    ]));
    const bom = '\ufeff';
    const data = bom + csv.map(row => row.map(v => typeof v === 'string' && v.includes(';') ? `"${v}"` : v).join(';')).join('\n');
    const blob = new Blob([data], { type: 'text/csv; charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    const reservoir = this.reservoirs.find(r => r.id === this.id);
    link.download = `mesures-${reservoir?.nom || this.id}.csv`;
    link.click();
  }
}

