import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReservoirService } from '../../services/reservoir.service';
import { Reservoir } from '../../models/reservoir.model';
import { ErrorService, ErrorMessage } from '../../services/error.service';

@Component({
  selector: 'app-reservoirs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="reservoirs">
      <h1>Gestion des réservoirs</h1>
      
      <div *ngIf="errorMessage" class="error-alert">
        <strong>Erreur ({{ errorMessage.status }}):</strong> {{ errorMessage.message }}
      </div>

      <div class="form-section">
        <h2>Ajouter un réservoir</h2>
        <form (ngSubmit)="addReservoir()">
          <input [(ngModel)]="newReservoir.nom" name="nom" placeholder="Nom" required>
          <input [(ngModel)]="newReservoir.localisation" name="localisation" placeholder="Localisation" required>
          <input [(ngModel)]="newReservoir.capacite" name="capacite" type="number" placeholder="Capacité (m³)" required>
          <input [(ngModel)]="newReservoir.niveauActuel" name="niveauActuel" type="number" placeholder="Niveau actuel (m³)" required>
          <button type="submit">Ajouter</button>
        </form>
      </div>

      <div class="list-section">
        <h2>Liste des réservoirs</h2>
        <div *ngIf="reservoirs.length === 0" class="no-data">Aucun réservoir</div>
        <table *ngIf="reservoirs.length > 0">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Localisation</th>
              <th>Capacité</th>
              <th>Niveau actuel</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of reservoirs">
              <td>{{ r.nom }}</td>
              <td>{{ r.localisation }}</td>
              <td>{{ r.capacite | number:'1.0-0' }} m³</td>
              <td>{{ r.niveauActuel | number:'1.0-0' }} m³</td>
              <td>
                <button (click)="deleteReservoir(r.id)">Supprimer</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .reservoirs { padding: 20px; }
    h1 { color: #333; }
    h2 { color: #666; }
    
    .error-alert {
      background: #fee;
      color: #c00;
      padding: 15px;
      border: 1px solid #fcc;
      border-radius: 4px;
      margin-bottom: 20px;
    }
    
    .form-section, .list-section { margin: 20px 0; }
    
    form {
      display: grid;
      gap: 10px;
      max-width: 500px;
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
    
    th { background: #f5f5f5; font-weight: bold; }
    
    .no-data { color: #999; font-style: italic; }
  `]
})
export class ReservoirsComponent implements OnInit {
  reservoirs: Reservoir[] = [];
  errorMessage: ErrorMessage | null = null;
  newReservoir: Reservoir = {
    id: 0,
    nom: '',
    localisation: '',
    capacite: 0,
    niveauActuel: 0
  };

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
      next: (data) => this.reservoirs = data,
      error: (error) => this.errorService.handleError(error)
    });
  }

  addReservoir(): void {
    if (this.newReservoir.nom && this.newReservoir.localisation && this.newReservoir.capacite > 0) {
      this.reservoirService.createReservoir(this.newReservoir).subscribe({
        next: () => {
          this.newReservoir = { id: 0, nom: '', localisation: '', capacite: 0, niveauActuel: 0 };
          this.loadReservoirs();
        },
        error: (error) => this.errorService.handleError(error)
      });
    }
  }

  deleteReservoir(id: number): void {
    if (confirm('Êtes-vous sûr?')) {
      this.reservoirService.deleteReservoir(id).subscribe({
        next: () => this.loadReservoirs(),
        error: (error) => this.errorService.handleError(error)
      });
    }
  }
}
