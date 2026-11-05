namespace PosSystem.Application.Features.Sales.DTOs;

public record HistoricalSalesInvoiceDto(
    int Id,
    string InvoiceNumber,
    string InvoiceDateTimeLocal,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal RemainingAmount,
    string PaymentStatus,
    string? CustomerName);

public record SalesInvoicesListResponse(
    int TotalCount,
    decimal PeriodTotalAmount,
    IReadOnlyList<HistoricalSalesInvoiceDto> Invoices);

public record SalesInvoiceItemDetailDto(
    int ProductId,
    string ProductName,
    int QuantitySold,
    decimal SellingPricePerUnit,
    decimal LineTotal);

public record SalesInvoiceDetailsDto(
    int Id,
    string InvoiceNumber,
    string InvoiceDateTimeLocal,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal RemainingAmount,
    string Status,
    string PaymentStatus,
    string? CustomerName,
    IReadOnlyList<SalesInvoiceItemDetailDto> Items);
