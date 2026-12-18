namespace PosSystem.Application.Features.Pos.DTOs;

public record DraftItemInput(
    int ProductId,
    int QuantitySold,
    string UnitType = "Piece",
    int? UnitsPerPack = null);

public record PaymentInput(decimal Amount, string PaymentMethod);

public record SalesInvoiceDraftItemDto(
    int ProductId,
    string ProductName,
    int QuantitySold,
    decimal SellingPricePerUnit,
    decimal LineTotal,
    string? BarcodeNumber = null,
    string UnitType = "Piece",
    int UnitsPerPack = 1);

public record SalesInvoiceDraftDto(
    int Id,
    string InvoiceNumber,
    int? CustomerId,
    string? CustomerName,
    decimal TotalAmount,
    IReadOnlyList<SalesInvoiceDraftItemDto> Items,
    DateTime CreatedAtUtc,
    string? CustomerPhoneNumber = null,
    decimal DiscountAmount = 0m);

public record SalesInvoiceDraftSummaryDto(
    int Id,
    string InvoiceNumber,
    int? CustomerId,
    string? CustomerName,
    decimal TotalAmount,
    int TotalItems,
    DateTime CreatedAtUtc,
    decimal DiscountAmount = 0m);

public record CompleteSaleResultDto(
    int Id,
    string InvoiceNumber,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal RemainingAmount,
    string Status,
    string PaymentStatus,
    DateTime CompletedAtUtc,
    decimal DiscountAmount = 0m);

public record AddPaymentDto(
    decimal Amount,
    string PaymentMethod);

public record PaymentResultDto(
    int PaymentId,
    int InvoiceId,
    decimal Amount,
    string PaymentMethod,
    decimal PaidAmount,
    decimal RemainingAmount,
    string PaymentStatus);

/// <summary>
/// Simple Sales Receipt DTO containing the approved receipt fields plus optional CustomerName when linked.
/// </summary>
public record SimpleSalesReceiptDto(
    string StoreName,
    string InvoiceNumber,
    string DateTimeLocal,
    IReadOnlyList<ReceiptItemDto> Items,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal RemainingAmount,
    string? CustomerName = null);

public record ReceiptItemDto(
    string ProductName,
    int Quantity,
    decimal UnitSellingPrice);

public record DailySalesSummaryDto(
    string DateLocal,
    decimal TotalSalesAmount,
    decimal TotalPaidAmount,
    decimal TotalRemainingAmount,
    int TotalInvoicesCount,
    decimal CashPaymentsTotal,
    decimal ElectronicWalletPaymentsTotal,
    decimal TotalReturnsAmount = 0m);

public record SalesInvoiceSummaryDto(
    int Id,
    string InvoiceNumber,
    DateTime InvoiceDateUtc,
    string DateTimeLocal,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal RemainingAmount,
    string Status,
    string PaymentStatus,
    string CashierName,
    string? CustomerName,
    decimal OriginalTotalAmount = 0m,
    decimal TotalRefundAmount = 0m,
    bool HasReturns = false);
