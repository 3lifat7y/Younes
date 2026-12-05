using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Pos.DTOs;
using PosSystem.Application.Features.Pos.Queries.GetSimpleReceipt;
using PosSystem.Domain.Constants;

namespace PosSystem.Application.Features.Pos.Queries.GetDailySummary;

public record GetDailySummaryQuery : IRequest<DailySalesSummaryDto>;

public class GetDailySummaryQueryHandler : IRequestHandler<GetDailySummaryQuery, DailySalesSummaryDto>
{
    private readonly IApplicationDbContext _context;

    public GetDailySummaryQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<DailySalesSummaryDto> Handle(GetDailySummaryQuery request, CancellationToken cancellationToken)
    {
        var cairoZone = GetSimpleReceiptQueryHandler.GetCairoTimeZone();
        var cairoNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, cairoZone);
        var cairoStartOfDay = cairoNow.Date;
        var cairoEndOfDay = cairoStartOfDay.AddDays(1);

        var utcStart = TimeZoneInfo.ConvertTimeToUtc(cairoStartOfDay, cairoZone);
        var utcEnd = TimeZoneInfo.ConvertTimeToUtc(cairoEndOfDay, cairoZone);

        // Invoices completed today (aggregated in SQL to avoid loading full rows into memory)
        var invoiceStats = await _context.SalesInvoices
            .AsNoTracking()
            .Where(i => i.Status == SalesInvoiceStatus.Completed &&
                        !i.IsDeleted &&
                        i.InvoiceDate >= utcStart &&
                        i.InvoiceDate < utcEnd)
            .GroupBy(_ => 1)
            .Select(g => new
            {
                TotalSales = g.Sum(i => i.TotalAmount),
                TotalPaid = g.Sum(i => i.PaidAmount),
                TotalRemaining = g.Sum(i => i.RemainingAmount),
                InvoiceCount = g.Count()
            })
            .FirstOrDefaultAsync(cancellationToken);

        // Payments collected today aggregated by method in SQL
        var paymentStats = await _context.SalePayments
            .AsNoTracking()
            .Where(p => p.PaymentDateTimeUtc >= utcStart &&
                        p.PaymentDateTimeUtc < utcEnd &&
                        !p.SalesInvoice!.IsDeleted &&
                        p.SalesInvoice.Status == SalesInvoiceStatus.Completed)
            .GroupBy(p => p.PaymentMethod)
            .Select(g => new
            {
                PaymentMethod = g.Key,
                Total = g.Sum(p => p.Amount)
            })
            .ToListAsync(cancellationToken);

        // Returns processed today in Cairo local time (reduces net sales & actual cash/wallet drawer receipts)
        var returnStats = await _context.Returns
            .AsNoTracking()
            .Where(r => r.ReturnDateUtc >= utcStart &&
                        r.ReturnDateUtc < utcEnd &&
                        !r.IsDeleted &&
                        !r.SalesInvoice!.IsDeleted &&
                        r.SalesInvoice.Status == SalesInvoiceStatus.Completed)
            .Select(r => new
            {
                r.TotalRefundAmount,
                EffectiveCashRefund = (r.CashRefundAmount == 0m && r.BalanceReductionAmount == 0m && r.TotalRefundAmount > 0m)
                    ? r.TotalRefundAmount
                    : r.CashRefundAmount,
                r.RefundPaymentMethod
            })
            .ToListAsync(cancellationToken);

        var totalReturnsAmount = returnStats.Sum(r => r.TotalRefundAmount);
        var cashRefunds = returnStats
            .Where(r => r.RefundPaymentMethod == PaymentMethod.Cash)
            .Sum(r => r.EffectiveCashRefund);
        var walletRefunds = returnStats
            .Where(r => r.RefundPaymentMethod == PaymentMethod.ElectronicWallet)
            .Sum(r => r.EffectiveCashRefund);

        var totalSales = (invoiceStats?.TotalSales ?? 0m) - totalReturnsAmount;
        var totalPaid = (invoiceStats?.TotalPaid ?? 0m) - (cashRefunds + walletRefunds);
        var totalRemaining = invoiceStats?.TotalRemaining ?? 0m;
        var invoiceCount = invoiceStats?.InvoiceCount ?? 0;

        var cashTotal = (paymentStats
            .FirstOrDefault(p => p.PaymentMethod == PaymentMethod.Cash)?.Total ?? 0m) - cashRefunds;

        var walletTotal = (paymentStats
            .FirstOrDefault(p => p.PaymentMethod == PaymentMethod.ElectronicWallet)?.Total ?? 0m) - walletRefunds;

        return new DailySalesSummaryDto(
            cairoStartOfDay.ToString("yyyy-MM-dd"),
            totalSales,
            totalPaid,
            totalRemaining,
            invoiceCount,
            cashTotal,
            walletTotal,
            totalReturnsAmount);
    }
}
