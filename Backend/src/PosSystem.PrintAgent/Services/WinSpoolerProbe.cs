using System.Runtime.InteropServices;

namespace PosSystem.PrintAgent.Services;

/// <summary>
/// Queries Windows Spooler (winspool.drv) for real printer port, offline flag, and queued job count.
/// </summary>
internal static class WinSpoolerProbe
{
    private const uint PrinterAttributeWorkOffline = 0x00000400;
    private const uint PrinterStatusOffline = 0x00000080;
    private const uint PrinterStatusError = 0x00000002;
    private const uint PrinterStatusPaperOut = 0x00000010;
    private const uint PrinterStatusPaused = 0x00000001;

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct PRINTER_INFO_2
    {
        public IntPtr pServerName;
        public IntPtr pPrinterName;
        public IntPtr pShareName;
        public IntPtr pPortName;
        public IntPtr pDriverName;
        public IntPtr pComment;
        public IntPtr pLocation;
        public IntPtr pDevMode;
        public IntPtr pSepFile;
        public IntPtr pPrintProcessor;
        public IntPtr pDatatype;
        public IntPtr pParameters;
        public IntPtr pSecurityDescriptor;
        public uint Attributes;
        public uint Priority;
        public uint DefaultPriority;
        public uint StartTime;
        public uint UntilTime;
        public uint Status;
        public uint cJobs;
        public uint AveragePPM;
    }

    [DllImport("winspool.drv", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool OpenPrinter(string pPrinterName, out IntPtr phPrinter, IntPtr pDefault);

    [DllImport("winspool.drv", SetLastError = true)]
    private static extern bool ClosePrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool GetPrinter(IntPtr hPrinter, int Level, IntPtr pPrinter, int cbBuf, out int pcbNeeded);

    public static (bool IsOffline, string PortName, int QueuedJobs, string StatusText) Inspect(string printerName)
    {
        if (!OpenPrinter(printerName, out var handle, IntPtr.Zero) || handle == IntPtr.Zero)
        {
            return (true, string.Empty, 0, "تعذر فتح الطابعة");
        }

        try
        {
            GetPrinter(handle, 2, IntPtr.Zero, 0, out int needed);
            if (needed <= 0)
            {
                return (false, string.Empty, 0, "جاهزة");
            }

            IntPtr buffer = Marshal.AllocHGlobal(needed);
            try
            {
                if (!GetPrinter(handle, 2, buffer, needed, out _))
                {
                    return (false, string.Empty, 0, "جاهزة");
                }

                var info = Marshal.PtrToStructure<PRINTER_INFO_2>(buffer);
                string portName = Marshal.PtrToStringUni(info.pPortName) ?? string.Empty;
                bool workOffline = (info.Attributes & PrinterAttributeWorkOffline) != 0;
                bool statusOffline = (info.Status & PrinterStatusOffline) != 0;
                bool hasError = (info.Status & PrinterStatusError) != 0;
                bool paperOut = (info.Status & PrinterStatusPaperOut) != 0;
                bool paused = (info.Status & PrinterStatusPaused) != 0;

                bool isOffline = workOffline || statusOffline;
                string statusText = paperOut ? "نفد الورق" :
                                    hasError ? "خطأ في الطابعة" :
                                    paused ? "متوقفة مؤقتاً" :
                                    isOffline ? "غير متصلة (Offline)" :
                                    "متصلة وجاهزة";

                return (isOffline, portName, (int)info.cJobs, statusText);
            }
            finally
            {
                Marshal.FreeHGlobal(buffer);
            }
        }
        finally
        {
            ClosePrinter(handle);
        }
    }
}
