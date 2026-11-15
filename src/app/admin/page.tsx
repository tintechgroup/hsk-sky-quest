"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type HSKLevel = 3 | 4 | 5 | 6;
type Period = "week" | "month" | "year";
type StatusFilter = "all" | "ready" | "missing" | "insufficient";

interface CoverageLevels {
  3: number;
  4: number;
  5: number;
  6: number;
}

interface CoverageRegion {
  regionId: string;
  regionName: string;
  chineseName: string;
  pinyin: string;
  slug: string;
  isActive: boolean;
  levels: CoverageLevels;
  total: number;
  activeTotal: number;
  inactiveTotal: number;
  missingLevels: HSKLevel[];
  insufficientLevels: HSKLevel[];
  readyLevels: HSKLevel[];
  isFullyReady: boolean;
}

interface CoverageSummary {
  minQuestionsPerLevel: number;
  totalRegions: number;
  activeRegions: number;
  inactiveRegions: number;
  fullyReadyRegions: number;
  regionsMissingQuestions: number;
  regionsInsufficient: number;
  totalQuestions: number;
  totalActiveQuestions: number;
  totalInactiveQuestions: number;
  totalsByLevel: CoverageLevels;
  totalRequiredCells: number;
  readyCells: number;
  coveragePercent: number;
}

interface AnalyticsSummary {
  totalAccounts: number;
  activeAccounts: number;
  loginCount: number;
  newAccounts: number;
  pageViews: number;
  uniqueVisitors: number;
  completedMatches: number;
  correctAnswers: number;
  wrongAnswers: number;
  totalAnswers: number;
  answerAccuracy: number;
}

interface AnalyticsBucket {
  key: string;
  label: string;
  logins: number;
  newAccounts: number;
  pageViews: number;
  matches: number;
  correctAnswers: number;
  wrongAnswers: number;
}

interface AnalyticsData {
  period: Period;
  timeZone: string;
  startDate: string;
  endDate: string;
  summary: AnalyticsSummary;
  chart: AnalyticsBucket[];
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  data?: CoverageRegion[];
  summary?: CoverageSummary;
  analytics?: AnalyticsData;
}

type MetricKey =
  | "pageViews"
  | "logins"
  | "matches"
  | "newAccounts"
  | "correctAnswers"
  | "wrongAnswers";

interface ChartSeries {
  key: MetricKey;
  label: string;
  color: string;
}

const LEVELS: HSKLevel[] = [3, 4, 5, 6];

const ACTIVITY_SERIES: ChartSeries[] = [
  { key: "pageViews", label: "Lượt xem trang", color: "#38bdf8" },
  { key: "logins", label: "Lượt đăng nhập", color: "#34d399" },
  { key: "matches", label: "Trận quiz", color: "#fbbf24" },
  { key: "newAccounts", label: "Tài khoản mới", color: "#c084fc" },
];

const ANSWER_SERIES: ChartSeries[] = [
  { key: "correctAnswers", label: "Trả lời đúng", color: "#34d399" },
  { key: "wrongAnswers", label: "Trả lời sai", color: "#fb7185" },
];

const QUICK_LINKS = [
  {
    href: "/admin/regions",
    icon: "🗺️",
    title: "Quản lý tỉnh/thành",
    description: "Quản lý tỉnh, nội dung và dữ liệu bản đồ.",
  },
  {
    href: "/admin/questions",
    icon: "📝",
    title: "Quản lý câu hỏi",
    description: "Quản lý câu hỏi, đáp án và giải thích HSK.",
  },
];

function numberText(value: number) {
  return new Intl.NumberFormat("vi-VN").format(value);
}

function emptyCoverageSummary(): CoverageSummary {
  return {
    minQuestionsPerLevel: 3,
    totalRegions: 0,
    activeRegions: 0,
    inactiveRegions: 0,
    fullyReadyRegions: 0,
    regionsMissingQuestions: 0,
    regionsInsufficient: 0,
    totalQuestions: 0,
    totalActiveQuestions: 0,
    totalInactiveQuestions: 0,
    totalsByLevel: { 3: 0, 4: 0, 5: 0, 6: 0 },
    totalRequiredCells: 0,
    readyCells: 0,
    coveragePercent: 0,
  };
}

function emptyAnalytics(period: Period): AnalyticsData {
  return {
    period,
    timeZone: "Asia/Ho_Chi_Minh",
    startDate: "",
    endDate: "",
    summary: {
      totalAccounts: 0,
      activeAccounts: 0,
      loginCount: 0,
      newAccounts: 0,
      pageViews: 0,
      uniqueVisitors: 0,
      completedMatches: 0,
      correctAnswers: 0,
      wrongAnswers: 0,
      totalAnswers: 0,
      answerAccuracy: 0,
    },
    chart: [],
  };
}

async function parseResponse(response: Response): Promise<ApiResponse> {
  try {
    return await response.json();
  } catch {
    return {
      success: false,
      message: "Máy chủ trả về dữ liệu không hợp lệ.",
    };
  }
}

function StatCard({
  icon,
  title,
  value,
  detail,
  color,
}: {
  icon: string;
  title: string;
  value: string | number;
  detail: string;
  color: string;
}) {
  return (
    <article className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#102537] to-[#0a1824] p-5 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:border-white/15">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
            {title}
          </p>
          <p className="mt-3 break-words text-3xl font-black text-white">
            {typeof value === "number" ? numberText(value) : value}
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-400">{detail}</p>
        </div>
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-xl ${color}`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
    </article>
  );
}

function ChartLegend({ series }: { series: ChartSeries[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {series.map((item) => (
        <span
          key={item.key}
          className="inline-flex items-center gap-2 text-xs text-slate-300"
        >
          <span
            className="size-2.5 rounded-sm"
            style={{ backgroundColor: item.color }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

function BarChart({
  data,
  series,
}: {
  data: AnalyticsBucket[];
  series: ChartSeries[];
}) {
  const maxValue = Math.max(
    1,
    ...data.flatMap((bucket) =>
      series.map((item) => bucket[item.key]),
    ),
  );

  const labelStep =
    data.length > 24 ? 5 : data.length > 12 ? 2 : 1;

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-slate-500">
        Chưa có dữ liệu trong khoảng thời gian này.
      </div>
    );
  }

  const chartWidth = Math.max(650, data.length * 58);
  const gridLevels = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="overflow-x-auto pb-2">
      <div style={{ minWidth: `${chartWidth}px` }}>
        <div className="flex">
          <div className="relative h-[230px] w-12 shrink-0">
            {gridLevels.map((ratio) => (
              <span
                key={ratio}
                className="absolute right-2 -translate-y-1/2 text-[10px] text-slate-500"
                style={{ top: `${(1 - ratio) * 100}%` }}
              >
                {numberText(Math.round(maxValue * ratio))}
              </span>
            ))}
          </div>

          <div className="relative h-[230px] flex-1 border-b border-l border-white/10">
            {gridLevels.map((ratio) => (
              <div
                key={ratio}
                className="absolute inset-x-0 border-t border-white/[0.06]"
                style={{ top: `${(1 - ratio) * 100}%` }}
              />
            ))}

            <div className="absolute inset-0 flex items-stretch gap-2 px-2">
              {data.map((bucket, index) => (
                <div
                  key={bucket.key}
                  className="flex min-w-0 flex-1 flex-col justify-end"
                  title={`${bucket.label}: ${series
                    .map(
                      (item) =>
                        `${item.label}: ${numberText(bucket[item.key])}`,
                    )
                    .join(" · ")}`}
                >
                  <div className="relative z-10 flex h-full items-end justify-center gap-1">
                    {series.map((item) => {
                      const value = bucket[item.key];
                      const height =
                        value > 0
                          ? Math.max(2, (value / maxValue) * 100)
                          : 0;

                      return (
                        <div
                          key={item.key}
                          className="w-full max-w-4 rounded-t-md transition-all"
                          style={{
                            height: `${height}%`,
                            backgroundColor: item.color,
                            opacity: value > 0 ? 1 : 0,
                            boxShadow:
                              value > 0
                                ? `0 0 12px ${item.color}30`
                                : "none",
                          }}
                        />
                      );
                    })}
                  </div>

                  <span className="absolute -bottom-6 left-1/2 w-14 -translate-x-1/2 truncate text-center text-[10px] text-slate-500">
                    {index % labelStep === 0 || index === data.length - 1
                      ? bucket.label
                      : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [coverage, setCoverage] = useState<CoverageRegion[]>([]);
  const [coverageSummary, setCoverageSummary] =
    useState<CoverageSummary>(emptyCoverageSummary());
  const [analytics, setAnalytics] = useState<AnalyticsData>(
    emptyAnalytics("week"),
  );
  const [period, setPeriod] = useState<Period>("week");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/admin/question-coverage?period=${period}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        },
      );

      const result = await parseResponse(response);

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.message || "Không thể tải thống kê admin.",
        );
      }

      setCoverage(Array.isArray(result.data) ? result.data : []);
      setCoverageSummary(result.summary ?? emptyCoverageSummary());
      setAnalytics(result.analytics ?? emptyAnalytics(period));
    } catch (loadError) {
      console.error("Tải dashboard admin thất bại:", loadError);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Không thể tải thống kê.",
      );
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  const filteredCoverage = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return coverage
      .filter((region) => {
        const matchesSearch =
          !keyword ||
          (region.regionName ?? "").toLowerCase().includes(keyword) ||
          (region.chineseName ?? "").toLowerCase().includes(keyword) ||
          (region.pinyin ?? "").toLowerCase().includes(keyword);

        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "ready" && region.isFullyReady) ||
          (statusFilter === "missing" &&
            region.missingLevels.length > 0) ||
          (statusFilter === "insufficient" &&
            region.insufficientLevels.length > 0);

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const scoreA =
          a.missingLevels.length * 100 +
          a.insufficientLevels.length * 10;
        const scoreB =
          b.missingLevels.length * 100 +
          b.insufficientLevels.length * 10;
        return scoreB - scoreA;
      });
  }, [coverage, search, statusFilter]);

  const periodLabel =
    period === "week"
      ? "Tuần này"
      : period === "month"
        ? "Tháng này"
        : "Năm nay";

  const stats = analytics.summary;

  return (
    <main className="min-h-screen bg-[#020b13] px-4 py-6 text-white sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-[1500px] space-y-8">
        <header className="relative overflow-hidden rounded-[28px] border border-cyan-300/15 bg-gradient-to-br from-[#12334a] via-[#0b263a] to-[#061827] p-6 shadow-2xl sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-emerald-300/[0.07] blur-3xl" />

          <div className="relative">
            <span className="inline-flex rounded-full bg-emerald-300/10 px-3 py-1 text-[10px] font-black tracking-widest text-emerald-300 sm:text-xs">
              HSK SKY QUEST ADMIN
            </span>

            <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl lg:text-5xl">
              Bảng điều khiển quản trị
            </h1>

            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300 sm:text-base">
              Theo dõi tài khoản, lượt xem, trận quiz và kết quả trả lời câu
              hỏi trong một màn hình.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/admin/regions"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#062d32] transition hover:-translate-y-0.5 hover:bg-emerald-200"
              >
                Thêm tỉnh/thành
              </Link>

              <Link
                href="/admin/questions"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] px-5 text-sm font-black transition hover:bg-white/10"
              >
                Thêm câu hỏi
              </Link>

              <button
                type="button"
                onClick={() => void loadDashboard()}
                disabled={loading}
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-5 text-sm font-black text-cyan-200 transition hover:bg-cyan-300/15 disabled:opacity-50"
              >
                {loading ? "Đang tải..." : "↻ Làm mới thống kê"}
              </button>
            </div>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-300/20 bg-rose-300/[0.08] p-4 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        <section className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">
                Thống kê hoạt động
              </p>
              <h2 className="mt-2 text-2xl font-black">{periodLabel}</h2>
              <p className="mt-1 text-sm text-slate-400">
                {analytics.startDate && analytics.endDate
                  ? `${analytics.startDate} đến ${analytics.endDate} · Múi giờ Việt Nam`
                  : "Chọn khoảng thời gian để xem dữ liệu."}
              </p>
            </div>

            <label className="flex items-center gap-3 text-sm text-slate-300">
              <span>Khoảng thống kê</span>
              <select
                value={period}
                onChange={(event) =>
                  setPeriod(event.target.value as Period)
                }
                className="min-h-11 rounded-xl border border-white/10 bg-[#0b1b29] px-4 font-bold text-white outline-none focus:border-cyan-300/50"
              >
                <option value="week">Theo tuần</option>
                <option value="month">Theo tháng</option>
                <option value="year">Theo năm</option>
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              icon="👤"
              title="Tổng tài khoản"
              value={stats.totalAccounts}
              detail="Toàn bộ tài khoản trong hệ thống"
              color="bg-blue-300/10"
            />
            <StatCard
              icon="🟢"
              title="Tài khoản đăng nhập"
              value={stats.activeAccounts}
              detail={`Có đăng nhập trong ${periodLabel.toLowerCase()}`}
              color="bg-emerald-300/10"
            />
            <StatCard
              icon="🔐"
              title="Lượt đăng nhập"
              value={stats.loginCount}
              detail="Đăng nhập thành công trong kỳ"
              color="bg-teal-300/10"
            />
            <StatCard
              icon="👁️"
              title="Lượt xem trang"
              value={stats.pageViews}
              detail={`${numberText(stats.uniqueVisitors)} khách truy cập`}
              color="bg-cyan-300/10"
            />
            <StatCard
              icon="🎮"
              title="Trận quiz hoàn thành"
              value={stats.completedMatches}
              detail={`${numberText(stats.newAccounts)} tài khoản mới trong kỳ`}
              color="bg-amber-300/10"
            />
            <StatCard
              icon="🆕"
              title="Tài khoản mới"
              value={stats.newAccounts}
              detail={`Đăng ký trong ${periodLabel.toLowerCase()}`}
              color="bg-violet-300/10"
            />
            <StatCard
              icon="✅"
              title="Câu trả lời đúng"
              value={stats.correctAnswers}
              detail="Tổng của người chơi thật trong kỳ"
              color="bg-emerald-300/10"
            />
            <StatCard
              icon="❌"
              title="Câu trả lời sai"
              value={stats.wrongAnswers}
              detail="Tổng của người chơi thật trong kỳ"
              color="bg-rose-300/10"
            />
            <StatCard
              icon="🎯"
              title="Tỷ lệ trả lời đúng"
              value={`${stats.answerAccuracy}%`}
              detail={`${numberText(stats.totalAnswers)} lượt trả lời`}
              color="bg-fuchsia-300/10"
            />
          </div>

          <section className="rounded-2xl border border-white/[0.08] bg-[#0b1b29] p-5 shadow-xl shadow-black/10 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h3 className="text-lg font-black">
                  Lượt xem, đăng nhập và trận quiz
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Số liệu được nhóm theo từng ngày hoặc từng tháng.
                </p>
              </div>
              <ChartLegend series={ACTIVITY_SERIES} />
            </div>

            <div className="mt-8 px-1 pb-4">
              <BarChart data={analytics.chart} series={ACTIVITY_SERIES} />
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#0b1b29] p-5 shadow-xl shadow-black/10 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h3 className="text-lg font-black">
                  Kết quả trả lời câu hỏi
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Theo dõi câu đúng và sai theo từng mốc trong {periodLabel.toLowerCase()}.
                </p>
              </div>
              <ChartLegend series={ANSWER_SERIES} />
            </div>

            <div className="mt-8 px-1 pb-4">
              <BarChart data={analytics.chart} series={ANSWER_SERIES} />
            </div>

            <div className="mt-5 grid gap-3 border-t border-white/[0.08] pt-5 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.06] p-4">
                <p className="text-xs text-slate-400">Tổng câu đúng</p>
                <p className="mt-2 text-2xl font-black text-emerald-300">
                  {numberText(stats.correctAnswers)}
                </p>
              </div>
              <div className="rounded-xl border border-rose-300/15 bg-rose-300/[0.06] p-4">
                <p className="text-xs text-slate-400">Tổng câu sai</p>
                <p className="mt-2 text-2xl font-black text-rose-300">
                  {numberText(stats.wrongAnswers)}
                </p>
              </div>
              <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/[0.06] p-4">
                <p className="text-xs text-slate-400">Tỷ lệ đúng</p>
                <p className="mt-2 text-2xl font-black text-cyan-300">
                  {stats.answerAccuracy}%
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#0b1b29] p-5 shadow-xl shadow-black/10 sm:p-6">
            <div>
              <h3 className="text-lg font-black">Bảng số liệu chi tiết</h3>
              <p className="mt-1 text-sm text-slate-400">
                Các con số chính xác theo từng ngày trong tuần/tháng hoặc từng
                tháng trong năm.
              </p>
            </div>

            <div className="mt-5 overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full min-w-[960px] border-collapse text-left text-sm">
                <thead className="bg-white/[0.04] text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Thời gian</th>
                    <th className="px-4 py-3 text-right">Lượt xem</th>
                    <th className="px-4 py-3 text-right">Đăng nhập</th>
                    <th className="px-4 py-3 text-right">Tài khoản mới</th>
                    <th className="px-4 py-3 text-right">Trận quiz</th>
                    <th className="px-4 py-3 text-right">Đúng</th>
                    <th className="px-4 py-3 text-right">Sai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {analytics.chart.map((row) => (
                    <tr key={row.key} className="hover:bg-white/[0.025]">
                      <td className="px-4 py-3 font-semibold text-slate-200">
                        {row.label}
                      </td>
                      <td className="px-4 py-3 text-right text-sky-300">
                        {numberText(row.pageViews)}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-300">
                        {numberText(row.logins)}
                      </td>
                      <td className="px-4 py-3 text-right text-violet-300">
                        {numberText(row.newAccounts)}
                      </td>
                      <td className="px-4 py-3 text-right text-amber-200">
                        {numberText(row.matches)}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-300">
                        {numberText(row.correctAnswers)}
                      </td>
                      <td className="px-4 py-3 text-right text-rose-300">
                        {numberText(row.wrongAnswers)}
                      </td>
                    </tr>
                  ))}
                  {analytics.chart.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        Chưa có dữ liệu cho khoảng thời gian này.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </section>

        <section className="space-y-5">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-300">
              Dữ liệu trò chơi
            </p>
            <h2 className="mt-2 text-2xl font-black">
              Độ phủ câu hỏi theo tỉnh
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Mỗi tỉnh cần ít nhất {coverageSummary.minQuestionsPerLevel} câu
              hoạt động cho mỗi cấp HSK.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon="🗺️"
              title="Tỉnh hoạt động"
              value={coverageSummary.activeRegions}
              detail={`${coverageSummary.inactiveRegions} tỉnh/thành đang ẩn`}
              color="bg-emerald-300/10"
            />
            <StatCard
              icon="📝"
              title="Câu hỏi hoạt động"
              value={coverageSummary.totalActiveQuestions}
              detail={`${numberText(coverageSummary.totalInactiveQuestions)} câu đang ẩn`}
              color="bg-blue-300/10"
            />
            <StatCard
              icon="📊"
              title="Độ phủ dữ liệu"
              value={`${coverageSummary.coveragePercent}%`}
              detail={`${coverageSummary.readyCells}/${coverageSummary.totalRequiredCells} nhóm đạt chuẩn`}
              color="bg-cyan-300/10"
            />
            <StatCard
              icon="✅"
              title="Tỉnh đủ dữ liệu"
              value={coverageSummary.fullyReadyRegions}
              detail={`${coverageSummary.regionsMissingQuestions} tỉnh còn thiếu cấp HSK`}
              color="bg-amber-300/10"
            />
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#0b1b29] p-5 sm:p-6">
            <div className="grid gap-3 md:grid-cols-[1fr_240px]">
              <label>
                <span className="mb-2 block text-xs font-bold text-slate-400">
                  Tìm tỉnh/thành
                </span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tên tiếng Việt, tiếng Trung hoặc pinyin"
                  className="min-h-11 w-full rounded-xl border border-white/10 bg-[#071522] px-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50"
                />
              </label>

              <label>
                <span className="mb-2 block text-xs font-bold text-slate-400">
                  Trạng thái dữ liệu
                </span>
                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className="min-h-11 w-full rounded-xl border border-white/10 bg-[#071522] px-4 text-sm text-white outline-none focus:border-cyan-300/50"
                >
                  <option value="all">Tất cả tỉnh</option>
                  <option value="ready">Đã đủ câu hỏi</option>
                  <option value="missing">Thiếu cấp HSK</option>
                  <option value="insufficient">Chưa đủ số câu</option>
                </select>
              </label>
            </div>

            <div className="mt-5 overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead className="bg-white/[0.04] text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Tỉnh/thành</th>
                    {LEVELS.map((level) => (
                      <th key={level} className="px-4 py-3 text-center">
                        HSK {level}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-center">Tổng câu</th>
                    <th className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/[0.06]">
                  {loading && coverage.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-10 text-center text-slate-400"
                      >
                        Đang tải dữ liệu...
                      </td>
                    </tr>
                  ) : filteredCoverage.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-10 text-center text-slate-400"
                      >
                        Không tìm thấy tỉnh/thành phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredCoverage.map((region) => (
                      <tr
                        key={region.regionId}
                        className="transition hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3">
                          <div className="font-bold text-white">
                            {region.regionName}
                            {!region.isActive && (
                              <span className="ml-2 rounded-full bg-slate-700 px-2 py-0.5 text-[10px] text-slate-300">
                                Đang ẩn
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-xs text-slate-500">
                            {region.chineseName}
                            {region.pinyin ? ` · ${region.pinyin}` : ""}
                          </div>
                        </td>

                        {LEVELS.map((level) => {
                          const count = region.levels[level];
                          const enough =
                            count >=
                            coverageSummary.minQuestionsPerLevel;

                          return (
                            <td
                              key={level}
                              className="px-4 py-3 text-center"
                            >
                              <span
                                className={`inline-flex min-w-10 justify-center rounded-lg px-2.5 py-1 font-bold ${
                                  enough
                                    ? "bg-emerald-300/10 text-emerald-300"
                                    : count > 0
                                      ? "bg-amber-300/10 text-amber-200"
                                      : "bg-rose-300/10 text-rose-300"
                                }`}
                              >
                                {count}
                              </span>
                            </td>
                          );
                        })}

                        <td className="px-4 py-3 text-center font-bold text-slate-200">
                          {region.activeTotal}
                        </td>

                        <td className="px-4 py-3">
                          {region.isFullyReady ? (
                            <span className="text-xs font-bold text-emerald-300">
                              Đã đủ
                            </span>
                          ) : region.missingLevels.length > 0 ? (
                            <span className="text-xs font-bold text-rose-300">
                              Thiếu cấp HSK
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-amber-200">
                              Chưa đủ số câu
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Đang hiển thị {numberText(filteredCoverage.length)} /{" "}
              {numberText(coverage.length)} tỉnh/thành.
            </p>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {QUICK_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl border border-white/[0.08] bg-[#0b1b29] p-5 transition hover:-translate-y-0.5 hover:border-cyan-300/30"
            >
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-2xl">
                  {item.icon}
                </span>
                <div>
                  <h3 className="font-black text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {item.description}
                  </p>
                  <span className="mt-4 inline-flex text-sm font-bold text-cyan-200">
                    Mở trang →
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}