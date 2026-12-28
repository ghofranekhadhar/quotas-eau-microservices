import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from './services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
  <aside>
    <div class="brand">Quotas d'eau<small>Gestion régionale</small></div>
    <nav>
      @for (l of links; track l[0]) { <a [routerLink]="l[0]" routerLinkActive="on"><svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="l[2]"/></svg>{{ l[1] }}</a> }
    </nav>
    <div class="auth-section">
      @if (auth.isAuthenticated()) {
        <div class="user-info">
          <svg viewBox="0 0 24 24" aria-hidden="true" class="user-icon"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
          <div class="user-details">
            <span class="user-name">{{ auth.getUserName() }}</span>
            <span class="user-role">{{ auth.isAdmin() ? 'Administrateur' : 'Lecteur' }}</span>
          </div>
        </div>
        <button class="btn-logout" (click)="auth.logout()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>
          Déconnexion
        </button>
      } @else {
        <button class="btn-login" (click)="auth.login()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 7L9.6 8.4l2.6 2.6H2v2h10.2l-2.6 2.6L11 17l5-5zm9 12h-8v2h8c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-8v2h8v14z"/></svg>
          Connexion
        </button>
      }
    </div>
  </aside>
  <main><router-outlet /></main>`
})
export class AppComponent {
  auth = inject(AuthService);
  links = [['/dashboard', 'Tableau de bord', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'], ['/synthese', 'Vue simple', 'M4 6h16M4 12h16M4 18h10'], ['/reservoirs', 'Réservoirs', 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'], ['/mesures', 'Mesures', 'M4 20V10M10 20V4M16 20v-7M22 20H2'], ['/regions', 'Régions', 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 11a2 2 0 1 0 0-4a2 2 0 0 0 0 4z'], ['/plans', 'Plans de distribution', 'M4 6h16v14H4zM4 10h16M9 3v5M15 3v5']];
}
