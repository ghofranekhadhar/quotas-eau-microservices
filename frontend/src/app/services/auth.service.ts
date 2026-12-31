import { Injectable } from '@angular/core';
import Keycloak from 'keycloak-js';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private keycloak: Keycloak;
  private _authenticated = false;

  constructor() {
    this.keycloak = new Keycloak({
      url: window.location.hostname === 'localhost' ? 'http://localhost:8080' : window.location.origin,
      realm: 'quotas-eau',
      clientId: 'quotas-eau-client'
    });
  }

  async init(): Promise<boolean> {
    try {
      this._authenticated = await this.keycloak.init({
        onLoad: 'login-required',
        pkceMethod: 'S256',
        silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html'
      });
      return this._authenticated;
    } catch (error) {
      console.error('Erreur initialisation Keycloak:', error);
      return false;
    }
  }

  login(): void {
    this.keycloak.login({
      redirectUri: window.location.origin
    });
  }

  logout(): void {
    this.keycloak.logout({
      redirectUri: window.location.origin
    });
  }

  isAuthenticated(): boolean {
    return this._authenticated;
  }

  getToken(): string | undefined {
    return this.keycloak.token;
  }

  async updateToken(): Promise<string | undefined> {
    try {
      const refreshed = await this.keycloak.updateToken(30);
      if (refreshed) {
        console.log('Token rafraîchi');
      }
      return this.keycloak.token;
    } catch (error) {
      console.error('Erreur rafraîchissement token:', error);
      this.login();
      return undefined;
    }
  }

  getUserName(): string {
    const tokenParsed = this.keycloak.tokenParsed as any;
    if (tokenParsed) {
      return tokenParsed.given_name || tokenParsed.preferred_username || tokenParsed.email || 'Utilisateur';
    }
    return 'Utilisateur';
  }

  hasRole(role: string): boolean {
    const tokenParsed = this.keycloak.tokenParsed as any;
    if (!tokenParsed || !tokenParsed.realm_access || !tokenParsed.realm_access.roles) {
      return false;
    }
    return tokenParsed.realm_access.roles.includes(role);
  }

  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  isLecteur(): boolean {
    return this.hasRole('LECTEUR');
  }

  canWrite(): boolean {
    return this.isAdmin();
  }
}
