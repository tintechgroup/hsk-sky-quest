import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { isAuthenticatedAdmin } from "@/lib/auth";
import connectMongoDB from "@/lib/mongodb";

import ExploreRegionModel, {
  type ExploreStickerData,
} from "@/models/ExploreRegion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Giới hạn tọa độ địa lý thực tế.
 */
const LONGITUDE_MIN = -180;
const LONGITUDE_MAX = 180;

const LATITUDE_MIN = -90;
const LATITUDE_MAX = 90;

const DEFAULT_LONGITUDE = 104.1954;
const DEFAULT_LATITUDE = 35.8617;

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface QuestionInput {
  id?: unknown;
  question?: unknown;
  options?: unknown;
  correctIndex?: unknown;
  explanation?: unknown;
}

interface StickerInput {
  id?: unknown;
  type?: unknown;
  title?: unknown;
  icon?: unknown;
  image?: unknown;
  content?: unknown;
  questions?: unknown;
  isActive?: unknown;
}

interface RegionInput {
  name?: unknown;
  chineseName?: unknown;
  pinyin?: unknown;
  slug?: unknown;
  mapX?: unknown;
  mapY?: unknown;
  color?: unknown;
  stickers?: unknown;
  isActive?: unknown;
}

/**
 * Chuẩn hóa chuỗi.
 */
function text(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

/**
 * Tạo ID cho sticker và câu hỏi.
 */
function makeId(value: unknown): string {
  return (
    text(value) ||
    new mongoose.Types.ObjectId().toString()
  );
}

/**
 * Tạo slug.
 */
function createSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Kiểm tra màu HEX.
 */
function validColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

/**
 * Kiểm tra lỗi trùng dữ liệu MongoDB.
 */
function isDuplicateKeyError(
  error: unknown,
): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

/**
 * Chuyển tọa độ thành số.
 *
 * Không chấp nhận chuỗi rỗng,
 * null, boolean hoặc số không hợp lệ.
 */
function parseCoordinate(
  value: unknown,
): number {
  if (typeof value === "number") {
    return value;
  }

  if (
    typeof value === "string" &&
    value.trim() !== ""
  ) {
    return Number(value);
  }

  return Number.NaN;
}

/**
 * Kiểm tra kinh độ địa lý.
 */
function isValidLongitude(value: number): boolean {
  return Number.isFinite(value);
}

/**
 * Kiểm tra vĩ độ địa lý.
 */
function isValidLatitude(value: number): boolean {
  return Number.isFinite(value);
}

/**
 * Chuẩn hóa dữ liệu tỉnh trả về frontend.
 *
 * Không ép tọa độ về khoảng 0–100.
 */
function serializeRegion(value: unknown) {
  if (!value || typeof value !== "object") {
    return null;
  }

  const region = value as Record<string, unknown>;

  const rawStickers = Array.isArray(region.stickers)
    ? region.stickers
    : [];

  const longitude = parseCoordinate(region.mapX);
  const latitude = parseCoordinate(region.mapY);

  return {
    id: String(region._id ?? region.id ?? ""),

    name: text(region.name),

    chineseName: text(region.chineseName),

    pinyin: text(region.pinyin),

    slug: text(region.slug),

    /**
     * Giữ nguyên tọa độ đã lưu.
     *
     * mapX: Kinh độ.
     * mapY: Vĩ độ.
     */
    mapX: Number.isFinite(longitude)
      ? longitude
      : DEFAULT_LONGITUDE,

    mapY: Number.isFinite(latitude)
      ? latitude
      : DEFAULT_LATITUDE,

    color: text(region.color) || "#34d399",

    isActive: region.isActive !== false,

    stickers: rawStickers.map((value) => {
      const sticker =
        value && typeof value === "object"
          ? (value as Record<string, unknown>)
          : {};

      const rawQuestions = Array.isArray(
        sticker.questions,
      )
        ? sticker.questions
        : [];

      return {
        id: text(sticker.id),

        type:
          sticker.type === "quiz"
            ? "quiz"
            : "info",

        title: text(sticker.title),

        icon: text(sticker.icon),

        content: text(sticker.content),

        isActive: sticker.isActive !== false,

        questions: rawQuestions.map((value) => {
          const question =
            value && typeof value === "object"
              ? (value as Record<string, unknown>)
              : {};

          return {
            id: text(question.id),

            question: text(question.question),

            options: Array.isArray(question.options)
              ? question.options
                  .map(text)
                  .slice(0, 4)
              : ["", "", "", ""],

            correctIndex: Math.max(
              0,
              Math.min(
                3,
                Number(question.correctIndex) || 0,
              ),
            ),

            explanation: text(
              question.explanation,
            ),
          };
        }),
      };
    }),
  };
}

/**
 * Kiểm tra và chuẩn hóa danh sách sticker.
 */
function cleanStickers(
  value: unknown,
): ExploreStickerData[] {
  if (!Array.isArray(value)) {
    throw new Error(
      "Danh sách sticker không hợp lệ.",
    );
  }

  return value.map((item, stickerIndex) => {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item)
    ) {
      throw new Error(
        `Sticker thứ ${stickerIndex + 1} không hợp lệ.`,
      );
    }

    const sticker = item as StickerInput;

    const type: ExploreStickerData["type"] =
      sticker.type === "quiz"
        ? "quiz"
        : "info";

    const title = text(sticker.title);

    const icon =
      text(sticker.icon) ||
      text(sticker.image);

    if (!title) {
      throw new Error(
        `Sticker thứ ${stickerIndex + 1} chưa có tên.`,
      );
    }

    if (!icon) {
      throw new Error(
        `Sticker “${title}” chưa có ảnh.`,
      );
    }

    const questions =
      type === "quiz"
        ? Array.isArray(sticker.questions)
          ? sticker.questions.map(
              (questionValue, questionIndex) => {
                if (
                  !questionValue ||
                  typeof questionValue !== "object" ||
                  Array.isArray(questionValue)
                ) {
                  throw new Error(
                    `Câu ${questionIndex + 1} của sticker “${title}” không hợp lệ.`,
                  );
                }

                const question =
                  questionValue as QuestionInput;

                const options = Array.isArray(
                  question.options,
                )
                  ? question.options
                      .map(text)
                      .slice(0, 4)
                  : [];

                if (!text(question.question)) {
                  throw new Error(
                    `Câu ${questionIndex + 1} của sticker “${title}” đang trống.`,
                  );
                }

                if (
                  options.length !== 4 ||
                  options.some(
                    (option) => !option,
                  )
                ) {
                  throw new Error(
                    `Câu ${questionIndex + 1} của sticker “${title}” cần đủ bốn đáp án.`,
                  );
                }

                const correctIndex = Number(
                  question.correctIndex,
                );

                if (
                  !Number.isInteger(correctIndex) ||
                  correctIndex < 0 ||
                  correctIndex > 3
                ) {
                  throw new Error(
                    `Đáp án đúng của câu ${questionIndex + 1} không hợp lệ.`,
                  );
                }

                return {
                  id: makeId(question.id),

                  question: text(
                    question.question,
                  ),

                  options,

                  correctIndex,

                  explanation: text(
                    question.explanation,
                  ),
                };
              },
            )
          : []
        : [];

    if (
      type === "quiz" &&
      questions.length === 0
    ) {
      throw new Error(
        `Sticker “${title}” cần có ít nhất một câu hỏi.`,
      );
    }

    const content =
      type === "info"
        ? text(sticker.content)
        : "";

    if (type === "info" && !content) {
      throw new Error(
        `Sticker nội dung “${title}” chưa có nội dung chat.`,
      );
    }

    return {
      id: makeId(sticker.id),
      type,
      title,
      icon,
      content,
      questions,
      isActive: sticker.isActive !== false,
    };
  });
}

/**
 * Kiểm tra quyền Admin.
 */
async function isAdminRequest(): Promise<boolean> {
  try {
    return await isAuthenticatedAdmin();
  } catch {
    return false;
  }
}

/**
 * Đọc JSON từ request.
 */
async function parseJson(
  request: Request,
): Promise<RegionInput> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new Error(
      "Dữ liệu JSON gửi lên không hợp lệ.",
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    throw new Error(
      "Dữ liệu tỉnh không hợp lệ.",
    );
  }

  return body as RegionInput;
}

/**
 * PUT /api/explore-regions/[id]
 *
 * Cập nhật tỉnh và danh sách sticker.
 *
 * Hỗ trợ tọa độ địa lý thực tế,
 * không còn giới hạn từ 0 đến 100.
 */
export async function PUT(
  request: Request,
  context: RouteContext,
) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Bạn không có quyền cập nhật tỉnh.",
        },
        {
          status: 403,
        },
      );
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Mã tỉnh không hợp lệ.",
        },
        {
          status: 400,
        },
      );
    }

    const body = await parseJson(request);

    const name = text(body.name);

    const slug = createSlug(
      text(body.slug) || name,
    );

    /**
     * Lấy tọa độ địa lý trực tiếp.
     *
     * Không chuyển thành phần trăm.
     * Không làm tròn.
     * Không ép về 100.
     */
    const mapX = parseCoordinate(body.mapX);

    const mapY = parseCoordinate(body.mapY);

    const color =
      text(body.color) || "#34d399";

    if (!name) {
      throw new Error(
        "Tên tỉnh không được để trống.",
      );
    }

    if (!slug) {
      throw new Error(
        "Slug tỉnh không hợp lệ.",
      );
    }

    /**
     * Kiểm tra kinh độ.
     *
     * Cho phép giá trị lớn hơn 100.
     */
    if (!isValidLongitude(mapX)) {
      throw new Error(
        "Tọa độ X phải là một số hợp lệ.",
      );
    }

    /**
     * Kiểm tra vĩ độ.
     */
    if (!isValidLatitude(mapY)) {
      throw new Error(
        "Tọa độ Y phải là một số hợp lệ.",
      );
    }

    if (!validColor(color)) {
      throw new Error(
        "Màu tỉnh phải có dạng #34d399.",
      );
    }

    await connectMongoDB();

    const existing =
      await ExploreRegionModel.findById(id);

    if (!existing) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Không tìm thấy tỉnh khám phá.",
        },
        {
          status: 404,
        },
      );
    }

    /**
     * Kiểm tra slug trùng với tỉnh khác.
     */
    const duplicate =
      await ExploreRegionModel.findOne({
        _id: { $ne: id },
        slug,
      })
        .select("_id")
        .lean();

    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Slug này đã được tỉnh khác sử dụng.",
        },
        {
          status: 409,
        },
      );
    }

    /**
     * Chỉ cập nhật sticker khi request
     * có gửi danh sách sticker.
     *
     * Tránh mất sticker khi chỉ sửa
     * thông tin hoặc tọa độ tỉnh.
     */
    if (body.stickers !== undefined) {
      existing.stickers = cleanStickers(
        body.stickers,
      );
    }

    /**
     * Cập nhật thông tin tỉnh.
     */
    existing.name = name;

    existing.chineseName = text(
      body.chineseName,
    );

    existing.pinyin = text(body.pinyin);

    existing.slug = slug;

    /**
     * Lưu kinh độ và vĩ độ thực tế.
     */
    existing.mapX = mapX;

    existing.mapY = mapY;

    existing.color = color;

    if (body.isActive !== undefined) {
      existing.isActive =
        body.isActive !== false;
    }

    /**
     * Lưu vào MongoDB.
     */
    await existing.save();

    return NextResponse.json(
      {
        success: true,

        message:
          `Đã lưu tỉnh và ${existing.stickers.length} sticker.`,

        data: serializeRegion(
          existing.toObject(),
        ),
      },
      {
        status: 200,

        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return NextResponse.json(
        {
          success: false,
          message: "Slug tỉnh đã tồn tại.",
        },
        {
          status: 409,
        },
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "Không thể cập nhật tỉnh và sticker.";

    const status =
      error instanceof mongoose.Error.ValidationError ||
      message.startsWith("Dữ liệu") ||
      message.startsWith("Tên tỉnh") ||
      message.startsWith("Slug") ||
      message.startsWith("Tọa độ") ||
      message.startsWith("Kinh độ") ||
      message.startsWith("Vĩ độ") ||
      message.startsWith("Màu") ||
      message.startsWith("Sticker") ||
      message.startsWith("Danh sách sticker") ||
      message.startsWith("Câu") ||
      message.startsWith("Đáp án")
        ? 400
        : 500;

    console.error(
      "PUT /api/explore-regions/[id]:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          status === 500
            ? "Không thể cập nhật tỉnh và sticker."
            : message,
      },
      {
        status,
      },
    );
  }
}

/**
 * DELETE /api/explore-regions/[id]
 *
 * Ẩn tỉnh khỏi bản đồ.
 *
 * Không xóa dữ liệu tỉnh,
 * sticker hoặc câu hỏi trong MongoDB.
 */
export async function DELETE(
  _request: Request,
  context: RouteContext,
) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Bạn không có quyền ẩn tỉnh.",
        },
        {
          status: 403,
        },
      );
    }

    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Mã tỉnh không hợp lệ.",
        },
        {
          status: 400,
        },
      );
    }

    await connectMongoDB();

    const region =
      await ExploreRegionModel.findByIdAndUpdate(
        id,
        {
          $set: {
            isActive: false,
          },
        },
        {
          new: true,
        },
      ).lean();

    if (!region) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Không tìm thấy tỉnh khám phá.",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json(
      {
        success: true,

        message: "Đã ẩn tỉnh khỏi bản đồ.",

        data: serializeRegion(region),
      },
      {
        status: 200,

        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error) {
    console.error(
      "DELETE /api/explore-regions/[id]:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message: "Không thể ẩn tỉnh.",
      },
      {
        status: 500,
      },
    );
  }
}