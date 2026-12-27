import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReservoirService } from '../../services/reservoir.service';
import { DistributionService } from '../../services/distribution.service';
import { Reservoir } from '../../models/reservoir.model';
import { RestrictionReservoir } from '../../models/distribution.model';
import { ErrorService, ErrorMessage } from '../../services/error.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="dashboard">
      <h1>Tableau de bord</h1>
      
      <div *ngIf="errorMessage" class="error-alert">
        <strong>Erreur ({{ errorMessage.status }}):</strong> {{ errorMessage.message }}
      </div>

      <div class="section">
        <h2>État des réservoirs</h2>
        <div *ngIf="reservoirs.length === 0" class="no-data">Aucun réservoir disponible</div>
        <div class="reservoirs-grid">
          <div *ngFor="let reservoir of reservoirs" class="reservoir-card">
            <h3>{{ reservoir.nom }}</h3>
            <p><strong>Localisation:</strong> {{ reservoir.localisation }}</p>
            <div class="progress-bar">
              <div class="progress" [style.width.%]="(reservoir.niveauActuel / reservoir.capacite) * 100"></div>
            </div>
            <p class="level-info">
              {{ reservoir.niveauActuel | number:'1.0-0' }} / {{ reservoir.capacite | number:'1.0-0' }} m³
              ({{ ((reservoir.niveauActuel / reservoir.capacite) * 100) | number:'1.0-0' }}%)
            </p>
            <div *ngIf="getRestriction(reservoir.id)" class="restriction-badge">
              ⚠️ Restriction active
            </div>
          </div>
        </div>
      </div>

      <div class="section">
        <h2>Restrictions actives</h2>
        <div *ngIf="restrictions.length === 0" class="no-data">Aucune restriction</div>
        <div class="restrictions-list">
          <div *ngFor="let restriction of restrictions" class="restriction-item">
            <strong>Réservoir {{ restriction.reservoirId }}:</strong> {{ restriction.raison }}
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { padding: 20px; }
    .section { margin: 30px 0; }
    h1 { color: #333; }
    h2 { color: #666; border-bottom: 2px solid #0066cc; padding-bottom: 10px; }
    
    .error-alert {
      background: #fee;
      color: #c00;
      padding: 15px;
      border: 1px solid #fcc;
      border-radius: 4px;
      margin-bottom: 20px;
    }
    
    .no-data {
      color: #999;
      font-style: italic;
      padding: 10px;
    }
    
    .reservoirs-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 20px;
    }
    
    .reservoir-card {
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 15px;
      background: #f9f9f9;
    }
    
    .reservoir-card h3 { margin-top: 0; }
    
    .progress-bar {
      width: 100%;
      height: 20px;
      background: #eee;
      border-radius: 4px;
      overflow: hidden;
      margin: 10px 0;
    }
    
    .progress {
      height: 100%;
      background: linear-gradient(90deg, #0066cc, #00cc66);
      transition: width 0.3s;
    }
    
    .level-info {
      font-weight: bold;
      color: #0066cc;
    }
    
    .restriction-badge {
      background: #ffa500;
      color: white;
      padding: 8px;
      border-radius: 4px;
      margin-top: 10px;
    }
    
    .restrictions-list {
      display: grid;
      gap: 10px;
    }
    
    .restriction-item {
      background: #fee;
      border-left: 4px solid #c00;
      padding: 10px;
      border-radius: 4px;
    }
  `]
})
export class DashboardComponent implements OnInit {
  reservoirs: Reservoir[] = [];
  restrictions: RestrictionReservoir[] = [];
  errorMessage: ErrorMessage | null = null;

  constructor(
    private reservoirService: ReservoirService,
    private distributionService: DistributionService,
    private errorService: ErrorService
  ) {
    this.errorService.error$.subscribe(error => {
      this.errorMessage = error;
    });
  }

  ngOnInit(): void {
    this.loadReservoirs();
    this.loadRestrictions();
  }

  loadReservoirs(): void {
    this.reservoirService.getAllReservoirs().subscribe({
      next: (data) => this.reservoirs = data,
      error: (error) => this.errorService.handleError(error)
    });
  }

  loadRestrictions(): void {
    this.distributionService.getRestrictions().subscribe({
      next: (data) => this.restrictions = data,
      error: (error) => this.errorService.handleError(error)
    });
  }

  getRestriction(reservoirId: number): RestrictionReservoir | undefined {
    return this.restrictions.find(r => r.reservoirId === reservoirId && r.active);
  }
}
