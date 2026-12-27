import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ErrorMessage {
  status: number;
  message: string;
  timestamp: Date;
}

@Injectable({
  providedIn: 'root'
})
export class ErrorService {
  private errorSubject = new BehaviorSubject<ErrorMessage | null>(null);
  public error$ = this.errorSubject.asObservable();

  constructor() {}

  handleError(error: any): void {
    let message = 'Une erreur est survenue';
    let status = 500;

    if (error.status === 404) {
      message = 'Ressource non trouvée (404)';
      status = 404;
    } else if (error.status === 409) {
      message = 'Conflit : Volume insuffisant ou niveau critique (409)';
      status = 409;
    } else if (error.status === 503) {
      message = 'Service indisponible. Veuillez réessayer plus tard (503)';
      status = 503;
    } else if (error.error && error.error.message) {
      message = error.error.message;
      status = error.status || 500;
    } else if (error.message) {
      message = error.message;
      status = error.status || 500;
    }

    this.errorSubject.next({
      status,
      message,
      timestamp: new Date()
    });

    // Auto-clear after 5 seconds
    setTimeout(() => this.clearError(), 5000);
  }

  clearError(): void {
    this.errorSubject.next(null);
  }
}
