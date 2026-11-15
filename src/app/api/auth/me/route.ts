import { NextResponse } from "next/server";
import mongoose, { model, models, Schema } from "mongoose";

import { getAuthenticatedUserId } from "@/lib/auth";
import connectMongoDB from "@/lib/mongodb";

import PlayerStatsModel from "@/models/PlayerStats";
import UserModel from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Lưu từng lượt xem trang.
 *
 * Schema đặt trong file route hiện có để không cần
 * tạo thêm file model riêng.
 */
interface PageViewEventData {
  visitorId: string;
  userId: mongoose.Types.ObjectId | null;
  path: string;
  viewedAt: Date;
}

const pageViewEventSchema = new Schema<PageViewEventData>(
  {
    visitorId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    path: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    viewedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    versionKey: false,
    collection: "pageviewevents",
  },
);

pageViewEventSchema.index({ viewedAt: -1 });
pageViewEventSchema.index({ visitorId: 1, viewedAt: -1 });
pageViewEventSchema.index({ userId: 1, viewedAt: -1 });

const PageViewEventModel =
  models.PageViewEvent ||
  model<PageViewEventData>("PageViewEvent", pageViewEventSchema);

/**
 * POST /api/auth/me
 *
 * Ghi nhận một lượt xem trang.
 * Người chưa đăng nhập vẫn được tính bằng visitorId ẩn danh.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    if (body?.action !== "page-view") {
      return NextResponse.json(
        {
          success: false,
          message: "Loại sự kiện không hợp lệ.",
        },
        { status: 400 },
      );
    }

    const path =
      typeof body.path === "string" ? body.path.trim() : "";

    const visitorId =
      typeof body.visitorId === "string"
        ? body.visitorId.trim()
        : "";

    if (
      !path.startsWith("/") ||
      path.startsWith("//") ||
      path.length > 500 ||
      !visitorId ||
      visitorId.length > 120
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Thông tin lượt xem không hợp lệ.",
        },
        { status: 400 },
      );
    }

    // Không ghi nhận trang quản trị hoặc đường dẫn API.
    if (
      path.startsWith("/admin") ||
      path.startsWith("/tintech-admin") ||
      path.startsWith("/api")
    ) {
      return NextResponse.json(
        { success: true, ignored: true },
        { status: 200 },
      );
    }

    await connectMongoDB();

    let userId: mongoose.Types.ObjectId | null = null;

    try {
      const authenticatedUserId = await getAuthenticatedUserId();

      if (
        authenticatedUserId &&
        mongoose.Types.ObjectId.isValid(authenticatedUserId)
      ) {
        userId = new mongoose.Types.ObjectId(authenticatedUserId);
      }
    } catch {
      // Lượt xem ẩn danh vẫn được lưu nếu người dùng chưa đăng nhập.
    }

    await PageViewEventModel.create({
      visitorId,
      userId,
      path,
      viewedAt: new Date(),
    });

    return NextResponse.json(
      { success: true },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("POST /api/auth/me page-view:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Không thể ghi nhận lượt xem.",
      },
      { status: 500 },
    );
  }
}

/**
 * GET /api/auth/me
 *
 * Lấy thông tin tài khoản và thống kê người chơi hiện tại.
 */
export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();

    if (!userId) {
      return NextResponse.json(
        {
          success: true,
          authenticated: false,
          user: null,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    await connectMongoDB();

    const user = await UserModel.findOne({
      _id: userId,
      isActive: { $ne: false },
      status: { $nin: ["blocked", "inactive"] },
    })
      .select(
        "_id name username email phone role lastLoginAt createdAt",
      )
      .lean();

    if (!user) {
      return NextResponse.json(
        {
          success: true,
          authenticated: false,
          user: null,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    const stats = await PlayerStatsModel.findOne({
      user: user._id,
    }).lean();

    return NextResponse.json(
      {
        success: true,
        authenticated: true,
        user: {
          id: String(user._id),
          name: user.name ?? user.username ?? "Người chơi",
          username: user.username ?? "",
          email: user.email ?? "",
          phone: user.phone ?? "",
          role: user.role ?? "user",

          gamesPlayed: stats?.totalMatches ?? 0,
          totalMatches: stats?.totalMatches ?? 0,
          wins: stats?.wins ?? 0,
          losses: stats?.losses ?? 0,
          draws: stats?.draws ?? 0,
          correctAnswers: stats?.correctAnswers ?? 0,
          wrongAnswers: stats?.wrongAnswers ?? 0,
          totalScore: stats?.totalScore ?? 0,
          totalTime: stats?.totalTime ?? 0,
          bestScore: stats?.bestScore ?? 0,
          currentWinStreak: stats?.currentWinStreak ?? 0,
          bestWinStreak: stats?.bestWinStreak ?? 0,

          modeStats: stats?.modeStats ?? {
            "1v1": {
              matches: 0,
              wins: 0,
              losses: 0,
              draws: 0,
              correctAnswers: 0,
              wrongAnswers: 0,
              totalScore: 0,
              totalTime: 0,
            },
            "3v3": {
              matches: 0,
              wins: 0,
              losses: 0,
              draws: 0,
              correctAnswers: 0,
              wrongAnswers: 0,
              totalScore: 0,
              totalTime: 0,
            },
            "5v5": {
              matches: 0,
              wins: 0,
              losses: 0,
              draws: 0,
              correctAnswers: 0,
              wrongAnswers: 0,
              totalScore: 0,
              totalTime: 0,
            },
            bot: {
              matches: 0,
              wins: 0,
              losses: 0,
              draws: 0,
              correctAnswers: 0,
              wrongAnswers: 0,
              totalScore: 0,
              totalTime: 0,
            },
          },

          lastPlayedAt: stats?.lastPlayedAt ?? null,
          lastLoginAt: user.lastLoginAt ?? null,
          createdAt: user.createdAt ?? null,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error) {
    console.error("GET /api/auth/me:", error);

    return NextResponse.json(
      {
        success: false,
        authenticated: false,
        user: null,
        message: "Không thể tải thông tin tài khoản.",
      },
      { status: 500 },
    );
  }
}