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
            .Include(i => i.Customer)
            .Include(i => i.CreatedByUser)
            .Where(i => i.Status == SalesInvoiceStatus.Completed &&
                        i.InvoiceDate >= startUtc &&
                        i.InvoiceDate < endUtc);

        if (!string.IsNullOrWhiteSpace(request.InvoiceNumber))
        {
            var invoiceSearch = request.InvoiceNumber.Trim();
            query = query.Where(i => EF.Functions.Like(i.InvoiceNumber, $"%{invoiceSearch}%"));
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var periodTotal = totalCount > 0 ? await query.SumAsync(i => i.TotalAmount, cancellationToken) : 0m;

        var page = request.Page > 0 ? request.Page : 1;
        var pageSize = request.PageSize > 0 ? Math.Min(request.PageSize, 100) : 20;

        var items = await query
            .OrderByDescending(i => i.InvoiceDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var dtoList = items.Select(i => new HistoricalSalesInvoiceDto(
            i.Id,
            i.InvoiceNumber,
            _timeZoneService.FormatCairoLocal(i.InvoiceDate),
            i.TotalAmount,
            i.PaidAmount,
            i.RemainingAmount,
            i.PaymentStatus,
            i.Customer?.Name,
            i.CreatedByUser != null ? i.CreatedByUser.FullName : (i.CreatedByUserId.HasValue ? "مستخدم محذوف" : "غير معروف"))).ToList();

        return new SalesInvoicesListResponse(totalCount, periodTotal, dtoList);
    }
}
