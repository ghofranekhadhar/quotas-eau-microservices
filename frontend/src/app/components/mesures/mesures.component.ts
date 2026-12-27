import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReservoirService } from '../../services/reservoir.service';
import { MesureNiveau } from '../../models/reservoir.model';
import { ErrorService, ErrorMessage } from '../../services/error.service';

@Component({
  selector: 'app-mesures',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="mesures">
      <h1>Mesures de niveau - Réservoir {{ reservoirId }}</h1>
      
      <div *ngIf="errorMessage" class="error-alert">
        <strong>Erreur ({{ errorMessage.status }}):</strong> {{ errorMessage.message }}
      </div>

      <div class="form-section">
        <h2>Ajouter une mesure</h2>
        <form (ngSubmit)="addMesure()">
          <input [(ngModel)]="newMesure.volume" name="volume" type="number" placeholder="Volume (m³)" required>
          <button type="submit">Ajouter</button>
        </form>
      </div>

      <div class="list-section">
        <h2>Historique</h2>
        <div *ngIf="mesures.length === 0" class="no-data">Aucune mesure</div>
        <table *ngIf="mesures.length > 0">
          <thead>
            <tr>
              <th>Date</th>
              <th>Volume (m³)</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let m of mesures">
              <td>{{ m.dateMesure }}</td>
              <td>{{ m.volume | number:'1.0-0' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .mesures { padding: 20px; }
    h1, h2 { color: #333; }
    
    .error-alert {
      background: #fee;
      color: #c00;
      padding: 15px;
      border: 1px solid #fcc;
      border-radius: 4px;
      margin-bottom: 20px;
    }
    
    form { display: grid; gap: 10px; max-width: 300px; }
    input, button { padding: 8px; border: 1px solid #ddd; border-radius: 4px; }
    button { background: #0066cc; color: white; cursor: pointer; }
    button:hover { background: #0052a3; }
    
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #f5f5f5; }
  `]
})
export class MesuresComponent implements OnInit {
  reservoirId: number = 0;
  mesures: MesureNiveau[] = [];
  errorMessage: ErrorMessage | null = null;
  newMesure: MesureNiveau = {
    id: 0,
    reservoirId: 0,
    volume: 0,
    dateMesure: ''
  };

  constructor(
    private route: ActivatedRoute,
    private reservoirService: ReservoirService,
    private errorService: ErrorService
  ) {
    this.errorService.error$.subscribe(error => {
      this.errorMessage = error;
    });
  }

  ngOnInit(): void {
    this.reservoirId = Number(this.route.snapshot.paramMap.get('reservoirId'));
    this.newMesure.reservoirId = this.reservoirId;
    this.loadMesures();
  }

  loadMesures(): void {
    this.reservoirService.getMesuresByReservoir(this.reservoirId).subscribe({
      next: (data) => this.mesures = data,
      error: (error) => this.errorService.handleError(error)
    });
  }

  addMesure(): void {
    if (this.newMesure.volume > 0) {
      this.reservoirService.addMesure(this.reservoirId, this.newMesure).subscribe({
        next: () => {
          this.newMesure.volume = 0;
          this.loadMesures();
        },
        error: (error) => this.errorService.handleError(error)
      });
    }
  }
}
