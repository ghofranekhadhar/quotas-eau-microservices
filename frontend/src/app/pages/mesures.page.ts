import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Page, TOAST } from './page.base';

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
