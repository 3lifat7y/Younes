namespace PosSystem.Application.Common.Interfaces;

/// <summary>
/// Service generating Code 128 linear barcode PNG images.
/// </summary>
public interface IBarcodeService
{
    string GenerateCode128PngBase64(string barcodeNumber, int width = 300, int height = 100);
}
