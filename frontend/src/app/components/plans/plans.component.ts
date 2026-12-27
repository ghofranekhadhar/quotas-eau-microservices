import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DistributionService } from '../../services/distribution.service';
import { ReservoirService } from '../../services/reservoir.service';
import { PlanDistribution, Region } from '../../models/distribution.model';
import { Reservoir } from '../../models/reservoir.model';
import { ErrorService, ErrorMessage } from '../../services/error.service';

@Component({
  selector: 'app-plans',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="plans">
      <h1>Gestion des plans de distribution</h1>
      
      <div *ngIf="errorMessage" class="error-alert">
        <strong>Erreur ({{ errorMessage.status }}):</strong> {{ errorMessage.message }}
      </div>

      <div class="form-section">
        <h2>Ajouter un plan</h2>
        <form (ngSubmit)="addPlan()">
          <select [(ngModel)]="newPlan.regionId" name="regionId" required>
            <option value="" disabled>Sélectionner une région</option>
            <option *ngFor="let r of regions" [value]="r.id">{{ r.nom }}</option>
          </select>
          <select [(ngModel)]="newPlan.reservoirId" name="reservoirId" required>
            <option value="" disabled>Sélectionner un réservoir</option>
            <option *ngFor="let res of reservoirs" [value]="res.id">{{ res.nom }} ({{ res.niveauActuel }}/{{ res.capacite }} m³)</option>
          </select>
          <input [(ngModel)]="newPlan.volumeAttribue" name="volume" type="number" placeholder="Volume attribué (m³)" required>
          <input [(ngModel)]="newPlan.datePlanifiee" name="date" type="datetime-local" required>
          <button type="submit">Ajouter</button>
        </form>
      </div>

      <div class="list-section">
        <h2>Liste des plans</h2>
        <div *ngIf="plans.length === 0" class="no-data">Aucun plan</div>
        <table *ngIf="plans.length > 0">
          <thead>
            <tr>
              <th>Région</th>
              <th>Réservoir</th>
              <th>Volume (m³)</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of plans">
              <td>{{ getRegionName(p.regionId) }}</td>
              <td>{{ getReservoirName(p.reservoirId) }}</td>
              <td>{{ p.volumeAttribue | number:'1.0-0' }}</td>
              <td>{{ p.datePlanifiee }}</td>
              <td><button (click)="deletePlan(p.id)">Supprimer</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .plans { padding: 20px; }
    h1, h2 { color: #333; }
    
    .error-alert {
      background: #fee;
      color: #c00;
      padding: 15px;
      border: 1px solid #fcc;
      border-radius: 4px;
      margin-bottom: 20px;
    }
    
    form { display: grid; gap: 10px; max-width: 500px; }
    input, select, button { padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; }
    button { background: #0066cc; color: white; cursor: pointer; }
    button:hover { background: #0052a3; }
    
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #f5f5f5; }
  `]
})
export class PlansComponent implements OnInit {
  plans: PlanDistribution[] = [];
  regions: Region[] = [];
  reservoirs: Reservoir[] = [];
  errorMessage: ErrorMessage | null = null;
  newPlan: PlanDistribution = {
    id: 0,
    regionId: 0,
    reservoirId: 0,
    volumeAttribue: 0,
    datePlanifiee: ''
  };

  constructor(
    private distributionService: DistributionService,
    private reservoirService: ReservoirService,
    private errorService: ErrorService
  ) {
    this.errorService.error$.subscribe(error => {
      this.errorMessage = error;
    });
  }

  ngOnInit(): void {
    this.loadPlans();
    this.loadRegions();
    this.loadReservoirs();
  }

  loadPlans(): void {
    this.distributionService.getAllPlans().subscribe({
      next: (data) => this.plans = data,
      error: (error) => this.errorService.handleError(error)
    });
  }

  loadRegions(): void {
    this.distributionService.getAllRegions().subscribe({
      next: (data) => this.regions = data,
      error: (error) => this.errorService.handleError(error)
    });
  }

  loadReservoirs(): void {
    this.reservoirService.getAllReservoirs().subscribe({
      next: (data) => this.reservoirs = data,
      error: (error) => this.errorService.handleError(error)
    });
  }

  addPlan(): void {
    if (this.newPlan.regionId && this.newPlan.reservoirId && this.newPlan.volumeAttribue > 0) {
      this.distributionService.createPlan(this.newPlan).subscribe({
        next: () => {
          this.newPlan = { id: 0, regionId: 0, reservoirId: 0, volumeAttribue: 0, datePlanifiee: '' };
          this.loadPlans();
        },
        error: (error) => this.errorService.handleError(error)
      });
    }
  }

  deletePlan(id: number): void {
    if (confirm('Êtes-vous sûr?')) {
      this.distributionService.deletePlan(id).subscribe({
        next: () => this.loadPlans(),
        error: (error) => this.errorService.handleError(error)
      });
    }
  }

  getRegionName(regionId: number): string {
    return this.regions.find(r => r.id === regionId)?.nom || 'Inconnue';
  }

  getReservoirName(reservoirId: number): string {
    return this.reservoirs.find(r => r.id === reservoirId)?.nom || 'Inconnue';
  }
}
