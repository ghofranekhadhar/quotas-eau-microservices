import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Page, TOAST } from './page.base';

@Component({
  imports: [CommonModule, FormsModule],
  template: `
  <header><div><h1>Tableau de bord</h1><p class="sub">Situation de l’eau dans la région</p></div><div class="outils"><button class="ghost" (click)="load()">Actualiser</button></div></header>${TOAST}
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
