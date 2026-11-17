import { Injectable, inject, signal, OnDestroy } from '@angular/core';
import { Subject, Subscription, of } from 'rxjs';
import { debounceTime, switchMap, catchError, tap } from 'rxjs/operators';
import { PurchasesService } from './purchases.service';
import {
  PurchaseDraftSnapshot,
  PurchaseDraftLineItem,
  CreatePurchaseInvoiceRequest,
  UpdatePurchaseInvoiceRequest,
  PurchaseInvoiceDto,
  PurchaseInvoiceSummaryDto
} from '../models/purchase.models';

export type AutoSaveState = 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR' | 'LOCAL_ONLY';

/**
 * Purchase Draft Persistence & Auto-Save Service
 * Manages active purchase draft state, resilient localStorage/sessionStorage snapshot caching,
 * and debounced auto-save engine preventing data loss on navigation or refresh.
 */
@Injectable({
  providedIn: 'root'
})
export class PurchaseDraftService implements OnDestroy {
  private readonly purchasesService = inject(PurchasesService);
  private readonly snapshotStorageKey = 'younes_purchase_draft_snapshot';

  readonly activeDraftId = signal<number | null>(null);
  readonly activeDraftInvoiceNumber = signal<string | null>(null);
  readonly isAutoSaving = signal<boolean>(false);
  readonly autoSaveStatus = signal<AutoSaveState>('IDLE');
  readonly lastSavedAt = signal<Date | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly hasUnsavedChanges = signal<boolean>(false);
  readonly latestSnapshot = signal<PurchaseDraftSnapshot | null>(this.loadSnapshotFromStorage());

  private readonly autoSaveTrigger$ = new Subject<{ snapshot: PurchaseDraftSnapshot; version: number }>();
  private readonly subscriptions = new Subscription();

  private currentVersion = 0;
  private onDraftCreatedCallback?: (draft: PurchaseInvoiceDto) => void;

  constructor() {
    this.initDraftFromStorage();
    this.setupAutoSavePipeline();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  /**
   * Register a callback invoked when a new draft is first created on the backend
   * (e.g. to update the router URL silently to /purchases/:id/edit).
   */
  setOnDraftCreated(callback: (draft: PurchaseInvoiceDto) => void): void {
    this.onDraftCreatedCallback = callback;
  }

  /**
   * Load snapshot from storage on startup.
   */
  private loadSnapshotFromStorage(): PurchaseDraftSnapshot | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = sessionStorage.getItem(this.snapshotStorageKey) || localStorage.getItem(this.snapshotStorageKey);
      if (!raw) return null;
      return JSON.parse(raw) as PurchaseDraftSnapshot;
    } catch {
      return null;
    }
  }

  private initDraftFromStorage(): void {
    const snapshot = this.loadSnapshotFromStorage();
    if (snapshot) {
      if (snapshot.draftId) {
        this.activeDraftId.set(snapshot.draftId);
      }
      if (snapshot.invoiceNumber) {
        this.activeDraftInvoiceNumber.set(snapshot.invoiceNumber);
      }
      this.currentVersion = snapshot.version || 0;
    }
  }

  /**
   * Notify the service of in-progress modifications.
   * Immediately saves locally for crash resilience, then queues debounced server auto-save.
   */
  notifyChange(
    draftId: number | null,
    invoiceNumber: string,
    supplierId: number | null,
    invoiceDate: string,
    items: PurchaseDraftLineItem[]
  ): void {
    this.currentVersion++;
    const version = this.currentVersion;

    const snapshot: PurchaseDraftSnapshot = {
      draftId: draftId ?? this.activeDraftId(),
      invoiceNumber: invoiceNumber ? invoiceNumber.trim() : '',
      supplierId,
      invoiceDate: invoiceDate || new Date().toISOString().substring(0, 10),
      items: items.map((it) => ({ ...it })),
      savedAtUtc: new Date().toISOString(),
      version
    };

    this.saveWorkingSnapshotLocally(snapshot);
    this.hasUnsavedChanges.set(true);

    // Queue server auto-save
    this.autoSaveTrigger$.next({ snapshot, version });
  }

  /**
   * Save working snapshot to sessionStorage and localStorage synchronously.
   */
  saveWorkingSnapshotLocally(snapshot: PurchaseDraftSnapshot): void {
    this.latestSnapshot.set(snapshot);
    if (snapshot.draftId) {
      this.activeDraftId.set(snapshot.draftId);
    }
    if (snapshot.invoiceNumber) {
      this.activeDraftInvoiceNumber.set(snapshot.invoiceNumber);
    }

    if (typeof window !== 'undefined') {
      try {
        const serialized = JSON.stringify(snapshot);
        sessionStorage.setItem(this.snapshotStorageKey, serialized);
        localStorage.setItem(this.snapshotStorageKey, serialized);
      } catch {
        // Fallback for restricted storage environments
      }
    }
  }

  /**
   * Retrieve the current local working snapshot if any exists.
   */
  getWorkingSnapshot(): PurchaseDraftSnapshot | null {
    return this.latestSnapshot() || this.loadSnapshotFromStorage();
  }

  /**
   * Check if there is an active draft that has meaningful entered data.
   */
  hasResumableDraft(): boolean {
    const snap = this.getWorkingSnapshot();
    if (!snap) return false;
    const hasItems = snap.items && snap.items.length > 0;
    const hasSupplier = snap.supplierId !== null && snap.supplierId !== undefined;
    const hasInvoiceNumber = !!(snap.invoiceNumber && snap.invoiceNumber.trim().length > 0);
    return hasItems || hasSupplier || hasInvoiceNumber || snap.draftId !== null;
  }

  /**
   * Set the active draft ID explicitly (e.g. when opening a draft for editing).
   */
  setActiveDraft(id: number | null, invoiceNumber?: string | null): void {
    this.activeDraftId.set(id);
    this.activeDraftInvoiceNumber.set(invoiceNumber ?? null);
    const snap = this.getWorkingSnapshot();
    if (snap) {
      snap.draftId = id;
      if (invoiceNumber) snap.invoiceNumber = invoiceNumber;
      this.saveWorkingSnapshotLocally(snap);
    }
  }

  /**
   * Setup debounced auto-save pipeline (800ms debounce) with sequence tracking.
   */
  private setupAutoSavePipeline(): void {
    const sub = this.autoSaveTrigger$
      .pipe(
        debounceTime(800),
        switchMap(({ snapshot, version }) => {
          // If a newer version has already arrived, skip this request
          if (version < this.currentVersion) {
            return of(null);
          }

          return this.executeServerSave(snapshot, version);
        })
      )
      .subscribe();

    this.subscriptions.add(sub);
  }

  /**
   * Execute immediate server save (bypassing debounce, e.g. for "Save as Draft" button).
   */
  saveNow(
    draftId: number | null,
    invoiceNumber: string,
    supplierId: number,
    invoiceDate: string,
    items: PurchaseDraftLineItem[]
  ) {
    this.currentVersion++;
    const version = this.currentVersion;

    const snapshot: PurchaseDraftSnapshot = {
      draftId: draftId ?? this.activeDraftId(),
      invoiceNumber: invoiceNumber ? invoiceNumber.trim() : '',
      supplierId,
      invoiceDate: invoiceDate || new Date().toISOString().substring(0, 10),
      items: items.map((it) => ({ ...it })),
      savedAtUtc: new Date().toISOString(),
      version
    };

    this.saveWorkingSnapshotLocally(snapshot);
    return this.executeServerSave(snapshot, version, true);
  }

  /**
   * Execute server save logic for both debounced auto-save and explicit manual save.
   */
  private executeServerSave(snapshot: PurchaseDraftSnapshot, version: number, isExplicitSave = false) {
    // Validate minimum requirements for backend persistence:
    // Requires supplierId, at least 1 item with quantity > 0
    const hasValidItems = snapshot.items.length > 0 && snapshot.items.every((it) => it.quantity !== null && it.quantity > 0);
    const hasSupplier = snapshot.supplierId !== null && snapshot.supplierId > 0;

    if (!hasSupplier || !hasValidItems) {
      // Retain locally without reporting server error
      this.autoSaveStatus.set('LOCAL_ONLY');
      this.isAutoSaving.set(false);
      return of(null);
    }

    // Auto-generate a fallback draft reference if invoice number is not provided yet
    const resolvedInvoiceNumber = snapshot.invoiceNumber.trim() || `DFT-${Date.now().toString().slice(-6)}`;

    this.isAutoSaving.set(true);
    this.autoSaveStatus.set('SAVING');
    this.saveError.set(null);

    const itemsPayload = snapshot.items.map((it) => ({
      productId: it.productId,
      quantity: it.quantity!,
      actualPurchasePricePerUnit: it.actualPurchasePricePerUnit
    }));

    if (snapshot.draftId) {
      // Existing draft -> Update
      const updateReq: UpdatePurchaseInvoiceRequest = {
        supplierId: snapshot.supplierId!,
        invoiceDate: new Date(snapshot.invoiceDate).toISOString(),
        items: itemsPayload,
        invoiceNumber: resolvedInvoiceNumber
      };

      return this.purchasesService.updatePurchase(snapshot.draftId, updateReq).pipe(
        tap((updated) => {
          if (version === this.currentVersion || isExplicitSave) {
            this.handleSaveSuccess(updated, snapshot, version);
          }
        }),
        catchError((err) => {
          this.handleSaveError(err, version);
          return of(null);
        })
      );
    } else {
      // New draft -> Create
      const createReq: CreatePurchaseInvoiceRequest = {
        invoiceNumber: resolvedInvoiceNumber,
        supplierId: snapshot.supplierId!,
        invoiceDate: new Date(snapshot.invoiceDate).toISOString(),
        items: itemsPayload
      };

      return this.purchasesService.createPurchase(createReq).pipe(
        tap((created) => {
          if (version === this.currentVersion || isExplicitSave) {
            this.handleSaveSuccess(created, snapshot, version);
            if (this.onDraftCreatedCallback) {
              this.onDraftCreatedCallback(created);
            }
          }
        }),
        catchError((err) => {
          this.handleSaveError(err, version);
          return of(null);
        })
      );
    }
  }

  private handleSaveSuccess(dto: PurchaseInvoiceDto, snapshot: PurchaseDraftSnapshot, version: number): void {
    this.isAutoSaving.set(false);
    this.autoSaveStatus.set('SAVED');
    this.lastSavedAt.set(new Date());
    this.saveError.set(null);
    this.hasUnsavedChanges.set(false);

    this.activeDraftId.set(dto.id);
    this.activeDraftInvoiceNumber.set(dto.invoiceNumber);

    // Update local snapshot with stable ID
    snapshot.draftId = dto.id;
    snapshot.invoiceNumber = dto.invoiceNumber;
    snapshot.version = version;
    this.saveWorkingSnapshotLocally(snapshot);
  }

  private handleSaveError(err: any, version: number): void {
    this.isAutoSaving.set(false);
    this.autoSaveStatus.set('ERROR');
    const msg = err?.parsedError?.detail || err?.message || 'تعذر الحفظ على السيرفر - التغييرات محفوظة محلياً';
    this.saveError.set(msg);
  }

  /**
   * Clear local draft snapshot and active working state
   * (e.g. when invoice is received, deleted, or user starts a fresh new invoice).
   */
  clearWorkingDraft(): void {
    this.activeDraftId.set(null);
    this.activeDraftInvoiceNumber.set(null);
    this.latestSnapshot.set(null);
    this.autoSaveStatus.set('IDLE');
    this.lastSavedAt.set(null);
    this.saveError.set(null);
    this.hasUnsavedChanges.set(false);

    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem(this.snapshotStorageKey);
        localStorage.removeItem(this.snapshotStorageKey);
      } catch {
        // Fallback
      }
    }
  }

  /**
   * Fetch all open draft invoices from the backend.
   */
  getOpenDrafts() {
    return this.purchasesService.getPurchases({ status: 'Draft' });
  }
}
