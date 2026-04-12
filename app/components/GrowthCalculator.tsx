"use client";

import { useState, useEffect } from "react";
import {
  getBirthSizeThresholds,
  classifyBirthSize,
  classifyAbsoluteBirthWeight,
  calcMeasurement,
  type LmsData,
  type Thresholds,
  type BirthSizeCategory,
  type AbsoluteBirthWeightResult,
} from "@/lib/growthCalc";
import BirthSizePlot from "./BirthSizePlot";

// -----------------------------------------------------------------------
// サブコンポーネント
// -----------------------------------------------------------------------

function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="text-sm text-white/65 mb-1.5">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`px-4 py-1.5 rounded-full border text-sm transition-colors ${
              value === opt
                ? "border-white/60 bg-white/15 text-white"
                : "border-white/20 bg-white/5 text-white/55 hover:border-white/35"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function NumInput({
  label,
  value,
  min,
  max,
  required,
  onChange,
}: {
  label: string;
  value: number | null;
  min: number;
  max: number;
  required?: boolean;
  onChange: (v: number | null) => void;
}) {
  const [raw, setRaw] = useState(value === null ? "" : String(value));

  useEffect(() => {
    setRaw(value === null ? "" : String(value));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const str = e.target.value;
    setRaw(str);

    if (str.trim() === "") {
      if (!required) {
        onChange(null);
      }
      return;
    }

    const v = parseFloat(str);
    if (!isNaN(v) && v >= min && v <= max) {
      onChange(v);
    }
  };

  const handleBlur = () => {
    const normalized = raw.trim();

    if (normalized === "") {
      if (required) {
        setRaw(value === null ? "" : String(value));
      } else {
        onChange(null);
        setRaw("");
      }
      return;
    }

    const v = parseFloat(normalized);
    if (isNaN(v)) {
      setRaw(value === null ? "" : String(value));
      return;
    }

    const clamped = Math.min(max, Math.max(min, v));
    onChange(clamped);
    setRaw(String(clamped));
  };

  return (
    <div className="space-y-1.5">
      <label className="text-sm text-white/65">{label}</label>
      <input
        type="text"
        inputMode="decimal"
        value={raw}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={required ? undefined : "未測定"}
        className="w-full rounded-md border px-3 py-2 text-base focus:outline-none transition-colors bg-[#1a1d27] border-white/20 text-white focus:border-white/55 placeholder:text-white/22"
        style={{ colorScheme: "dark" }}
      />
    </div>
  );
}

function CategoryBadge({ category }: { category: BirthSizeCategory | null }) {
  if (!category) return null;
  const colors: Record<BirthSizeCategory, string> = {
    "HFD/LGA": "bg-pink-500/25 border-pink-400/50 text-pink-200",
    AGA: "bg-white/10 border-white/25 text-white/80",
    LFD: "bg-yellow-400/20 border-yellow-400/45 text-yellow-200",
    SGA: "bg-emerald-400/20 border-emerald-400/45 text-emerald-200",
    "SGA(GH適応)": "bg-emerald-500/30 border-emerald-400/60 text-emerald-100",
    判定不可: "bg-white/8 border-white/20 text-white/50",
  };
  return (
    <span className={`inline-block px-4 py-1 rounded-full border text-sm font-medium ${colors[category]}`}>
      {category}
    </span>
  );
}

function AbsoluteWeightBadge({ result }: { result: AbsoluteBirthWeightResult | null }) {
  if (!result) return null;

  const colors: Record<AbsoluteBirthWeightResult["category"], string> = {
    ELBW: "bg-red-500/25 border-red-400/50 text-red-100",
    VLBW: "bg-orange-500/20 border-orange-400/45 text-orange-100",
    LBW: "bg-amber-400/20 border-amber-300/45 text-amber-100",
  };

  return (
    <span className={`inline-block px-4 py-1 rounded-full border text-sm font-medium ${colors[result.category]}`}>
      {result.label}
    </span>
  );
}

function MeasurementSection({
  label,
  value,
  lms,
}: {
  label: string;
  value: number | null;
  lms: [number | null, number | null, number | null];
}) {
  const { z, percentile } = calcMeasurement(lms, value);

  return (
    <div className="min-w-0 rounded-xl bg-white/[6%] border border-white/12 p-3 sm:p-4 flex flex-col gap-3 sm:gap-4">
      <p className="text-[10px] sm:text-xs font-semibold tracking-widest text-white/45 uppercase">{label}</p>

      {value !== null && z !== null ? (
        <div className="space-y-2 sm:space-y-3">
          <div className="flex items-baseline gap-1.5">
            <div className="text-xl sm:text-3xl font-bold text-white tabular-nums leading-none">
              {z >= 0 ? "+" : ""}{z.toFixed(2)}
            </div>
            <div className="text-[10px] sm:text-xs text-white/40">SD</div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <div className="text-xl sm:text-3xl font-bold text-white tabular-nums leading-none">
              {percentile?.toFixed(1) ?? "—"}
            </div>
            <div className="text-[10px] sm:text-xs text-white/40">%ile</div>
          </div>
        </div>
      ) : (
        <p className="text-xs sm:text-sm text-white/35 italic">未測定</p>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------
// メインコンポーネント
// -----------------------------------------------------------------------

export default function GrowthCalculator({ lmsData }: { lmsData: LmsData }) {
  const [weeks, setWeeks] = useState(39);
  const [days, setDays] = useState(0);
  const [gender, setGender] = useState<"男児" | "女児">("男児");
  const [parity, setParity] = useState<"初産" | "経産">("初産");

  const [weight, setWeight] = useState<number | null>(3000);
  const [height, setHeight] = useState<number | null>(50.0);
  const [hc, setHc] = useState<number | null>(33.5);

  const [thresholds, setThresholds] = useState<Thresholds | null>(null);

  useEffect(() => {
    const t = getBirthSizeThresholds(
      lmsData,
      gender,
      parity === "初産",
      weeks,
      days
    );
    setThresholds(t);
  }, [lmsData, gender, parity, weeks, days]);

  const classification = thresholds ? classifyBirthSize(thresholds, weight, height) : null;
  const absoluteWeightClassification = classifyAbsoluteBirthWeight(weight);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] lg:gap-6">
      {/* --- 入力フォーム --- */}
      <section className="rounded-2xl bg-white/[7%] border border-white/14 p-4 sm:p-5 lg:p-6 space-y-5 lg:self-start shadow-[0_18px_44px_rgba(0,0,0,0.14)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-white/35 uppercase">Step 1</p>
            <h2 className="text-lg font-semibold text-white/90">入力</h2>
          </div>
          <p className="max-w-[15rem] text-right text-xs text-white/40">
            体重・身長・頭囲は空欄で未測定として扱います
          </p>
        </div>

        {/* 週数・日数 */}
        <div className="grid grid-cols-2 gap-3">
          <NumInput
            label="在胎週数 (週)"
            value={weeks}
            min={20}
            max={42}
            required
            onChange={(v) => {
              if (v !== null) setWeeks(v);
            }}
          />
          <NumInput
            label="在胎日数 (日)"
            value={days}
            min={0}
            max={6}
            required
            onChange={(v) => {
              if (v !== null) setDays(v);
            }}
          />
        </div>

        {/* 性別・分娩歴 */}
        <div className="grid grid-cols-2 gap-4">
          <PillGroup label="性別" options={["男児", "女児"] as const} value={gender} onChange={setGender} />
          <PillGroup label="分娩歴" options={["初産", "経産"] as const} value={parity} onChange={setParity} />
        </div>

        {/* 体重 */}
        <NumInput
          label="出生体重 (g)"
          value={weight}
          min={500}
          max={6000}
          onChange={setWeight}
        />

        {/* 身長 */}
        <NumInput
          label="出生身長 (cm)"
          value={height}
          min={20}
          max={70}
          onChange={setHeight}
        />

        {/* 頭囲 */}
        <NumInput
          label="出生頭囲 (cm)"
          value={hc}
          min={15}
          max={45}
          onChange={setHc}
        />
      </section>

      {/* --- 判定結果 --- */}
      {thresholds && (
        <section className="rounded-2xl border border-white/16 bg-[linear-gradient(180deg,rgba(255,255,255,0.11),rgba(255,255,255,0.06))] p-4 sm:p-5 lg:p-6 space-y-5 shadow-[0_22px_56px_rgba(0,0,0,0.18)]">
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-white/35 uppercase">Step 2</p>
              <h2 className="text-lg font-semibold text-white/90">判定結果</h2>
            </div>
            <p className="text-right text-xs text-white/40">入力に応じて自動更新</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {classification && <CategoryBadge category={classification.category} />}
            <AbsoluteWeightBadge result={absoluteWeightClassification} />
          </div>
          <p className="text-sm text-white/60">
            在胎{weeks}週{days}日 / {gender} / {parity}
          </p>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <MeasurementSection label="体重" value={weight} lms={thresholds.weight_lms} />
            <MeasurementSection label="身長" value={height} lms={thresholds.height_lms} />
            <MeasurementSection label="頭囲" value={hc} lms={thresholds.hc_lms} />
          </div>

          <div className="rounded-xl bg-white/[5%] border border-white/12 p-3 sm:p-4">
            <BirthSizePlot thresholds={thresholds} weight={weight} height={height} />
          </div>
        </section>
      )}
    </div>
  );
}
