using System.Threading.Channels;
using NAPS2.Images;
using NAPS2.Scan;

namespace MaultScannerHelper;

public sealed record ContinuousFeederEvent(ProcessedImage? Image, Exception? Error);

public sealed class ContinuousFeederJob : IAsyncDisposable
{
    private static readonly TimeSpan IdleTimeout = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan StopTimeout = TimeSpan.FromSeconds(10);
    private readonly SemaphoreSlim _pageRequests = new(0);
    private readonly CancellationTokenSource _cancellation = new();
    private readonly Channel<ContinuousFeederEvent> _events = Channel.CreateUnbounded<ContinuousFeederEvent>();
    private readonly Task _scan;
    private volatile bool _endedWhileIdle;

    public ContinuousFeederJob(ScanningContext scanningContext, ScanOptions options)
    {
        Options = options;
        var controller = new ScanController(scanningContext);
        controller.PageStart += (_, _) => WaitForPageRequest();
        _scan = Task.Run(() => Run(controller));
    }

    public ScanOptions Options { get; }

    public bool HasEnded => _scan.IsCompleted;

    public bool EndedWhileIdle => _endedWhileIdle;

    public bool Matches(ScanOptions options) =>
        options.Dpi == Options.Dpi &&
        options.PaperSource == Options.PaperSource &&
        options.PageSize?.WidthInMm == Options.PageSize?.WidthInMm &&
        options.PageSize?.HeightInMm == Options.PageSize?.HeightInMm;

    public async Task<ContinuousFeederEvent> RequestPage()
    {
        _pageRequests.Release();
        return await _events.Reader.WaitToReadAsync() && _events.Reader.TryRead(out var feederEvent)
            ? feederEvent
            : new ContinuousFeederEvent(null, null);
    }

    private void WaitForPageRequest()
    {
        try
        {
            if (_pageRequests.Wait(IdleTimeout, _cancellation.Token)) return;
            _endedWhileIdle = true;
            _cancellation.Cancel();
        }
        catch (OperationCanceledException)
        {
        }
    }

    private async Task Run(ScanController controller)
    {
        try
        {
            await foreach (var image in controller.Scan(Options, _cancellation.Token))
            {
                await _events.Writer.WriteAsync(new ContinuousFeederEvent(image, null));
            }

            _events.Writer.TryWrite(new ContinuousFeederEvent(null, null));
        }
        catch (OperationCanceledException)
        {
            _events.Writer.TryWrite(new ContinuousFeederEvent(null, null));
        }
        catch (Exception error)
        {
            _events.Writer.TryWrite(new ContinuousFeederEvent(null, error));
        }
        finally
        {
            _events.Writer.TryComplete();
        }
    }

    public async ValueTask DisposeAsync()
    {
        _cancellation.Cancel();
        await Task.WhenAny(_scan, Task.Delay(StopTimeout));
        while (_events.Reader.TryRead(out var leftover))
        {
            leftover.Image?.Dispose();
        }

        if (_scan.IsCompleted)
        {
            _cancellation.Dispose();
            _pageRequests.Dispose();
        }
        else
        {
            Console.Error.WriteLine("The continuous feeder job did not stop in time");
        }
    }
}
