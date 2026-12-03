using System.Text.Json;

namespace PosSystem.PrintAgent.Services;

public sealed record AgentPrinterConfig(
    string? ReceiptPrinterName = null,
    string? BarcodePrinterName = null,
    int ReceiptCopies = 1,
    string BarcodeRollSize = "38x25-double",
    int BarcodeCopies = 1,
    string? UpdatedAtUtc = null
);

/// <summary>
/// Persists printer assignments on disk (C:\ProgramData\YounesPrintAgent\printer-config.json)
/// so printer configuration survives PC restarts, logouts, and browser cache/localStorage clears.
/// </summary>
public sealed class AgentConfigStore
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        PropertyNameCaseInsensitive = true
    };

    private readonly object _gate = new();
    private readonly string _configPath;
    private AgentPrinterConfig _current;

    public AgentConfigStore()
    {
        string programData = Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData);
        string dir = Path.Combine(programData, "YounesPrintAgent");
        Directory.CreateDirectory(dir);
        _configPath = Path.Combine(dir, "printer-config.json");
        _current = LoadFromDisk();
    }

    public AgentPrinterConfig Get()
    {
        lock (_gate)
        {
            return _current;
        }
    }

    public AgentPrinterConfig Save(AgentPrinterConfig incoming)
    {
        lock (_gate)
        {
            var sanitized = new AgentPrinterConfig(
                ReceiptPrinterName: string.IsNullOrWhiteSpace(incoming.ReceiptPrinterName) ? null : incoming.ReceiptPrinterName.Trim(),
                BarcodePrinterName: string.IsNullOrWhiteSpace(incoming.BarcodePrinterName) ? null : incoming.BarcodePrinterName.Trim(),
                ReceiptCopies: Math.Clamp(incoming.ReceiptCopies <= 0 ? 1 : incoming.ReceiptCopies, 1, 10),
                BarcodeRollSize: string.IsNullOrWhiteSpace(incoming.BarcodeRollSize) ? "38x25-double" : incoming.BarcodeRollSize.Trim(),
                BarcodeCopies: Math.Clamp(incoming.BarcodeCopies <= 0 ? 1 : incoming.BarcodeCopies, 1, 100),
                UpdatedAtUtc: DateTime.UtcNow.ToString("O")
            );

            string json = JsonSerializer.Serialize(sanitized, JsonOptions);
            File.WriteAllText(_configPath, json);
            _current = sanitized;
            return sanitized;
        }
    }

    private AgentPrinterConfig LoadFromDisk()
    {
        try
        {
            if (!File.Exists(_configPath))
            {
                return new AgentPrinterConfig();
            }

            string json = File.ReadAllText(_configPath);
            return JsonSerializer.Deserialize<AgentPrinterConfig>(json, JsonOptions) ?? new AgentPrinterConfig();
        }
        catch
        {
            return new AgentPrinterConfig();
        }
    }
}
