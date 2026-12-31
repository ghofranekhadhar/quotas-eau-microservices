import { Routes } from '@angular/router';
import { Dashboard, ReservoirsPage, RegionsPage, PlansPage, MesuresPage } from './pages/index';
import { Synthese } from './synthese';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard },
  { path: 'synthese', component: Synthese },
  { path: 'reservoirs', component: ReservoirsPage },
  { path: 'regions', component: RegionsPage },
  { path: 'plans', component: PlansPage },
  { path: 'mesures', component: MesuresPage }
];
