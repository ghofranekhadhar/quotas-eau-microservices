import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DistributionService } from '../../services/distribution.service';
import { Region } from '../../models/distribution.model';
import { ErrorService, ErrorMessage } from '../../services/error.service';

@Component({
  selector: 'app-regions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="regions">
      <h1>Gestion des régions</h1>
      
      <div *ngIf="errorMessage" class="error-alert">
        <strong>Erreur ({{ errorMessage.status }}):</strong> {{ errorMessage.message }}
      </div>

      <div class="form-section">
        <h2>Ajouter une région</h2>
        <form (ngSubmit)="addRegion()">
          <input [(ngModel)]="newRegion.nom" name="nom" placeholder="Nom" required>
          <input [(ngModel)]="newRegion.superficieAgricole" name="superficie" type="number" placeholder="Superficie agricole (ha)" required>
          <input [(ngModel)]="newRegion.besoinEau" name="besoin" type="number" placeholder="Besoin en eau (m³)" required>
          <input [(ngModel)]="newRegion.priorite" name="priorite" type="number" placeholder="Priorité (1=plus prioritaire)" required>
          <button type="submit">Ajouter</button>
        </form>
      </div>

      <div class="list-section">
        <h2>Liste des régions</h2>
        <div *ngIf="regions.length === 0" class="no-data">Aucune région</div>
        <table *ngIf="regions.length > 0">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Superficie (ha)</th>
              <th>Besoin eau (m³)</th>
              <th>Priorité</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of regions">
              <td>{{ r.nom }}</td>
              <td>{{ r.superficieAgricole | number:'1.0-0' }}</td>
              <td>{{ r.besoinEau | number:'1.0-0' }}</td>
              <td>{{ r.priorite }}</td>
              <td><button (click)="deleteRegion(r.id)">Supprimer</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .regions { padding: 20px; }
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
    input, button { padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; }
    button { background: #0066cc; color: white; cursor: pointer; }
    button:hover { background: #0052a3; }
    
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #f5f5f5; }
  `]
})
export class RegionsComponent implements OnInit {
  regions: Region[] = [];
  errorMessage: ErrorMessage | null = null;
  newRegion: Region = {
    id: 0,
    nom: '',
    superficieAgricole: 0,
    besoinEau: 0,
    priorite: 1
  };

  constructor(
    private distributionService: DistributionService,
    private errorService: ErrorService
  ) {
    this.errorService.error$.subscribe(error => {
      this.errorMessage = error;
    });
  }

  ngOnInit(): void {
    this.loadRegions();
  }

  loadRegions(): void {
    this.distributionService.getAllRegions().subscribe({
      next: (data) => this.regions = data,
      error: (error) => this.errorService.handleError(error)
    });
  }

  addRegion(): void {
    if (this.newRegion.nom && this.newRegion.superficieAgricole > 0 && this.newRegion.priorite > 0) {
      this.distributionService.createRegion(this.newRegion).subscribe({
        next: () => {
          this.newRegion = { id: 0, nom: '', superficieAgricole: 0, besoinEau: 0, priorite: 1 };
          this.loadRegions();
        },
        error: (error) => this.errorService.handleError(error)
      });
    }
  }

  deleteRegion(id: number): void {
    if (confirm('Êtes-vous sûr?')) {
      this.distributionService.deleteRegion(id).subscribe({
        next: () => this.loadRegions(),
        error: (error) => this.errorService.handleError(error)
      });
    }
  }
}
