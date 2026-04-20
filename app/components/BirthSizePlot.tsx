"use client";

import { useState, useEffect } from "react";
import {
  ComposedChart,
  Scatter,
  XAxis,
  YAxis,
  Label,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import type { Thresholds } from "@/lib/growthCalc";

interface Props {
  thresholds: Thresholds;
  weight: number | null;
  height: number | null;
}

function useIsDark() {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    setIsDark(html.classList.contains("dark"));
    const observer = new MutationObserver(() => {
      setIsDark(html.classList.contains("dark"));
    });
    observer.observe(html, { attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return isDark;
}

type AxisViewBox = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

export default function BirthSizePlot({ thresholds, weight, height }: Props) {
  const isDark = useIsDark();

  const ZONE_COLORS = isDark
    ? {
        hfd: "rgba(255, 120, 180, 0.14)",
        lfd: "rgba(255, 220, 120, 0.10)",
        sga: "rgba(110, 230, 160, 0.14)",
        sgaGh: "rgba(110, 230, 160, 0.32)",
      }
    : {
        hfd: "rgba(220, 50, 130, 0.10)",
        lfd: "rgba(200, 150, 0, 0.10)",
        sga: "rgba(30, 160, 80, 0.10)",
        sgaGh: "rgba(30, 160, 80, 0.22)",
      };

  const LINE_COLOR = isDark ? "rgba(255,255,255,0.40)" : "rgba(0,0,0,0.55)";
  const LINE_COLOR_DASH = isDark ? "rgba(200,200,200,0.35)" : "rgba(0,0,0,0.40)";
  const AXIS_LABEL_COLOR = isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.70)";
  const AXIS_STROKE = isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.55)";
  const AXIS_TICK_COLOR = isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.70)";
  const GRID_COLOR = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.12)";
  const TOOLTIP_BG = isDark ? "rgba(0,0,0,0.75)" : "#ffffff";
  const TOOLTIP_TEXT = isDark ? "rgba(255,255,255,0.85)" : "#374151";
  const TOOLTIP_BORDER = isDark ? "rgba(255,255,255,0.2)" : "#e2e8f0";

  const wx1 = thresholds.weight_minus2sd_g;
  const wx2 = thresholds.weight_p10_g;
  const wx3 = thresholds.weight_p90_g;
  const hy1 = thresholds.height_minus2sd_cm;
  const hy2 = thresholds.height_p10_cm;
  const hy3 = thresholds.height_p90_cm;

  if (wx1 === null || wx2 === null || wx3 === null || hy1 === null || hy2 === null || hy3 === null) {
    return null;
  }

  const xMin = Math.min(weight ?? wx1, wx1) * 0.90;
  const xMax = Math.max(weight ?? wx3, wx3) * 1.12;
  const yMin = Math.min(height ?? hy1, hy1) * 0.98;
  const yMax = Math.max(height ?? hy3, hy3) * 1.04;

  const bothKnown = weight !== null && height !== null;
  const point = bothKnown ? [{ x: weight, y: height }] : [];

  function renderXAxisLabel(props: any) {
    const viewBox = props?.viewBox as AxisViewBox | undefined;
    if (
      !viewBox ||
      typeof viewBox.x !== "number" ||
      typeof viewBox.y !== "number" ||
      typeof viewBox.width !== "number" ||
      typeof viewBox.height !== "number"
    ) return null;
    return (
      <text
        x={viewBox.x + viewBox.width / 2}
        y={viewBox.y + viewBox.height + 8}
        textAnchor="middle"
        fill={AXIS_LABEL_COLOR}
        fontSize={12}
      >
        出生体重 (g)
      </text>
    );
  }

  function renderYAxisLabel(props: any) {
    const viewBox = props?.viewBox as AxisViewBox | undefined;
    if (
      !viewBox ||
      typeof viewBox.x !== "number" ||
      typeof viewBox.y !== "number" ||
      typeof viewBox.height !== "number"
    ) return null;
    const labelX = viewBox.x - 14;
    const labelY = viewBox.y + viewBox.height / 2;
    return (
      <text
        x={labelX}
        y={labelY}
        textAnchor="middle"
        dominantBaseline="central"
        transform={`rotate(-90, ${labelX}, ${labelY})`}
        fill={AXIS_LABEL_COLOR}
        fontSize={12}
      >
        出生身長 (cm)
      </text>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={290}>
      <ComposedChart margin={{ top: 14, right: 14, bottom: 20, left: 28 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} />
        <XAxis
          type="number"
          dataKey="x"
          domain={[xMin, xMax]}
          ticks={[wx1, wx2, wx3]}
          stroke={AXIS_STROKE}
          tick={{ fill: AXIS_TICK_COLOR, fontSize: 11 }}
          tickFormatter={(v) => `${Math.round(v)}`}
        >
          <Label content={renderXAxisLabel} />
        </XAxis>
        <YAxis
          type="number"
          dataKey="y"
          domain={[yMin, yMax]}
          ticks={[hy1, hy2, hy3]}
          stroke={AXIS_STROKE}
          tick={{ fill: AXIS_TICK_COLOR, fontSize: 11 }}
          tickFormatter={(v) => `${v.toFixed(1)}`}
          width={38}
        >
          <Label content={renderYAxisLabel} />
        </YAxis>
        <Tooltip
          cursor={false}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload as { x: number; y: number };
            return (
              <div
                style={{
                  background: TOOLTIP_BG,
                  color: TOOLTIP_TEXT,
                  border: `1px solid ${TOOLTIP_BORDER}`,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                }}
                className="rounded px-2 py-1 text-xs"
              >
                体重: {d.x.toFixed(0)}g<br />身長: {d.y.toFixed(1)}cm
              </div>
            );
          }}
        />

        {/* --- カラーゾーン --- */}
        {/* HFD/LGA */}
        <ReferenceArea x1={wx3} x2={xMax} y1={yMin} y2={yMax} fill={ZONE_COLORS.hfd} stroke="none" />
        {/* LFD (体重<10%ileの帯) */}
        <ReferenceArea x1={xMin} x2={wx2} y1={yMin} y2={yMax} fill={ZONE_COLORS.lfd} stroke="none" />
        {/* SGA base (体重<10%ile かつ 身長<10%ile) */}
        <ReferenceArea x1={xMin} x2={wx2} y1={yMin} y2={hy2} fill={ZONE_COLORS.sga} stroke="none" />
        {/* SGA-GH: 体重<-2SD かつ 身長<10%ile */}
        <ReferenceArea x1={xMin} x2={wx1} y1={yMin} y2={hy2} fill={ZONE_COLORS.sgaGh} stroke="none" />
        {/* SGA-GH: 身長<-2SD かつ 体重 -2SD～10%ile */}
        <ReferenceArea x1={wx1} x2={wx2} y1={yMin} y2={hy1} fill={ZONE_COLORS.sgaGh} stroke="none" />

        {/* --- 縦の閾値線 --- */}
        <ReferenceLine x={wx1} stroke={LINE_COLOR_DASH} strokeDasharray="4 3" strokeWidth={1} />
        <ReferenceLine x={wx2} stroke={LINE_COLOR} strokeWidth={1} />
        <ReferenceLine x={wx3} stroke={LINE_COLOR} strokeWidth={1} />

        {/* --- 横の閾値線 --- */}
        <ReferenceLine y={hy1} stroke={LINE_COLOR_DASH} strokeDasharray="4 3" strokeWidth={1} />
        <ReferenceLine y={hy2} stroke={LINE_COLOR} strokeWidth={1} />
        <ReferenceLine y={hy3} stroke={LINE_COLOR} strokeWidth={1} />

        {/* 実測点（両方既知）*/}
        {bothKnown && (
          <Scatter
            data={point}
            fill="#ff4d4d"
            stroke="rgba(0,0,0,0.5)"
            strokeWidth={1}
            r={7}
          />
        )}

        {/* 体重のみ既知 → 縦線 */}
        {weight !== null && height === null && (
          <ReferenceLine x={weight} stroke="#ff4d4d" strokeWidth={2} />
        )}

        {/* 身長のみ既知 → 横線 */}
        {weight === null && height !== null && (
          <ReferenceLine y={height} stroke="#ff4d4d" strokeWidth={2} />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
