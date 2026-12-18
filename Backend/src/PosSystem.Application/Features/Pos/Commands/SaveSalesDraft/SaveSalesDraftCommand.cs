using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Pos.DTOs;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Pos.Commands.SaveSalesDraft;

public record SaveSalesDraftCommand(
    int? Id,
    int? CustomerId,
    List<DraftItemInput> Items,
    decimal DiscountAmount = 0m) : IRequest<SalesInvoiceDraftDto>;

public class SaveSalesDraftCommandValidator : AbstractValidator<SaveSalesDraftCommand>
{
    public SaveSalesDraftCommandValidator()
    {
        RuleFor(x => x.DiscountAmount)
            .GreaterThanOrEqualTo(0).WithMessage("Discount amount cannot be negative.");

        RuleFor(x => x.Items)
            .NotNull().WithMessage("Draft items list cannot be null.");

        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(i => i.ProductId).GreaterThan(0).WithMessage("Valid product ID is required.");
            item.RuleFor(i => i.QuantitySold).GreaterThan(0).WithMessage("Quantity sold must be greater than zero.");
            item.RuleFor(i => i.UnitsPerPack).GreaterThanOrEqualTo(2)
                .When(i => string.Equals(i.UnitType, SalesInvoiceItem.UnitCarton, StringComparison.OrdinalIgnoreCase) && i.UnitsPerPack.HasValue)
                .WithMessage("Units per carton must be at least 2.");
        });
    }
}

public class SaveSalesDraftCommandHandler : IRequestHandler<SaveSalesDraftCommand, SalesInvoiceDraftDto>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserService _currentUserService;
    private readonly ISalesInvoiceNumberGenerator _numberGenerator;

    public SaveSalesDraftCommandHandler(
        IApplicationDbContext context,
        ICurrentUserService currentUserService,
        ISalesInvoiceNumberGenerator numberGenerator)
    {
        _context = context;
        _currentUserService = currentUserService;
        _numberGenerator = numberGenerator;
    }

    public async Task<SalesInvoiceDraftDto> Handle(SaveSalesDraftCommand request, CancellationToken cancellationToken)
    {
        var currentUserId = _currentUserService.UserId;
        var cashierUserId = currentUserId ?? 1;

        if (request.CustomerId.HasValue)
        {
            var customerExists = await _context.Customers.AnyAsync(c => c.Id == request.CustomerId.Value, cancellationToken);
            if (!customerExists)
            {
                throw new EntityNotFoundException(nameof(Customer), request.CustomerId.Value);
            }
        }

        // Fetch products for line snapshots
        var productIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _context.Products
            .Include(p => p.Barcode)
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, cancellationToken);

        foreach (var pid in productIds)
        {
            if (!products.ContainsKey(pid))
            {
                throw new EntityNotFoundException(nameof(Product), pid);
            }
        }

        SalesInvoice invoice;

        if (request.Id.HasValue && request.Id.Value > 0)
        {
            var existingInvoice = await _context.SalesInvoices
                .Include(i => i.Items)
                .Include(i => i.Customer)
                .FirstOrDefaultAsync(i => i.Id == request.Id.Value, cancellationToken);

            if (existingInvoice == null)
            {
                throw new EntityNotFoundException(nameof(SalesInvoice), request.Id.Value);
            }

            if (existingInvoice.Status != SalesInvoiceStatus.Draft)
            {
                throw new BusinessRuleValidationException("ONLY_DRAFTS_CAN_BE_EDITED", "Completed sales invoices cannot be modified.");
            }

            existingInvoice.SetCustomer(request.CustomerId);
            existingInvoice.ClearItems();
            invoice = existingInvoice;
        }
        else
        {
            var invoiceNumber = await _numberGenerator.GenerateInvoiceNumberAsync(cancellationToken);
            invoice = new SalesInvoice(
                invoiceNumber,
                cashierUserId,
                DateTime.UtcNow,
                request.CustomerId);

            if (currentUserId.HasValue)
            {
                invoice.CreatedByUserId = currentUserId.Value;
            }

            _context.SalesInvoices.Add(invoice);
        }

        foreach (var itemInput in request.Items)
        {
            var product = products[itemInput.ProductId];
            var isCarton = string.Equals(itemInput.UnitType, SalesInvoiceItem.UnitCarton, StringComparison.OrdinalIgnoreCase);

            if (isCarton)
            {
                var unitsPerPack = itemInput.UnitsPerPack ?? product.UnitsPerCarton ?? 0;
                if (unitsPerPack < 2)
                {
                    throw new BusinessRuleValidationException(
                        "INVALID_UNITS_PER_CARTON",
                        $"يرجى تحديد عدد القطع داخل الكرتونة للمنتج '{product.Name}' (على الأقل قطعتان).");
                }

                var cartonPrice = product.CartonSellingPrice ?? (product.SellingPrice * unitsPerPack);
                invoice.AddItem(
                    product.Id,
                    product.Name,
                    itemInput.QuantitySold,
                    cartonPrice,
                    product.DefaultPurchasePrice,
                    SalesInvoiceItem.UnitCarton,
                    unitsPerPack);
            }
            else
            {
                invoice.AddItem(
                    product.Id,
                    product.Name,
                    itemInput.QuantitySold,
                    product.SellingPrice,
                    product.DefaultPurchasePrice,
                    SalesInvoiceItem.UnitPiece,
                    1);
            }
        }

        var subtotal = invoice.Items.Sum(i => i.LineTotal);
        if (request.DiscountAmount > subtotal)
        {
            throw new BusinessRuleValidationException("INVALID_DISCOUNT_AMOUNT", "قيمة الخصم لا يمكن أن تتجاوز إجمالي أصناف الفاتورة.");
        }
        invoice.SetDiscountAmount(request.DiscountAmount);

        await _context.SaveChangesAsync(cancellationToken);

        string? customerName = null;
        if (invoice.CustomerId.HasValue)
        {
            customerName = await _context.Customers
                .Where(c => c.Id == invoice.CustomerId.Value)
                .Select(c => c.Name)
                .FirstOrDefaultAsync(cancellationToken);
        }

        return new SalesInvoiceDraftDto(
            invoice.Id,
            invoice.InvoiceNumber,
            invoice.CustomerId,
            customerName,
            invoice.TotalAmount,
            invoice.Items.Select(i => new SalesInvoiceDraftItemDto(
                i.ProductId,
                i.ProductNameSnapshot,
                i.QuantitySold,
                i.SellingPricePerUnit,
                i.LineTotal,
                products.TryGetValue(i.ProductId, out var pr) ? pr.Barcode?.BarcodeNumber : null,
                i.UnitType,
                i.UnitsPerPack)).ToList(),
            invoice.CreatedAtUtc,
            null,
            invoice.DiscountAmount);
    }
}
