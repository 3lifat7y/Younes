# Final Backend Verification Plan — POS System Backend
**Store Business Identity**: Younes Perfumes & Cosmetics — يونس للعطور ومستحضرات التجميل
**Target Framework Baseline**: .NET 10 LTS (`net10.0`) | Entity Framework Core 10.0

## 1. Overview & Purpose

This document outlines the exhaustive verification and testing procedures to be executed upon completion of all backend implementation phases for **Younes Perfumes & Cosmetics** (**يونس للعطور ومستحضرات التجميل**). The plan incorporates all **12 Authoritative Business Decisions** (Decisions 01 through 12), establishing automated test suites for sequential Code 128 barcode generation, Selling Price label verification, sales draft persistence, global purchase invoice uniqueness, Admin-only reversible purchase workflows, simple receipt formatting, independent customer balance management, and .NET 10 LTS runtime compilation.

---

## 2. Solution Build & Runtime Verification (Decision 12)

| Check ID | Verification Objective | Verification Method | Expected Outcome |
| :--- | :--- | :--- | :--- |
| **ENV-01** | Clean Solution Compilation under .NET 10 | `dotnet build Backend/PosSystem.sln -c Release --no-incremental` | Build succeeds with `0 Errors` and `0 Warnings` (`TreatWarningsAsErrors = true`). |
| **ENV-02** | Target Framework Consistency (`net10.0`) | Inspect `.csproj` files across all 7 projects | All projects target strictly `net10.0`. |
| **ENV-03** | Clean Architecture Dependency Rule | Architecture unit test (`NetArchTest.Rules`) | `Domain` has 0 dependencies. `Application` depends only on `Domain`. `Infrastructure` and `Api` depend on `Application`. |
| **ENV-04** | Solution Formatting & Analysis | `dotnet format --verify-no-changes` | Zero formatting violations against `.editorconfig`. |

---

## 3. Product Catalog & Barcode Engine Verification (Decisions 01, 02, 03, 10, 11)

### 3.1 Barcode Label Displays Selling Price (Decision 01)
```csharp
[Fact]
public async Task BarcodeLabel_MustDisplay_SellingPrice_NotPurchasePrice()
{
    // Arrange: Product with Purchase Price 200.00 and Selling Price 350.00
    int productId = 1;
    
    // Act: Request barcode label payload
    var label = await ApiClient.GetAsync<BarcodeLabelPayloadDto>($"/api/v1/products/{productId}/barcode/label");
    
    // Assert: Label contains strictly Product Name, Selling Price, Image, Number
    label.ProductName.Should().Be("Oud Royal EDP 100ml");
    label.ProductPrice.Should().Be(350.00m); // MUST be Selling Price (Decision 01)!
    label.BarcodeImageBase64.Should().NotBeNullOrEmpty();
    label.BarcodeNumber.Should().NotBeNullOrEmpty();
    
    // Negative test: Purchase Price and Supplier Name MUST NOT exist in payload
    label.GetType().GetProperty("DefaultPurchasePrice").Should().BeNull();
    label.GetType().GetProperty("SupplierName").Should().BeNull();
}
```

### 3.2 Code 128 Symbology Verification (Decision 02)
```csharp
[Fact]
public async Task BarcodeSymbology_MustBe_Code128()
{
    var barcode = await ApiClient.GetAsync<BarcodeResponseDto>("/api/v1/products/1/barcode");
    barcode.BarcodeFormat.Should().Be("CODE_128"); // Strict Code 128 symbology (Decision 02)
}
```

### 3.3 Sequential Numeric Barcode Generation (Decision 03)
```csharp
[Fact]
public async Task BarcodeGeneration_MustBe_Sequential_And_Unique()
{
    // Arrange: Create two consecutive products without barcodes
    var p1 = await ApiClient.PostAsync<ProductDetailsDto>("/api/v1/products", new { Name = "Fragrance Alpha", SupplierId = 1, CategoryId = 1, DefaultPurchasePrice = 100m, SellingPrice = 200m });
    var p2 = await ApiClient.PostAsync<ProductDetailsDto>("/api/v1/products", new { Name = "Fragrance Beta", SupplierId = 1, CategoryId = 1, DefaultPurchasePrice = 100m, SellingPrice = 200m });
    
    // Act: Generate barcodes
    var b1 = await ApiClient.PostAsync<BarcodeResponseDto>($"/api/v1/products/{p1.Id}/barcode", new { });
    var b2 = await ApiClient.PostAsync<BarcodeResponseDto>($"/api/v1/products/{p2.Id}/barcode", new { });
    
    // Assert: Sequential numeric assignment (e.g. 100001 then 100002)
    long code1 = long.Parse(b1.BarcodeNumber);
    long code2 = long.Parse(b2.BarcodeNumber);
    code2.Should().Be(code1 + 1);
}
```

### 3.4 Permanent Reservation: No Reuse of Historical Barcodes via BarcodeReservations (Decision 10)
```csharp
[Fact]
public async Task HistoricalBarcode_CannotBeReassigned_To_Another_Product()
{
    // Product 1 has barcode 100001 registered in BarcodeReservations. Replace it with 100002.
    await ApiClient.PostAsync("/api/v1/products/1/barcode", new { ConfirmReplacement = true, Reason = "Damaged label" });
    
    // Barcode 100001 status in BarcodeReservations transitions to 'Historical' but remains permanently registered as PK
    
    // Attempting to manually assign or reuse 100001 on Product 2 must be rejected by BarcodeReservations PK/unique constraint!
    var reuseAttempt = await ApiClient.PostAsync("/api/v1/products/2/barcode/assign", new { BarcodeNumber = "100001" });
    reuseAttempt.StatusCode.Should().Be(HttpStatusCode.Conflict); // Permanently reserved in BarcodeReservations (Decision 10)!
}

[Fact]
public async Task BarcodeReservations_Prevents_CrossTable_Historical_Reuse()
{
    // Direct repository assertion: BarcodeReservations table acts as master authority
    using var scope = Factory.Services.CreateScope();
    var dbContext = scope.ServiceProvider.GetRequiredService<PosDbContext>();
    
    // Attempt to insert an active barcode using an existing reservation number must throw DbUpdateException
    var duplicateReservation = new BarcodeReservation
    {
        BarcodeNumber = "100001",
        ProductId = 999,
        Status = BarcodeReservationStatus.Active,
        ReservedAtUtc = DateTime.UtcNow,
        CreatedByUserId = 1
    };
    
    dbContext.BarcodeReservations.Add(duplicateReservation);
    var act = async () => await dbContext.SaveChangesAsync();
    await act.Should().ThrowAsync<DbUpdateException>();
}
```

---

## 4. Sales Draft Persistence & Checkout Verification (Decisions 04, 07)

### 4.1 Sales Draft Persistence Invariants (Decision 04)
```csharp
[Fact]
public async Task SalesDraft_Persistence_MustNotAffect_Stock_Or_Payments()
{
    // Arrange: Product with available stock = 10
    int productId = 1;
    
    // Act 1: Save incomplete sales invoice as Draft
    var draft = await ApiClient.PostAsync<SalesInvoiceResponseDto>("/api/v1/pos/drafts", new {
        Items = new[] { new { ProductId = productId, QuantitySold = 3 } }
    });
    draft.Status.Should().Be("Draft");
    draft.PaidAmount.Should().Be(0.00m);
    
    // Assert 1: Inventory stock MUST NOT be deducted while in Draft!
    var stockBefore = await ApiClient.GetAsync<InventoryItemDto>($"/api/v1/inventory/by-product/{productId}");
    stockBefore.AvailableQuantity.Should().Be(10);
    
    // Assert 2: Draft must NOT appear in completed sales daily aggregation
    var summary = await ApiClient.GetAsync<DailyDashboardSummaryDto>("/api/v1/dashboard/summary");
    summary.TotalInvoicesCount.Should().Be(0);
    
    // Act 2: Reopen, edit draft, and complete sale
    await ApiClient.PutAsync($"/api/v1/pos/drafts/{draft.Id}", new {
        Items = new[] { new { ProductId = productId, QuantitySold = 4 } }
    });
    
    var completeResponse = await ApiClient.PostAsync<SalesInvoiceResponseDto>($"/api/v1/pos/drafts/{draft.Id}/complete", new {
        Payments = new[] { new { Amount = 1400.00m, PaymentMethod = "Cash" } }
    });
    completeResponse.Status.Should().Be("Completed");
    
    // Assert 3: Now stock is deducted and completed metrics updated
    var stockAfter = await ApiClient.GetAsync<InventoryItemDto>($"/api/v1/inventory/by-product/{productId}");
    stockAfter.AvailableQuantity.Should().Be(6); // 10 - 4 = 6
}
```

### 4.2 Simple Sales Receipt Layout (Decision 07)
```csharp
[Fact]
public async Task ReceiptPayload_MustContain_Strictly9Fields_NoCashier_NoCustomer()
{
    var receipt = await ApiClient.GetAsync<SimpleReceiptPayloadDto>("/api/v1/pos/invoices/1/receipt");
    
    // Assert the 9 approved fields:
    receipt.StoreName.Should().Be("Younes Perfumes & Cosmetics");
    receipt.InvoiceNumber.Should().NotBeNullOrEmpty();
    receipt.DateTimeLocal.Should().NotBeNullOrEmpty();
    receipt.Items.Should().NotBeEmpty();
    receipt.Items.First().ProductName.Should().NotBeNullOrEmpty();
    receipt.Items.First().Quantity.Should().BeGreaterThan(0);
    receipt.Items.First().UnitSellingPrice.Should().BeGreaterThan(0);
    receipt.TotalAmount.Should().BeGreaterThan(0);
    receipt.PaidAmount.Should().BeGreaterThanOrEqualTo(0);
    receipt.RemainingAmount.Should().BeGreaterThanOrEqualTo(0);
    
    // Strict negative check: NO cashier details, customer details, or payment breakdown on simple receipt!
    receipt.GetType().GetProperty("CashierName").Should().BeNull();
    receipt.GetType().GetProperty("CustomerName").Should().BeNull();
    receipt.GetType().GetProperty("PaymentMethodBreakdown").Should().BeNull();
}
```

### 4.3 Subsequent Payments Verification (AddPaymentToInvoiceCommand)

```csharp
[Fact]
public async Task SubsequentPayment_Reduces_RemainingAmount()
{
    // Arrange: Complete an invoice of 1000.00 with partial payment 400.00 (Remaining = 600.00)
    var invoice = await CreateCompletedInvoiceWithPartialPaymentAsync(totalAmount: 1000.00m, initialPaid: 400.00m);
    invoice.PaymentStatus.Should().Be("PartiallyPaid");
    invoice.RemainingAmount.Should().Be(600.00m);
    
    // Act: Cashier makes a subsequent payment of 250.00
    var paymentResponse = await ApiClient.PostAsync<PaymentResultDto>($"/api/v1/pos/invoices/{invoice.Id}/payments", new {
        Amount = 250.00m,
        PaymentMethod = "Cash"
    });
    
    // Assert: PaidAmount = 650.00, RemainingAmount = 350.00, PaymentStatus remains PartiallyPaid
    paymentResponse.PaidAmount.Should().Be(650.00m);
    paymentResponse.RemainingAmount.Should().Be(350.00m);
    paymentResponse.PaymentStatus.Should().Be("PartiallyPaid");
}

[Fact]
public async Task Multiple_SubsequentPayments_Complete_Same_Invoice()
{
    // Arrange: Invoice of 500.00 with 0 initial payment (Remaining = 500.00, Status = Unpaid)
    var invoice = await CreateCompletedInvoiceWithPartialPaymentAsync(totalAmount: 500.00m, initialPaid: 0.00m);
    
    // Act 1: Subsequent payment 1 of 200.00 (Wallet)
    var pay1 = await ApiClient.PostAsync<PaymentResultDto>($"/api/v1/pos/invoices/{invoice.Id}/payments", new {
        Amount = 200.00m,
        PaymentMethod = "ElectronicWallet"
    });
    pay1.RemainingAmount.Should().Be(300.00m);
    pay1.PaymentStatus.Should().Be("PartiallyPaid");
    
    // Act 2: Subsequent payment 2 of 300.00 (Cash)
    var pay2 = await ApiClient.PostAsync<PaymentResultDto>($"/api/v1/pos/invoices/{invoice.Id}/payments", new {
        Amount = 300.00m,
        PaymentMethod = "Cash"
    });
    
    // Assert: Invoice transitioned to Paid, RemainingAmount = 0
    pay2.PaidAmount.Should().Be(500.00m);
    pay2.RemainingAmount.Should().Be(0.00m);
    pay2.PaymentStatus.Should().Be("Paid");
}

[Fact]
public async Task FullyPaid_Invoice_Rejects_Further_Payments()
{
    // Arrange: Invoice completed and fully paid (Remaining = 0.00, PaymentStatus = Paid)
    var invoice = await CreateCompletedInvoiceWithPartialPaymentAsync(totalAmount: 300.00m, initialPaid: 300.00m);
    
    // Act: Attempt to add payment to fully paid invoice
    var response = await ApiClient.PostAsync($"/api/v1/pos/invoices/{invoice.Id}/payments", new {
        Amount = 50.00m,
        PaymentMethod = "Cash"
    });
    
    // Assert: 400 Bad Request
    response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
}

[Fact]
public async Task Overpayment_On_SubsequentPayment_Is_Rejected()
{
    // Arrange: Invoice with RemainingAmount = 150.00
    var invoice = await CreateCompletedInvoiceWithPartialPaymentAsync(totalAmount: 500.00m, initialPaid: 350.00m);
    
    // Act: Attempt to pay 200.00 (Amount > RemainingAmount)
    var response = await ApiClient.PostAsync($"/api/v1/pos/invoices/{invoice.Id}/payments", new {
        Amount = 200.00m,
        PaymentMethod = "Cash"
    });
    
    // Assert: 400 Bad Request with overpayment rejection message
    response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
}

[Fact]
public async Task Draft_Invoice_Rejects_Payment()
{
    // Arrange: Sales invoice in Draft status
    var draft = await ApiClient.PostAsync<SalesInvoiceResponseDto>("/api/v1/pos/drafts", new {
        Items = new[] { new { ProductId = 1, QuantitySold = 2 } }
    });
    
    // Act: Attempt to add payment against draft invoice
    var response = await ApiClient.PostAsync($"/api/v1/pos/invoices/{draft.Id}/payments", new {
        Amount = 100.00m,
        PaymentMethod = "Cash"
    });
    
    // Assert: 400 Bad Request
    response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
}

[Fact]
public async Task SubsequentPayment_DoesNotModify_Customer_OutstandingBalance()
{
    // Arrange: Customer with initial balance = 400.00
    var customer = await ApiClient.PostAsync<CustomerDto>("/api/v1/customers", new {
        Name = "Mohamed Sami",
        PhoneNumber = "+201011223344",
        InitialBalance = 400.00m
    });
    
    // Create completed invoice linked to customer (Total = 600.00, Paid = 200.00, Remaining = 400.00)
    var invoice = await ApiClient.PostAsync<SalesInvoiceResponseDto>("/api/v1/pos/complete-sale", new {
        CustomerId = customer.Id,
        Items = new[] { new { ProductId = 1, QuantitySold = 2 } },
        Payments = new[] { new { Amount = 200.00m, PaymentMethod = "Cash" } }
    });
    
    // Customer balance must still be 400.00
    var cBefore = await ApiClient.GetAsync<CustomerDto>($"/api/v1/customers/{customer.Id}");
    cBefore.OutstandingBalance.Should().Be(400.00m);
    
    // Act: Record subsequent payment of 200.00 against the invoice
    await ApiClient.PostAsync($"/api/v1/pos/invoices/{invoice.Id}/payments", new {
        Amount = 200.00m,
        PaymentMethod = "ElectronicWallet"
    });
    
    // Assert: Customer balance remains strictly unchanged at 400.00 (Decision 08)!
    var cAfter = await ApiClient.GetAsync<CustomerDto>($"/api/v1/customers/{customer.Id}");
    cAfter.OutstandingBalance.Should().Be(400.00m);
}
```

---

## 5. Purchase Invoicing & Reversible Cancellation Verification (Decisions 05, 06, 09, 11)

### 5.1 Global Purchase Invoice Number Uniqueness (Decision 05)
```csharp
[Fact]
public async Task PurchaseInvoiceNumber_MustBe_GloballyUnique_Across_All_Suppliers()
{
    // Invoice 1 for Supplier A
    await ApiClient.PostAsync("/api/v1/purchases", new {
        InvoiceNumber = "GLOBAL-INV-9901",
        SupplierId = 1,
        InvoiceDate = DateTime.UtcNow,
        Items = new[] { new { ProductId = 1, Quantity = 10, ActualPurchasePricePerUnit = 100m } }
    });
    
    // Attempting to create Invoice 2 with SAME number for Supplier B must return 409 Conflict!
    var duplicateAttempt = await ApiClient.PostAsync("/api/v1/purchases", new {
        InvoiceNumber = "GLOBAL-INV-9901",
        SupplierId = 2,
        InvoiceDate = DateTime.UtcNow,
        Items = new[] { new { ProductId = 1, Quantity = 10, ActualPurchasePricePerUnit = 100m } }
    });
    
    duplicateAttempt.StatusCode.Should().Be(HttpStatusCode.Conflict); // Decision 05!
}
```

### 5.2 Received Purchase Cancellation & Negative Stock Prevention (Decision 06)
```csharp
[Fact]
public async Task ReceivedPurchase_Cancellation_ReversesStock_AndPreventsNegative()
{
    // Product received 10 units. Cashier sold 8 units. Stock = 2.
    int purchaseId = 1;
    
    // Attempting to cancel purchase of 10 units must be rejected (stock would become 2 - 10 = -8)!
    var failCancel = await ApiClientAsAdmin.PostAsync($"/api/v1/purchases/{purchaseId}/cancel", new { Reason = "Supplier recall" });
    failCancel.StatusCode.Should().Be(HttpStatusCode.BadRequest); // Negative stock prevented!
    
    // If product has 10 units in stock and 0 sold, cancellation succeeds and reverses stock to 0:
    int purchaseId2 = 2; // Stock = 10
    var successCancel = await ApiClientAsAdmin.PostAsync($"/api/v1/purchases/{purchaseId2}/cancel", new { Reason = "Wrong shipment" });
    successCancel.StatusCode.Should().Be(HttpStatusCode.OK);
    
    var purchaseRecord = await ApiClient.GetAsync<PurchaseInvoiceDetailsDto>($"/api/v1/purchases/{purchaseId2}");
    purchaseRecord.Status.Should().Be("Cancelled");
    purchaseRecord.CancellationReason.Should().Be("Wrong shipment");
}
```

### 5.3 Admin-Only Permissions for Received Purchases (Decision 09)
```csharp
[Fact]
public async Task ReceivedPurchase_EditCancel_DeniedForNonAdmin()
{
    int purchaseId = 1; // Received invoice
    
    // Cashier attempts to cancel or edit received invoice -> 403 Forbidden
    var cancelAttempt = await ApiClientAsCashier.PostAsync($"/api/v1/purchases/{purchaseId}/cancel", new { Reason = "Unauthorized" });
    cancelAttempt.StatusCode.Should().Be(HttpStatusCode.Forbidden); // Decision 09!
    
    var editAttempt = await ApiClientAsCashier.PutAsync($"/api/v1/purchases/{purchaseId}", new { /* items */ });
    editAttempt.StatusCode.Should().Be(HttpStatusCode.Forbidden); // Decision 09!
}
```

### 5.4 Purchase Invoice Deletion vs. Cancellation Enforcement

```csharp
[Fact]
public async Task ReceivedPurchase_Delete_MustReturn_400BadRequest_DirectingToCancel()
{
    // Arrange: Create and confirm receiving for a purchase invoice
    var purchase = await ApiClient.PostAsync<PurchaseInvoiceDto>("/api/v1/purchases", new {
        InvoiceNumber = "REC-DEL-TEST-001",
        SupplierId = 1,
        InvoiceDate = DateTime.UtcNow,
        Items = new[] { new { ProductId = 1, Quantity = 5, ActualPurchasePricePerUnit = 100m } }
    });
    await ApiClient.PostAsync($"/api/v1/purchases/{purchase.Id}/confirm-receiving", new { });
    
    // Act: Attempt to delete the received purchase invoice via DELETE endpoint
    var response = await ApiClientAsAdmin.DeleteAsync($"/api/v1/purchases/{purchase.Id}");
    
    // Assert: Must be rejected with 400 Bad Request and exact guidance message
    response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
    problem.Detail.Should().Be("Received invoices cannot be deleted; use POST /api/v1/purchases/{id}/cancel instead.");
}

[Fact]
public async Task DraftPurchase_CanBeDeleted_With_204NoContent()
{
    // Arrange: Create a purchase invoice in Draft status (unreceived)
    var draft = await ApiClient.PostAsync<PurchaseInvoiceDto>("/api/v1/purchases", new {
        InvoiceNumber = "DRAFT-DEL-TEST-002",
        SupplierId = 1,
        InvoiceDate = DateTime.UtcNow,
        Items = new[] { new { ProductId = 1, Quantity = 10, ActualPurchasePricePerUnit = 100m } }
    });
    
    // Act: Delete the draft invoice
    var response = await ApiClientAsAdmin.DeleteAsync($"/api/v1/purchases/{draft.Id}");
    
    // Assert: Deletion succeeds cleanly with 204 No Content
    response.StatusCode.Should().Be(HttpStatusCode.NoContent);
    
    // Verify invoice is no longer retrievable
    var getAttempt = await ApiClient.GetAsync($"/api/v1/purchases/{draft.Id}");
    getAttempt.StatusCode.Should().Be(HttpStatusCode.NotFound);
}
```

---

## 6. Customer Outstanding Balance Verification (Decision 08)

```csharp
[Fact]
public async Task CustomerBalance_ManagedIndependently_UnaffectedBySales()
{
    // Create customer with 500 balance
    var customer = await ApiClient.PostAsync<CustomerDto>("/api/v1/customers", new { Name = "Khaled Taha", PhoneNumber = "+201088776655", InitialBalance = 500m });
    
    // Sale with 200 remaining amount must NOT touch customer balance
    await ApiClient.PostAsync("/api/v1/pos/complete-sale", new {
        CustomerId = customer.Id,
        Items = new[] { new { ProductId = 1, QuantitySold = 1 } },
        Payments = new[] { new { Amount = 100m, PaymentMethod = "Cash" } }
    });
    
    var fetched1 = await ApiClient.GetAsync<CustomerDto>($"/api/v1/customers/{customer.Id}");
    fetched1.OutstandingBalance.Should().Be(500m); // Unaffected by sale!
    
    // Dedicated manual balance adjustment operation updates it:
    await ApiClient.PostAsync($"/api/v1/customers/{customer.Id}/balance-adjustment", new {
        AdjustmentAmount = -200m,
        Reason = "Cash receipt #404 paid in main office"
    });
    
    var fetched2 = await ApiClient.GetAsync<CustomerDto>($"/api/v1/customers/{customer.Id}");
    fetched2.OutstandingBalance.Should().Be(300m); // 500 - 200 = 300
}
```

---

## 7. Inventory First-Receiving Initialization Verification (Decision 11)

```csharp
[Fact]
public async Task ProductCreation_CreatesNoStock_FirstReceivingInitializes()
{
    // 1. Create Product
    var product = await ApiClient.PostAsync<ProductDetailsDto>("/api/v1/products", new {
        Name = "Velvet Rose Perfume 50ml",
        SupplierId = 1,
        CategoryId = 1,
        DefaultPurchasePrice = 120m,
        SellingPrice = 220m
    });
    
    // 2. Assert NO Inventory record exists
    var checkStock = await ApiClient.GetAsync($"/api/v1/inventory/by-product/{product.Id}");
    checkStock.StatusCode.Should().Be(HttpStatusCode.NotFound);
    
    // 3. Confirm first purchase receiving
    var purchase = await ApiClient.PostAsync<PurchaseInvoiceDto>("/api/v1/purchases", new {
        InvoiceNumber = "INIT-REC-001",
        SupplierId = 1,
        InvoiceDate = DateTime.UtcNow,
        Items = new[] { new { ProductId = product.Id, Quantity = 15, ActualPurchasePricePerUnit = 120m } }
    });
    await ApiClient.PostAsync($"/api/v1/purchases/{purchase.Id}/confirm-receiving", new { });
    
    // 4. Assert inventory record is now initialized with 15 units
    var stockAfter = await ApiClient.GetAsync<InventoryItemDto>($"/api/v1/inventory/by-product/{product.Id}");
    stockAfter.AvailableQuantity.Should().Be(15);
}
```

---

## 8. Final Verification Acceptance Gates

The backend implementation will achieve final sign-off only when:
1. `dotnet test` executes all test suites under **.NET 10 LTS (`net10.0`)** with zero failures.
2. Code coverage across Domain and Application layers exceeds 85%.
3. All 12 Approved Business Decisions pass their designated verification assertions.
4. Database migrations apply cleanly to empty SQL Server instances.

---
*End of Final Backend Verification Plan.*
