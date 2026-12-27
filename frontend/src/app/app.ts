import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
  <aside>
    <div class="brand">Quotas d’eau<small>Gestion régionale</small></div>
    <nav>
      @for (l of links; track l[0]) { <a [routerLink]="l[0]" routerLinkActive="on">{{ l[1] }}</a> }
    </nav>
  </aside>
  <main><router-outlet /></main>`
})
export class AppComponent {
  links = [['/dashboard', 'Tableau de bord'], ['/reservoirs', 'Réservoirs'], ['/mesures', 'Mesures'], ['/regions', 'Régions'], ['/plans', 'Plans de distribution']];
}
