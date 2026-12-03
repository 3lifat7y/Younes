using PosSystem.PrintAgent.Models;
using PosSystem.PrintAgent.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseWindowsService(options =>
{
    options.ServiceName = "YounesPrintAgent";
});

builder.Services.AddSingleton<AgentConfigStore>();
builder.Services.AddSingleton<DirectPrinterService>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("PosPrintPolicy", policy =>
    {
        policy
            .SetIsOriginAllowed(_ => true)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

// Support Chrome Private Network Access (PNA) so HTTPS sites (e.g. younespos.runasp.net) can call 127.0.0.1:18500
app.Use(async (context, next) =>
{
    if (context.Request.Headers.ContainsKey("Access-Control-Request-Private-Network"))
    {
        context.Response.Headers["Access-Control-Allow-Private-Network"] = "true";
    }

    if (HttpMethods.IsOptions(context.Request.Method))
    {
        context.Response.Headers["Access-Control-Allow-Origin"] = context.Request.Headers.Origin.ToString() is { Length: > 0 } origin ? origin : "*";
        context.Response.Headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
        context.Response.Headers["Access-Control-Allow-Headers"] = context.Request.Headers["Access-Control-Request-Headers"].ToString() is { Length: > 0 } reqHeaders ? reqHeaders : "*";
        context.Response.Headers["Access-Control-Allow-Private-Network"] = "true";
        context.Response.StatusCode = StatusCodes.Status204NoContent;
        return;
    }

    await next();
});

app.UseCors("PosPrintPolicy");

app.MapGet("/health", () => Results.Ok(new
{
    status = "ok",
    service = "Younes.PrintAgent",
    version = "1.0.0",
    machineName = Environment.MachineName,
    timestampUtc = DateTime.UtcNow
}));

app.MapGet("/printers", (DirectPrinterService printerService) =>
{
    var printers = printerService.GetInstalledPrinters();
    return Results.Ok(printers);
});

app.MapGet("/config", (AgentConfigStore configStore) =>
{
    return Results.Ok(configStore.Get());
});

app.MapPost("/config", (AgentPrinterConfig config, AgentConfigStore configStore) =>
{
    var saved = configStore.Save(config);
    return Results.Ok(saved);
});

app.MapPost("/print/receipt", async (PrintReceiptRequest request, DirectPrinterService printerService, CancellationToken ct) =>
{
    var result = await printerService.PrintReceiptAsync(request, ct);
    return result.Success ? Results.Ok(result) : Results.BadRequest(result);
});

app.MapPost("/print/daily-report", async (PrintDailyReportRequest request, DirectPrinterService printerService, CancellationToken ct) =>
{
    var result = await printerService.PrintDailyReportAsync(request, ct);
    return result.Success ? Results.Ok(result) : Results.BadRequest(result);
});

app.MapPost("/print/returns-receipt", async (PrintReturnsReceiptRequest request, DirectPrinterService printerService, CancellationToken ct) =>
{
    var result = await printerService.PrintReturnsReceiptAsync(request, ct);
    return result.Success ? Results.Ok(result) : Results.BadRequest(result);
});

app.MapPost("/print/barcode", async (PrintBarcodeRequest request, DirectPrinterService printerService, CancellationToken ct) =>
{
    var result = await printerService.PrintBarcodeAsync(request, ct);
    return result.Success ? Results.Ok(result) : Results.BadRequest(result);
});

app.Run();
