using System.Globalization;

namespace MaultScannerHelper;

public sealed record FeedRequest(bool FaceIsBackOfSheet, bool? ScansOtherSide, int? Dpi, decimal? WidthMm)
{
    private static readonly int[] SupportedDpis = [200, 300];

    public static FeedRequest Parse(IReadOnlyList<string> commandParts)
    {
        bool? scansOtherSide = null;
        int? dpi = null;
        decimal? widthMm = null;
        foreach (var part in commandParts.Skip(2))
        {
            var separatorIndex = part.IndexOf('=');
            if (separatorIndex <= 0) continue;
            var name = part[..separatorIndex];
            var value = part[(separatorIndex + 1)..];
            if (name == "sides")
            {
                scansOtherSide = value switch
                {
                    "one" => false,
                    "both" => true,
                    _ => null,
                };
            }
            else if (name == "dpi" &&
                     int.TryParse(value, NumberStyles.Integer, CultureInfo.InvariantCulture, out var parsedDpi) &&
                     SupportedDpis.Contains(parsedDpi))
            {
                dpi = parsedDpi;
            }
            else if (name == "width" &&
                     decimal.TryParse(value, NumberStyles.Number, CultureInfo.InvariantCulture, out var parsedWidthMm) &&
                     parsedWidthMm > 0)
            {
                widthMm = parsedWidthMm;
            }
        }

        return new FeedRequest(commandParts.ElementAtOrDefault(1) == "back", scansOtherSide, dpi, widthMm);
    }
}
