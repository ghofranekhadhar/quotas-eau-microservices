import { Routes } from '@angular/router';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { ReservoirsComponent } from './components/reservoirs/reservoirs.component';
import { MesuresComponent } from './components/mesures/mesures.component';
import { RegionsComponent } from './components/regions/regions.component';
import { PlansComponent } from './components/plans/plans.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'reservoirs', component: ReservoirsComponent },
  { path: 'mesures', component: MesuresComponent },
  { path: 'mesures/:reservoirId', component: MesuresComponent },
  { path: 'regions', component: RegionsComponent },
  { path: 'plans', component: PlansComponent }
];
