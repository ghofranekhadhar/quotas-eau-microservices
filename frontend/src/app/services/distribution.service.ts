import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Region, PlanDistribution, RestrictionReservoir } from '../models/distribution.model';

@Injectable({
  providedIn: 'root'
})
export class DistributionService {
  private regionsUrl = '/distribution/api/regions';
  private plansUrl = '/distribution/api/plans';
  private restrictionsUrl = '/distribution/api/restrictions';

  constructor(private http: HttpClient) {}

  // Regions
  getAllRegions(): Observable<Region[]> {
    return this.http.get<Region[]>(this.regionsUrl);
  }

  getRegion(id: number): Observable<Region> {
    return this.http.get<Region>(`${this.regionsUrl}/${id}`);
  }

  createRegion(region: Region): Observable<Region> {
    return this.http.post<Region>(this.regionsUrl, region);
  }

  updateRegion(id: number, region: Region): Observable<Region> {
    return this.http.put<Region>(`${this.regionsUrl}/${id}`, region);
  }

  deleteRegion(id: number): Observable<void> {
    return this.http.delete<void>(`${this.regionsUrl}/${id}`);
  }

  // Plans de distribution
  getAllPlans(): Observable<PlanDistribution[]> {
    return this.http.get<PlanDistribution[]>(this.plansUrl);
  }

  getPlan(id: number): Observable<PlanDistribution> {
    return this.http.get<PlanDistribution>(`${this.plansUrl}/${id}`);
  }

  getPlansByRegion(regionId: number): Observable<PlanDistribution[]> {
    return this.http.get<PlanDistribution[]>(`${this.plansUrl}/region/${regionId}`);
  }

  getPlansByReservoir(reservoirId: number): Observable<PlanDistribution[]> {
    return this.getAllPlans().pipe();
  }

  createPlan(plan: PlanDistribution): Observable<PlanDistribution> {
    return this.http.post<PlanDistribution>(this.plansUrl, plan);
  }

  updatePlan(id: number, plan: PlanDistribution): Observable<PlanDistribution> {
    return this.http.put<PlanDistribution>(`${this.plansUrl}/${id}`, plan);
  }

  deletePlan(id: number): Observable<void> {
    return this.http.delete<void>(`${this.plansUrl}/${id}`);
  }

  // Restrictions
  getRestrictions(): Observable<RestrictionReservoir[]> {
    return this.http.get<RestrictionReservoir[]>(this.restrictionsUrl);
  }
}
