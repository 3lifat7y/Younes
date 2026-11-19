import { Injectable, signal, computed, OnDestroy, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import * as qz from 'qz-tray';
import { environment } from '../../../environments/environment';
import {
  QzConnectionStatus,
  QzConnectionState
} from '../models/printing.models';

/**
 * Low-Level QZ Tray WebSocket Connection & Security Service
 * Younes Perfumes & Cosmetics POS System
 *
 * Responsibilities:
 * - Establishes and manages persistent WebSocket connection to local QZ Tray (ports 8181/8182).
 * - Exposes connection status via Angular Signals for reactive UI binding.
 * - Prevents duplicate connection attempts across multiple components.
 * - Detects connection drops and handles reconnection gracefully.
 * - Configures QZ Tray cryptographic certificate and SHA-512 signing promises via .NET backend.
 * - Ensures the browser POS application remains 100% usable even if QZ Tray is offline.
 */
@Injectable({
  providedIn: 'root'
})
export class QzTrayService implements OnDestroy {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly printingApiUrl = `${environment.apiBaseUrl}/printing`;

  private connectingPromise: Promise<boolean> | null = null;
  private isDestroyed = false;
  private lastSecurityStage: 'websocket' | 'certificate' | 'signing' = 'websocket';
  private securityErrorDetail: string | null = null;

  readonly status = signal<QzConnectionStatus>('disconnected');
  readonly connectionState = signal<QzConnectionState>({
    status: 'disconnected',
    messageAr: 'خدمة الطباعة غير متصلة'
  });

  readonly isConnected = computed(() => this.status() === 'connected');
  readonly isConnecting = computed(() => this.status() === 'connecting');
  readonly hasError = computed(() => this.status() === 'error');
  readonly statusMessage = computed(() => this.connectionState().messageAr);

  constructor() {
    this.setupQzSecurity();
    this.setupQzEventCallbacks();
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    if (this.isActive()) {
      try {
        qz.websocket.disconnect().catch(() => {});
      } catch {
        // Safe shutdown
      }
    }
  }

  /**
   * Determine whether QZ Tray WebSocket connection is currently active.
   */
  isActive(): boolean {
    try {
      return typeof qz !== 'undefined' && !!qz.websocket && qz.websocket.isActive();
    } catch {
      return false;
    }
  }

  /**
   * Fetch public X.509 PEM certificate from .NET backend.
   */
  async fetchCertificate(): Promise<string> {
    if (!this.http) return '';
    return firstValueFrom(
      this.http.get(`${this.printingApiUrl}/certificate`, { responseType: 'text' })
    );
  }

  /**
   * Request backend to sign a message using its RSA private key (SHA-512).
   */
  async signPayload(toSign: string): Promise<string> {
    if (!this.http) return '';
    const res = await firstValueFrom(
      this.http.post<{ signature: string }>(`${this.printingApiUrl}/sign`, { toSign })
    );
    return res.signature;
  }

  /**
   * Configure cryptographic signing and certificate validation promises with QZ Tray.
   */
  private setupQzSecurity(): void {
    if (!this.http) {
      return;
    }
    try {
      if (typeof qz !== 'undefined' && qz.security) {
        qz.security.setSignatureAlgorithm('SHA512');

        // Set certificate retrieval promise with strict security (never fall back to unsigned)
        qz.security.setCertificatePromise(
          (resolve, reject) => {
            this.lastSecurityStage = 'certificate';
            this.fetchCertificate()
              .then(cert => {
                if (!cert || cert.trim().length === 0) {
                  this.securityErrorDetail = 'CERT_EMPTY';
                  reject(new Error('الشهادة الرقمية فارغة أو غير متوفرة من الخادم'));
                } else {
                  this.securityErrorDetail = null;
                  resolve(cert.trim());
                }
              })
              .catch(err => {
                console.error('Failed to retrieve signing certificate from backend:', err);
                this.securityErrorDetail = 'CERT_FETCH_FAILED';
                reject(err);
              });
          },
          { rejectOnFailure: true }
        );

        // Set signature calculation factory
        qz.security.setSignaturePromise((toSign: string) => {
          return (resolve: (signature: string) => void, reject: (err: any) => void) => {
            this.lastSecurityStage = 'signing';
            this.signPayload(toSign)
              .then(signature => {
                if (!signature || signature.trim().length === 0) {
                  this.securityErrorDetail = 'SIGN_EMPTY';
                  reject(new Error('التوقيع الرقمي فارغ أو غير صالح'));
                } else {
                  this.securityErrorDetail = null;
                  resolve(signature.trim());
                }
              })
              .catch(err => {
                console.error('Cryptographic signing request failed:', err);
                this.securityErrorDetail = 'SIGN_FETCH_FAILED';
                reject(err);
              });
          };
        });
      }
    } catch (e) {
      console.warn('Failed to configure QZ Tray cryptographic security:', e);
    }
  }

  /**
   * Connect to local QZ Tray WebSocket server.
   * Reuses ongoing connection promise or active connection to prevent duplicate requests.
   */
  async connect(): Promise<boolean> {
    if (this.isActive()) {
      this.status.set('connected');
      this.connectionState.set({
        status: 'connected',
        messageAr: 'خدمة الطباعة متصلة (QZ Tray)',
        version: qz.version,
        connectedAt: this.connectionState().connectedAt || new Date()
      });
      return true;
    }

    if (this.connectingPromise) {
      return this.connectingPromise;
    }

    this.status.set('connecting');
    this.connectionState.set({
      status: 'connecting',
      messageAr: 'جاري الاتصال بخدمة الطباعة...'
    });

    this.connectingPromise = this.executeConnect();
    try {
      return await this.connectingPromise;
    } finally {
      this.connectingPromise = null;
    }
  }

  /**
   * Disconnect the active QZ Tray WebSocket session.
   */
  async disconnect(): Promise<void> {
    try {
      if (this.isActive()) {
        await qz.websocket.disconnect();
      }
    } catch (err) {
      console.warn('QZ Tray disconnect error:', err);
    } finally {
      this.status.set('disconnected');
      this.connectionState.set({
        status: 'disconnected',
        messageAr: 'خدمة الطباعة غير متصلة'
      });
    }
  }

  /**
   * Safely reconnect to QZ Tray (disconnect first if active, then connect).
   */
  async reconnect(): Promise<boolean> {
    await this.disconnect();
    return this.connect();
  }

  /**
   * Direct access to the official QZ Tray client object for subsequent phases (discovery, print).
   */
  getQz(): typeof qz {
    return qz;
  }

  private setupQzEventCallbacks(): void {
    try {
      if (typeof qz !== 'undefined' && qz.websocket) {
        qz.websocket.setClosedCallbacks((evt?: any) => {
          if (this.isDestroyed) return;
          this.status.set('disconnected');
          this.connectionState.set({
            status: 'disconnected',
            messageAr: 'خدمة الطباعة غير متصلة (انقطع الاتصال)',
            errorMessage: evt?.reason || 'WebSocket connection closed'
          });
        });

        qz.websocket.setErrorCallbacks((err?: any) => {
          if (this.isDestroyed) return;
          console.warn('QZ Tray WebSocket error event:', err);
        });
      }
    } catch (e) {
      console.warn('Failed to register QZ Tray event callbacks:', e);
    }
  }

  private async executeConnect(): Promise<boolean> {
    const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';

    const connectOptions: qz.ConnectOptions = {
      host: 'localhost',
      usingSecure: isHttps,
      port: {
        insecure: [8182],
        secure: [8181]
      },
      retries: 0,
      keepAlive: 60
    };

    this.lastSecurityStage = 'websocket';
    this.securityErrorDetail = null;

    try {
      await qz.websocket.connect(connectOptions);

      this.status.set('connected');
      this.connectionState.set({
        status: 'connected',
        detailStage: 'ready',
        messageAr: 'خدمة الطباعة متصلة (QZ Tray)',
        version: qz.version,
        connectedAt: new Date()
      });
      return true;
    } catch (err: any) {
      const errMsg = err?.message || String(err);
      this.status.set('error');

      let userMsg = 'تعذر الاتصال ببرنامج QZ Tray. يرجى التأكد من تشغيل البرنامج على هذا الجهاز ثم النقر على "إعادة الاتصال".';
      let stage: 'websocket' | 'certificate' | 'signing' = 'websocket';
      const stageObserved = this.lastSecurityStage as 'websocket' | 'certificate' | 'signing';

      if (stageObserved === 'certificate' || this.securityErrorDetail === 'CERT_FETCH_FAILED') {
        stage = 'certificate';
        userMsg = 'برنامج QZ Tray يعمل محلياً، ولكن تعذر استرجاع شهادة التوقيع الرقمي من الخادم السحابي (خطأ في استجابة الخادم).';
      } else if (this.securityErrorDetail === 'CERT_EMPTY') {
        stage = 'certificate';
        userMsg = 'برنامج QZ Tray يعمل محلياً، ولكن شهادة التوقيع المستلمة من الخادم فارغة.';
      } else if (stageObserved === 'signing' || this.securityErrorDetail === 'SIGN_FETCH_FAILED') {
        stage = 'signing';
        userMsg = 'برنامج QZ Tray متصل، ولكن تعذر التوقيع الرقمي لحزم الطباعة عبر الخادم.';
      }

      this.connectionState.set({
        status: 'error',
        detailStage: stage,
        messageAr: userMsg,
        errorMessage: errMsg
      });
      return false;
    }
  }
}
