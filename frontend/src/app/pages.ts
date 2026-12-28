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
