using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Sales.DTOs;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Sales.Queries.GetSalesInvoiceDetails;

public record GetSalesInvoiceDetailsQuery(int Id) : IRequest<SalesInvoiceDetailsDto>;

public class GetSalesInvoiceDetailsQueryHandler : IRequestHandler<GetSalesInvoiceDetailsQuery, SalesInvoiceDetailsDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ITimeZoneService _timeZoneService;

    public GetSalesInvoiceDetailsQueryHandler(
        IApplicationDbContext context,
        ITimeZoneService timeZoneService)
    {
        _context = context;
        _timeZoneService = timeZoneService;
    }

    public async Task<SalesInvoiceDetailsDto> Handle(GetSalesInvoiceDetailsQuery request, CancellationToken cancellationToken)
    {
        var invoice = await _context.SalesInvoices
            .AsNoTracking()
            .Include(i => i.Items)
            .Include(i => i.Customer)
            .Include(i => i.CashierUser)
            .FirstOrDefaultAsync(i => i.Id == request.Id, cancellationToken);

        if (invoice == null)
        {
            throw new EntityNotFoundException(nameof(SalesInvoice), request.Id);
        }

        // Frozen product snapshot verification (Historical Immutability)
        var itemDtos = invoice.Items.Select(i => new SalesInvoiceItemDetailDto(
            i.ProductId,
            i.ProductNameSnapshot,
            i.QuantitySold,
            i.SellingPricePerUnit,
            i.LineTotal)).ToList();

        var cashierName = invoice.CashierUser?.FullName
            ?? (!string.IsNullOrWhiteSpace(invoice.CashierUser?.Username) ? invoice.CashierUser.Username : "المدير العام (سجل موروث)");

        return new SalesInvoiceDetailsDto(
            invoice.Id,
            invoice.InvoiceNumber,
            _timeZoneService.FormatCairoLocal(invoice.InvoiceDate),
            invoice.TotalAmount,
            invoice.PaidAmount,
            invoice.RemainingAmount,
            invoice.Status,
            invoice.PaymentStatus,
            invoice.Customer?.Name,
            itemDtos,
            cashierName,
            invoice.CashierUser?.PhoneNumber);
    }
}
