import React, { useState } from 'react';
import type { OrientationCalculationResult } from '../utils/fabricCalculatorEngine.ts';

interface SingleDiagramProps {
  result: OrientationCalculationResult;
  isRecommended?: boolean;
  compact?: boolean;
  zoom?: number;
}

const SingleCuttingSvg: React.FC<SingleDiagramProps> = ({
  result,
  isRecommended = false,
  compact = false,
  zoom = 1,
}) => {
  const { visual } = result;

  if (!result.feasible || visual.swatchesPerRow === 0 || visual.rollWidthMm <= 0) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-sm font-bold text-red-800 mb-1">
          {result.orientationLabel} — Not Feasible
        </p>
        <p className="text-xs text-red-700">
          {result.infeasibilityReason || 'Swatch exceeds usable fabric roll width.'}
        </p>
      </div>
    );
  }

  // Exact proportional mapping from millimetres -> SVG coordinate space
  const targetFabricWidthPx = compact ? 500 : 680;
  const mmToPx = targetFabricWidthPx / visual.rollWidthMm;
  const fabricHeightPx = Math.max(120, visual.previewLengthMm * mmToPx);

  const marginLeft = 64;
  const marginRight = 44;
  const marginTop = 64;
  const marginBottom = 48;

  const viewBoxWidth = marginLeft + targetFabricWidthPx + marginRight;
  const viewBoxHeight = marginTop + fabricHeightPx + marginBottom;

  const leftEdgeTotalMm = visual.usableStartXMm;
  const rightEdgeStartMm = visual.usableStartXMm + visual.usableWidthMm;
  const rightEdgeTotalMm = Math.max(0, visual.rollWidthMm - rightEdgeStartMm);

  const leftSelvedgePx = visual.leftSelvedgeMm * mmToPx;
  const leftExtraEdgePx = Math.max(0, leftEdgeTotalMm - visual.leftSelvedgeMm) * mmToPx;
  const usableStartPx = leftEdgeTotalMm * mmToPx;
  const usableWidthPx = visual.usableWidthMm * mmToPx;
  const rightEdgeStartPx = rightEdgeStartMm * mmToPx;
  const rightExtraEdgePx = Math.max(0, rightEdgeTotalMm - visual.rightSelvedgeMm) * mmToPx;
  const rightSelvedgePx = visual.rightSelvedgeMm * mmToPx;

  const remainingStartPx = visual.remainingStartXMm * mmToPx;
  const remainingWidthPx = visual.remainingWidthMm * mmToPx;

  // Row cut lines (horizontal cut lines along the fabric length)
  const rowCutLinesY: number[] = [];
  for (let r = 1; r < visual.previewRowsCount; r++) {
    const lineMm = r * visual.pieceAlongMm + (r - 1) * visual.effectiveGapMm + visual.effectiveGapMm / 2;
    rowCutLinesY.push(marginTop + lineMm * mmToPx);
  }

  // Column cut lines (vertical slit lines across the roll width)
  const colCutLinesX: number[] = [];
  for (let c = 1; c < visual.swatchesPerRow; c++) {
    const lineMm =
      visual.usableStartXMm +
      c * visual.pieceAcrossMm +
      (c - 1) * visual.effectiveGapMm +
      visual.effectiveGapMm / 2;
    colCutLinesX.push(marginLeft + lineMm * mmToPx);
  }

  const patternId = `waste-hatch-${result.orientation}-${compact ? 'cmp' : 'single'}`;

  return (
    <div
      className={`bg-white rounded-xl border ${
        isRecommended ? 'border-teal ring-1 ring-teal/30' : 'border-gray-200'
      } overflow-hidden`}
    >
      {/* Diagram Header */}
      <div className="px-4 py-3 bg-softgray border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-navy">{result.orientationLabel}</h3>
            {isRecommended && (
              <span className="bg-teal text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                Lower Consumption
              </span>
            )}
          </div>
          <p className="text-xs text-charcoal/70 mt-0.5">
            {visual.swatchesPerRow} swatches/row × {visual.rowsPerDesign} rows/design •{' '}
            {result.pieceAcrossMm} mm across × {result.pieceAlongMm} mm along roll
          </p>
        </div>
        <div className="text-right text-xs">
          <span className="font-bold text-navy">
            {result.practicalTotalLinearMetres.toFixed(2)} m
          </span>{' '}
          <span className="text-charcoal/70">practical</span>
          <span className="mx-1.5 text-gray-300">|</span>
          <span className="font-bold text-teal">{result.fabricUtilizationPct.toFixed(1)}%</span>{' '}
          <span className="text-charcoal/70">util.</span>
        </div>
      </div>

      {/* Scrollable/Zoomable SVG Canvas */}
      <div className="overflow-x-auto p-3 bg-white">
        <svg
          role="img"
          aria-label={`Proportional 2D cutting layout diagram for ${result.orientationLabel}: ${visual.swatchesPerRow} swatches per row across ${visual.rollWidthMm} mm roll width`}
          viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
          style={{
            width: `${Math.round(zoom * 100)}%`,
            minWidth: compact ? '440px' : '560px',
            height: 'auto',
            display: 'block',
            margin: '0 auto',
          }}
          className="select-none"
        >
          <defs>
            <pattern
              id={patternId}
              width="8"
              height="8"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="8" stroke="#DC2626" strokeWidth="1.2" strokeOpacity="0.35" />
            </pattern>
          </defs>

          {/* Top Dimension Bar: Nominal Full Roll Width */}
          <g>
            <line
              x1={marginLeft}
              y1={18}
              x2={marginLeft + targetFabricWidthPx}
              y2={18}
              stroke="#1e3a5f"
              strokeWidth="1.25"
            />
            <line x1={marginLeft} y1={13} x2={marginLeft} y2={23} stroke="#1e3a5f" strokeWidth="1.25" />
            <line
              x1={marginLeft + targetFabricWidthPx}
              y1={13}
              x2={marginLeft + targetFabricWidthPx}
              y2={23}
              stroke="#1e3a5f"
              strokeWidth="1.25"
            />
            <text
              x={marginLeft + targetFabricWidthPx / 2}
              y={13}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              fill="#1e3a5f"
            >
              Full Roll Width: {visual.rollWidthMm} mm
            </text>
          </g>

          {/* Secondary Dimension Bar: Usable Fabric Width */}
          <g>
            <line
              x1={marginLeft + usableStartPx}
              y1={42}
              x2={marginLeft + usableStartPx + usableWidthPx}
              y2={42}
              stroke="#0d7377"
              strokeWidth="1.25"
            />
            <line
              x1={marginLeft + usableStartPx}
              y1={37}
              x2={marginLeft + usableStartPx}
              y2={47}
              stroke="#0d7377"
              strokeWidth="1.25"
            />
            <line
              x1={marginLeft + usableStartPx + usableWidthPx}
              y1={37}
              x2={marginLeft + usableStartPx + usableWidthPx}
              y2={47}
              stroke="#0d7377"
              strokeWidth="1.25"
            />
            <text
              x={marginLeft + usableStartPx + usableWidthPx / 2}
              y={36}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#0d7377"
            >
              Usable Width: {visual.usableWidthMm} mm ({visual.swatchesPerRow} across)
            </text>
          </g>

          {/* Left Axis: Fabric Feed Direction & Length */}
          <g>
            <line
              x1={24}
              y1={marginTop}
              x2={24}
              y2={marginTop + fabricHeightPx}
              stroke="#6E5533"
              strokeWidth="1.4"
            />
            <polygon
              points={`24,${marginTop + fabricHeightPx + 4} 20,${marginTop + fabricHeightPx - 4} 28,${marginTop + fabricHeightPx - 4}`}
              fill="#6E5533"
            />
            <text
              x={14}
              y={marginTop + fabricHeightPx / 2}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fill="#6E5533"
              transform={`rotate(-90 14 ${marginTop + fabricHeightPx / 2})`}
            >
              Feed Direction • {visual.previewLengthMm} mm shown (of {visual.totalLengthPerDesignMm} mm/design)
            </text>
          </g>

          {/* Full Fabric Sheet Base */}
          <rect
            x={marginLeft}
            y={marginTop}
            width={targetFabricWidthPx}
            height={fabricHeightPx}
            fill="#F1F5F9"
            stroke="#1e3a5f"
            strokeWidth="1.5"
          />

          {/* Left Selvedge */}
          {leftSelvedgePx > 0 && (
            <rect
              x={marginLeft}
              y={marginTop}
              width={leftSelvedgePx}
              height={fabricHeightPx}
              fill="#CBD5E1"
            />
          )}

          {/* Left Additional Edge Allowance */}
          {leftExtraEdgePx > 0 && (
            <rect
              x={marginLeft + leftSelvedgePx}
              y={marginTop}
              width={leftExtraEdgePx}
              height={fabricHeightPx}
              fill="#E2E8F0"
            />
          )}

          {/* Usable Area Backdrop */}
          <rect
            x={marginLeft + usableStartPx}
            y={marginTop}
            width={usableWidthPx}
            height={fabricHeightPx}
            fill="#FFFFFF"
            stroke="#0d7377"
            strokeWidth="0.75"
            strokeDasharray="4 2"
          />

          {/* Right Additional Edge Allowance */}
          {rightExtraEdgePx > 0 && (
            <rect
              x={marginLeft + rightEdgeStartPx}
              y={marginTop}
              width={rightExtraEdgePx}
              height={fabricHeightPx}
              fill="#E2E8F0"
            />
          )}

          {/* Right Selvedge */}
          {rightSelvedgePx > 0 && (
            <rect
              x={marginLeft + rightEdgeStartPx + rightExtraEdgePx}
              y={marginTop}
              width={rightSelvedgePx}
              height={fabricHeightPx}
              fill="#CBD5E1"
            />
          )}

          {/* Remaining Unused Width Waste Zone */}
          {remainingWidthPx > 0.5 && (
            <g>
              <rect
                x={marginLeft + remainingStartPx}
                y={marginTop}
                width={remainingWidthPx}
                height={fabricHeightPx}
                fill={`url(#${patternId})`}
                stroke="#DC2626"
                strokeWidth="0.8"
                strokeOpacity="0.55"
              />
              {remainingWidthPx >= 28 && (
                <text
                  x={marginLeft + remainingStartPx + remainingWidthPx / 2}
                  y={marginTop + fabricHeightPx / 2}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill="#991B1B"
                  transform={
                    remainingWidthPx < 65
                      ? `rotate(-90 ${marginLeft + remainingStartPx + remainingWidthPx / 2} ${marginTop + fabricHeightPx / 2})`
                      : undefined
                  }
                >
                  Rem: {visual.remainingWidthMm} mm
                </text>
              )}
            </g>
          )}

          {/* Individual Swatch Rectangles from Calculation Engine */}
          {visual.swatches.map((sw) => {
            const x = marginLeft + sw.xMm * mmToPx;
            const y = marginTop + sw.yMm * mmToPx;
            const w = Math.max(1, sw.widthMm * mmToPx);
            const h = Math.max(1, sw.heightMm * mmToPx);
            const showLabel = w >= 20 && h >= 14;
            const showDims = w >= 52 && h >= 34 && sw.index === 1;

            return (
              <g key={`${sw.row}-${sw.col}`}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  fill={sw.isEmptySlot ? `url(#${patternId})` : '#E6F4F4'}
                  stroke={sw.isEmptySlot ? '#DC2626' : '#0d7377'}
                  strokeWidth={sw.isEmptySlot ? '0.9' : '1.1'}
                  strokeDasharray={sw.isEmptySlot ? '3 2' : undefined}
                />
                {showLabel && (
                  <text
                    x={x + w / 2}
                    y={y + h / 2 + (showDims ? -3 : 3)}
                    textAnchor="middle"
                    fontSize={w < 30 ? '8' : '9.5'}
                    fontWeight="700"
                    fill={sw.isEmptySlot ? '#991B1B' : '#1e3a5f'}
                  >
                    {sw.isEmptySlot ? 'Spare' : `#${sw.index}`}
                  </text>
                )}
                {showDims && (
                  <text
                    x={x + w / 2}
                    y={y + h / 2 + 10}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="600"
                    fill="#0d7377"
                  >
                    {visual.pieceAcrossMm}×{visual.pieceAlongMm}
                  </text>
                )}
              </g>
            );
          })}

          {/* Horizontal Row Cutting Lines */}
          {rowCutLinesY.map((cy, idx) => (
            <line
              key={`rcut-${idx}`}
              x1={marginLeft + usableStartPx}
              y1={cy}
              x2={marginLeft + usableStartPx + usableWidthPx}
              y2={cy}
              stroke="#846942"
              strokeWidth="0.9"
              strokeDasharray="5 3"
            />
          ))}

          {/* Vertical Strip Cutting Lines */}
          {colCutLinesX.map((cx, idx) => (
            <line
              key={`ccut-${idx}`}
              x1={cx}
              y1={marginTop}
              x2={cx}
              y2={marginTop + fabricHeightPx}
              stroke="#846942"
              strokeWidth="0.8"
              strokeDasharray="4 3"
            />
          ))}

          {/* Row Number Labels on Right Edge */}
          {Array.from({ length: visual.previewRowsCount }).map((_, r) => {
            const centerY =
              marginTop +
              (r * (visual.pieceAlongMm + visual.effectiveGapMm) + visual.pieceAlongMm / 2) * mmToPx;
            return (
              <text
                key={`rlabel-${r}`}
                x={marginLeft + targetFabricWidthPx + 6}
                y={centerY + 3}
                fontSize="9"
                fontWeight="700"
                fill="#1e3a5f"
              >
                R{r + 1}
              </text>
            );
          })}

          {/* Bottom Summary Caption */}
          <text
            x={marginLeft + targetFabricWidthPx / 2}
            y={marginTop + fabricHeightPx + 22}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fill="#374151"
          >
            Occupied: {visual.occupiedWidthMm} mm | Remaining Width: {visual.remainingWidthMm} mm |
            Gap/Kerf: {visual.effectiveGapMm} mm | Showing {visual.previewRowsCount} of{' '}
            {visual.rowsPerDesign} rows/design
          </text>
        </svg>
      </div>
    </div>
  );
};

interface FabricCuttingDiagramProps {
  mode: 'vertical' | 'horizontal' | 'auto' | 'compare';
  vertical: OrientationCalculationResult;
  horizontal: OrientationCalculationResult;
  selectedOrientation: 'vertical' | 'horizontal' | null;
  recommendedOrientation: 'vertical' | 'horizontal' | null;
  onSelectOrientation?: (orientation: 'vertical' | 'horizontal') => void;
}

const FabricCuttingDiagram: React.FC<FabricCuttingDiagramProps> = ({
  mode,
  vertical,
  horizontal,
  selectedOrientation,
  recommendedOrientation,
  onSelectOrientation,
}) => {
  const [zoom, setZoom] = useState<number>(1);

  const activeResult =
    selectedOrientation === 'horizontal' ? horizontal : vertical;

  return (
    <div className="space-y-4">
      {/* Toolbar & Zoom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-charcoal/80">
          <span className="font-bold text-navy uppercase tracking-wider">
            Interactive 2D Cutting Layout
          </span>
          <span className="text-gray-300">|</span>
          <span>Proportional SVG driven directly by engine geometry</span>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          {mode !== 'compare' && onSelectOrientation && (
            <div className="inline-flex rounded-lg border border-gray-200 overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => onSelectOrientation('vertical')}
                className={`px-3 py-1.5 font-semibold transition-colors ${
                  selectedOrientation === 'vertical'
                    ? 'bg-navy text-white'
                    : 'bg-white text-charcoal hover:bg-softgray'
                }`}
              >
                Vertical
              </button>
              <button
                type="button"
                onClick={() => onSelectOrientation('horizontal')}
                className={`px-3 py-1.5 font-semibold transition-colors ${
                  selectedOrientation === 'horizontal'
                    ? 'bg-navy text-white'
                    : 'bg-white text-charcoal hover:bg-softgray'
                }`}
              >
                Horizontal (90°)
              </button>
            </div>
          )}

          <div className="inline-flex items-center rounded-lg border border-gray-200 bg-softgray px-1 py-0.5 text-xs">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out cutting diagram"
              className="px-2 py-1 font-bold text-navy hover:text-gold"
            >
              −
            </button>
            <span className="px-2 font-semibold text-charcoal min-w-[44px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in cutting diagram"
              className="px-2 py-1 font-bold text-navy hover:text-gold"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Single or Side-by-Side Compare View */}
      {mode === 'compare' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <SingleCuttingSvg
            result={vertical}
            isRecommended={recommendedOrientation === 'vertical'}
            compact
            zoom={zoom}
          />
          <SingleCuttingSvg
            result={horizontal}
            isRecommended={recommendedOrientation === 'horizontal'}
            compact
            zoom={zoom}
          />
        </div>
      ) : (
        <SingleCuttingSvg
          result={activeResult}
          isRecommended={recommendedOrientation === activeResult.orientation}
          zoom={zoom}
        />
      )}

      {/* Visual Legend */}
      <div className="bg-softgray border border-gray-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-charcoal/80">
        <span className="font-bold text-navy uppercase tracking-wider text-[11px]">Legend:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-sm bg-[#E6F4F4] border border-teal inline-block" />
          Cut Swatch Piece
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-sm bg-[#CBD5E1] border border-gray-400 inline-block" />
          Selvedge / Edge Loss
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-sm bg-red-100 border border-red-400 inline-block" />
          Remaining Width / Unused Slot
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-5 border-t-2 border-dashed border-gold inline-block" />
          Cutting Line / Kerf
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-sm bg-white border border-dashed border-teal inline-block" />
          Usable Width Zone
        </span>
      </div>
    </div>
  );
};

export default FabricCuttingDiagram;
