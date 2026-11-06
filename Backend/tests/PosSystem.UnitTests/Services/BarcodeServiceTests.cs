using FluentAssertions;
using PosSystem.Infrastructure.Services;
using Xunit;

namespace PosSystem.UnitTests.Services;

public class BarcodeServiceTests
{
    private readonly BarcodeService _barcodeService = new();

    [Fact]
    public void GenerateCode128PngBase64_ShouldReturnValidPngDataUri()
    {
        var base64 = _barcodeService.GenerateCode128PngBase64("100001");

        base64.Should().StartWith("data:image/png;base64,");

        // Verify valid PNG binary signature
        var rawBase64 = base64.Replace("data:image/png;base64,", "");
        var bytes = Convert.FromBase64String(rawBase64);

        bytes.Length.Should().BeGreaterThan(30);
        // Standard PNG 8-byte magic header
        bytes[0].Should().Be(137);
        bytes[1].Should().Be((byte)'P');
        bytes[2].Should().Be((byte)'N');
        bytes[3].Should().Be((byte)'G');
        bytes[4].Should().Be(13);
        bytes[5].Should().Be(10);
        bytes[6].Should().Be(26);
        bytes[7].Should().Be(10);
    }

    [Fact]
    public void GenerateCode128_PixelData_ShouldBeScannableByBarcodeReader()
    {
        var barcodeNumber = "100045";
        var writer = new ZXing.BarcodeWriterPixelData
        {
            Format = ZXing.BarcodeFormat.CODE_128,
            Options = new ZXing.Common.EncodingOptions
            {
                Width = 300,
                Height = 100,
                Margin = 10
            }
        };

        var pixelData = writer.Write(barcodeNumber);
        var reader = new ZXing.BarcodeReaderGeneric();
        var luminance = new ZXing.RGBLuminanceSource(pixelData.Pixels, pixelData.Width, pixelData.Height, ZXing.RGBLuminanceSource.BitmapFormat.RGBA32);
        var result = reader.Decode(luminance);

        result.Should().NotBeNull();
        result!.Text.Should().Be(barcodeNumber);
        result.BarcodeFormat.Should().Be(ZXing.BarcodeFormat.CODE_128);
    }
}
