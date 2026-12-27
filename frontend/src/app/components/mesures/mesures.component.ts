import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReservoirService } from '../../services/reservoir.service';
import { Reservoir, MesureNiveau } from '../../models/reservoir.model';
import { ErrorService, ErrorMessage } from '../../services/error.service';

@Component({
  selector: 'app-mesures',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="mesures">
      <h1>Gestion des mesures de niveau</h1>
      
      <div *ngIf="errorMessage" class="error-alert">
        <strong>Erreur ({{ errorMessage.status }}):</strong> {{ errorMessage.message }}
      </div>

      <div class="reservoirs-list">
        <div *ngFor="let reservoir of reservoirs" class="reservoir-section">
          <div class="reservoir-header">
            <h2>{{ reservoir.nom }} ({{ reservoir.localisation }})</h2>
            <p class="level-info">Niveau actuel: {{ reservoir.niveauActuel | number:'1.0-0' }} / {{ reservoir.capacite | number:'1.0-0' }} m³</p>
          </div>

          <div class="form-section">
            <h3>Ajouter une mesure</h3>
            <form (ngSubmit)="addMesure(reservoir.id)">
              <input [(ngModel)]="newMesures[reservoir.id]" [name]="'volume-' + reservoir.id" type="number" placeholder="Volume (m³)" required>
              <button type="submit">Ajouter</button>
            </form>
          </div>

          <div class="list-section">
            <h3>Historique</h3>
            <div *ngIf="!mesuresByReservoir[reservoir.id] || mesuresByReservoir[reservoir.id].length === 0" class="no-data">Aucune mesure</div>
            <table *ngIf="mesuresByReservoir[reservoir.id] && mesuresByReservoir[reservoir.id].length > 0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Volume (m³)</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let m of mesuresByReservoir[reservoir.id]">
                  <td>{{ m.dateMesure }}</td>
                  <td>{{ m.volume | number:'1.0-0' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div *ngIf="reservoirs.length === 0" class="no-data">Aucun réservoir disponible</div>
    </div>
  `,
  styles: [`
    .mesures { padding: 20px; }
    h1 { color: #333; }
    h2 { color: #0066cc; }
    h3 { color: #666; }
    
    .error-alert {
      background: #fee;
      color: #c00;
      padding: 15px;
      border: 1px solid #fcc;
      border-radius: 4px;
      margin-bottom: 20px;
    }
    
    .reservoirs-list {
      display: grid;
      gap: 30px;
    }
    
    .reservoir-section {
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 20px;
      background: #f9f9f9;
    }
    
    .reservoir-header {
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 2px solid #0066cc;
    }
    
    .reservoir-header h2 {
      margin: 0 0 10px 0;
    }
    
    .level-info {
      font-weight: bold;
      color: #0066cc;
      margin: 0;
    }
    
    .form-section, .list-section { margin: 20px 0; }
    
    form {
      display: grid;
      gap: 10px;
      max-width: 300px;
    }
    
    input, button {
      padding: 8px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 14px;
    }
    
    button {
      background: #0066cc;
      color: white;
      cursor: pointer;
    }
    
    button:hover { background: #0052a3; }
    
    table {
      width: 100%;
      border-collapse: collapse;
    }
    
    th, td {
      padding: 10px;
      text-align: left;
      border-bottom: 1px solid #ddd;
    }
    
    th { background: #f5f5f5; }
    
    .no-data { color: #999; font-style: italic; }
  `]
})
export class MesuresComponent implements OnInit {
  reservoirs: Reservoir[] = [];
  mesuresByReservoir: { [key: number]: MesureNiveau[] } = {};
  newMesures: { [key: number]: number } = {};
  errorMessage: ErrorMessage | null = null;

  constructor(
    private reservoirService: ReservoirService,
    private errorService: ErrorService
  ) {
    this.errorService.error$.subscribe(error => {
      this.errorMessage = error;
    });
  }

  ngOnInit(): void {
    this.loadReservoirs();
  }

  loadReservoirs(): void {
    this.reservoirService.getAllReservoirs().subscribe({
      next: (data) => {
        this.reservoirs = data;
        this.reservoirs.forEach(r => {
          this.loadMesures(r.id);
          this.newMesures[r.id] = 0;
        });
      },
      error: (error) => this.errorService.handleError(error)
    });
  }

  loadMesures(reservoirId: number): void {
    this.reservoirService.getMesuresByReservoir(reservoirId).subscribe({
      next: (data) => {
        this.mesuresByReservoir[reservoirId] = data;
      },
      error: (error) => this.errorService.handleError(error)
    });
  }

  addMesure(reservoirId: number): void {
    const volume = this.newMesures[reservoirId];
    if (volume > 0) {
      const mesure: MesureNiveau = {
        id: 0,
        reservoirId: reservoirId,
        volume: volume,
        dateMesure: new Date().toISOString()
      };
      this.reservoirService.addMesure(reservoirId, mesure).subscribe({
        next: () => {
          this.newMesures[reservoirId] = 0;
          this.loadMesures(reservoirId);
          this.loadReservoirs();
        },
        error: (error) => this.errorService.handleError(error)
      });
    }
  }
}
