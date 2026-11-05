/**
 * Product Catalog & Barcode Engine Models
 * Reference: Implementation-Plans/Frontend/10-PRODUCTS/PRODUCTS-MASTER-PLAN.md
 */

export interface ProductDto {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  supplierId: number;
  supplierName: string;
  defaultPurchasePrice: number;
  sellingPrice: number;
  barcodeNumber: string | null;
  createdAtUtc: string;
  lastModifiedAtUtc: string | null;
}

export interface CreateProductRequest {
  name: string;
  categoryId: number;
  supplierId: number;
  defaultPurchasePrice: number;
  sellingPrice: number;
}

export interface UpdateProductRequest {
  name: string;
  categoryId: number;
  supplierId: number;
  defaultPurchasePrice: number;
  sellingPrice: number;
}

export interface BarcodeDto {
  productId: number;
  barcodeNumber: string;
  barcodeFormat: string;
  barcodeImageBase64: string;
  isNewlyAssigned: boolean;
}

export interface BarcodeLabelDto {
  productName: string;
  sellingPrice: number;
  barcodeImageBase64: string;
  barcodeNumber: string;
}

export interface GenerateBarcodeRequest {
  confirmReplacement?: boolean;
  replacementReason?: string | null;
}

export interface ProductStockDto {
  productId: number;
  productName: string;
  availableQuantity: number;
  lastUpdatedUtc: string;
}
