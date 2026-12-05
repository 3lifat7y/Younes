using System.Globalization;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Pos.DTOs;
using PosSystem.Application.Features.Pos.Queries.GetSimpleReceipt;
using PosSystem.Domain.Constants;

namespace PosSystem.Application.Features.Pos.Queries.GetTodayInvoices;

public record GetTodayInvoicesQuery : IRequest<IReadOnlyList<SalesInvoiceSummaryDto>>;

public class GetTodayInvoicesQueryHandler : IRequestHandler<GetTodayInvoicesQuery, IReadOnlyList<SalesInvoiceSummaryDto>>
{
    private readonly IApplicationDbContext _context;

    public GetTodayInvoicesQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<SalesInvoiceSummaryDto>> Handle(GetTodayInvoicesQuery request, CancellationToken cancellationToken)
    {
        var cairoZone = GetSimpleReceiptQueryHandler.GetCairoTimeZone();
        var cairoNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, cairoZone);
        var cairoStartOfDay = cairoNow.Date;
        var cairoEndOfDay = cairoStartOfDay.AddDays(1);

        var utcStart = TimeZoneInfo.ConvertTimeToUtc(cairoStartOfDay, cairoZone);
        var utcEnd = TimeZoneInfo.ConvertTimeToUtc(cairoEndOfDay, cairoZone);

        var invoices = await _context.SalesInvoices
            .AsNoTracking()
            .Include(i => i.CashierUser)
            .Include(i => i.Customer)
            .Where(i => i.Status == SalesInvoiceStatus.Completed &&
                        !i.IsDeleted &&
                        i.InvoiceDate >= utcStart &&
                        i.InvoiceDate < utcEnd)
            .OrderByDescending(i => i.InvoiceDate)
            .ToListAsync(cancellationToken);

        var invoiceIds = invoices.Select(i => i.Id).ToList();
        var refundsByInvoice = invoiceIds.Count > 0
            ? await _context.Returns
                .AsNoTracking()
                .Where(r => invoiceIds.Contains(r.SalesInvoiceId) && !r.IsDeleted)
                .GroupBy(r => r.SalesInvoiceId)
                .Select(g => new { SalesInvoiceId = g.Key, TotalRefund = g.Sum(r => r.TotalRefundAmount) })
                .ToDictionaryAsync(x => x.SalesInvoiceId, x => x.TotalRefund, cancellationToken)
            : new Dictionary<int, decimal>();

        return invoices.Select(i =>
        {
            var cairoDt = TimeZoneInfo.ConvertTimeFromUtc(i.InvoiceDate, cairoZone);
            var refundAmount = refundsByInvoice.GetValueOrDefault(i.Id, 0m);
            var netTotalAmount = Math.Max(0m, i.TotalAmount - refundAmount);

            return new SalesInvoiceSummaryDto(
                i.Id,
                i.InvoiceNumber,
                i.InvoiceDate,
                cairoDt.ToString("yyyy-MM-dd hh:mm tt", CultureInfo.InvariantCulture),
                netTotalAmount,
                i.PaidAmount,
                i.RemainingAmount,
                i.Status,
                i.PaymentStatus,
                i.CashierUser?.Username ?? "Unknown",
                i.Customer?.Name,
                i.TotalAmount,
                refundAmount,
                refundAmount > 0m);
        }).ToList();
    }
}
