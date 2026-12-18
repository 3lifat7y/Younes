using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Sales.DTOs;
using PosSystem.Domain.Constants;

namespace PosSystem.Application.Features.Sales.Queries.GetSalesInvoices;

public record GetSalesInvoicesQuery(
    string? Period = "daily",
    string? Date = null,
    string? StartDate = null,
    string? EndDate = null,
    int? Year = null,
    int? Month = null,
    string? InvoiceNumber = null,
    int Page = 1,
    int PageSize = 20) : IRequest<SalesInvoicesListResponse>;

public class GetSalesInvoicesQueryHandler : IRequestHandler<GetSalesInvoicesQuery, SalesInvoicesListResponse>
{
    private readonly IApplicationDbContext _context;
    private readonly ITimeZoneService _timeZoneService;

    public GetSalesInvoicesQueryHandler(
        IApplicationDbContext context,
        ITimeZoneService timeZoneService)
    {
        _context = context;
        _timeZoneService = timeZoneService;
    }

    public async Task<SalesInvoicesListResponse> Handle(GetSalesInvoicesQuery request, CancellationToken cancellationToken)
    {
        var (startUtc, endUtc) = _timeZoneService.GetCairoPeriodUtcRange(
            request.Period,
            request.Date,
            request.StartDate,
            request.EndDate,
            request.Year,
            request.Month);

        // Strict Invariant: Historical sales review includes ONLY completed sales invoices (Decision 04)
        var query = _context.SalesInvoices
            .AsNoTracking()
            .Where(i => i.Status == SalesInvoiceStatus.Completed &&
                        !i.IsDeleted &&
                        i.InvoiceDate >= startUtc &&
                        i.InvoiceDate < endUtc);

        if (!string.IsNullOrWhiteSpace(request.InvoiceNumber))
        {
            var invoiceSearch = request.InvoiceNumber.Trim();
            query = query.Where(i => EF.Functions.Like(i.InvoiceNumber, $"%{invoiceSearch}%"));
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var periodTotalAmount = 0m;
        decimal periodTotalProfit = 0m;
        int invoicesWithMissingCostCount = 0;
        bool hasAnyUndeterminedCost = false;

        if (totalCount > 0)
        {
            var matchingInvoiceIdsQuery = query.Select(i => i.Id);

            // Actual collected amount = PaidAmount minus actual cash/wallet refunds
            var grossPeriodPaid = await query.SumAsync(i => i.PaidAmount, cancellationToken);
            var periodCashRefunds = await _context.Returns
                .Where(r => matchingInvoiceIdsQuery.Contains(r.SalesInvoiceId) && !r.IsDeleted)
                .SumAsync(r => (decimal?)((r.CashRefundAmount == 0m && r.BalanceReductionAmount == 0m && r.TotalRefundAmount > 0m)
                    ? r.TotalRefundAmount
                    : r.CashRefundAmount), cancellationToken) ?? 0m;

            periodTotalAmount = Math.Max(0m, grossPeriodPaid - periodCashRefunds);

            var missingCostInvoiceIds = await _context.SalesInvoiceItems
                .Where(item => matchingInvoiceIdsQuery.Contains(item.SalesInvoiceId) && item.UnitPurchaseCost == null)
                .Select(item => item.SalesInvoiceId)
                .Distinct()
                .ToListAsync(cancellationToken);

            invoicesWithMissingCostCount = missingCostInvoiceIds.Count;
            hasAnyUndeterminedCost = invoicesWithMissingCostCount > 0;

            var invoiceHeaders = await query
                .Where(i => !missingCostInvoiceIds.Contains(i.Id))
                .Select(i => new { i.Id, i.TotalAmount, i.PaidAmount, i.DiscountAmount })
                .ToListAsync(cancellationToken);

            if (invoiceHeaders.Count > 0)
            {
                var knownCostIdsQuery = query
                    .Where(i => !missingCostInvoiceIds.Contains(i.Id))
                    .Select(i => i.Id);

                var grossProfitsByInvoice = await _context.SalesInvoiceItems
                    .Where(item => knownCostIdsQuery.Contains(item.SalesInvoiceId))
                    .GroupBy(item => item.SalesInvoiceId)
                    .Select(g => new
                    {
                        SalesInvoiceId = g.Key,
                        GrossProfit = g.Sum(item => (item.SellingPricePerUnit - (item.UnitPurchaseCost!.Value * item.UnitsPerPack)) * item.QuantitySold)
                    })
                    .ToDictionaryAsync(x => x.SalesInvoiceId, x => x.GrossProfit, cancellationToken);

                var returnProfitRedByInvoice = await _context.ReturnItems
                    .Where(ri => knownCostIdsQuery.Contains(ri.Return!.SalesInvoiceId) && !ri.Return.IsDeleted)
                    .GroupBy(ri => ri.Return!.SalesInvoiceId)
                    .Select(g => new
                    {
                        SalesInvoiceId = g.Key,
                        ProfitReduction = g.Sum(ri => (ri.SalesInvoiceItem!.SellingPricePerUnit - (ri.SalesInvoiceItem.UnitPurchaseCost!.Value * ri.SalesInvoiceItem.UnitsPerPack)) * ri.QuantityReturned)
                    })
                    .ToDictionaryAsync(x => x.SalesInvoiceId, x => x.ProfitReduction, cancellationToken);

                var totalRefundsByInvoice = await _context.ReturnItems
                    .Where(ri => knownCostIdsQuery.Contains(ri.Return!.SalesInvoiceId) && !ri.Return.IsDeleted)
                    .GroupBy(ri => ri.Return!.SalesInvoiceId)
                    .Select(g => new
                    {
                        SalesInvoiceId = g.Key,
                        TotalRefund = g.Sum(ri => ri.LineTotalRefund)
                    })
                    .ToDictionaryAsync(x => x.SalesInvoiceId, x => x.TotalRefund, cancellationToken);

                var cashRefundsByInvoice = await _context.Returns
                    .Where(r => knownCostIdsQuery.Contains(r.SalesInvoiceId) && !r.IsDeleted)
                    .GroupBy(r => r.SalesInvoiceId)
                    .Select(g => new
                    {
                        SalesInvoiceId = g.Key,
                        CashRefund = g.Sum(r => (r.CashRefundAmount == 0m && r.BalanceReductionAmount == 0m && r.TotalRefundAmount > 0m)
                            ? r.TotalRefundAmount
                            : r.CashRefundAmount)
                    })
                    .ToDictionaryAsync(x => x.SalesInvoiceId, x => x.CashRefund, cancellationToken);

                foreach (var hdr in invoiceHeaders)
                {
                    var totalRefund = totalRefundsByInvoice.GetValueOrDefault(hdr.Id, 0m);
                    var cashRefund = cashRefundsByInvoice.GetValueOrDefault(hdr.Id, 0m);
                    var netTotal = Math.Max(0m, hdr.TotalAmount - totalRefund);
                    var netCollected = Math.Max(0m, hdr.PaidAmount - cashRefund);

                    if (netTotal <= 0m || netCollected <= 0m)
                    {
                        continue;
                    }

                    var grossProfit = grossProfitsByInvoice.GetValueOrDefault(hdr.Id, 0m);
                    var profitRed = returnProfitRedByInvoice.GetValueOrDefault(hdr.Id, 0m);
                    var netFullProfit = grossProfit - profitRed - hdr.DiscountAmount;
                    var collectedRatio = Math.Min(1m, netCollected / netTotal);

                    periodTotalProfit += netFullProfit * collectedRatio;
                }

                periodTotalProfit = Math.Round(periodTotalProfit, 2, MidpointRounding.AwayFromZero);
            }
        }

        // System-wide total outstanding credit across all completed unpaid/partially paid invoices
        var totalOutstandingAmount = await _context.SalesInvoices
            .AsNoTracking()
            .Where(i => i.Status == SalesInvoiceStatus.Completed && !i.IsDeleted && i.RemainingAmount > 0m)
            .SumAsync(i => (decimal?)i.RemainingAmount, cancellationToken) ?? 0m;

        var page = request.Page > 0 ? request.Page : 1;
        var pageSize = request.PageSize > 0 ? Math.Min(request.PageSize, 100) : 20;

        var items = await query
            .Include(i => i.Customer)
            .Include(i => i.CreatedByUser)
            .Include(i => i.Items)
            .OrderByDescending(i => i.InvoiceDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var pageInvoiceIds = items.Select(i => i.Id).ToList();

        var pageReturnItems = await _context.ReturnItems
            .AsNoTracking()
            .Include(ri => ri.Return)
            .Where(ri => pageInvoiceIds.Contains(ri.Return!.SalesInvoiceId) && !ri.Return.IsDeleted)
            .ToListAsync(cancellationToken);

        var pageCashRefundsByInvoice = await _context.Returns
            .AsNoTracking()
            .Where(r => pageInvoiceIds.Contains(r.SalesInvoiceId) && !r.IsDeleted)
            .GroupBy(r => r.SalesInvoiceId)
            .Select(g => new
            {
                SalesInvoiceId = g.Key,
                CashRefund = g.Sum(r => (r.CashRefundAmount == 0m && r.BalanceReductionAmount == 0m && r.TotalRefundAmount > 0m)
                    ? r.TotalRefundAmount
                    : r.CashRefundAmount)
            })
            .ToDictionaryAsync(x => x.SalesInvoiceId, x => x.CashRefund, cancellationToken);

        var returnsByItem = pageReturnItems
            .GroupBy(ri => ri.SalesInvoiceItemId)
            .ToDictionary(g => g.Key, g => g.Sum(x => x.QuantityReturned));

        var refundsByInvoice = pageReturnItems
            .GroupBy(ri => ri.Return!.SalesInvoiceId)
            .ToDictionary(g => g.Key, g => g.Sum(x => x.LineTotalRefund));

        var dtoList = items.Select(i =>
        {
            var invoiceHasUndeterminedCost = false;
            decimal invoiceProfit = 0m;

            foreach (var item in i.Items)
            {
                if (!item.UnitPurchaseCost.HasValue)
                {
                    invoiceHasUndeterminedCost = true;
                }
                else
                {
                    var returnedQty = returnsByItem.GetValueOrDefault(item.Id, 0);
                    var netQty = Math.Max(0, item.QuantitySold - returnedQty);
                    invoiceProfit += (item.SellingPricePerUnit - (item.UnitPurchaseCost.Value * item.UnitsPerPack)) * netQty;
                }
            }

            var refundAmount = refundsByInvoice.GetValueOrDefault(i.Id, 0m);
            var cashRefundAmount = pageCashRefundsByInvoice.GetValueOrDefault(i.Id, 0m);
            var netTotalAmount = Math.Max(0m, i.TotalAmount - refundAmount);
            var netCollectedAmount = Math.Max(0m, i.PaidAmount - cashRefundAmount);

            decimal? realizedInvoiceProfit = null;
            if (!invoiceHasUndeterminedCost)
            {
                if (netTotalAmount <= 0m || netCollectedAmount <= 0m)
                {
                    realizedInvoiceProfit = 0m;
                }
                else
                {
                    var collectedRatio = Math.Min(1m, netCollectedAmount / netTotalAmount);
                    realizedInvoiceProfit = Math.Round((invoiceProfit - i.DiscountAmount) * collectedRatio, 2, MidpointRounding.AwayFromZero);
                }
            }

            return new HistoricalSalesInvoiceDto(
                i.Id,
                i.InvoiceNumber,
                _timeZoneService.FormatCairoLocal(i.InvoiceDate),
                netTotalAmount,
                i.PaidAmount,
                i.RemainingAmount,
                i.PaymentStatus,
                i.Customer?.Name,
                i.CreatedByUser != null ? i.CreatedByUser.FullName : (i.CreatedByUserId.HasValue ? "مستخدم محذوف" : "غير معروف"),
                realizedInvoiceProfit,
                invoiceHasUndeterminedCost,
                i.TotalAmount,
                refundAmount,
                refundAmount > 0m,
                i.DiscountAmount);
        }).ToList();

        return new SalesInvoicesListResponse(
            totalCount,
            periodTotalAmount,
            dtoList,
            periodTotalProfit,
            invoicesWithMissingCostCount,
            hasAnyUndeterminedCost,
            totalOutstandingAmount);
    }
}
