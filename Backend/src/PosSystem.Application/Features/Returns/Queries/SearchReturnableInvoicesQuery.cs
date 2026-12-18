using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Returns.DTOs;
using PosSystem.Domain.Constants;

namespace PosSystem.Application.Features.Returns.Queries;

public record SearchReturnableInvoicesQuery(string Query, int MaxResults = 50)
    : IRequest<IReadOnlyList<ReturnableInvoiceSearchResultDto>>;

public class SearchReturnableInvoicesQueryHandler
    : IRequestHandler<SearchReturnableInvoicesQuery, IReadOnlyList<ReturnableInvoiceSearchResultDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly ITimeZoneService _timeZoneService;

    public SearchReturnableInvoicesQueryHandler(
        IApplicationDbContext context,
        ITimeZoneService timeZoneService)
    {
        _context = context;
        _timeZoneService = timeZoneService;
    }

    public async Task<IReadOnlyList<ReturnableInvoiceSearchResultDto>> Handle(
        SearchReturnableInvoicesQuery request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Query))
        {
            return Array.Empty<ReturnableInvoiceSearchResultDto>();
        }

        var trimmed = request.Query.Trim();
        var lower = trimmed.ToLowerInvariant();
        var isNumeric = int.TryParse(trimmed, out var numericId);
        var limit = Math.Clamp(request.MaxResults, 1, 100);

        var baseQuery = _context.SalesInvoices
            .AsNoTracking()
            .Include(i => i.Customer)
            .Include(i => i.Items)
                .ThenInclude(item => item.Product)
                    .ThenInclude(p => p!.Barcode)
            .Where(i => !i.IsDeleted && i.Status == SalesInvoiceStatus.Completed);

        var matchingQuery = baseQuery.Where(i =>
            EF.Functions.Like(i.InvoiceNumber, $"%{trimmed}%") ||
            (isNumeric && i.Id == numericId) ||
            i.Items.Any(item =>
                EF.Functions.Like(item.ProductNameSnapshot, $"%{trimmed}%") ||
                (item.Product != null && EF.Functions.Like(item.Product.Name, $"%{trimmed}%")) ||
                (item.Product != null && item.Product.Barcode != null &&
                    EF.Functions.Like(item.Product.Barcode.BarcodeNumber, $"%{trimmed}%"))));

        var invoices = await matchingQuery
            .OrderByDescending(i => i.InvoiceDate)
            .ThenByDescending(i => i.Id)
            .Take(limit)
            .ToListAsync(cancellationToken);

        return invoices.Select(inv =>
        {
            var matchedItems = inv.Items
                .Where(item =>
                    item.ProductNameSnapshot.ToLowerInvariant().Contains(lower) ||
                    (item.Product != null && item.Product.Name.ToLowerInvariant().Contains(lower)) ||
                    (item.Product?.Barcode?.BarcodeNumber?.ToLowerInvariant().Contains(lower) ?? false))
                .Select(item => new ReturnableInvoiceSearchMatchItemDto(
                    item.ProductId,
                    item.ProductNameSnapshot,
                    item.Product?.Barcode?.BarcodeNumber,
                    item.QuantitySold,
                    item.SellingPricePerUnit))
                .ToList();

            // If matched by invoice number/ID rather than product, show up to 3 items as preview
            if (matchedItems.Count == 0)
            {
                matchedItems = inv.Items
                    .Take(3)
                    .Select(item => new ReturnableInvoiceSearchMatchItemDto(
                        item.ProductId,
                        item.ProductNameSnapshot,
                        item.Product?.Barcode?.BarcodeNumber,
                        item.QuantitySold,
                        item.SellingPricePerUnit))
                    .ToList();
            }

            return new ReturnableInvoiceSearchResultDto(
                inv.Id,
                inv.InvoiceNumber,
                inv.InvoiceDate,
                _timeZoneService.FormatCairoLocal(inv.InvoiceDate),
                inv.Customer?.Name,
                inv.TotalAmount,
                inv.PaidAmount,
                inv.RemainingAmount,
                inv.DiscountAmount,
                inv.PaymentStatus,
                inv.Items.Count,
                matchedItems);
        }).ToList();
    }
}
