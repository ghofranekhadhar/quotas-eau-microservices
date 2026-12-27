import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Reservoir, MesureNiveau } from '../models/reservoir.model';

@Injectable({
  providedIn: 'root'
})
export class ReservoirService {
  private apiUrl = '/reservoir/api/reservoirs';
  private mesuresUrl = '/reservoir/api/reservoirs';

  constructor(private http: HttpClient) {}

  getAllReservoirs(): Observable<Reservoir[]> {
    return this.http.get<Reservoir[]>(this.apiUrl);
  }

  getReservoir(id: number): Observable<Reservoir> {
    return this.http.get<Reservoir>(`${this.apiUrl}/${id}`);
  }

  createReservoir(reservoir: Reservoir): Observable<Reservoir> {
    return this.http.post<Reservoir>(this.apiUrl, reservoir);
  }

  updateReservoir(id: number, reservoir: Reservoir): Observable<Reservoir> {
    return this.http.put<Reservoir>(`${this.apiUrl}/${id}`, reservoir);
  }

  deleteReservoir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getMesuresByReservoir(reservoirId: number): Observable<MesureNiveau[]> {
    return this.http.get<MesureNiveau[]>(`${this.mesuresUrl}/${reservoirId}/mesures`);
  }

  addMesure(reservoirId: number, mesure: MesureNiveau): Observable<MesureNiveau> {
    return this.http.post<MesureNiveau>(`${this.mesuresUrl}/${reservoirId}/mesures`, mesure);
  }
}
