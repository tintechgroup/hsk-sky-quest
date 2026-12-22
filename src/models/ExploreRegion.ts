import mongoose, { Schema, model, models } from "mongoose";

export interface ExploreQuestionData {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ExploreStickerData {
  id: string;
  type: "info" | "quiz";
  title: string;
  icon: string;
  content: string;
  questions: ExploreQuestionData[];
  isActive: boolean;
}

export interface ExploreRegionData {
  name: string;
  chineseName: string;
  pinyin: string;
  slug: string;

  /**
   * Tọa độ địa lý thực tế.
   *
   * mapX: Kinh độ (Longitude).
   * Không giới hạn giá trị, chỉ yêu cầu số hữu hạn.
   *
   * mapY: Vĩ độ (Latitude).
   * Không giới hạn giá trị, chỉ yêu cầu số hữu hạn.
   *
   * Không sử dụng tọa độ phần trăm 0–100.
   */
  mapX: number;
  mapY: number;

  color: string;
  stickers: ExploreStickerData[];
  isActive: boolean;
}

/**
 * Giới hạn tọa độ địa lý hợp lệ.
 */
const LONGITUDE_MIN = -180;
const LONGITUDE_MAX = 180;

const LATITUDE_MIN = -90;
const LATITUDE_MAX = 90;

/**
 * Tọa độ mặc định tại khu vực
 * miền trung Trung Quốc.
 */
const DEFAULT_LONGITUDE = 104.1954;
const DEFAULT_LATITUDE = 35.8617;

/**
 * Schema câu hỏi trắc nghiệm.
 */
const ExploreQuestionSchema = new Schema<ExploreQuestionData>(
  {
    id: {
      type: String,
      required: true,
      default: () => new mongoose.Types.ObjectId().toString(),
    },

    question: {
      type: String,
      default: "",
      trim: true,
    },

    options: {
      type: [String],
      default: ["", "", "", ""],
    },

    correctIndex: {
      type: Number,
      default: 0,
      min: 0,
      max: 3,
    },

    explanation: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    _id: false,
  },
);

/**
 * Schema sticker nội dung và trắc nghiệm.
 */
const ExploreStickerSchema = new Schema<ExploreStickerData>(
  {
    id: {
      type: String,
      required: true,
      default: () => new mongoose.Types.ObjectId().toString(),
    },

    type: {
      type: String,
      enum: ["info", "quiz"],
      required: true,
      default: "info",
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    icon: {
      type: String,
      required: true,
      trim: true,
    },

    content: {
      type: String,
      default: "",
      trim: true,
    },

    questions: {
      type: [ExploreQuestionSchema],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    _id: false,
  },
);

/**
 * Schema tỉnh thành trong phần
 * Khám phá Trung Quốc.
 */
const ExploreRegionSchema = new Schema<ExploreRegionData>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    chineseName: {
      type: String,
      default: "",
      trim: true,
    },

    pinyin: {
      type: String,
      default: "",
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },

    /**
     * Kinh độ địa lý thực tế.
     *
     * Ví dụ:
     * Bắc Kinh: 116.4074
     * Thiên Tân: 117.2000
     * Thượng Hải: 121.4737
     */
    mapX: {
      type: Number,

      required: [
        true,
        "Kinh độ là bắt buộc.",
      ],

      

      

      default: DEFAULT_LONGITUDE,

      validate: {
        validator(value: number) {
          return Number.isFinite(value);
        },

        message: "Kinh độ phải là một số hợp lệ.",
      },
    },

    /**
     * Vĩ độ địa lý thực tế.
     *
     * Ví dụ:
     * Bắc Kinh: 39.9042
     * Thiên Tân: 39.1333
     * Thượng Hải: 31.2304
     */
    mapY: {
      type: Number,

      required: [
        true,
        "Vĩ độ là bắt buộc.",
      ],

      

      

      default: DEFAULT_LATITUDE,

      validate: {
        validator(value: number) {
          return Number.isFinite(value);
        },

        message: "Vĩ độ phải là một số hợp lệ.",
      },
    },

    color: {
      type: String,
      default: "#34d399",
      trim: true,
    },

    stickers: {
      type: [ExploreStickerSchema],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,

    // Giữ nguyên collection MongoDB hiện tại.
    collection: "exploreregions",
  },
);

/**
 * Kiểm tra schema đã được cache bởi Mongoose.
 */
type NestedSchemaPath = mongoose.SchemaType & {
  schema?: mongoose.Schema;
};

type NumberSchemaPath = mongoose.SchemaType & {
  options: {
    min?: number | [number, string];
    max?: number | [number, string];
    default?: number;
  };
};

const cachedExploreRegionModel = models.ExploreRegion as
  | mongoose.Model<ExploreRegionData>
  | undefined;

/**
 * Kiểm tra cấu trúc sticker.
 */
const cachedStickerPath = cachedExploreRegionModel?.schema.path(
  "stickers",
) as NestedSchemaPath | undefined;

const cachedStickerSchema = cachedStickerPath?.schema;

const cachedQuestionsPath = cachedStickerSchema?.path(
  "questions",
) as NestedSchemaPath | undefined;

const cachedQuestionSchema = cachedQuestionsPath?.schema;

const cachedModelHasStickerSchema = Boolean(
  cachedStickerSchema?.path("id") &&
    cachedStickerSchema.path("type") &&
    cachedStickerSchema.path("title") &&
    cachedStickerSchema.path("icon") &&
    cachedStickerSchema.path("content") &&
    cachedStickerSchema.path("questions") &&
    cachedStickerSchema.path("isActive") &&
    cachedQuestionSchema?.path("id") &&
    cachedQuestionSchema.path("question") &&
    cachedQuestionSchema.path("options") &&
    cachedQuestionSchema.path("correctIndex") &&
    cachedQuestionSchema.path("explanation"),
);

/**
 * Lấy giá trị giới hạn của schema.
 */
function getNumericLimit(
  value: number | [number, string] | undefined,
): number | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

/**
 * Kiểm tra schema tọa độ đã được cập nhật chưa.
 *
 * Tránh Next.js sử dụng lại model cũ
 * có giới hạn tọa độ từ 0 đến 100.
 */
const cachedMapXPath = cachedExploreRegionModel?.schema.path(
  "mapX",
) as NumberSchemaPath | undefined;

const cachedMapYPath = cachedExploreRegionModel?.schema.path(
  "mapY",
) as NumberSchemaPath | undefined;

const cachedModelHasGeographicCoordinates = Boolean(
  cachedMapXPath &&
    cachedMapYPath &&
    cachedMapXPath.options.min === undefined &&
    cachedMapXPath.options.max === undefined &&
    cachedMapYPath.options.min === undefined &&
    cachedMapYPath.options.max === undefined
);

/**
 * Xóa model cũ khỏi cache nếu schema chưa đúng.
 *
 * Chỉ xóa model đã biên dịch trong bộ nhớ.
 * Không xóa collection hoặc dữ liệu MongoDB.
 */
if (
  cachedExploreRegionModel &&
  (
    !cachedModelHasStickerSchema ||
    !cachedModelHasGeographicCoordinates
  )
) {
  mongoose.deleteModel("ExploreRegion");
}

/**
 * Khởi tạo model.
 */
const ExploreRegionModel =
  (models.ExploreRegion as
    | mongoose.Model<ExploreRegionData>
    | undefined) ??
  model<ExploreRegionData>(
    "ExploreRegion",
    ExploreRegionSchema,
  );

export default ExploreRegionModel;