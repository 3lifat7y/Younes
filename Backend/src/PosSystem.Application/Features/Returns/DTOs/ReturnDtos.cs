namespace PosSystem.Application.Features.Returns.DTOs;

public record ReturnableInvoiceLookupDto(
    int SalesInvoiceId,
    string InvoiceNumber,
    DateTime InvoiceDate,
    int? CustomerId,
    string? CustomerName,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal RemainingAmount,
    string Status,
    string PaymentStatus,
    List<ReturnableInvoiceItemDto> Items,
    decimal DiscountAmount = 0m);

public record ReturnableInvoiceSearchMatchItemDto(
    int ProductId,
    string ProductName,
    string? BarcodeNumber,
    int QuantitySold,
    decimal SellingPricePerUnit);

public record ReturnableInvoiceSearchResultDto(
    int SalesInvoiceId,
    string InvoiceNumber,
    DateTime InvoiceDate,
    string InvoiceDateCairo,
    string? CustomerName,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal RemainingAmount,
    decimal DiscountAmount,
    string PaymentStatus,
    int TotalItemsCount,
    List<ReturnableInvoiceSearchMatchItemDto> MatchingItems);

public record ReturnableInvoiceItemDto(
    int SalesInvoiceItemId,
    int ProductId,
    string ProductName,
    int QuantitySold,
    int PreviouslyReturnedQuantity,
    int EligibleQuantity,
    decimal SellingPricePerUnit,
    decimal LineTotal,
    string UnitType = "Piece",
    int UnitsPerPack = 1);

public record ProcessReturnItemInput(
    int SalesInvoiceItemId,
    int QuantityReturned);

public record SaleReturnResultDto(
    int ReturnId,
    string ReturnNumber,
    int SalesInvoiceId,
    string SalesInvoiceNumber,
    decimal TotalRefundAmount,
    decimal CashRefundAmount,
    decimal BalanceReductionAmount,
    string RefundPaymentMethod,
    DateTime ReturnDateUtc,
    int RestoredItemsCount,
    string? Reason);

public record ReturnSummaryDto(
    int Id,
    string ReturnNumber,
    int SalesInvoiceId,
    string SalesInvoiceNumber,
    DateTime ReturnDateUtc,
    decimal TotalRefundAmount,
    string RefundPaymentMethod,
    string? Reason,
    string ProcessedByUserName,
    int ItemsCount,
    List<ReturnItemDetailsDto>? Items = null);

public record ReturnsListResponse(
    List<ReturnSummaryDto> Items,
    int TotalCount,
    int Page,
    int PageSize,
    int TotalPages);

public record ReturnDetailsDto(
    int Id,
    string ReturnNumber,
    int SalesInvoiceId,
    string SalesInvoiceNumber,
    DateTime ReturnDateUtc,
    decimal TotalRefundAmount,
    string RefundPaymentMethod,
    string? Reason,
    int ProcessedByUserId,
    string ProcessedByUserName,
    List<ReturnItemDetailsDto> Items);

public record ReturnItemDetailsDto(
    int Id,
    int SalesInvoiceItemId,
    int ProductId,
    string ProductNameSnapshot,
    int QuantityReturned,
    decimal UnitRefundPrice,
    decimal LineTotalRefund);

public record ReturnReceiptDto(
    string StoreName,
    string StoreSubtitle,
    string ReceiptTitle,
    string ReturnNumber,
    string OriginalInvoiceNumber,
    string ReturnDateTimeCairo,
    string CashierName,
    string RefundPaymentMethod,
    string? Reason,
    List<ReturnReceiptItemDto> Items,
    decimal TotalRefundAmount,
    decimal RemainingInvoiceBalance);

public record ReturnReceiptItemDto(
    string ProductName,
    int QuantityReturned,
    decimal UnitRefundPrice,
    decimal LineTotalRefund);
