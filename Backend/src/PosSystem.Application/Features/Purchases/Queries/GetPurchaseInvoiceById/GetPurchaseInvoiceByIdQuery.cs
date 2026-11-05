using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Purchases.DTOs;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Purchases.Queries.GetPurchaseInvoiceById;

public record GetPurchaseInvoiceByIdQuery(int Id) : IRequest<PurchaseInvoiceDto>;

public class GetPurchaseInvoiceByIdQueryHandler : IRequestHandler<GetPurchaseInvoiceByIdQuery, PurchaseInvoiceDto>
{
    private readonly IApplicationDbContext _context;

    public GetPurchaseInvoiceByIdQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<PurchaseInvoiceDto> Handle(GetPurchaseInvoiceByIdQuery request, CancellationToken cancellationToken)
    {
        var invoice = await _context.PurchaseInvoices
            .AsNoTracking()
            .Include(p => p.Supplier)
            .Include(p => p.Items)
            .FirstOrDefaultAsync(p => p.Id == request.Id, cancellationToken);

        if (invoice == null)
        {
            throw new EntityNotFoundException(nameof(PurchaseInvoice), request.Id);
        }

        return new PurchaseInvoiceDto(
            invoice.Id,
            invoice.InvoiceNumber,
            invoice.SupplierId,
            invoice.Supplier?.Name ?? string.Empty,
            invoice.InvoiceDate,
            invoice.TotalAmount,
            invoice.Status,
            invoice.ReceivedAtUtc,
            invoice.CancelledAtUtc,
            invoice.CancelledByUserId,
            invoice.CancellationReason,
            invoice.CreatedAtUtc,
            invoice.Items.Select(i => new PurchaseInvoiceItemDto(
                i.Id,
                i.ProductId,
                i.ProductNameSnapshot,
                i.Quantity,
                i.ActualPurchasePricePerUnit,
                i.LineTotal)).ToList());
    }
}
