import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
  <aside>
    <div class="brand">Quotas d’eau<small>Gestion régionale</small></div>
    <nav>
      @for (l of links; track l[0]) { <a [routerLink]="l[0]" routerLinkActive="on"><svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="l[2]"/></svg>{{ l[1] }}</a> }
    </nav>
  </aside>
  <main><router-outlet /></main>`
})
export class AppComponent {
  links = [['/dashboard', 'Tableau de bord', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'], ['/synthese', 'Vue simple', 'M4 6h16M4 12h16M4 18h10'], ['/reservoirs', 'Réservoirs', 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z'], ['/mesures', 'Mesures', 'M4 20V10M10 20V4M16 20v-7M22 20H2'], ['/regions', 'Régions', 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 11a2 2 0 1 0 0-4a2 2 0 0 0 0 4z'], ['/plans', 'Plans de distribution', 'M4 6h16v14H4zM4 10h16M9 3v5M15 3v5']];
}
