/**
 * SamplingHub Fabric Consumption & Cutting Layout Calculation Engine
 *
 * Pure, UI-independent TypeScript engine for B2B fabric sample book,
 * swatch card, waterfall hanger, and curtain/upholstery sampling production.
 *
 * Architectural & Mathematical Rules:
 * 1. All dimensions are normalized internally to millimetres (mm).
 * 2. Multi-design production is calculated per design (each design/colourway is
 *    cut from its own fabric roll; rows are never pooled across distinct fabrics).
 * 3. Finished dimensions and cutting dimensions are tracked separately and never
 *    silently mixed.
 * 4. Production overrun, defect allowance, and purchase rounding are computed
 *    distinctly with zero double-counting.
 * 5. Layout SVG geometry is emitted directly by this engine so the visual
 *    cutting diagram is mathematically identical to the reported metrics.
 */

export type DimensionUnit = 'mm' | 'cm' | 'in' | 'm';
export type SwatchDimensionMode = 'finished' | 'cutting';
export type CuttingOrientation = 'vertical' | 'horizontal';
export type CuttingMode = 'vertical' | 'horizontal' | 'auto' | 'compare';

export interface FabricCalculatorInput {
  // A. Fabric specifications
  rollWidth: number;
  rollWidthUnit: DimensionUnit;
  usableWidthOverride?: number | null; // Optional explicit usable width (in rollWidthUnit)
  leftSelvedgeMm: number;
  rightSelvedgeMm: number;
  additionalEdgeAllowanceMm: number;
  rollLengthM?: number | null; // Optional roll length in linear metres
  cuttingGapMm: number; // Blade kerf

  // B. Swatch specifications
  swatchWidth: number;
  swatchHeight: number;
  swatchUnit: DimensionUnit;
  swatchDimensionMode: SwatchDimensionMode;
  cuttingAllowanceMm: number; // Total added per axis when mode = 'finished'
  finishingAllowanceMm: number; // Turn-in / pinking / overlock allowance per axis
  interSwatchGapMm: number; // Additional gap between adjacent swatches

  // C. Production specifications
  books: number;
  designs: number;
  swatchesPerDesignPerBook: number;
  productionOverrunPct: number; // Extra production %
  defectAllowancePct: number; // Fabric defect / unusable length %
  purchaseRoundingIncrementM: number; // e.g., 0, 0.5, 1, 5 linear metres
  fabricPricePerMetre?: number | null; // Optional estimate

  // D. Cutting mode
  cuttingMode: CuttingMode;
}

export interface NormalizedDimensionsMm {
  rollWidthMm: number;
  usableWidthMm: number;
  leftSelvedgeMm: number;
  rightSelvedgeMm: number;
  additionalEdgeAllowanceMm: number;
  effectiveEdgeLossMm: number;
  finishedWidthMm: number;
  finishedHeightMm: number;
  cuttingWidthMm: number;
  cuttingHeightMm: number;
  effectiveGapMm: number;
}

export interface LayoutSwatchRect {
  index: number; // 1-based swatch index within a single design
  row: number; // 0-based row index
  col: number; // 0-based column index
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  isEmptySlot: boolean;
}

export interface CuttingLayoutVisualData {
  orientation: CuttingOrientation;
  rollWidthMm: number;
  usableWidthMm: number;
  leftSelvedgeMm: number;
  rightSelvedgeMm: number;
  additionalEdgeAllowanceMm: number;
  usableStartXMm: number;
  pieceAcrossMm: number;
  pieceAlongMm: number;
  effectiveGapMm: number;
  swatchesPerRow: number;
  occupiedWidthMm: number;
  remainingWidthMm: number;
  remainingStartXMm: number;
  rowsPerDesign: number;
  previewRowsCount: number;
  previewLengthMm: number;
  totalLengthPerDesignMm: number;
  swatches: LayoutSwatchRect[];
}

export interface OrientationCalculationResult {
  orientation: CuttingOrientation;
  orientationLabel: string;
  feasible: boolean;
  infeasibilityReason?: string;

  // Layout geometry
  pieceAcrossMm: number;
  pieceAlongMm: number;
  swatchesPerRow: number;
  occupiedWidthMm: number;
  remainingWidthMm: number;
  widthUtilizationPct: number;

  // Row & strip counts
  baseSwatchesPerDesign: number;
  overrunSwatchesPerDesign: number;
  practicalSwatchesPerDesign: number;
  rowsPerDesign: number;
  practicalRowsPerDesign: number;
  totalRows: number;
  totalPracticalRows: number;
  totalCuttingStrips: number;

  // Linear consumption
  lengthPerDesignMm: number;
  lengthPerDesignM: number;
  linearMetresPerBook: number;
  theoreticalTotalLinearMetres: number;
  overrunAdditionalMetres: number;
  defectAllowanceMetres: number;
  practicalTotalLinearMetres: number;
  recommendedPurchaseMetres: number;
  estimatedRollsRequired: number | null;

  // Area & waste
  fullRollAreaM2: number;
  usableFabricAreaM2: number;
  netSwatchAreaM2: number;
  geometricWasteAreaM2: number;
  usableWasteAreaM2: number;
  fabricUtilizationPct: number;
  usableUtilizationPct: number;
  wastePct: number;

  // Optional cost estimates
  estimatedTotalFabricCost: number | null;
  estimatedCostPerBook: number | null;
  estimatedCostPerSwatch: number | null;

  // Exact SVG geometry data
  visual: CuttingLayoutVisualData;
}

export interface FabricCalculationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  normalized: NormalizedDimensionsMm;

  // Order summary
  totalBooks: number;
  totalDesigns: number;
  swatchesPerDesignPerBook: number;
  swatchesPerDesign: number;
  totalSwatches: number;

  // Orientation evaluations
  vertical: OrientationCalculationResult;
  horizontal: OrientationCalculationResult;
  recommendedOrientation: CuttingOrientation | null;
  selectedOrientation: CuttingOrientation | null;
  selectedResult: OrientationCalculationResult | null;
  comparisonSummary: string;
  recommendationLabel: string;
  assumptions: string[];
}

export const DEFAULT_CALCULATOR_INPUT: FabricCalculatorInput = {
  rollWidth: 1450,
  rollWidthUnit: 'mm',
  usableWidthOverride: null,
  leftSelvedgeMm: 20,
  rightSelvedgeMm: 20,
  additionalEdgeAllowanceMm: 0,
  rollLengthM: null,
  cuttingGapMm: 2,

  swatchWidth: 180,
  swatchHeight: 240,
  swatchUnit: 'mm',
  swatchDimensionMode: 'finished',
  cuttingAllowanceMm: 5,
  finishingAllowanceMm: 0,
  interSwatchGapMm: 0,

  books: 100,
  designs: 20,
  swatchesPerDesignPerBook: 1,
  productionOverrunPct: 5,
  defectAllowancePct: 3,
  purchaseRoundingIncrementM: 0.5,
  fabricPricePerMetre: null,

  cuttingMode: 'auto',
};

const UNIT_TO_MM: Record<DimensionUnit, number> = {
  mm: 1,
  cm: 10,
  in: 25.4,
  m: 1000,
};

export function toMillimetres(value: number, unit: DimensionUnit): number {
  if (!Number.isFinite(value)) return NaN;
  const factor = UNIT_TO_MM[unit];
  if (!factor) return NaN;
  return value * factor;
}

export function fromMillimetres(mm: number, unit: DimensionUnit): number {
  if (!Number.isFinite(mm)) return NaN;
  const factor = UNIT_TO_MM[unit];
  if (!factor) return NaN;
  return mm / factor;
}

function roundSafe(val: number, decimals = 4): number {
  if (!Number.isFinite(val)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

function buildInfeasibleOrientation(
  orientation: CuttingOrientation,
  reason: string,
  norm: NormalizedDimensionsMm,
  pieceAcrossMm: number,
  pieceAlongMm: number,
  baseSwatchesPerDesign: number
): OrientationCalculationResult {
  const usableStartXMm = norm.leftSelvedgeMm + norm.additionalEdgeAllowanceMm / 2;
  return {
    orientation,
    orientationLabel:
      orientation === 'vertical'
        ? 'Vertical (Swatch Width Across Roll)'
        : 'Horizontal (Swatch Height Across Roll — Rotated 90°)',
    feasible: false,
    infeasibilityReason: reason,
    pieceAcrossMm: roundSafe(pieceAcrossMm, 2),
    pieceAlongMm: roundSafe(pieceAlongMm, 2),
    swatchesPerRow: 0,
    occupiedWidthMm: 0,
    remainingWidthMm: roundSafe(Math.max(0, norm.usableWidthMm), 2),
    widthUtilizationPct: 0,
    baseSwatchesPerDesign,
    overrunSwatchesPerDesign: 0,
    practicalSwatchesPerDesign: baseSwatchesPerDesign,
    rowsPerDesign: 0,
    practicalRowsPerDesign: 0,
    totalRows: 0,
    totalPracticalRows: 0,
    totalCuttingStrips: 0,
    lengthPerDesignMm: 0,
    lengthPerDesignM: 0,
    linearMetresPerBook: 0,
    theoreticalTotalLinearMetres: 0,
    overrunAdditionalMetres: 0,
    defectAllowanceMetres: 0,
    practicalTotalLinearMetres: 0,
    recommendedPurchaseMetres: 0,
    estimatedRollsRequired: null,
    fullRollAreaM2: 0,
    usableFabricAreaM2: 0,
    netSwatchAreaM2: 0,
    geometricWasteAreaM2: 0,
    usableWasteAreaM2: 0,
    fabricUtilizationPct: 0,
    usableUtilizationPct: 0,
    wastePct: 0,
    estimatedTotalFabricCost: null,
    estimatedCostPerBook: null,
    estimatedCostPerSwatch: null,
    visual: {
      orientation,
      rollWidthMm: roundSafe(norm.rollWidthMm, 2),
      usableWidthMm: roundSafe(Math.max(0, norm.usableWidthMm), 2),
      leftSelvedgeMm: roundSafe(norm.leftSelvedgeMm, 2),
      rightSelvedgeMm: roundSafe(norm.rightSelvedgeMm, 2),
      additionalEdgeAllowanceMm: roundSafe(norm.additionalEdgeAllowanceMm, 2),
      usableStartXMm: roundSafe(usableStartXMm, 2),
      pieceAcrossMm: roundSafe(pieceAcrossMm, 2),
      pieceAlongMm: roundSafe(pieceAlongMm, 2),
      effectiveGapMm: roundSafe(norm.effectiveGapMm, 2),
      swatchesPerRow: 0,
      occupiedWidthMm: 0,
      remainingWidthMm: roundSafe(Math.max(0, norm.usableWidthMm), 2),
      remainingStartXMm: roundSafe(usableStartXMm, 2),
      rowsPerDesign: 0,
      previewRowsCount: 0,
      previewLengthMm: 0,
      totalLengthPerDesignMm: 0,
      swatches: [],
    },
  };
}

function evaluateOrientation(
  orientation: CuttingOrientation,
  norm: NormalizedDimensionsMm,
  input: FabricCalculatorInput
): OrientationCalculationResult {
  const pieceAcrossMm =
    orientation === 'vertical' ? norm.cuttingWidthMm : norm.cuttingHeightMm;
  const pieceAlongMm =
    orientation === 'vertical' ? norm.cuttingHeightMm : norm.cuttingWidthMm;

  const books = Math.floor(input.books);
  const designs = Math.floor(input.designs);
  const swatchesPerDesignPerBook = Math.floor(input.swatchesPerDesignPerBook);
  const baseSwatchesPerDesign = books * swatchesPerDesignPerBook;
  const baseTotalSwatches = designs * baseSwatchesPerDesign;

  if (norm.usableWidthMm <= 0) {
    return buildInfeasibleOrientation(
      orientation,
      'Usable fabric width is zero or negative after edge allowances.',
      norm,
      pieceAcrossMm,
      pieceAlongMm,
      baseSwatchesPerDesign
    );
  }

  if (pieceAcrossMm <= 0 || pieceAlongMm <= 0) {
    return buildInfeasibleOrientation(
      orientation,
      'Swatch cutting dimensions must be greater than zero.',
      norm,
      pieceAcrossMm,
      pieceAlongMm,
      baseSwatchesPerDesign
    );
  }

  // Exact fit check with floating-point tolerance (1e-9 mm)
  if (pieceAcrossMm > norm.usableWidthMm + 1e-9) {
    return buildInfeasibleOrientation(
      orientation,
      `Swatch ${orientation === 'vertical' ? 'width' : 'height'} (${roundSafe(pieceAcrossMm, 1)} mm) exceeds usable roll width (${roundSafe(norm.usableWidthMm, 1)} mm).`,
      norm,
      pieceAcrossMm,
      pieceAlongMm,
      baseSwatchesPerDesign
    );
  }

  const gap = norm.effectiveGapMm;
  // n * pieceAcross + (n - 1) * gap <= usableWidth  =>  n <= (usableWidth + gap) / (pieceAcross + gap)
  const swatchesPerRow = Math.floor((norm.usableWidthMm + gap + 1e-9) / (pieceAcrossMm + gap));

  if (swatchesPerRow < 1) {
    return buildInfeasibleOrientation(
      orientation,
      `Cannot fit at least 1 swatch across usable roll width (${roundSafe(norm.usableWidthMm, 1)} mm).`,
      norm,
      pieceAcrossMm,
      pieceAlongMm,
      baseSwatchesPerDesign
    );
  }

  const occupiedWidthMm =
    swatchesPerRow * pieceAcrossMm + Math.max(0, swatchesPerRow - 1) * gap;
  const remainingWidthMm = Math.max(0, norm.usableWidthMm - occupiedWidthMm);
  const widthUtilizationPct = (occupiedWidthMm / norm.usableWidthMm) * 100;

  // Production overrun applied to swatch count per design (zero double-counting)
  const overrunSwatchesPerDesign =
    input.productionOverrunPct > 0
      ? Math.ceil(baseSwatchesPerDesign * (input.productionOverrunPct / 100))
      : 0;
  const practicalSwatchesPerDesign = baseSwatchesPerDesign + overrunSwatchesPerDesign;

  const rowsPerDesign =
    baseSwatchesPerDesign > 0 ? Math.ceil(baseSwatchesPerDesign / swatchesPerRow) : 0;
  const practicalRowsPerDesign =
    practicalSwatchesPerDesign > 0
      ? Math.ceil(practicalSwatchesPerDesign / swatchesPerRow)
      : 0;

  const totalRows = designs * rowsPerDesign;
  const totalPracticalRows = designs * practicalRowsPerDesign;
  const totalCuttingStrips = totalRows;

  // Exact strip length per design (including inter-row kerf/gap between rows)
  const lengthPerDesignMm =
    rowsPerDesign > 0
      ? rowsPerDesign * pieceAlongMm + Math.max(0, rowsPerDesign - 1) * gap
      : 0;
  const practicalLayoutLengthPerDesignMm =
    practicalRowsPerDesign > 0
      ? practicalRowsPerDesign * pieceAlongMm + Math.max(0, practicalRowsPerDesign - 1) * gap
      : 0;

  const lengthPerDesignM = lengthPerDesignMm / 1000;
  const theoreticalTotalLinearMetres = (designs * lengthPerDesignMm) / 1000;
  const linearMetresPerBook = books > 0 ? theoreticalTotalLinearMetres / books : 0;

  const practicalLayoutTotalMetres = (designs * practicalLayoutLengthPerDesignMm) / 1000;
  const overrunAdditionalMetres = Math.max(
    0,
    practicalLayoutTotalMetres - theoreticalTotalLinearMetres
  );
  const defectAllowanceMetres =
    input.defectAllowancePct > 0
      ? practicalLayoutTotalMetres * (input.defectAllowancePct / 100)
      : 0;
  const practicalTotalLinearMetres = practicalLayoutTotalMetres + defectAllowanceMetres;

  // Purchase rounding (always rounds UP to next increment so production is never short)
  const inc = input.purchaseRoundingIncrementM;
  const recommendedPurchaseMetres =
    inc > 0 && practicalTotalLinearMetres > 0
      ? Math.ceil(practicalTotalLinearMetres / inc - 1e-9) * inc
      : practicalTotalLinearMetres;

  const estimatedRollsRequired =
    input.rollLengthM && input.rollLengthM > 0 && recommendedPurchaseMetres > 0
      ? Math.ceil(recommendedPurchaseMetres / input.rollLengthM - 1e-9)
      : null;

  // Area & geometric waste calculations (m²)
  const fullRollAreaM2 = (norm.rollWidthMm / 1000) * theoreticalTotalLinearMetres;
  const usableFabricAreaM2 = (norm.usableWidthMm / 1000) * theoreticalTotalLinearMetres;
  const netSwatchAreaM2 =
    baseTotalSwatches * (norm.cuttingWidthMm / 1000) * (norm.cuttingHeightMm / 1000);
  const geometricWasteAreaM2 = Math.max(0, fullRollAreaM2 - netSwatchAreaM2);
  const usableWasteAreaM2 = Math.max(0, usableFabricAreaM2 - netSwatchAreaM2);

  const fabricUtilizationPct =
    fullRollAreaM2 > 0 ? Math.min(100, (netSwatchAreaM2 / fullRollAreaM2) * 100) : 0;
  const usableUtilizationPct =
    usableFabricAreaM2 > 0 ? Math.min(100, (netSwatchAreaM2 / usableFabricAreaM2) * 100) : 0;
  const wastePct = fullRollAreaM2 > 0 ? (geometricWasteAreaM2 / fullRollAreaM2) * 100 : 0;

  // Optional cost estimates (based on recommended purchase linear metres)
  const hasPrice =
    typeof input.fabricPricePerMetre === 'number' &&
    Number.isFinite(input.fabricPricePerMetre) &&
    input.fabricPricePerMetre > 0;
  const estimatedTotalFabricCost = hasPrice
    ? recommendedPurchaseMetres * (input.fabricPricePerMetre as number)
    : null;
  const estimatedCostPerBook =
    estimatedTotalFabricCost !== null && books > 0
      ? estimatedTotalFabricCost / books
      : null;
  const estimatedCostPerSwatch =
    estimatedTotalFabricCost !== null && baseTotalSwatches > 0
      ? estimatedTotalFabricCost / baseTotalSwatches
      : null;

  // Build exact SVG visual layout data for 1 design (capped to 6 preview rows for crisp browser rendering)
  const MAX_PREVIEW_ROWS = 6;
  const previewRowsCount = Math.min(rowsPerDesign, MAX_PREVIEW_ROWS);
  const previewLengthMm =
    previewRowsCount > 0
      ? previewRowsCount * pieceAlongMm + Math.max(0, previewRowsCount - 1) * gap
      : 0;

  const usableStartXMm =
    norm.leftSelvedgeMm + norm.additionalEdgeAllowanceMm / 2;
  const remainingStartXMm = usableStartXMm + occupiedWidthMm;

  const swatches: LayoutSwatchRect[] = [];
  let swatchCounter = 0;
  for (let r = 0; r < previewRowsCount; r++) {
    const yMm = r * (pieceAlongMm + gap);
    for (let c = 0; c < swatchesPerRow; c++) {
      swatchCounter += 1;
      const xMm = usableStartXMm + c * (pieceAcrossMm + gap);
      // Determine if this slot is an empty trailing slot on the final row of a design
      const isLastDesignRow = r === rowsPerDesign - 1;
      const globalSlotIndex = r * swatchesPerRow + c + 1;
      const isEmptySlot = isLastDesignRow && globalSlotIndex > baseSwatchesPerDesign;

      swatches.push({
        index: swatchCounter,
        row: r,
        col: c,
        xMm: roundSafe(xMm, 2),
        yMm: roundSafe(yMm, 2),
        widthMm: roundSafe(pieceAcrossMm, 2),
        heightMm: roundSafe(pieceAlongMm, 2),
        isEmptySlot,
      });
    }
  }

  return {
    orientation,
    orientationLabel:
      orientation === 'vertical'
        ? 'Vertical (Swatch Width Across Roll)'
        : 'Horizontal (Swatch Height Across Roll — Rotated 90°)',
    feasible: true,
    pieceAcrossMm: roundSafe(pieceAcrossMm, 2),
    pieceAlongMm: roundSafe(pieceAlongMm, 2),
    swatchesPerRow,
    occupiedWidthMm: roundSafe(occupiedWidthMm, 2),
    remainingWidthMm: roundSafe(remainingWidthMm, 2),
    widthUtilizationPct: roundSafe(widthUtilizationPct, 2),
    baseSwatchesPerDesign,
    overrunSwatchesPerDesign,
    practicalSwatchesPerDesign,
    rowsPerDesign,
    practicalRowsPerDesign,
    totalRows,
    totalPracticalRows,
    totalCuttingStrips,
    lengthPerDesignMm: roundSafe(lengthPerDesignMm, 2),
    lengthPerDesignM: roundSafe(lengthPerDesignM, 4),
    linearMetresPerBook: roundSafe(linearMetresPerBook, 4),
    theoreticalTotalLinearMetres: roundSafe(theoreticalTotalLinearMetres, 4),
    overrunAdditionalMetres: roundSafe(overrunAdditionalMetres, 4),
    defectAllowanceMetres: roundSafe(defectAllowanceMetres, 4),
    practicalTotalLinearMetres: roundSafe(practicalTotalLinearMetres, 4),
    recommendedPurchaseMetres: roundSafe(recommendedPurchaseMetres, 4),
    estimatedRollsRequired,
    fullRollAreaM2: roundSafe(fullRollAreaM2, 4),
    usableFabricAreaM2: roundSafe(usableFabricAreaM2, 4),
    netSwatchAreaM2: roundSafe(netSwatchAreaM2, 4),
    geometricWasteAreaM2: roundSafe(geometricWasteAreaM2, 4),
    usableWasteAreaM2: roundSafe(usableWasteAreaM2, 4),
    fabricUtilizationPct: roundSafe(fabricUtilizationPct, 2),
    usableUtilizationPct: roundSafe(usableUtilizationPct, 2),
    wastePct: roundSafe(wastePct, 2),
    estimatedTotalFabricCost:
      estimatedTotalFabricCost !== null ? roundSafe(estimatedTotalFabricCost, 2) : null,
    estimatedCostPerBook:
      estimatedCostPerBook !== null ? roundSafe(estimatedCostPerBook, 4) : null,
    estimatedCostPerSwatch:
      estimatedCostPerSwatch !== null ? roundSafe(estimatedCostPerSwatch, 4) : null,
    visual: {
      orientation,
      rollWidthMm: roundSafe(norm.rollWidthMm, 2),
      usableWidthMm: roundSafe(norm.usableWidthMm, 2),
      leftSelvedgeMm: roundSafe(norm.leftSelvedgeMm, 2),
      rightSelvedgeMm: roundSafe(norm.rightSelvedgeMm, 2),
      additionalEdgeAllowanceMm: roundSafe(norm.additionalEdgeAllowanceMm, 2),
      usableStartXMm: roundSafe(usableStartXMm, 2),
      pieceAcrossMm: roundSafe(pieceAcrossMm, 2),
      pieceAlongMm: roundSafe(pieceAlongMm, 2),
      effectiveGapMm: roundSafe(gap, 2),
      swatchesPerRow,
      occupiedWidthMm: roundSafe(occupiedWidthMm, 2),
      remainingWidthMm: roundSafe(remainingWidthMm, 2),
      remainingStartXMm: roundSafe(remainingStartXMm, 2),
      rowsPerDesign,
      previewRowsCount,
      previewLengthMm: roundSafe(previewLengthMm, 2),
      totalLengthPerDesignMm: roundSafe(lengthPerDesignMm, 2),
      swatches,
    },
  };
}

export function calculateFabricConsumption(
  input: FabricCalculatorInput
): FabricCalculationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Validate numeric inputs
  const rollWidthMm = toMillimetres(input.rollWidth, input.rollWidthUnit);
  const rawSwatchW = toMillimetres(input.swatchWidth, input.swatchUnit);
  const rawSwatchH = toMillimetres(input.swatchHeight, input.swatchUnit);

  if (!Number.isFinite(rollWidthMm) || rollWidthMm <= 0) {
    errors.push('Fabric roll width must be a positive number.');
  }
  if (!Number.isFinite(rawSwatchW) || rawSwatchW <= 0) {
    errors.push('Swatch width must be a positive number.');
  }
  if (!Number.isFinite(rawSwatchH) || rawSwatchH <= 0) {
    errors.push('Swatch height must be a positive number.');
  }
  if (!Number.isFinite(input.leftSelvedgeMm) || input.leftSelvedgeMm < 0) {
    errors.push('Left selvedge allowance cannot be negative.');
  }
  if (!Number.isFinite(input.rightSelvedgeMm) || input.rightSelvedgeMm < 0) {
    errors.push('Right selvedge allowance cannot be negative.');
  }
  if (!Number.isFinite(input.additionalEdgeAllowanceMm) || input.additionalEdgeAllowanceMm < 0) {
    errors.push('Additional edge allowance cannot be negative.');
  }
  if (!Number.isFinite(input.cuttingGapMm) || input.cuttingGapMm < 0) {
    errors.push('Cutting gap / kerf cannot be negative.');
  }
  if (!Number.isFinite(input.interSwatchGapMm) || input.interSwatchGapMm < 0) {
    errors.push('Inter-swatch gap cannot be negative.');
  }
  if (!Number.isFinite(input.cuttingAllowanceMm) || input.cuttingAllowanceMm < 0) {
    errors.push('Cutting allowance cannot be negative.');
  }
  if (!Number.isFinite(input.finishingAllowanceMm) || input.finishingAllowanceMm < 0) {
    errors.push('Finishing allowance cannot be negative.');
  }
  if (!Number.isFinite(input.books) || input.books <= 0 || !Number.isInteger(input.books)) {
    errors.push('Number of books must be a positive whole number.');
  }
  if (!Number.isFinite(input.designs) || input.designs <= 0 || !Number.isInteger(input.designs)) {
    errors.push('Number of designs must be a positive whole number.');
  }
  if (
    !Number.isFinite(input.swatchesPerDesignPerBook) ||
    input.swatchesPerDesignPerBook <= 0 ||
    !Number.isInteger(input.swatchesPerDesignPerBook)
  ) {
    errors.push('Swatches per design per book must be a positive whole number.');
  }
  if (
    !Number.isFinite(input.productionOverrunPct) ||
    input.productionOverrunPct < 0 ||
    input.productionOverrunPct > 200
  ) {
    errors.push('Production overrun percentage must be between 0% and 200%.');
  }
  if (
    !Number.isFinite(input.defectAllowancePct) ||
    input.defectAllowancePct < 0 ||
    input.defectAllowancePct > 100
  ) {
    errors.push('Fabric defect allowance percentage must be between 0% and 100%.');
  }
  if (
    !Number.isFinite(input.purchaseRoundingIncrementM) ||
    input.purchaseRoundingIncrementM < 0
  ) {
    errors.push('Purchase rounding increment cannot be negative.');
  }
  if (
    input.fabricPricePerMetre !== null &&
    input.fabricPricePerMetre !== undefined &&
    (!Number.isFinite(input.fabricPricePerMetre) || input.fabricPricePerMetre < 0)
  ) {
    errors.push('Fabric price per linear metre cannot be negative.');
  }
  if (
    input.rollLengthM !== null &&
    input.rollLengthM !== undefined &&
    (!Number.isFinite(input.rollLengthM) || input.rollLengthM < 0)
  ) {
    errors.push('Fabric roll length cannot be negative.');
  }

  // 2. Compute usable roll width
  let usableWidthMm = 0;
  let leftSelvedgeMm = Math.max(0, Number.isFinite(input.leftSelvedgeMm) ? input.leftSelvedgeMm : 0);
  let rightSelvedgeMm = Math.max(0, Number.isFinite(input.rightSelvedgeMm) ? input.rightSelvedgeMm : 0);
  let additionalEdgeAllowanceMm = Math.max(
    0,
    Number.isFinite(input.additionalEdgeAllowanceMm) ? input.additionalEdgeAllowanceMm : 0
  );

  if (
    input.usableWidthOverride !== null &&
    input.usableWidthOverride !== undefined &&
    input.usableWidthOverride > 0
  ) {
    const overrideMm = toMillimetres(input.usableWidthOverride, input.rollWidthUnit);
    if (!Number.isFinite(overrideMm) || overrideMm <= 0) {
      errors.push('Usable width override must be a positive number.');
    } else if (Number.isFinite(rollWidthMm) && overrideMm > rollWidthMm + 1e-9) {
      errors.push('Usable fabric width cannot exceed nominal fabric roll width.');
    } else {
      usableWidthMm = overrideMm;
      const totalDeduction = Math.max(0, rollWidthMm - usableWidthMm);
      leftSelvedgeMm = totalDeduction / 2;
      rightSelvedgeMm = totalDeduction / 2;
      additionalEdgeAllowanceMm = 0;
    }
  } else if (Number.isFinite(rollWidthMm)) {
    usableWidthMm = rollWidthMm - leftSelvedgeMm - rightSelvedgeMm - additionalEdgeAllowanceMm;
    if (usableWidthMm <= 0 && rollWidthMm > 0) {
      errors.push(
        `Combined edge allowances (${roundSafe(leftSelvedgeMm + rightSelvedgeMm + additionalEdgeAllowanceMm, 1)} mm) equal or exceed roll width (${roundSafe(rollWidthMm, 1)} mm).`
      );
    }
  }

  // 3. Separate finished vs. cutting swatch dimensions cleanly
  const totalAxisAllowanceMm =
    Math.max(0, Number.isFinite(input.cuttingAllowanceMm) ? input.cuttingAllowanceMm : 0) +
    Math.max(0, Number.isFinite(input.finishingAllowanceMm) ? input.finishingAllowanceMm : 0);

  let finishedWidthMm = Number.isFinite(rawSwatchW) ? Math.max(0, rawSwatchW) : 0;
  let finishedHeightMm = Number.isFinite(rawSwatchH) ? Math.max(0, rawSwatchH) : 0;
  let cuttingWidthMm = finishedWidthMm;
  let cuttingHeightMm = finishedHeightMm;

  if (input.swatchDimensionMode === 'finished') {
    cuttingWidthMm = finishedWidthMm + totalAxisAllowanceMm;
    cuttingHeightMm = finishedHeightMm + totalAxisAllowanceMm;
  } else {
    // Cutting size entered directly; finished size is cutting minus allowances (clamped >= 0)
    cuttingWidthMm = finishedWidthMm;
    cuttingHeightMm = finishedHeightMm;
    finishedWidthMm = Math.max(0, cuttingWidthMm - totalAxisAllowanceMm);
    finishedHeightMm = Math.max(0, cuttingHeightMm - totalAxisAllowanceMm);
  }

  const effectiveGapMm =
    Math.max(0, Number.isFinite(input.cuttingGapMm) ? input.cuttingGapMm : 0) +
    Math.max(0, Number.isFinite(input.interSwatchGapMm) ? input.interSwatchGapMm : 0);

  const normalized: NormalizedDimensionsMm = {
    rollWidthMm: roundSafe(Number.isFinite(rollWidthMm) ? Math.max(0, rollWidthMm) : 0, 2),
    usableWidthMm: roundSafe(Math.max(0, usableWidthMm), 2),
    leftSelvedgeMm: roundSafe(leftSelvedgeMm, 2),
    rightSelvedgeMm: roundSafe(rightSelvedgeMm, 2),
    additionalEdgeAllowanceMm: roundSafe(additionalEdgeAllowanceMm, 2),
    effectiveEdgeLossMm: roundSafe(
      Math.max(0, (Number.isFinite(rollWidthMm) ? rollWidthMm : 0) - Math.max(0, usableWidthMm)),
      2
    ),
    finishedWidthMm: roundSafe(finishedWidthMm, 2),
    finishedHeightMm: roundSafe(finishedHeightMm, 2),
    cuttingWidthMm: roundSafe(cuttingWidthMm, 2),
    cuttingHeightMm: roundSafe(cuttingHeightMm, 2),
    effectiveGapMm: roundSafe(effectiveGapMm, 2),
  };

  const safeBooks = Number.isFinite(input.books) && input.books > 0 ? Math.floor(input.books) : 0;
  const safeDesigns =
    Number.isFinite(input.designs) && input.designs > 0 ? Math.floor(input.designs) : 0;
  const safePerBook =
    Number.isFinite(input.swatchesPerDesignPerBook) && input.swatchesPerDesignPerBook > 0
      ? Math.floor(input.swatchesPerDesignPerBook)
      : 0;
  const swatchesPerDesign = safeBooks * safePerBook;
  const totalSwatches = safeDesigns * swatchesPerDesign;

  // 4. Evaluate both orientations
  const vertical = evaluateOrientation('vertical', normalized, input);
  const horizontal = evaluateOrientation('horizontal', normalized, input);

  // 5. Determine best of evaluated layouts (Vertical vs Horizontal)
  let recommendedOrientation: CuttingOrientation | null = null;
  if (vertical.feasible && horizontal.feasible) {
    if (horizontal.practicalTotalLinearMetres < vertical.practicalTotalLinearMetres - 1e-9) {
      recommendedOrientation = 'horizontal';
    } else if (vertical.practicalTotalLinearMetres < horizontal.practicalTotalLinearMetres - 1e-9) {
      recommendedOrientation = 'vertical';
    } else if (
      horizontal.theoreticalTotalLinearMetres < vertical.theoreticalTotalLinearMetres - 1e-9
    ) {
      recommendedOrientation = 'horizontal';
    } else if (
      vertical.theoreticalTotalLinearMetres < horizontal.theoreticalTotalLinearMetres - 1e-9
    ) {
      recommendedOrientation = 'vertical';
    } else if (horizontal.fabricUtilizationPct > vertical.fabricUtilizationPct + 1e-9) {
      recommendedOrientation = 'horizontal';
    } else {
      recommendedOrientation = 'vertical';
    }
  } else if (vertical.feasible) {
    recommendedOrientation = 'vertical';
  } else if (horizontal.feasible) {
    recommendedOrientation = 'horizontal';
  }

  let selectedOrientation: CuttingOrientation | null = null;
  if (input.cuttingMode === 'vertical') {
    selectedOrientation = 'vertical';
  } else if (input.cuttingMode === 'horizontal') {
    selectedOrientation = 'horizontal';
  } else {
    selectedOrientation = recommendedOrientation;
  }

  const selectedResult =
    selectedOrientation === 'vertical'
      ? vertical
      : selectedOrientation === 'horizontal'
        ? horizontal
        : null;

  if (errors.length === 0 && !vertical.feasible && !horizontal.feasible) {
    errors.push(
      `Swatch (${normalized.cuttingWidthMm} × ${normalized.cuttingHeightMm} mm) does not fit across usable roll width (${normalized.usableWidthMm} mm) in either vertical or horizontal orientation.`
    );
  } else if (errors.length === 0 && selectedResult && !selectedResult.feasible) {
    errors.push(
      selectedResult.infeasibilityReason ||
        `Selected ${selectedOrientation} orientation is not feasible for the current roll width.`
    );
  }

  if (input.cuttingMode === 'horizontal' || recommendedOrientation === 'horizontal') {
    warnings.push(
      'Horizontal rotation turns the swatch 90° relative to warp/weft grain. Confirm fabric pattern direction and nap/pile orientation before cutting directional textiles.'
    );
  }

  if (selectedResult && selectedResult.feasible && selectedResult.rowsPerDesign > 6) {
    warnings.push(
      `The 2D layout preview shows the first 6 of ${selectedResult.rowsPerDesign} rows per design for readability; all consumption totals reflect all ${selectedResult.totalRows.toLocaleString()} rows across ${safeDesigns} designs.`
    );
  }

  let comparisonSummary = 'Neither orientation fits within the current usable fabric width.';
  if (vertical.feasible && horizontal.feasible) {
    const diff = roundSafe(
      Math.abs(vertical.practicalTotalLinearMetres - horizontal.practicalTotalLinearMetres),
      3
    );
    if (diff === 0) {
      comparisonSummary = `Vertical and Horizontal layouts require the same practical fabric length (${vertical.practicalTotalLinearMetres.toFixed(2)} m).`;
    } else if (recommendedOrientation === 'vertical') {
      comparisonSummary = `Vertical saves ${diff.toFixed(2)} linear metres compared to Horizontal (${vertical.practicalTotalLinearMetres.toFixed(2)} m vs ${horizontal.practicalTotalLinearMetres.toFixed(2)} m).`;
    } else {
      comparisonSummary = `Horizontal saves ${diff.toFixed(2)} linear metres compared to Vertical (${horizontal.practicalTotalLinearMetres.toFixed(2)} m vs ${vertical.practicalTotalLinearMetres.toFixed(2)} m).`;
    }
  } else if (vertical.feasible) {
    comparisonSummary = 'Only Vertical orientation fits across the usable fabric width.';
  } else if (horizontal.feasible) {
    comparisonSummary = 'Only Horizontal orientation fits across the usable fabric width.';
  }

  const assumptions: string[] = [
    `Internal normalization: all dimensions converted to millimetres (1 cm = 10 mm, 1 in = 25.4 mm, 1 m = 1,000 mm).`,
    `Multi-design roll isolation: each of the ${safeDesigns} designs is calculated on its own fabric roll (${swatchesPerDesign} swatches per design), rounding row counts up per design.`,
    input.swatchDimensionMode === 'finished'
      ? `Finished-size mode: cutting size (${normalized.cuttingWidthMm} × ${normalized.cuttingHeightMm} mm) equals finished size (${normalized.finishedWidthMm} × ${normalized.finishedHeightMm} mm) plus ${roundSafe(totalAxisAllowanceMm, 1)} mm combined cutting/finishing allowance per axis.`
      : `Cutting-size mode: entered dimensions (${normalized.cuttingWidthMm} × ${normalized.cuttingHeightMm} mm) are used directly as cut pieces.`,
    `Usable roll width (${normalized.usableWidthMm} mm) equals nominal roll width (${normalized.rollWidthMm} mm) minus ${normalized.effectiveEdgeLossMm} mm combined edge/selvedge allowance.`,
    `Practical consumption adds ${input.productionOverrunPct}% production overrun (rounded to whole swatches per design) and ${input.defectAllowancePct}% fabric defect allowance once without double-counting.`,
    `Recommended purchase quantity rounds practical consumption upward to the nearest ${input.purchaseRoundingIncrementM > 0 ? `${input.purchaseRoundingIncrementM} m` : 'exact'} increment. Estimates are for production planning and do not guarantee final mill yield.`,
  ];

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    normalized,
    totalBooks: safeBooks,
    totalDesigns: safeDesigns,
    swatchesPerDesignPerBook: safePerBook,
    swatchesPerDesign,
    totalSwatches,
    vertical,
    horizontal,
    recommendedOrientation,
    selectedOrientation,
    selectedResult,
    comparisonSummary,
    recommendationLabel: 'Best of Evaluated Layouts — Vertical vs Horizontal',
    assumptions,
  };
}
