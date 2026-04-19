import { promises as fs } from "fs";
import path from "path";
import GrowthCalculator from "./components/GrowthCalculator";
import ThemeToggle from "./components/ThemeToggle";
import type { LmsData } from "@/lib/growthCalc";

export default async function Home() {
  const filePath = path.join(process.cwd(), "public", "lms_data.json");
  const raw = await fs.readFile(filePath, "utf-8");
  const lmsData: LmsData = JSON.parse(raw);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#14171f] px-4 py-5 sm:py-6 lg:py-8">
      <div className="max-w-6xl w-full mx-auto">
        <div className="flex items-start justify-between mb-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 dark:text-white">出生時体格評価</h1>
          <ThemeToggle />
        </div>
        <p className="text-sm text-slate-500 dark:text-white/60 mb-7">
          出生時の体格指標（SD・パーセンタイル）と分類を算出
        </p>
        <GrowthCalculator lmsData={lmsData} />
      </div>
    </main>
  );
}
