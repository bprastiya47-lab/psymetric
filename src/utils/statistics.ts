export type CellValue = string | number | null | undefined;
export type DataRow = Record<string, CellValue>;

export interface Dataset {
  name: string;
  columns: string[];
  numericColumns: string[];
  rows: DataRow[];
}

export interface OutlierPoint {
  rowIndex: number;
  label: string;
  value: number;
  type: 'low' | 'high';
}

export interface HistogramBin {
  rangeLabel: string;
  min: number;
  max: number;
  count: number;
  midpoint: number;
  hasOutlier: boolean;
}

export interface DescriptiveResult {
  column: string;
  n: number;
  missing: number;
  mean: number;
  median: number;
  sd: number;
  variance: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
  iqr: number;
  lowerFence: number;
  upperFence: number;
  skewness: number;
  kurtosis: number;
  outliers: OutlierPoint[];
  histogram: HistogramBin[];
}

export interface PsychometricItemResult {
  item: string;
  mean: number;
  sd: number;
  correctedItemTotal: number;
  pValue: number;
  isValid: boolean;
  alphaIfDeleted: number;
}

export interface PsychometricResult {
  n: number;
  k: number;
  df: number;
  rTable: number;
  cronbachAlpha: number;
  scaleMean: number;
  scaleSd: number;
  interpretation: string;
  items: PsychometricItemResult[];
}

export interface ScatterPoint {
  x: number;
  y: number;
  predicted: number;
  label: string;
}

export interface CorrelationRegressionResult {
  xCol: string;
  yCol: string;
  n: number;
  df: number;
  pearsonR: number;
  pearsonT: number;
  pearsonP: number;
  spearmanRho: number;
  spearmanT: number;
  spearmanP: number;
  rSquared: number;
  adjustedRSquared: number;
  slope: number;
  intercept: number;
  seEstimate: number;
  fStatistic: number;
  effectSizeLabel: string;
  directionLabel: string;
  points: ScatterPoint[];
  trendLine: { x: number; y: number }[];
}

/**
 * Safely parses numeric values from CSV/XLSX/Excel paste cells.
 */
export function parseNumeric(val: CellValue): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  const trimmed = String(val).trim();
  if (trimmed === '' || trimmed === '-' || trimmed.toLowerCase() === 'na' || trimmed.toLowerCase() === 'null') {
    return null;
  }
  // Handle Indonesian/European decimal comma if there is no dot and only one comma
  let normalized = trimmed;
  if (!normalized.includes('.') && (normalized.match(/,/g) || []).length === 1) {
    normalized = normalized.replace(',', '.');
  } else {
    normalized = normalized.replace(/,/g, '');
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

/**
 * Detects numeric columns (>= 60% of non-empty values parse as finite numbers).
 */
export function detectNumericColumns(columns: string[], rows: DataRow[]): string[] {
  return columns.filter((col) => {
    let validCount = 0;
    let nonEmptyCount = 0;
    for (const row of rows) {
      const raw = row[col];
      if (raw !== null && raw !== undefined && String(raw).trim() !== '') {
        nonEmptyCount++;
        if (parseNumeric(raw) !== null) {
          validCount++;
        }
      }
    }
    return nonEmptyCount > 0 && validCount / nonEmptyCount >= 0.6;
  });
}

/**
 * Builds a Dataset object from raw headers and rows.
 */
export function buildDataset(name: string, columns: string[], rows: DataRow[]): Dataset {
  const cleanCols = columns.map((c) => c.trim()).filter((c) => c.length > 0);
  const numericColumns = detectNumericColumns(cleanCols, rows);
  return {
    name,
    columns: cleanCols,
    numericColumns,
    rows,
  };
}

// ============================================================================
// Pure Mathematical Special Functions (Gamma, Incomplete Beta, Student's t)
// ============================================================================

function logGamma(z: number): number {
  // Lanczos approximation (g = 7, n = 9)
  const p = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const shifted = z - 1;
  let x = p[0];
  for (let i = 1; i < p.length; i++) {
    x += p[i] / (shifted + i);
  }
  const t = shifted + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t + Math.log(x);
}

function betacf(a: number, b: number, x: number): number {
  const MAXIT = 200;
  const EPS = 3.0e-12;
  const FPMIN = 1.0e-30;

  const qab = a + b;
  const qap = a + 1.0;
  const qam = a - 1.0;
  let c = 1.0;
  let d = 1.0 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1.0 / d;
  let h = d;

  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1.0 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1.0 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1.0 / d;
    h *= d * c;

    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1.0 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1.0 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1.0 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1.0) < EPS) break;
  }
  return h;
}

function regularizedIncompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x)
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

/**
 * Exact two-tailed p-value for Student's t-distribution.
 */
export function tToTwoTailedP(t: number, df: number): number {
  if (df <= 0 || !Number.isFinite(t)) return 1;
  if (t === 0) return 1;
  const absT = Math.abs(t);
  const x = df / (df + absT * absT);
  const p = regularizedIncompleteBeta(x, df / 2, 0.5);
  return Math.max(0, Math.min(1, p));
}

/**
 * Computes two-tailed critical t-value for given df and alpha (default 0.05) via bisection.
 */
export function criticalT(df: number, alpha = 0.05): number {
  if (df <= 0) return Infinity;
  let low = 0;
  let high = 100;
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    const p = tToTwoTailedP(mid, df);
    if (p > alpha) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return (low + high) / 2;
}

/**
 * Computes critical Pearson r (r_tabel) for df = N - 2 at two-tailed alpha = 0.05.
 */
export function criticalR(df: number, alpha = 0.05): number {
  if (df <= 0) return 1;
  const tCrit = criticalT(df, alpha);
  return tCrit / Math.sqrt(tCrit * tCrit + df);
}

// ============================================================================
// Core Array Statistics
// ============================================================================

export function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  let sum = 0;
  for (const v of arr) sum += v;
  return sum / arr.length;
}

export function sampleVariance(arr: number[]): number {
  const n = arr.length;
  if (n < 2) return 0;
  const m = mean(arr);
  let sumSq = 0;
  for (const v of arr) {
    const d = v - m;
    sumSq += d * d;
  }
  return sumSq / (n - 1);
}

export function sampleSd(arr: number[]): number {
  return Math.sqrt(sampleVariance(arr));
}

export function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 2) return 0;
  const mx = mean(x);
  const my = mean(y);
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  if (den === 0) return 0;
  return Math.max(-1, Math.min(1, num / den));
}

function rankWithTies(values: number[]): number[] {
  const indexed = values.map((v, idx) => ({ v, idx })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) {
      j++;
    }
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) {
      ranks[indexed[k].idx] = avgRank;
    }
    i = j + 1;
  }
  return ranks;
}

export function spearmanCorrelation(x: number[], y: number[]): number {
  if (x.length < 2 || y.length < 2) return 0;
  const rx = rankWithTies(x);
  const ry = rankWithTies(y);
  return pearsonCorrelation(rx, ry);
}

// ============================================================================
// Module 1: Descriptive Statistics + IQR Outliers + Histogram
// ============================================================================

export function computeDescriptiveStats(dataset: Dataset, column: string): DescriptiveResult | null {
  const idCol = dataset.columns.find((c) => /id|responden|nama|subjek/i.test(c)) ?? dataset.columns[0];
  const values: { val: number; rowIndex: number; label: string }[] = [];
  let missing = 0;

  dataset.rows.forEach((row, idx) => {
    const parsed = parseNumeric(row[column]);
    if (parsed !== null) {
      const labelRaw = idCol && idCol !== column ? row[idCol] : `Baris ${idx + 1}`;
      values.push({
        val: parsed,
        rowIndex: idx + 1,
        label: labelRaw !== null && labelRaw !== undefined && String(labelRaw).trim() !== ''
          ? String(labelRaw)
          : `Baris ${idx + 1}`,
      });
    } else {
      missing++;
    }
  });

  const n = values.length;
  if (n === 0) return null;

  const nums = values.map((v) => v.val);
  const sorted = [...nums].sort((a, b) => a - b);

  const m = mean(nums);
  const variance = sampleVariance(nums);
  const sd = Math.sqrt(variance);
  const minVal = sorted[0];
  const maxVal = sorted[n - 1];
  const q1 = quantile(sorted, 0.25);
  const medianVal = quantile(sorted, 0.5);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;

  // Adjusted Fisher-Pearson Skewness (G1) matching SPSS / JASP
  let skewness = 0;
  if (n >= 3 && sd > 0) {
    let m3 = 0;
    for (const v of nums) {
      m3 += Math.pow((v - m) / sd, 3);
    }
    skewness = (n / ((n - 1) * (n - 2))) * m3;
  }

  // Excess Kurtosis (G2) matching SPSS / JASP
  let kurtosis = 0;
  if (n >= 4 && sd > 0) {
    let m4 = 0;
    for (const v of nums) {
      m4 += Math.pow((v - m) / sd, 4);
    }
    const term1 = ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * m4;
    const term2 = (3 * Math.pow(n - 1, 2)) / ((n - 2) * (n - 3));
    kurtosis = term1 - term2;
  }

  const outliers: OutlierPoint[] = values
    .filter((item) => item.val < lowerFence || item.val > upperFence)
    .map((item) => ({
      rowIndex: item.rowIndex,
      label: item.label,
      value: item.val,
      type: item.val < lowerFence ? 'low' : 'high',
    }));

  // Histogram bins (Sturges' rule clamped between 5 and 12)
  const binCount = minVal === maxVal ? 1 : Math.max(5, Math.min(12, Math.ceil(Math.log2(n) + 1)));
  const range = maxVal - minVal || 1;
  const binWidth = range / binCount;

  const histogram: HistogramBin[] = [];
  for (let i = 0; i < binCount; i++) {
    const bMin = minVal + i * binWidth;
    const bMax = i === binCount - 1 ? maxVal : minVal + (i + 1) * binWidth;
    let count = 0;
    let hasOutlier = false;
    for (const v of nums) {
      const inBin = i === binCount - 1 ? v >= bMin && v <= bMax : v >= bMin && v < bMax;
      if (inBin) {
        count++;
        if (v < lowerFence || v > upperFence) {
          hasOutlier = true;
        }
      }
    }
    histogram.push({
      rangeLabel: `${bMin.toFixed(1)}–${bMax.toFixed(1)}`,
      min: bMin,
      max: bMax,
      count,
      midpoint: (bMin + bMax) / 2,
      hasOutlier,
    });
  }

  return {
    column,
    n,
    missing,
    mean: m,
    median: medianVal,
    sd,
    variance,
    min: minVal,
    max: maxVal,
    q1,
    q3,
    iqr,
    lowerFence,
    upperFence,
    skewness,
    kurtosis,
    outliers,
    histogram,
  };
}

// ============================================================================
// Module 2: Psychometrics (Corrected Item-Total & Cronbach's Alpha)
// ============================================================================

function calcCronbachAlpha(matrix: number[][]): number {
  const n = matrix.length;
  const k = matrix[0]?.length ?? 0;
  if (n < 2 || k < 2) return 0;

  let sumItemVar = 0;
  for (let j = 0; j < k; j++) {
    const colVals = matrix.map((row) => row[j]);
    sumItemVar += sampleVariance(colVals);
  }

  const totalScores = matrix.map((row) => row.reduce((acc, v) => acc + v, 0));
  const totalVar = sampleVariance(totalScores);
  if (totalVar === 0) return 0;

  return (k / (k - 1)) * (1 - sumItemVar / totalVar);
}

export function interpretAlpha(alpha: number): string {
  if (alpha >= 0.9) return 'Sangat Baik (Excellent)';
  if (alpha >= 0.8) return 'Baik (Good)';
  if (alpha >= 0.7) return 'Dapat Diterima (Acceptable)';
  if (alpha >= 0.6) return 'Dipertanyakan (Questionable)';
  if (alpha >= 0.5) return 'Lemah (Poor)';
  return 'Tidak Dapat Diterima (Unacceptable)';
}

export function computePsychometrics(dataset: Dataset, selectedItems: string[]): PsychometricResult | null {
  if (selectedItems.length < 2) return null;

  // Listwise deletion for complete item responses
  const matrix: number[][] = [];
  for (const row of dataset.rows) {
    const parsedRow: number[] = [];
    let complete = true;
    for (const item of selectedItems) {
      const val = parseNumeric(row[item]);
      if (val === null) {
        complete = false;
        break;
      }
      parsedRow.push(val);
    }
    if (complete) {
      matrix.push(parsedRow);
    }
  }

  const n = matrix.length;
  const k = selectedItems.length;
  if (n < 3) return null;

  const df = n - 2;
  const rTable = criticalR(df, 0.05);
  const cronbachAlpha = calcCronbachAlpha(matrix);

  const totalScores = matrix.map((row) => row.reduce((acc, v) => acc + v, 0));
  const scaleMean = mean(totalScores);
  const scaleSd = sampleSd(totalScores);

  const items: PsychometricItemResult[] = selectedItems.map((itemName, colIdx) => {
    const itemScores = matrix.map((row) => row[colIdx]);
    const restScores = matrix.map((row, rIdx) => totalScores[rIdx] - row[colIdx]);

    const r = pearsonCorrelation(itemScores, restScores);
    const tVal = Math.abs(r) >= 1 ? Infinity : r * Math.sqrt(df / (1 - r * r));
    const pValue = tToTwoTailedP(tVal, df);
    const isValid = r >= rTable && pValue < 0.05;

    let alphaIfDeleted = 0;
    if (k >= 3) {
      const reducedMatrix = matrix.map((row) => row.filter((_, j) => j !== colIdx));
      alphaIfDeleted = calcCronbachAlpha(reducedMatrix);
    }

    return {
      item: itemName,
      mean: mean(itemScores),
      sd: sampleSd(itemScores),
      correctedItemTotal: r,
      pValue,
      isValid,
      alphaIfDeleted,
    };
  });

  return {
    n,
    k,
    df,
    rTable,
    cronbachAlpha,
    scaleMean,
    scaleSd,
    interpretation: interpretAlpha(cronbachAlpha),
    items,
  };
}

// ============================================================================
// Module 3: Correlation (Pearson & Spearman) + Linear Regression
// ============================================================================

export function computeCorrelationRegression(
  dataset: Dataset,
  xCol: string,
  yCol: string
): CorrelationRegressionResult | null {
  const idCol = dataset.columns.find((c) => /id|responden|nama|subjek/i.test(c)) ?? dataset.columns[0];
  const pairs: { x: number; y: number; label: string }[] = [];

  dataset.rows.forEach((row, idx) => {
    const xVal = parseNumeric(row[xCol]);
    const yVal = parseNumeric(row[yCol]);
    if (xVal !== null && yVal !== null) {
      const labelRaw = idCol && idCol !== xCol && idCol !== yCol ? row[idCol] : `Baris ${idx + 1}`;
      pairs.push({
        x: xVal,
        y: yVal,
        label: labelRaw !== null && labelRaw !== undefined && String(labelRaw).trim() !== ''
          ? String(labelRaw)
          : `Baris ${idx + 1}`,
      });
    }
  });

  const n = pairs.length;
  if (n < 3) return null;

  const xs = pairs.map((p) => p.x);
  const ys = pairs.map((p) => p.y);
  const df = n - 2;

  const pearsonR = pearsonCorrelation(xs, ys);
  const pearsonT = Math.abs(pearsonR) >= 1 ? Infinity : pearsonR * Math.sqrt(df / (1 - pearsonR * pearsonR));
  const pearsonP = tToTwoTailedP(pearsonT, df);

  const spearmanRho = spearmanCorrelation(xs, ys);
  const spearmanT = Math.abs(spearmanRho) >= 1 ? Infinity : spearmanRho * Math.sqrt(df / (1 - spearmanRho * spearmanRho));
  const spearmanP = tToTwoTailedP(spearmanT, df);

  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = my - slope * mx;
  const rSquared = pearsonR * pearsonR;
  const adjustedRSquared = 1 - ((1 - rSquared) * (n - 1)) / df;

  let sse = 0;
  for (let i = 0; i < n; i++) {
    const pred = intercept + slope * xs[i];
    const resid = ys[i] - pred;
    sse += resid * resid;
  }
  const seEstimate = Math.sqrt(sse / df);
  const ssr = Math.max(0, syy - sse);
  const fStatistic = sse === 0 ? Infinity : ssr / (sse / df);

  const absR = Math.abs(pearsonR);
  let effectSizeLabel = 'sangat lemah';
  if (absR >= 0.5) effectSizeLabel = 'kuat (besar)';
  else if (absR >= 0.3) effectSizeLabel = 'sedang';
  else if (absR >= 0.1) effectSizeLabel = 'lemah (kecil)';

  const directionLabel = pearsonR >= 0 ? 'positif' : 'negatif';

  const points: ScatterPoint[] = pairs.map((p) => ({
    x: p.x,
    y: p.y,
    predicted: Number((intercept + slope * p.x).toFixed(3)),
    label: p.label,
  }));

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const trendLine = [
    { x: minX, y: Number((intercept + slope * minX).toFixed(3)) },
    { x: maxX, y: Number((intercept + slope * maxX).toFixed(3)) },
  ];

  return {
    xCol,
    yCol,
    n,
    df,
    pearsonR,
    pearsonT,
    pearsonP,
    spearmanRho,
    spearmanT,
    spearmanP,
    rSquared,
    adjustedRSquared,
    slope,
    intercept,
    seEstimate,
    fStatistic,
    effectSizeLabel,
    directionLabel,
    points,
    trendLine,
  };
}

// ============================================================================
// APA 7th Edition Formatters
// ============================================================================

/**
 * Formats a statistic bounded by [-1, 1] without leading zero per APA 7th Edition.
 */
export function formatApaStat(val: number, decimals = 2): string {
  if (!Number.isFinite(val)) return '—';
  const sign = val < 0 ? '-' : '';
  const absStr = Math.abs(val).toFixed(decimals);
  if (absStr.startsWith('0.')) {
    return `${sign}${absStr.slice(1)}`;
  }
  return `${sign}${absStr}`;
}

/**
 * Formats p-value strictly per APA 7th Edition (e.g., "< .001" or "= .034").
 */
export function formatApaP(p: number): string {
  if (!Number.isFinite(p)) return '= —';
  if (p < 0.001) return '< .001';
  if (p > 0.999) return '> .999';
  return `= ${p.toFixed(3).replace(/^0/, '')}`;
}

export function formatApaPShort(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p < 0.001) return '< .001';
  if (p > 0.999) return '> .999';
  return p.toFixed(3).replace(/^0/, '');
}

// ============================================================================
// Realistic 60-Row Sample Psychology Dataset (Deterministic Seeded)
// ============================================================================

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function clampLikert(val: number): number {
  return Math.max(1, Math.min(5, Math.round(val)));
}

export function generatePsychologySampleDataset(): Dataset {
  const rng = mulberry32(20250417);
  const columns = [
    'Responden_ID',
    'Skor_Stres_Akademik',
    'Durasi_Tidur_Jam',
    'Dukungan_Sosial',
    'Q1',
    'Q2',
    'Q3',
    'Q4',
    'Q5',
  ];

  const rows: DataRow[] = [];

  for (let i = 1; i <= 60; i++) {
    const id = `R${String(i).padStart(2, '0')}`;
    const latentStress = randNormal(rng); // standard normal latent trait

    // Academic stress score (mean ~29, SD ~5.5) with 2 realistic clinical outliers (R19, R47)
    let stress = Math.round(29 + latentStress * 5.2 + randNormal(rng) * 1.4);
    stress = Math.max(14, Math.min(44, stress));
    if (i === 19) stress = 49; // High outlier
    if (i === 47) stress = 11; // Low outlier

    // Sleep duration (hours): negatively correlated with stress (r ~ -0.68)
    let sleep = 6.7 - latentStress * 0.85 + randNormal(rng) * 0.55;
    if (i === 19) sleep = 3.6;
    sleep = Number(Math.max(3.5, Math.min(9.2, sleep)).toFixed(1));

    // Social support score (10-40): negatively correlated with stress
    let social = Math.round(27 - latentStress * 4.1 + randNormal(rng) * 3.0);
    social = Math.max(12, Math.min(40, social));

    // Likert scale items Q1-Q4 strongly load on latent stress; Q5 is a flawed/ambiguous item
    const q1 = clampLikert(3.1 + latentStress * 0.95 + randNormal(rng) * 0.45);
    const q2 = clampLikert(3.0 + latentStress * 0.9 + randNormal(rng) * 0.5);
    const q3 = clampLikert(3.2 + latentStress * 0.88 + randNormal(rng) * 0.48);
    const q4 = clampLikert(2.9 + latentStress * 0.85 + randNormal(rng) * 0.55);
    // Q5 intentionally poorly correlated to demonstrate "Gugur" & "Alpha if Item Deleted"
    const q5 = clampLikert(3.0 - latentStress * 0.12 + randNormal(rng) * 1.15);

    rows.push({
      Responden_ID: id,
      Skor_Stres_Akademik: stress,
      Durasi_Tidur_Jam: sleep,
      Dukungan_Sosial: social,
      Q1: q1,
      Q2: q2,
      Q3: q3,
      Q4: q4,
      Q5: q5,
    });
  }

  return buildDataset('Sampel_Psikologi_Mahasiswa_N60.csv', columns, rows);
}
