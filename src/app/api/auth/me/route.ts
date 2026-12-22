import { NextResponse } from "next/server";

import mongoose, {
  model,
  models,
  Schema,
  type Model,
} from "mongoose";

import { getAuthenticatedUserId } from "@/lib/auth";
import connectMongoDB from "@/lib/mongodb";

import PlayerStatsModel from "@/models/PlayerStats";
import UserModel from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Header chung cho các phản hồi API.
 */
const NO_STORE_HEADERS = {
  "Cache-Control":
    "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

/**
 * Dữ liệu của một lượt xem trang.
 */
interface PageViewEventData {
  visitorId: string;
  userId: mongoose.Types.ObjectId | null;
  path: string;
  viewedAt: Date;
}

/**
 * Schema ghi nhận lượt xem trang.
 */
const pageViewEventSchema =
  new Schema<PageViewEventData>(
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

pageViewEventSchema.index({
  viewedAt: -1,
});

pageViewEventSchema.index({
  visitorId: 1,
  viewedAt: -1,
});

pageViewEventSchema.index({
  userId: 1,
  viewedAt: -1,
});

/**
 * Sử dụng model đã được tạo nếu Next.js đang giữ model
 * trong bộ nhớ khi chạy development.
 */
const PageViewEventModel: Model<PageViewEventData> =
  (models.PageViewEvent as
    | Model<PageViewEventData>
    | undefined) ??
  model<PageViewEventData>(
    "PageViewEvent",
    pageViewEventSchema,
  );

/**
 * Kiểm tra đường dẫn có phải trang không được ghi nhận hay không.
 */
function shouldIgnorePath(path: string): boolean {
  return (
    path === "/admin" ||
    path.startsWith("/admin/") ||
    path === "/tintech-admin" ||
    path.startsWith("/tintech-admin/") ||
    path === "/api" ||
    path.startsWith("/api/")
  );
}

/**
 * Chuyển ID người dùng thành MongoDB ObjectId.
 */
function toObjectId(
  value: string | null | undefined,
): mongoose.Types.ObjectId | null {
  if (
    !value ||
    !mongoose.Types.ObjectId.isValid(value)
  ) {
    return null;
  }

  return new mongoose.Types.ObjectId(value);
}

/**
 * Tạo dữ liệu thống kê mặc định cho từng chế độ.
 */
function createDefaultModeStats() {
  return {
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
  };
}

/**
 * POST /api/auth/me
 *
 * Ghi nhận một lượt xem trang.
 * Người chưa đăng nhập vẫn được tính bằng visitorId ẩn danh.
 */
export async function POST(request: Request) {
  try {
    const body: unknown = await request
      .json()
      .catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Dữ liệu gửi lên không hợp lệ.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        },
      );
    }

    const payload = body as Record<string, unknown>;

    if (payload.action !== "page-view") {
      return NextResponse.json(
        {
          success: false,
          message: "Loại sự kiện không hợp lệ.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        },
      );
    }

    const path =
      typeof payload.path === "string"
        ? payload.path.trim()
        : "";

    const visitorId =
      typeof payload.visitorId === "string"
        ? payload.visitorId.trim()
        : "";

    const isValidPath =
      path.startsWith("/") &&
      !path.startsWith("//") &&
      path.length <= 500;

    const isValidVisitorId =
      visitorId.length > 0 &&
      visitorId.length <= 120;

    if (!isValidPath || !isValidVisitorId) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Thông tin lượt xem không hợp lệ.",
        },
        {
          status: 400,
          headers: NO_STORE_HEADERS,
        },
      );
    }

    /**
     * Không ghi nhận trang quản trị hoặc API.
     */
    if (shouldIgnorePath(path)) {
      return NextResponse.json(
        {
          success: true,
          ignored: true,
        },
        {
          status: 200,
          headers: NO_STORE_HEADERS,
        },
      );
    }

    await connectMongoDB();

    let userId: mongoose.Types.ObjectId | null =
      null;

    try {
      const authenticatedUserId =
        await getAuthenticatedUserId();

      userId = toObjectId(authenticatedUserId);
    } catch (authenticationError) {
      /**
       * Không làm hỏng việc ghi nhận lượt xem nếu
       * người dùng chưa đăng nhập hoặc cookie không hợp lệ.
       */
      console.warn(
        "Không lấy được người dùng cho lượt xem:",
        authenticationError,
      );
    }

    await PageViewEventModel.create({
      visitorId,
      userId,
      path,
      viewedAt: new Date(),
    });

    return NextResponse.json(
      {
        success: true,
        ignored: false,
      },
      {
        status: 201,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    console.error(
      "POST /api/auth/me page-view:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Không thể ghi nhận lượt xem.",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      },
    );
  }
}

/**
 * GET /api/auth/me
 *
 * Lấy thông tin tài khoản và thống kê
 * của người chơi hiện tại.
 */
export async function GET() {
  try {
    const authenticatedUserId =
      await getAuthenticatedUserId();

    if (
      !authenticatedUserId ||
      !mongoose.Types.ObjectId.isValid(
        authenticatedUserId,
      )
    ) {
      return NextResponse.json(
        {
          success: true,
          authenticated: false,
          user: null,
        },
        {
          status: 200,
          headers: NO_STORE_HEADERS,
        },
      );
    }

    await connectMongoDB();

    const user = await UserModel.findOne({
      _id: authenticatedUserId,

      isActive: {
        $ne: false,
      },

      status: {
        $nin: ["blocked", "inactive"],
      },
    })
      .select(
        [
          "_id",
          "name",
          "username",
          "email",
          "phone",
          "role",
          "lastLoginAt",
          "createdAt",
        ].join(" "),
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
          headers: NO_STORE_HEADERS,
        },
      );
    }

    const stats =
      await PlayerStatsModel.findOne({
        user: user._id,
      }).lean();

    const modeStats =
      stats?.modeStats ??
      createDefaultModeStats();

    return NextResponse.json(
      {
        success: true,
        authenticated: true,

        user: {
          id: String(user._id),

          name:
            user.name ??
            user.username ??
            "Người chơi",

          username: user.username ?? "",
          email: user.email ?? "",
          phone: user.phone ?? "",
          role: user.role ?? "user",

          gamesPlayed:
            stats?.totalMatches ?? 0,

          totalMatches:
            stats?.totalMatches ?? 0,

          wins: stats?.wins ?? 0,
          losses: stats?.losses ?? 0,
          draws: stats?.draws ?? 0,

          correctAnswers:
            stats?.correctAnswers ?? 0,

          wrongAnswers:
            stats?.wrongAnswers ?? 0,

          totalScore:
            stats?.totalScore ?? 0,

          totalTime:
            stats?.totalTime ?? 0,

          bestScore:
            stats?.bestScore ?? 0,

          currentWinStreak:
            stats?.currentWinStreak ?? 0,

          bestWinStreak:
            stats?.bestWinStreak ?? 0,

          modeStats,

          lastPlayedAt:
            stats?.lastPlayedAt ?? null,

          lastLoginAt:
            user.lastLoginAt ?? null,

          createdAt:
            user.createdAt ?? null,
        },
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (error) {
    console.error("GET /api/auth/me:", error);

    return NextResponse.json(
      {
        success: false,
        authenticated: false,
        user: null,
        message:
          "Không thể tải thông tin tài khoản.",
      },
      {
        status: 500,
        headers: NO_STORE_HEADERS,
      },
    );
  }
}