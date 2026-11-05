using System.Buffers.Binary;
using System.IO.Compression;
using PosSystem.Application.Common.Interfaces;
using ZXing;
using ZXing.Common;

namespace PosSystem.Infrastructure.Services;

/// <summary>
/// Code 128 barcode generation service rendering standard linear 1D PNG images.
/// </summary>
public class BarcodeService : IBarcodeService
{
    public string GenerateCode128PngBase64(string barcodeNumber, int width = 300, int height = 100)
    {
        var writer = new BarcodeWriterPixelData
        {
            Format = BarcodeFormat.CODE_128,
            Options = new EncodingOptions
            {
                Width = width,
                Height = height,
                Margin = 10
            }
        };

        var pixelData = writer.Write(barcodeNumber);
        var pngBytes = EncodeRgbaToPng(pixelData.Width, pixelData.Height, pixelData.Pixels);
        return "data:image/png;base64," + Convert.ToBase64String(pngBytes);
    }

    private static byte[] EncodeRgbaToPng(int width, int height, byte[] rgbaPixels)
    {
        using var ms = new MemoryStream();
        // PNG 8-byte signature
        ms.Write(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 });

        // IHDR Chunk
        var ihdr = new byte[13];
        BinaryPrimitives.WriteInt32BigEndian(ihdr.AsSpan(0, 4), width);
        BinaryPrimitives.WriteInt32BigEndian(ihdr.AsSpan(4, 4), height);
        ihdr[8] = 8; // Bit depth: 8
        ihdr[9] = 6; // Color type: 6 (RGBA)
        ihdr[10] = 0; // Compression: Deflate
        ihdr[11] = 0; // Filter: Standard
        ihdr[12] = 0; // Interlace: None
        WriteChunk(ms, "IHDR", ihdr);

        // IDAT Chunk
        using var uncompressed = new MemoryStream();
        int rowBytes = width * 4;
        for (int y = 0; y < height; y++)
        {
            uncompressed.WriteByte(0); // Filter byte: None
            uncompressed.Write(rgbaPixels, y * rowBytes, rowBytes);
        }

        using var compressed = new MemoryStream();
        using (var zlib = new ZLibStream(compressed, CompressionLevel.Fastest, leaveOpen: true))
        {
            zlib.Write(uncompressed.ToArray());
        }
        WriteChunk(ms, "IDAT", compressed.ToArray());

        // IEND Chunk
        WriteChunk(ms, "IEND", Array.Empty<byte>());

        return ms.ToArray();
    }

    private static void WriteChunk(Stream stream, string type, byte[] data)
    {
        Span<byte> lengthSpan = stackalloc byte[4];
        BinaryPrimitives.WriteInt32BigEndian(lengthSpan, data.Length);
        stream.Write(lengthSpan);

        var typeBytes = System.Text.Encoding.ASCII.GetBytes(type);
        stream.Write(typeBytes);
        stream.Write(data);

        // Calculate CRC32 over (type + data)
        uint crc = 0xFFFFFFFF;
        for (int i = 0; i < typeBytes.Length; i++)
        {
            crc = UpdateCrc(crc, typeBytes[i]);
        }
        for (int i = 0; i < data.Length; i++)
        {
            crc = UpdateCrc(crc, data[i]);
        }
        crc = ~crc;

        Span<byte> crcSpan = stackalloc byte[4];
        BinaryPrimitives.WriteUInt32BigEndian(crcSpan, crc);
        stream.Write(crcSpan);
    }

    private static uint UpdateCrc(uint crc, byte b)
    {
        crc ^= b;
        for (int i = 0; i < 8; i++)
        {
            crc = (crc >> 1) ^ (0xEDB88320 & ~((crc & 1) - 1));
        }
        return crc;
    }
}
