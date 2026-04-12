/**
 * 体格指数判定ライブラリ
 * Python 版 streamlit_app.py (lines 53-158, 1369-1414) を TypeScript に移植
 */

// -----------------------------------------------------------------------
// 型定義
// -----------------------------------------------------------------------

export interface LmsTriple {
  L: number | null;
  M: number | null;
  S: number | null;
}

export interface LmsEntry {
  maleFB_w: [number | null, number | null, number | null];
  maleSB_w: [number | null, number | null, number | null];
  femaleFB_w: [number | null, number | null, number | null];
  femaleSB_w: [number | null, number | null, number | null];
  birthH: [number | null, number | null, number | null];
  hc: [number | null, number | null, number | null];
}

export type LmsData = Record<string, LmsEntry>;

export interface Thresholds {
  weight_p10_g: number | null;
  weight_p90_g: number | null;
  weight_minus2sd_g: number | null;
  height_p10_cm: number | null;
  height_p90_cm: number | null;
  height_minus2sd_cm: number | null;
  hc_p10_cm: number | null;
  hc_p90_cm: number | null;
  hc_minus2sd_cm: number | null;
  weight_lms: [number | null, number | null, number | null];
  height_lms: [number | null, number | null, number | null];
  hc_lms: [number | null, number | null, number | null];
}

export type BirthSizeCategory =
  | "HFD/LGA"
  | "AGA"
  | "LFD"
  | "SGA"
  | "SGA(GH適応)"
  | "判定不可";

export interface ClassificationResult {
  category: BirthSizeCategory | null;
  weight_lt_p10: boolean;
  weight_ge_p90: boolean;
  weight_lt_minus2sd: boolean;
  height_lt_p10: boolean;
  height_lt_minus2sd: boolean;
}

export interface MeasurementResult {
  z: number | null;
  percentile: number | null;
}

export type AbsoluteBirthWeightCategory =
  | "ELBW"
  | "VLBW"
  | "LBW";

export interface AbsoluteBirthWeightResult {
  category: AbsoluteBirthWeightCategory;
  label: string;
}

// -----------------------------------------------------------------------
// 数値計算関数
// -----------------------------------------------------------------------

/**
 * 誤差関数 erf の近似（Horner 法）
 * JS 標準には erf がないため実装
 */
function erf(x: number): number {
  const t = 1.0 / (1.0 + 0.3275911 * Math.abs(x));
  const y =
    1.0 -
    (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t *
      Math.exp(-x * x);
  return x >= 0 ? y : -y;
}

/**
 * LMS パラメータと Z スコアから実測値を計算 (Python: lms_to_value, lines 53-58)
 */
export function lmsToValue(
  L: number | null,
  M: number | null,
  S: number | null,
  z: number
): number | null {
  if (L === null || M === null || S === null) return null;
  if (L === 0) return M * Math.exp(S * z);
  return M * Math.pow(1 + L * S * z, 1 / L);
}

/**
 * 実測値から LMS Z スコアを計算 (Python: value_to_lms_z, lines 61-68)
 */
export function valueToLmsZ(
  L: number | null,
  M: number | null,
  S: number | null,
  value: number | null
): number | null {
  if (L === null || M === null || S === null || value === null) return null;
  if (value <= 0 || M <= 0 || S === 0) return null;
  if (L === 0) return Math.log(value / M) / S;
  return (Math.pow(value / M, L) - 1) / (L * S);
}

/**
 * Z スコアからパーセンタイルを計算 (Python: z_to_percentile, lines 71-74)
 */
export function zToPercentile(z: number | null): number | null {
  if (z === null) return null;
  return 50.0 * (1.0 + erf(z / Math.sqrt(2.0)));
}

// -----------------------------------------------------------------------
// LMS データ検索
// -----------------------------------------------------------------------

/**
 * 在胎週数・日数に対応する LMS エントリを取得
 * 完全一致 → 週のみ一致（日=0）→ ±1週ずつ探索 (Python: lines 112-128)
 */
function findLmsEntry(lmsData: LmsData, weeks: number, days: number): LmsEntry | null {
  const exact = lmsData[`${weeks}_${days}`];
  if (exact) return exact;

  const weekOnly = lmsData[`${weeks}_0`];
  if (weekOnly) return weekOnly;

  for (let dw = 1; dw <= 7; dw++) {
    const prev = lmsData[`${weeks - dw}_0`];
    if (prev) return prev;
    const next = lmsData[`${weeks + dw}_0`];
    if (next) return next;
  }
  return null;
}

// -----------------------------------------------------------------------
// 閾値計算
// -----------------------------------------------------------------------

const Z10 = -1.281551565545;
const Z90 = 1.281551565545;
const Z_MINUS2 = -2.0;

/**
 * 指定週数・性別・分娩歴の閾値セットを返す (Python: get_birth_size_thresholds, lines 112-158)
 */
export function getBirthSizeThresholds(
  lmsData: LmsData,
  gender: "男児" | "女児",
  isFirstChild: boolean,
  weeks: number,
  days: number
): Thresholds | null {
  const row = findLmsEntry(lmsData, weeks, days);
  if (!row) return null;

  const weightKey =
    gender === "男児"
      ? isFirstChild
        ? "maleFB_w"
        : "maleSB_w"
      : isFirstChild
      ? "femaleFB_w"
      : "femaleSB_w";

  const [wL, wM, wS] = row[weightKey];
  const [hL, hM, hS] = row.birthH;
  const [hcL, hcM, hcS] = row.hc;

  return {
    weight_p10_g: lmsToValue(wL, wM, wS, Z10),
    weight_p90_g: lmsToValue(wL, wM, wS, Z90),
    weight_minus2sd_g: lmsToValue(wL, wM, wS, Z_MINUS2),
    height_p10_cm: lmsToValue(hL, hM, hS, Z10),
    height_p90_cm: lmsToValue(hL, hM, hS, Z90),
    height_minus2sd_cm: lmsToValue(hL, hM, hS, Z_MINUS2),
    hc_p10_cm: lmsToValue(hcL, hcM, hcS, Z10),
    hc_p90_cm: lmsToValue(hcL, hcM, hcS, Z90),
    hc_minus2sd_cm: lmsToValue(hcL, hcM, hcS, Z_MINUS2),
    weight_lms: [wL, wM, wS],
    height_lms: [hL, hM, hS],
    hc_lms: [hcL, hcM, hcS],
  };
}

// -----------------------------------------------------------------------
// SD / パーセンタイル計算
// -----------------------------------------------------------------------

export function calcMeasurement(
  lms: [number | null, number | null, number | null],
  value: number | null
): MeasurementResult {
  const z = valueToLmsZ(lms[0], lms[1], lms[2], value);
  return { z, percentile: zToPercentile(z) };
}

// -----------------------------------------------------------------------
// 出生体重の絶対分類
// -----------------------------------------------------------------------

export function classifyAbsoluteBirthWeight(
  weight: number | null
): AbsoluteBirthWeightResult | null {
  if (weight === null) return null;

  if (weight < 1000) {
    return {
      category: "ELBW",
      label: "超低出生体重児 (ELBW)",
    };
  }

  if (weight < 1500) {
    return {
      category: "VLBW",
      label: "極低出生体重児 (VLBW)",
    };
  }

  if (weight < 2500) {
    return {
      category: "LBW",
      label: "低出生体重児 (LBW)",
    };
  }

  return null;
}

// -----------------------------------------------------------------------
// 分類判定
// -----------------------------------------------------------------------

/**
 * 体重・身長からSGA/AGA/LFD/HFD分類を返す (Python: lines 1369-1414)
 */
export function classifyBirthSize(
  thresholds: Thresholds | null,
  weight: number | null,
  height: number | null
): ClassificationResult {
  const none: ClassificationResult = {
    category: null,
    weight_lt_p10: false,
    weight_ge_p90: false,
    weight_lt_minus2sd: false,
    height_lt_p10: false,
    height_lt_minus2sd: false,
  };

  if (!thresholds || weight === null) return none;

  const weight_lt_p10 =
    thresholds.weight_p10_g !== null && weight < thresholds.weight_p10_g;
  const weight_ge_p90 =
    thresholds.weight_p90_g !== null && weight > thresholds.weight_p90_g;
  const weight_lt_minus2sd =
    thresholds.weight_minus2sd_g !== null && weight < thresholds.weight_minus2sd_g;

  const height_lt_p10 =
    height !== null &&
    thresholds.height_p10_cm !== null &&
    height < thresholds.height_p10_cm;
  const height_lt_minus2sd =
    height !== null &&
    thresholds.height_minus2sd_cm !== null &&
    height < thresholds.height_minus2sd_cm;

  let category: BirthSizeCategory;

  if (weight_ge_p90) {
    category = "HFD/LGA";
  } else if (height === null) {
    // 身長未測定：体重のみで判定
    if (weight_lt_p10) {
      category = weight_lt_minus2sd ? "SGA(GH適応)" : "LFD";
    } else {
      category = "AGA";
    }
  } else {
    if (!weight_lt_p10) {
      category = "AGA";
    } else if (!height_lt_p10) {
      category = "LFD";
    } else {
      // 体重 < 10%ile かつ 身長 < 10%ile → SGA
      category =
        weight_lt_minus2sd || height_lt_minus2sd ? "SGA(GH適応)" : "SGA";
    }
  }

  return {
    category,
    weight_lt_p10,
    weight_ge_p90,
    weight_lt_minus2sd,
    height_lt_p10,
    height_lt_minus2sd,
  };
}
