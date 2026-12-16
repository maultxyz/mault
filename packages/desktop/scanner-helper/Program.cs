using System.Diagnostics;
using System.Globalization;
using NAPS2.Images;
using NAPS2.Images.Gdi;
using NAPS2.Scan;

namespace MaultScannerHelper;

public static class Program
{
    private const int ScanDpi = 300;
    private const int FlatbedPreviewDpi = 100;
    private const int JpegQuality = 92;
    private const decimal DefaultFeederWidthMm = 216m;
    private const decimal CardFeedHeightMm = 127m;
    private static readonly TimeSpan BackSideWait = TimeSpan.FromMilliseconds(2500);
    private const string NoBackSideReason = "no_back_side";
    private const string NoBackSideMessage = "The scanner only scans the front of each sheet";
    private static readonly PageSize DefaultFlatbedGlass = new(216m, 297m, PageSizeUnit.Millimetre);

    public static async Task<int> Main(string[] arguments)
    {
        using var scanningContext = new ScanningContext(new GdiImageContext());
        var controller = new ScanController(scanningContext);
        try
        {
            return arguments.FirstOrDefault() switch
            {
                "list" => await ListScanners(controller),
                "scan" => await Scan(controller, ScanArguments.Parse(arguments.Skip(1).ToList())),
                "session" => await RunSession(scanningContext, controller, ScanArguments.Parse(arguments.Skip(1).ToList())),
                var command => throw new ArgumentException($"Unknown command: {command}"),
            };
        }
        catch (Exception error)
        {
            HelperOutput.WriteError(ScanErrorReasons.FromException(error), error.Message);
            return 1;
        }
    }

    private static async Task<int> ListScanners(ScanController controller)
    {
        var listedScanners = new List<ListedScanner>();
        try
        {
            foreach (var device in await controller.GetDeviceList(Driver.Wia))
            {
                listedScanners.Add(new ListedScanner(device, await ReadPaperSources(controller, device)));
            }
        }
        catch (Exception error)
        {
            Console.Error.WriteLine($"Listing WIA scanners failed: {error.Message}");
        }

        HelperOutput.Write(new ScannersMessage("scanners", ScannerListing.Summarize(listedScanners)));
        return 0;
    }

    private static async Task<PaperSources?> ReadPaperSources(
        ScanController controller,
        ScanDevice device)
    {
        try
        {
            var caps = await controller.GetCaps(device, CancellationToken.None);
            var paperSourceCaps = caps.PaperSourceCaps;
            if (paperSourceCaps is null) return null;
            return new PaperSources(paperSourceCaps.SupportsFeeder, paperSourceCaps.SupportsFlatbed);
        }
        catch (Exception error)
        {
            Console.Error.WriteLine($"Reading capabilities of {device.Name} failed: {error.Message}");
            return null;
        }
    }

    private static async Task<FeederCapabilities> ReadFeederCapabilities(ScanController controller, ScanDevice device)
    {
        try
        {
            var caps = await controller.GetCaps(device, CancellationToken.None);
            return new FeederCapabilities(
                caps.FeederCaps?.PageSizeCaps?.ScanArea?.WidthInMm ?? DefaultFeederWidthMm,
                caps.PaperSourceCaps?.SupportsDuplex ?? false);
        }
        catch (Exception error)
        {
            Console.Error.WriteLine($"Reading the feeder capabilities of {device.Name} failed: {error.Message}");
            return new FeederCapabilities(DefaultFeederWidthMm, false);
        }
    }

    private static async Task<PageSize> ReadFlatbedGlass(ScanController controller, ScanDevice device)
    {
        try
        {
            var caps = await controller.GetCaps(device, CancellationToken.None);
            return caps.FlatbedCaps?.PageSizeCaps?.ScanArea ?? DefaultFlatbedGlass;
        }
        catch (Exception error)
        {
            Console.Error.WriteLine($"Reading the flatbed size of {device.Name} failed: {error.Message}");
            return DefaultFlatbedGlass;
        }
    }

    private static async Task<int> Scan(ScanController controller, ScanArguments scanArguments)
    {
        Directory.CreateDirectory(scanArguments.OutputDirectory);
        using var cancellation = new CancellationTokenSource();
        _ = Task.Run(() => CancelWhenParentStops(cancellation));

        var options = CreateFeederOptions(
            scanArguments,
            (await ReadFeederCapabilities(controller, CreateDevice(scanArguments))).WidthMm,
            scansBothSides: false,
            ScanDpi);
        var pageCount = 0;
        try
        {
            await foreach (var image in controller.Scan(options, cancellation.Token))
            {
                using (image)
                {
                    SavePage(image, scanArguments.OutputDirectory, pageCount, options);
                    pageCount++;
                }
            }
        }
        catch (OperationCanceledException)
        {
        }
        catch (Exception error)
        {
            HelperOutput.WriteError(ScanErrorReasons.FromException(error), error.Message);
        }

        HelperOutput.Write(new FinishedMessage("finished", pageCount));
        return 0;
    }

    private static async Task<int> RunSession(
        ScanningContext scanningContext,
        ScanController controller,
        ScanArguments scanArguments)
    {
        Directory.CreateDirectory(scanArguments.OutputDirectory);
        var device = CreateDevice(scanArguments);
        PageSize? flatbedGlass = null;
        FeederCapabilities? feederCapabilities = null;
        ContinuousFeederJob? continuousJob = null;
        var scannerDeliversBackSides = true;
        var pageCount = 0;
        HelperOutput.Write(new SessionReadyMessage("ready"));
        try
        {
            while (Console.In.ReadLine() is { } line)
            {
                var commandParts = line.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
                var command = commandParts.FirstOrDefault();
                if (command == "close") break;

                ScanOptions options;
                var faceIsBackOfSheet = false;
                if (command == "feed")
                {
                    var feedRequest = FeedRequest.Parse(commandParts);
                    faceIsBackOfSheet = feedRequest.FaceIsBackOfSheet;
                    if (faceIsBackOfSheet && !scannerDeliversBackSides)
                    {
                        HelperOutput.WriteError(NoBackSideReason, NoBackSideMessage);
                        continue;
                    }

                    feederCapabilities ??= await ReadFeederCapabilities(controller, device);
                    var scansBothSides = scannerDeliversBackSides &&
                                         (faceIsBackOfSheet ||
                                          (feederCapabilities.SupportsDuplex && feedRequest.ScansOtherSide != false));
                    options = CreateFeederOptions(
                        scanArguments,
                        FeederScanWidthMm(feedRequest, feederCapabilities),
                        scansBothSides,
                        feedRequest.Dpi ?? ScanDpi);
                    options.WiaOptions = new WiaOptions { WiaApiVersion = WiaApiVersion.Wia10 };
                    if (scanArguments.KeepsFeederJobOpen && !scansBothSides)
                    {
                        var continuousFeed = await FeedFromContinuousJob(
                            scanningContext,
                            continuousJob,
                            options,
                            scanArguments.OutputDirectory,
                            pageCount);
                        continuousJob = continuousFeed.Job;
                        if (continuousFeed.WasDelivered) pageCount++;
                        continue;
                    }
                }
                else if (command == "flatbed" && commandParts.Length == 2 &&
                         decimal.TryParse(commandParts[1], NumberStyles.Number, CultureInfo.InvariantCulture, out var scanHeightMm))
                {
                    flatbedGlass ??= await ReadFlatbedGlass(controller, device);
                    options = CreateFlatbedOptions(scanArguments, flatbedGlass, scanHeightMm, ScanDpi);
                }
                else if (command == "preview")
                {
                    flatbedGlass ??= await ReadFlatbedGlass(controller, device);
                    options = CreateFlatbedOptions(scanArguments, flatbedGlass, flatbedGlass.HeightInMm, FlatbedPreviewDpi);
                }
                else
                {
                    HelperOutput.WriteError("unknown", $"Unknown session command: {line.Trim()}");
                    continue;
                }

                if (continuousJob is not null)
                {
                    await continuousJob.DisposeAsync();
                    continuousJob = null;
                }

                var sheetScan = await ScanOneSheet(controller, options, scanArguments.OutputDirectory, pageCount, faceIsBackOfSheet);
                if (sheetScan.BackSideWasMissing) scannerDeliversBackSides = false;
                if (sheetScan.WasDelivered) pageCount++;
            }
        }
        finally
        {
            if (continuousJob is not null) await continuousJob.DisposeAsync();
        }

        return 0;
    }

    private static decimal FeederScanWidthMm(FeedRequest feedRequest, FeederCapabilities feederCapabilities) =>
        feedRequest.WidthMm is { } requestedWidthMm
            ? Math.Min(requestedWidthMm, feederCapabilities.WidthMm)
            : feederCapabilities.WidthMm;

    private static async Task<(ContinuousFeederJob? Job, bool WasDelivered)> FeedFromContinuousJob(
        ScanningContext scanningContext,
        ContinuousFeederJob? job,
        ScanOptions options,
        string outputDirectory,
        int pageIndex)
    {
        var stopwatch = Stopwatch.StartNew();
        if (job is not null && (job.HasEnded || !job.Matches(options)))
        {
            await job.DisposeAsync();
            job = null;
        }

        var openedJobForPage = job is null;
        job ??= new ContinuousFeederJob(scanningContext, options);
        var feederEvent = await job.RequestPage();
        if (feederEvent.Image is null && feederEvent.Error is null && job.EndedWhileIdle && !openedJobForPage)
        {
            await job.DisposeAsync();
            job = new ContinuousFeederJob(scanningContext, options);
            openedJobForPage = true;
            feederEvent = await job.RequestPage();
        }

        if (feederEvent.Image is not { } image)
        {
            await job.DisposeAsync();
            if (feederEvent.Error is { } error)
            {
                HelperOutput.WriteError(ScanErrorReasons.FromException(error), error.Message);
            }
            else
            {
                HelperOutput.WriteError("feeder_empty", "The scanner did not feed a card");
            }

            return (null, false);
        }

        var waitedForPageMs = stopwatch.ElapsedMilliseconds;
        string filePath;
        using (image)
        {
            filePath = SaveImage(image, outputDirectory, pageIndex, "front");
        }

        WritePageMessage(
            filePath,
            pageIndex,
            options,
            null,
            new ScannerTimings(waitedForPageMs, stopwatch.ElapsedMilliseconds - waitedForPageMs, openedJobForPage));
        return (job, true);
    }

    private static async Task<SheetScanResult> ScanOneSheet(
        ScanController controller,
        ScanOptions options,
        string outputDirectory,
        int pageIndex,
        bool faceIsBackOfSheet)
    {
        var stopwatch = Stopwatch.StartNew();
        long waitedForPageMs = 0;
        var pageWasWritten = false;
        using var cancellation = new CancellationTokenSource();
        var sideCount = options.PaperSource == PaperSource.Duplex ? 2 : 1;
        var sideFilePaths = new List<string>();
        var deliveredSideCount = 0;
        void CancelOnceSheetIsDelivered(object? sender, PageEndEventArgs pageEnd)
        {
            if (Interlocked.Increment(ref deliveredSideCount) >= sideCount) cancellation.Cancel();
        }

        ScannerTimings TimingsSoFar() =>
            new(waitedForPageMs, stopwatch.ElapsedMilliseconds - waitedForPageMs, OpenedJobForPage: true);

        controller.PageEnd += CancelOnceSheetIsDelivered;
        try
        {
            await foreach (var image in controller.Scan(options, cancellation.Token))
            {
                using (image)
                {
                    if (sideFilePaths.Count == 0) waitedForPageMs = stopwatch.ElapsedMilliseconds;
                    var side = sideFilePaths.Count == 0 ? "front" : "back";
                    sideFilePaths.Add(SaveImage(image, outputDirectory, pageIndex, side));
                }

                if (sideFilePaths.Count < sideCount)
                {
                    cancellation.CancelAfter(BackSideWait);
                    continue;
                }

                WriteSheetPageMessage(sideFilePaths, pageIndex, options, faceIsBackOfSheet, TimingsSoFar());
                pageWasWritten = true;
                cancellation.Cancel();
                break;
            }
        }
        catch (OperationCanceledException)
        {
        }
        catch (Exception error)
        {
            if (!pageWasWritten)
            {
                HelperOutput.WriteError(ScanErrorReasons.FromException(error), error.Message);
                return SheetScanResult.NotDelivered;
            }

            Console.Error.WriteLine($"Ending the scan job after its page failed: {error.Message}");
        }
        finally
        {
            controller.PageEnd -= CancelOnceSheetIsDelivered;
        }

        Console.Error.WriteLine(
            $"Scan job: page after {waitedForPageMs} ms, job ended after {stopwatch.ElapsedMilliseconds} ms");
        if (pageWasWritten) return new SheetScanResult(WasDelivered: true, BackSideWasMissing: false);

        if (sideFilePaths.Count == 0)
        {
            HelperOutput.WriteError("feeder_empty", "The scanner did not feed a card");
            return SheetScanResult.NotDelivered;
        }

        Console.Error.WriteLine("The scanner sent no back side, so this session scans one side per card");
        if (faceIsBackOfSheet)
        {
            File.Delete(sideFilePaths[0]);
            HelperOutput.WriteError(NoBackSideReason, NoBackSideMessage);
            return new SheetScanResult(WasDelivered: false, BackSideWasMissing: true);
        }

        WriteSheetPageMessage(sideFilePaths, pageIndex, options, faceIsBackOfSheet, TimingsSoFar());
        return new SheetScanResult(WasDelivered: true, BackSideWasMissing: true);
    }

    private static void WriteSheetPageMessage(
        IReadOnlyList<string> sideFilePaths,
        int pageIndex,
        ScanOptions options,
        bool faceIsBackOfSheet,
        ScannerTimings scannerTimings)
    {
        var faceIndex = faceIsBackOfSheet && sideFilePaths.Count > 1 ? 1 : 0;
        var otherSideFilePath = sideFilePaths.Count > 1 ? sideFilePaths[1 - faceIndex] : null;
        WritePageMessage(sideFilePaths[faceIndex], pageIndex, options, otherSideFilePath, scannerTimings);
    }

    private static ScanDevice CreateDevice(ScanArguments scanArguments) =>
        new(scanArguments.Driver, scanArguments.ScannerId, scanArguments.ScannerName);

    private static ScanOptions CreateFeederOptions(
        ScanArguments scanArguments,
        decimal feederWidthMm,
        bool scansBothSides,
        int dpi) => new()
    {
        Driver = scanArguments.Driver,
        Device = CreateDevice(scanArguments),
        PaperSource = scansBothSides ? PaperSource.Duplex : PaperSource.Feeder,
        Dpi = dpi,
        PageSize = new PageSize(feederWidthMm, CardFeedHeightMm, PageSizeUnit.Millimetre),
        PageAlign = HorizontalAlign.Center,
        BitDepth = BitDepth.Color,
        Quality = JpegQuality,
    };

    private static ScanOptions CreateFlatbedOptions(
        ScanArguments scanArguments,
        PageSize flatbedGlass,
        decimal scanHeightMm,
        int dpi) => new()
    {
        Driver = scanArguments.Driver,
        Device = CreateDevice(scanArguments),
        PaperSource = PaperSource.Flatbed,
        Dpi = dpi,
        PageSize = new PageSize(
            flatbedGlass.WidthInMm,
            Math.Clamp(scanHeightMm, 1m, flatbedGlass.HeightInMm),
            PageSizeUnit.Millimetre),
        PageAlign = HorizontalAlign.Left,
        BitDepth = BitDepth.Color,
        Quality = JpegQuality,
    };

    private static void SavePage(ProcessedImage image, string outputDirectory, int pageIndex, ScanOptions options) =>
        WritePageMessage(SaveImage(image, outputDirectory, pageIndex, "front"), pageIndex, options, null, null);

    private static string SaveImage(ProcessedImage image, string outputDirectory, int pageIndex, string sheetSide)
    {
        var suffix = sheetSide == "back" ? "-back" : "";
        var filePath = Path.Combine(outputDirectory, $"page-{pageIndex + 1:D5}{suffix}.jpg");
        image.Save(filePath, ImageFileFormat.Jpeg, new ImageSaveOptions { Quality = JpegQuality });
        return filePath;
    }

    private static void WritePageMessage(
        string filePath,
        int pageIndex,
        ScanOptions options,
        string? otherSideFilePath,
        ScannerTimings? scannerTimings) =>
        HelperOutput.Write(new PageMessage(
            "page",
            pageIndex,
            filePath,
            options.PaperSource == PaperSource.Flatbed ? "flatbed" : "feeder",
            (double)options.PageSize!.WidthInMm,
            (double)options.PageSize.HeightInMm,
            options.Dpi,
            otherSideFilePath,
            scannerTimings));

    private static void CancelWhenParentStops(CancellationTokenSource cancellation)
    {
        while (Console.In.ReadLine() is { } line)
        {
            if (line.Trim() == "stop") break;
        }

        cancellation.Cancel();
    }
}
