import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { getAuthenticatedUserId } from "@/lib/auth";
import connectMongoDB from "@/lib/mongodb";

import MatchModel from "@/models/Match";
import QuestionModel from "@/models/Question";
import RegionModel from "@/models/Region";
import UserModel from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TIME_ZONE = "Asia/Ho_Chi_Minh";
const HSK_LEVELS = [3, 4, 5, 6] as const;
const MIN_QUESTIONS_PER_LEVEL = 3;

type HSKLevel = (typeof HSK_LEVELS)[number];
type Period = "week" | "month" | "year";

interface CoverageLevelMap {
  3: number;
  4: number;
  5: number;
  6: number;
}

interface CoverageRegionItem {
  regionId: string;
  regionName: string;
  chineseName: string;
  pinyin: string;
  slug: string;
  isActive: boolean;
  levels: CoverageLevelMap;
  total: number;
  activeTotal: number;
  inactiveTotal: number;
  missingLevels: HSKLevel[];
  insufficientLevels: HSKLevel[];
  readyLevels: HSKLevel[];
  isFullyReady: boolean;
}

interface Bucket {
  key: string;
  label: string;
}

function createEmptyLevels(): CoverageLevelMap {
  return { 3: 0, 4: 0, 5: 0, 6: 0 };
}

function getVietnamDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
}

function dateKey(year: number, month: number, day: number) {
  return [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

function monthKey(year: number, month: number) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

function createBuckets(period: Period) {
  const current = getVietnamDateParts(new Date());
  const buckets: Bucket[] = [];

  if (period === "week") {
    const monday = new Date(
      Date.UTC(current.year, current.month - 1, current.day),
    );
    const daysSinceMonday = (monday.getUTCDay() + 6) % 7;
    monday.setUTCDate(monday.getUTCDate() - daysSinceMonday);

    for (let index = 0; index < 7; index += 1) {
      const date = new Date(monday);
      date.setUTCDate(monday.getUTCDate() + index);

      buckets.push({
        key: dateKey(
          date.getUTCFullYear(),
          date.getUTCMonth() + 1,
          date.getUTCDate(),
        ),
        label: new Intl.DateTimeFormat("vi-VN", {
          timeZone: "UTC",
          weekday: "short",
          day: "2-digit",
          month: "2-digit",
        }).format(date),
      });
    }
  } else if (period === "month") {
    const daysInMonth = new Date(
      Date.UTC(current.year, current.month, 0),
    ).getUTCDate();

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(
        Date.UTC(current.year, current.month - 1, day),
      );

      buckets.push({
        key: dateKey(current.year, current.month, day),
        label: new Intl.DateTimeFormat("vi-VN", {
          timeZone: "UTC",
          day: "2-digit",
          month: "2-digit",
        }).format(date),
      });
    }
  } else {
    for (let month = 1; month <= 12; month += 1) {
      const date = new Date(Date.UTC(current.year, month - 1, 1));

      buckets.push({
        key: monthKey(current.year, month),
        label: new Intl.DateTimeFormat("vi-VN", {
          timeZone: "UTC",
          month: "short",
        }).format(date),
      });
    }
  }

  const firstKey = buckets[0]?.key;
  const lastKey = buckets[buckets.length - 1]?.key;

  if (!firstKey || !lastKey) {
    throw new Error("Không thể tạo khoảng thời gian thống kê.");
  }

  const startDateKey =
    period === "year" ? `${firstKey}-01` : firstKey;
  const endDateKey =
    period === "year" ? `${lastKey}-31` : lastKey;

  return {
    buckets,
    startDateKey,
    endDateKey,
    startAt: new Date(`${startDateKey}T00:00:00+07:00`),
    endAt: new Date(`${endDateKey}T23:59:59.999+07:00`),
    dateFormat: period === "year" ? "%Y-%m" : "%Y-%m-%d",
  };
}

function bucketKey(value: unknown, period: Period) {
  if (typeof value !== "string") {
    return "";
  }

  return period === "year" ? value.slice(0, 7) : value.slice(0, 10);
}

async function isAdminRequest() {
  try {
    const userId = await getAuthenticatedUserId();

    if (!userId) {
      return false;
    }

    await connectMongoDB();

    const user = await UserModel.findOne({
      _id: userId,
      role: "admin",
      isActive: { $ne: false },
      status: { $nin: ["blocked", "inactive"] },
    })
      .select("_id")
      .lean();

    return Boolean(user);
  } catch (error) {
    console.error("Admin analytics permission check:", error);
    return false;
  }
}

export async function GET(request: Request) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json(
        {
          success: false,
          message: "Bạn không có quyền xem thống kê.",
        },
        { status: 403 },
      );
    }

    await connectMongoDB();

    const url = new URL(request.url);
    const requestedPeriod = url.searchParams.get("period");

    const period: Period =
      requestedPeriod === "month" || requestedPeriod === "year"
        ? requestedPeriod
        : "week";

    const {
      buckets,
      startDateKey,
      endDateKey,
      startAt,
      endAt,
      dateFormat,
    } = createBuckets(period);

    /*
     * Độ phủ câu hỏi theo tỉnh và cấp HSK.
     */
    const regions = await RegionModel.find({})
      .select("_id name chineseName pinyin slug isActive flightOrder")
      .sort({ flightOrder: 1, name: 1 })
      .lean();

    const questionStats = await QuestionModel.aggregate([
      {
        $match: {
          level: { $in: [...HSK_LEVELS] },
        },
      },
      {
        $group: {
          _id: {
            region: "$region",
            level: "$level",
            isActive: "$isActive",
          },
          count: { $sum: 1 },
        },
      },
    ]);

    const regionStatsMap = new Map<
      string,
      {
        levels: CoverageLevelMap;
        activeLevels: CoverageLevelMap;
        total: number;
        activeTotal: number;
        inactiveTotal: number;
      }
    >();

    for (const stat of questionStats) {
      const regionId = String(stat?._id?.region ?? "");
      const level = Number(stat?._id?.level);
      const isActive = stat?._id?.isActive !== false;
      const count = Number(stat?.count ?? 0);

      if (!regionId || !HSK_LEVELS.includes(level as HSKLevel)) {
        continue;
      }

      if (!regionStatsMap.has(regionId)) {
        regionStatsMap.set(regionId, {
          levels: createEmptyLevels(),
          activeLevels: createEmptyLevels(),
          total: 0,
          activeTotal: 0,
          inactiveTotal: 0,
        });
      }

      const stats = regionStatsMap.get(regionId);

      if (!stats) {
        continue;
      }

      const typedLevel = level as HSKLevel;

      stats.levels[typedLevel] += count;
      stats.total += count;

      if (isActive) {
        stats.activeLevels[typedLevel] += count;
        stats.activeTotal += count;
      } else {
        stats.inactiveTotal += count;
      }
    }

    const coverage: CoverageRegionItem[] = regions.map((region) => {
      const regionId = String(region._id);
      const stats = regionStatsMap.get(regionId);
      const activeLevels = stats?.activeLevels ?? createEmptyLevels();

      const missingLevels = HSK_LEVELS.filter(
        (level) => activeLevels[level] === 0,
      );

      const insufficientLevels = HSK_LEVELS.filter(
        (level) =>
          activeLevels[level] > 0 &&
          activeLevels[level] < MIN_QUESTIONS_PER_LEVEL,
      );

      const readyLevels = HSK_LEVELS.filter(
        (level) => activeLevels[level] >= MIN_QUESTIONS_PER_LEVEL,
      );

      return {
        regionId,
        regionName: region.name ?? "",
        chineseName: region.chineseName ?? "",
        pinyin: region.pinyin ?? "",
        slug: region.slug ?? "",
        isActive: region.isActive !== false,
        levels: activeLevels,
        total: stats?.total ?? 0,
        activeTotal: stats?.activeTotal ?? 0,
        inactiveTotal: stats?.inactiveTotal ?? 0,
        missingLevels,
        insufficientLevels,
        readyLevels,
        isFullyReady: readyLevels.length === HSK_LEVELS.length,
      };
    });

    const totalRegions = coverage.length;
    const activeRegions = coverage.filter((item) => item.isActive).length;
    const inactiveRegions = totalRegions - activeRegions;

    const fullyReadyRegions = coverage.filter(
      (item) => item.isFullyReady,
    ).length;

    const regionsMissingQuestions = coverage.filter(
      (item) => item.missingLevels.length > 0,
    ).length;

    const regionsInsufficient = coverage.filter(
      (item) => item.insufficientLevels.length > 0,
    ).length;

    const totalQuestions = coverage.reduce(
      (total, item) => total + item.total,
      0,
    );

    const totalActiveQuestions = coverage.reduce(
      (total, item) => total + item.activeTotal,
      0,
    );

    const totalInactiveQuestions = coverage.reduce(
      (total, item) => total + item.inactiveTotal,
      0,
    );

    const totalsByLevel = createEmptyLevels();

    for (const item of coverage) {
      for (const level of HSK_LEVELS) {
        totalsByLevel[level] += item.levels[level];
      }
    }

    const totalRequiredCells = activeRegions * HSK_LEVELS.length;

    const readyCells = coverage
      .filter((item) => item.isActive)
      .reduce((total, item) => total + item.readyLevels.length, 0);

    const coveragePercent =
      totalRequiredCells > 0
        ? Math.round((readyCells / totalRequiredCells) * 100)
        : 0;

    /*
     * Tổng tài khoản và lịch sử đăng nhập theo kỳ.
     */
    const totalAccounts = await UserModel.countDocuments({});

    const loginRows = await UserModel.aggregate([
      { $unwind: "$loginActivity" },
      {
        $match: {
          "loginActivity.dateKey": {
            $gte: startDateKey,
            $lte: endDateKey,
          },
        },
      },
      {
        $group: {
          _id: {
            userId: "$_id",
            bucket: {
              $substrBytes: ["$loginActivity.dateKey", 0, 10],
            },
          },
          count: {
            $sum: { $ifNull: ["$loginActivity.count", 1] },
          },
        },
      },
      {
        $group: {
          _id: "$_id.bucket",
          logins: { $sum: "$count" },
        },
      },
    ]);

    const activeAccountRows = await UserModel.aggregate([
      { $unwind: "$loginActivity" },
      {
        $match: {
          "loginActivity.dateKey": {
            $gte: startDateKey,
            $lte: endDateKey,
          },
        },
      },
      { $group: { _id: "$_id" } },
      { $count: "count" },
    ]);

    const registrationRows = await UserModel.aggregate([
      {
        $match: {
          createdAt: { $gte: startAt, $lte: endAt },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              date: "$createdAt",
              format: dateFormat,
              timezone: TIME_ZONE,
            },
          },
          count: { $sum: 1 },
        },
      },
    ]);

    /*
     * Lượt xem và khách truy cập.
     */
    const pageViewCollection =
      mongoose.connection.collection("pageviewevents");

    const pageViewRows = await pageViewCollection
      .aggregate([
        {
          $match: {
            viewedAt: { $gte: startAt, $lte: endAt },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                date: "$viewedAt",
                format: dateFormat,
                timezone: TIME_ZONE,
              },
            },
            views: { $sum: 1 },
          },
        },
      ])
      .toArray();

    const uniqueVisitorRows = await pageViewCollection
      .aggregate([
        {
          $match: {
            viewedAt: { $gte: startAt, $lte: endAt },
          },
        },
        { $group: { _id: "$visitorId" } },
        { $count: "count" },
      ])
      .toArray();

    /*
     * Trận hoàn thành theo kỳ.
     */
    const completedMatchFilter = {
      status: "completed",
      completedAt: { $gte: startAt, $lte: endAt },
    };

    const matchRows = await MatchModel.aggregate([
      { $match: completedMatchFilter },
      {
        $group: {
          _id: {
            $dateToString: {
              date: "$completedAt",
              format: dateFormat,
              timezone: TIME_ZONE,
            },
          },
          matches: { $sum: 1 },
        },
      },
    ]);

    /*
     * Câu đúng/sai theo kỳ và theo từng bucket.
     * Bot bị loại khỏi thống kê câu trả lời.
     */
    const answerRows = await MatchModel.aggregate([
      { $match: completedMatchFilter },
      { $unwind: "$players" },
      {
        $match: {
          "players.isBot": { $ne: true },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              date: "$completedAt",
              format: dateFormat,
              timezone: TIME_ZONE,
            },
          },
          correctAnswers: {
            $sum: { $ifNull: ["$players.correctAnswers", 0] },
          },
          wrongAnswers: {
            $sum: { $ifNull: ["$players.wrongAnswers", 0] },
          },
        },
      },
    ]);

    const loginsByBucket = new Map<string, number>();
    for (const row of loginRows) {
      loginsByBucket.set(
        bucketKey(row._id, period),
        Number(row.logins ?? 0),
      );
    }

    const registrationsByBucket = new Map<string, number>();
    for (const row of registrationRows) {
      registrationsByBucket.set(
        bucketKey(row._id, period),
        Number(row.count ?? 0),
      );
    }

    const pageViewsByBucket = new Map<string, number>();
    for (const row of pageViewRows) {
      pageViewsByBucket.set(
        bucketKey(row._id, period),
        Number(row.views ?? 0),
      );
    }

    const matchesByBucket = new Map<string, number>();
    for (const row of matchRows) {
      matchesByBucket.set(
        bucketKey(row._id, period),
        Number(row.matches ?? 0),
      );
    }

    const answersByBucket = new Map<
      string,
      { correctAnswers: number; wrongAnswers: number }
    >();

    for (const row of answerRows) {
      answersByBucket.set(bucketKey(row._id, period), {
        correctAnswers: Number(row.correctAnswers ?? 0),
        wrongAnswers: Number(row.wrongAnswers ?? 0),
      });
    }

    const chart = buckets.map((bucket) => {
      const answers = answersByBucket.get(bucket.key);

      return {
        key: bucket.key,
        label: bucket.label,
        logins: loginsByBucket.get(bucket.key) ?? 0,
        newAccounts: registrationsByBucket.get(bucket.key) ?? 0,
        pageViews: pageViewsByBucket.get(bucket.key) ?? 0,
        matches: matchesByBucket.get(bucket.key) ?? 0,
        correctAnswers: answers?.correctAnswers ?? 0,
        wrongAnswers: answers?.wrongAnswers ?? 0,
      };
    });

    const correctAnswers = chart.reduce(
      (total, item) => total + item.correctAnswers,
      0,
    );

    const wrongAnswers = chart.reduce(
      (total, item) => total + item.wrongAnswers,
      0,
    );

    const totalAnswers = correctAnswers + wrongAnswers;

    const analytics = {
      period,
      timeZone: TIME_ZONE,
      startDate: startDateKey,
      endDate: endDateKey,
      summary: {
        totalAccounts,
        activeAccounts: Number(activeAccountRows[0]?.count ?? 0),
        loginCount: chart.reduce((total, item) => total + item.logins, 0),
        newAccounts: chart.reduce(
          (total, item) => total + item.newAccounts,
          0,
        ),
        pageViews: chart.reduce((total, item) => total + item.pageViews, 0),
        uniqueVisitors: Number(uniqueVisitorRows[0]?.count ?? 0),
        completedMatches: chart.reduce(
          (total, item) => total + item.matches,
          0,
        ),
        correctAnswers,
        wrongAnswers,
        totalAnswers,
        answerAccuracy:
          totalAnswers > 0
            ? Math.round((correctAnswers / totalAnswers) * 100)
            : 0,
      },
      chart,
    };

    return NextResponse.json(
      {
        success: true,
        data: coverage,
        summary: {
          minQuestionsPerLevel: MIN_QUESTIONS_PER_LEVEL,
          totalRegions,
          activeRegions,
          inactiveRegions,
          fullyReadyRegions,
          regionsMissingQuestions,
          regionsInsufficient,
          totalQuestions,
          totalActiveQuestions,
          totalInactiveQuestions,
          totalsByLevel,
          totalRequiredCells,
          readyCells,
          coveragePercent,
        },
        analytics,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error) {
    console.error("GET /api/admin/question-coverage:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Không thể tải thống kê admin.",
      },
      { status: 500 },
    );
  }
}