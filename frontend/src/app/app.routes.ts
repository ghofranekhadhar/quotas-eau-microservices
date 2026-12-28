import { Routes } from '@angular/router';
import { Dashboard, Crud, Mesures } from './pages';
import { Synthese } from './synthese';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard },
  { path: 'synthese', component: Synthese },
  { path: 'reservoirs', component: Crud, data: { kind: 'reservoirs' } },
  { path: 'regions', component: Crud, data: { kind: 'regions' } },
  { path: 'plans', component: Crud, data: { kind: 'plans' } },
  { path: 'mesures', component: Mesures }
];
