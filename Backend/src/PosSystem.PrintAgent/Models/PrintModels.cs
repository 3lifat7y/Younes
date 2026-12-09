namespace PosSystem.PrintAgent.Models;

public sealed record PrinterInfoDto(
    string Name,
    bool IsDefault,
    bool IsValid,
    bool IsOffline,
    string PortName,
    int QueuedJobs,
    string StatusText
);

public sealed record PrintResponseDto(
    bool Success,
    string MessageAr,
    string? PrinterName = null,
    string? ErrorCode = null
);

public sealed record ReceiptItemPayload(
    string ProductName,
    decimal Quantity,
    decimal UnitSellingPrice
);

public sealed record ReceiptDataPayload(
    string StoreName,
    string InvoiceNumber,
    string DateTimeLocal,
    IReadOnlyList<ReceiptItemPayload> Items,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal RemainingAmount,
    string? CustomerName = null
);

public sealed record PrintReceiptRequest(
    string PrinterName,
    int Copies,
    ReceiptDataPayload Receipt
);

public sealed record DailySummaryPayload(
    string DateLocal,
    decimal TotalSalesAmount,
    decimal TotalPaidAmount,
    decimal TotalRemainingAmount,
    int TotalInvoicesCount,
    decimal CashPaymentsTotal,
    decimal ElectronicWalletPaymentsTotal
);

public sealed record DailyInvoicePayload(
    string InvoiceNumber,
    string? DateTimeLocal,
    decimal TotalAmount,
    decimal PaidAmount
);

public sealed record PrintDailyReportRequest(
    string PrinterName,
    int Copies,
    DailySummaryPayload? Summary,
    IReadOnlyList<DailyInvoicePayload> Invoices
);

public sealed record ReturnReceiptItemPayload(
    string ProductName,
    decimal QuantityReturned,
    decimal UnitRefundPrice,
    decimal LineTotalRefund
);

public sealed record ReturnReceiptDataPayload(
    string StoreName,
    string? ReceiptTitle,
    string ReturnNumber,
    string OriginalInvoiceNumber,
    string ReturnDateTimeCairo,
    string? CashierName,
    string RefundPaymentMethod,
    IReadOnlyList<ReturnReceiptItemPayload> Items,
    decimal TotalRefundAmount,
    decimal CashRefundAmount,
    decimal BalanceReductionAmount,
    decimal RemainingInvoiceBalance
);

public sealed record PrintReturnsReceiptRequest(
    string PrinterName,
    int Copies,
    ReturnReceiptDataPayload Receipt
);

public sealed record PrintBarcodeRequest(
    string PrinterName,
    string RollSize,
    int Copies,
    string BarcodeNumber,
    decimal SellingPrice,
    string? BarcodeImageBase64,
    string? ProductName = null,
    string? StoreName = null
);
