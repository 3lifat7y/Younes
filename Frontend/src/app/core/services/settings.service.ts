import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ChangePinRequest {
  currentPin: string;
  newPin: string;
}

/**
 * System Settings Service
 * Manages operational parameters and the single shared System PIN.
 */
@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private readonly http = inject(HttpClient);

  /**
   * Update the single shared System PIN across all POS terminals.
   * Calls PUT /api/v1/settings/pin
   */
  changePin(currentPin: string, newPin: string): Observable<void> {
    const payload: ChangePinRequest = { currentPin, newPin };
    const url = `${environment.apiBaseUrl}/settings/pin`;
    return this.http.put<void>(url, payload);
  }
}
