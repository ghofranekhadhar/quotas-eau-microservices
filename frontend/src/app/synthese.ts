import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { ReservoirService } from './services/reservoir.service';
import { DistributionService } from './services/distribution.service';

@Component({
  imports: [CommonModule],
  template: `
  <header><div><h1>Vue simple</h1><p class="sub">Comprendre la situation en un coup d’œil</p></div><button class="ghost" (click)="load()">Actualiser</button></header>
  @if (erreur) { <div class="toast bad" role="alert">Impossible de charger les données. Vérifiez que les services sont démarrés.</div> }
  @else if (charge) {
    <p class="verdict" [class.ok]="!alertes">
      <i><u>{{ alertes ? '!' : '✓' }}</u></i>
      <span><b>@if (alertes) { {{ alertes }} réservoir(s) à surveiller } @else { Tous les réservoirs vont bien }</b>
      {{ total | number:'1.0-0' }} m³ en stock. @if (manque) { Il manque {{ manque | number:'1.0-0' }} m³ aux régions. } @else { Tous les besoins sont couverts. }</span>
    </p>

    <section class="card">
    <h2>Les réservoirs ont-ils assez d’eau ?</h2>
    <div class="cuves">
      @for (r of reservoirs; track r.id) {
        <article [class]="r.classe">
          <div class="cuve" [style.--p]="r.pct"><i></i><b>{{ r.pct }}%</b></div>
          <h3>{{ r.nom }}</h3><span class="badge">{{ r.etat }}</span>
        </article>
      } @empty { <p class="empty">Aucun réservoir.</p> }
    </div>
    </section>

    <div class="bas">
      <section class="card">
        <h2>Les régions reçoivent-elles assez d’eau ?</h2>
        <div class="bloc">
          @for (g of regions; track g.id) {
            <div class="region">
              <b>{{ g.nom }}</b>
              <div class="gouttes" role="img" [attr.aria-label]="(g.pct | number:'1.0-0') + ' % du besoin couvert'">
                @for (n of dix; track n) { <i [style.--f]="remplit(g.pct, n)"></i> }
              </div>
              <span>@if (g.reste) { manque <strong>{{ g.reste | number:'1.0-0' }} m³</strong> } @else { <strong>couvert</strong> }</span>
            </div>
          } @empty { <p class="empty">Aucune région.</p> }
          <p class="aide">1 goutte = 10 % du besoin de la région</p>
        </div>
      </section>
      <section class="card">
        <h2>Les prochaines distributions</h2>
        <ol class="bloc fil">
          @for (p of prochaines; track p.id) {
            <li>
              <time>{{ p.datePlanifiee | date:'dd/MM' }}<small>{{ p.datePlanifiee | date:'HH:mm' }}</small></time>
              <span><b>{{ p.volumeAttribue | number:'1.0-0' }} m³</b> pour {{ p.region }}<small>depuis {{ p.reservoir }}</small></span>
            </li>
          } @empty { <li class="empty">Aucune distribution à venir.</li> }
        </ol>
      </section>
    </div>
  } @else { <p class="empty">Chargement…</p> }`,
  styles: [`
    .verdict { position:relative; isolation:isolate; overflow:hidden; display:flex; align-items:center; gap:18px; margin:0 0 18px; padding:20px 24px 30px; border-radius:var(--radius); background:linear-gradient(115deg,#ddd6fe,#c4b5fd 55%,#b7a2fb); box-shadow:0 26px 50px -34px #7c3aed99; color:#3b2a6e; }
    .verdict::after { content:""; position:absolute; z-index:-1; left:0; right:0; bottom:0; height:22px; border-radius:50% 50% 0 0/100% 100% 0 0; background:#8b5cf633; }
    .verdict i { flex:none; width:52px; height:52px; border-radius:0 50% 50% 50%; transform:rotate(45deg); display:grid; place-items:center; background:#fff; color:#be123c; font:800 22px Manrope,sans-serif; }
    .verdict u { text-decoration:none; transform:rotate(-45deg); }
    .verdict.ok i { color:#5b21b6; }
    .verdict b { display:block; font-size:21px; color:var(--v900); }
    .cuves { display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:12px; }
    article { padding:16px 10px 14px; text-align:center; background:#fff; border:1px solid #ddd6fe; border-radius:18px; }
    article .cuve { width:70px; height:104px; margin:0 auto 10px; border-radius:35px; }
    article .cuve b { font-size:16px; }
    h3 { margin:0 0 6px; font-size:14px; }
    article.amber .badge { background:var(--amber-bg); color:var(--amber); }
    article.red .badge { background:var(--red-bg); color:var(--red); }
    article.amber .cuve i, article.amber .cuve i::before { background:#f5b453; }
    article.red .cuve i, article.red .cuve i::before { background:#f08aa0; }
    article.amber .cuve i::before, article.red .cuve i::before { display:none; }
    .bas { display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr); gap:0 16px; }
    .bloc { margin:0; padding:2px 16px; background:#fff; border:1px solid #ddd6fe; border-radius:18px; list-style:none; }
    .region { display:grid; grid-template-columns:90px 1fr auto; align-items:center; gap:10px; padding:11px 0; border-bottom:1px solid #ede9fe; }
    .region > span { justify-self:end; padding:3px 12px; border-radius:20px; background:#ebe5ff; color:#5b21b6; font-size:12.5px; }
    .gouttes { display:flex; flex-wrap:wrap; gap:7px; }
    .gouttes i { width:15px; height:15px; border-radius:0 50% 50% 50%; transform:rotate(45deg); background:linear-gradient(-45deg,#7c3aed var(--f),#e6dffd var(--f)); }
    .aide { margin:8px 0; font-size:12px; color:var(--muted); }
    .fil li { display:flex; align-items:center; gap:14px; padding:8px 0; border-bottom:1px solid #ede9fe; }
    .fil li:last-child { border:0; }
    .fil time { flex:none; width:58px; padding:4px 0; text-align:center; border-radius:12px; background:linear-gradient(135deg,#f3e8ff,#ddd6fe); font-weight:800; color:var(--v900); }
    .fil small { display:block; }
    @media (max-width:1000px) { .bas { grid-template-columns:minmax(0,1fr); } }
    @media (max-width:560px) { .region { grid-template-columns:1fr auto; } .gouttes { grid-column:1/-1; grid-row:2; } }
  `]
})
export class Synthese implements OnInit {
  private api = inject(ReservoirService);
  private dist = inject(DistributionService);
  reservoirs: any[] = []; regions: any[] = []; prochaines: any[] = [];
  total = 0; capacite = 0; taux = 0; manque = 0; alertes = 0; charge = false; erreur = false;
  dix = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  remplit(pct: number, n: number) { return Math.min(100, Math.max(0, (pct - n * 10) * 10)) + '%'; }
  ngOnInit() { this.load(); }
  load() {
    this.erreur = false;
    forkJoin([this.api.getAllReservoirs(), this.dist.getAllPlans(), this.dist.getAllRegions()]).subscribe({
      next: ([r, p, g]) => {
        this.reservoirs = r.map(c => {
          const pct = c.capacite ? Math.round(c.niveauActuel / c.capacite * 100) : 0;
          return { ...c, pct, classe: pct <= 20 ? 'red' : pct < 40 ? 'amber' : '', etat: pct <= 20 ? 'Presque vide' : pct < 40 ? 'Niveau bas' : 'Niveau correct' };
        }).sort((a, b) => a.pct - b.pct);
        this.regions = g.map(z => {
          const alloue = p.filter(v => v.regionId === z.id).reduce((s, v) => s + v.volumeAttribue, 0);
          return { ...z, alloue, reste: Math.max(0, z.besoinEau - alloue), pct: z.besoinEau ? Math.min(100, alloue / z.besoinEau * 100) : 0 };
        }).sort((a, b) => b.reste - a.reste);
        const aujourdhui = new Date().setHours(0, 0, 0, 0);
        this.prochaines = p.filter(v => new Date(v.datePlanifiee).getTime() >= aujourdhui)
          .sort((a, b) => a.datePlanifiee.localeCompare(b.datePlanifiee)).slice(0, 5)
          .map(v => ({ ...v, reservoir: r.find(c => c.id === v.reservoirId)?.nom, region: g.find(z => z.id === v.regionId)?.nom }));
        this.total = r.reduce((s, c) => s + c.niveauActuel, 0);
        this.capacite = r.reduce((s, c) => s + c.capacite, 0);
        this.taux = this.capacite ? Math.round(this.total / this.capacite * 100) : 0;
        this.manque = this.regions.reduce((s, z) => s + z.reste, 0);
        this.alertes = this.reservoirs.filter(c => c.classe).length;
        this.charge = true;
      },
      error: () => this.erreur = true
    });
  }
}
