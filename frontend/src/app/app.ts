import { Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink],
  template: `
    <div class="app">
      <nav class="navbar">
        <h1>Gestion des Quotas d'Eau Régionaux</h1>
        <ul>
          <li><a routerLink="/dashboard">Tableau de bord</a></li>
          <li><a routerLink="/reservoirs">Réservoirs</a></li>
          <li><a routerLink="/mesures">Mesures</a></li>
          <li><a routerLink="/regions">Régions</a></li>
          <li><a routerLink="/plans">Plans</a></li>
        </ul>
      </nav>
      
      <main class="content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .app {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    
    .navbar {
      background: #0066cc;
      color: white;
      padding: 15px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .navbar h1 {
      margin: 0;
      font-size: 24px;
    }
    
    .navbar ul {
      list-style: none;
      display: flex;
      gap: 20px;
      margin: 0;
      padding: 0;
    }
    
    .navbar a {
      color: white;
      text-decoration: none;
      padding: 8px 12px;
      border-radius: 4px;
      transition: background 0.3s;
    }
    
    .navbar a:hover {
      background: rgba(255,255,255,0.2);
    }
    
    .content {
      flex: 1;
      max-width: 1200px;
      margin: 0 auto;
      width: 100%;
    }
  `]
})
export class AppComponent {
  title = 'frontend';
}
