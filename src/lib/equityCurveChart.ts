import type { IChartApi, ISeriesApi, LineWidth } from 'lightweight-charts';
import type { EquityCurve } from './performance-insights.api';
import {
  CHART_GRID,
  CHART_NAVY,
  CHART_NAVY_BOTTOM,
  CHART_NAVY_TOP,
  CHART_RULE,
  CHART_SLATE,
  CHART_TEXT,
} from './chartTheme';

/**
 * The growth-of-100 chart, built once for both the Performance page and the
 * PDF so the two cannot drift. `scale` multiplies every size, which is how the
 * PDF gets print resolution on an ordinary display.
 */
export async function createEquityCurveChart(
  container: HTMLElement,
  curve: EquityCurve,
  opts: { width: number; height: number; scale?: number; fontFamily?: string; print?: boolean },
): Promise<{ chart: IChartApi; portfolio: ISeriesApi<'Area'>; benchmark: ISeriesApi<'Line'> | null }> {
  const { createChart, AreaSeries, LineSeries, LineStyle, ColorType, CrosshairMode } = await import('lightweight-charts');
  const k = opts.scale ?? 1;

  const chart = createChart(container, {
    width: Math.round(opts.width * k),
    height: Math.round(opts.height * k),
    layout: {
      background: { type: ColorType.Solid, color: '#FFFFFF' },
      textColor: CHART_TEXT,
      fontSize: Math.round((opts.print ? 8.5 : 11) * k),
      ...(opts.fontFamily ? { fontFamily: opts.fontFamily } : {}),
      // The licence asks for the mark wherever the chart is shown live.
      attributionLogo: !opts.print,
    },
    grid: { vertLines: { visible: false }, horzLines: { color: CHART_GRID } },
    rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.1, bottom: 0.08 } },
    timeScale: {
      borderColor: CHART_RULE,
      fixLeftEdge: true,
      fixRightEdge: true,
      lockVisibleTimeRangeOnResize: true,
    },
    crosshair: { mode: CrosshairMode.Magnet, horzLine: { visible: false, labelVisible: false } },
    // A report exhibit, not a trading chart: it always shows the whole window.
    handleScroll: false,
    handleScale: false,
    localization: { locale: 'en-GB', dateFormat: 'dd MMM yyyy' },
  });

  // The library types widths as whole pixels; the canvas draws fractions.
  const width = (w: number) => (w * k) as LineWidth;
  const quiet = { priceLineVisible: false, lastValueVisible: !opts.print, crosshairMarkerRadius: 4 };

  const portfolio = chart.addSeries(AreaSeries, {
    ...quiet,
    lineColor: CHART_NAVY,
    lineWidth: width(2),
    topColor: CHART_NAVY_TOP,
    bottomColor: CHART_NAVY_BOTTOM,
  });
  portfolio.setData(curve.points.map((p) => ({ time: p.date, value: p.portfolio })));
  portfolio.createPriceLine({
    price: 100,
    color: CHART_RULE,
    lineWidth: width(1),
    lineStyle: LineStyle.Solid,
    axisLabelVisible: false,
    title: '',
  });

  let benchmark: ISeriesApi<'Line'> | null = null;
  const index = curve.points.flatMap((p) => (p.benchmark === null ? [] : [{ time: p.date, value: p.benchmark }]));
  if (index.length) {
    benchmark = chart.addSeries(LineSeries, {
      ...quiet,
      color: CHART_SLATE,
      lineWidth: width(1.5),
      lineStyle: LineStyle.Dashed,
    });
    benchmark.setData(index);
  }

  chart.timeScale().fitContent();
  return { chart, portfolio, benchmark };
}

/** Pixels per PDF point: 3 is 216 dpi, crisp on paper without bloating the file. */
const PRINT_SCALE = 3;

/** Perpetua for the axis labels, so the image matches the type around it. */
async function printFont(): Promise<string> {
  const family = 'GGC Perpetua';
  if (![...document.fonts].some((f) => f.family.replace(/["']/g, '') === family)) {
    const face = new FontFace(family, 'url(/fonts/Perpetua.ttf)');
    await face.load();
    document.fonts.add(face);
  }
  return `'${family}', Perpetua, serif`;
}

/**
 * The curve as a PNG for the PDF, `width` × `height` in points.
 *
 * Drawn off screen at print size rather than captured from the page: the
 * Reports page exports the same PDF with no chart on screen, and a capture
 * would carry the reader's window width and display resolution into a client
 * document. Null when the window has no line to draw.
 */
export async function equityCurveImage(
  curve: EquityCurve | null | undefined,
  width: number,
  height: number,
): Promise<string | null> {
  if (!curve || curve.points.length < 2) return null;

  const fontFamily = await printFont();
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-20000px;top:0;pointer-events:none';
  document.body.appendChild(holder);
  try {
    const { chart } = await createEquityCurveChart(holder, curve, {
      width,
      height,
      scale: PRINT_SCALE / (window.devicePixelRatio || 1),
      fontFamily,
      print: true,
    });
    try {
      return chart.takeScreenshot().toDataURL('image/png');
    } finally {
      chart.remove();
    }
  } finally {
    holder.remove();
  }
}
