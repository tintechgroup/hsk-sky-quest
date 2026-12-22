import {
  model,
  models,
  Schema,
} from "mongoose";

import type {
  HydratedDocument,
  Model,
} from "mongoose";

export interface ExploreQuestionData {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface RegionData {
  name: string;
  chineseName: string;
  pinyin: string;
  slug: string;

  geography: string;
  culture: string;
  landmark: string;

  exploreInfo: string;
  exploreQuestions: ExploreQuestionData[];

  /**
   * Tọa độ X và Y trên bản đồ.
   *
   * Không giới hạn giá trị nhỏ nhất hoặc lớn nhất.
   * Chỉ yêu cầu giá trị phải là số hợp lệ.
   */
  mapX: number;
  mapY: number;

  /**
   * Thứ tự máy bay đi qua tỉnh.
   */
  flightOrder: number;

  color: string;
  isActive: boolean;
}

export type RegionDocument =
  HydratedDocument<RegionData>;

const regionSchema =
  new Schema<RegionData>(
    {
      name: {
        type: String,
        required: [
          true,
          "Tên tỉnh là bắt buộc.",
        ],
        trim: true,
        index: true,
      },

      chineseName: {
        type: String,
        required: [
          true,
          "Tên tiếng Trung là bắt buộc.",
        ],
        trim: true,
      },

      pinyin: {
        type: String,
        required: [
          true,
          "Pinyin là bắt buộc.",
        ],
        trim: true,
      },

      slug: {
        type: String,
        required: [
          true,
          "Slug là bắt buộc.",
        ],
        trim: true,
        lowercase: true,
        unique: true,
        index: true,
      },

      geography: {
        type: String,
        required: [
          true,
          "Thông tin địa lý là bắt buộc.",
        ],
        trim: true,
      },

      culture: {
        type: String,
        required: [
          true,
          "Thông tin văn hóa là bắt buộc.",
        ],
        trim: true,
      },

      landmark: {
        type: String,
        required: [
          true,
          "Địa danh nổi bật là bắt buộc.",
        ],
        trim: true,
      },

      exploreInfo: {
        type: String,
        default: "",
        trim: true,
      },

      exploreQuestions: {
        type: [
          {
            id: {
              type: String,
              required: [
                true,
                "Mã câu hỏi là bắt buộc.",
              ],
              trim: true,
            },

            question: {
              type: String,
              required: [
                true,
                "Nội dung câu hỏi là bắt buộc.",
              ],
              trim: true,
            },

            options: {
              type: [String],
              required: [
                true,
                "Danh sách lựa chọn là bắt buộc.",
              ],

              validate: {
                validator(
                  options: string[],
                ) {
                  return (
                    Array.isArray(
                      options,
                    ) &&
                    options.length ===
                      4 &&
                    options.every(
                      (option) =>
                        typeof option ===
                          "string" &&
                        option
                          .trim()
                          .length >
                          0,
                    )
                  );
                },

                message:
                  "Mỗi câu hỏi phải có đúng 4 lựa chọn.",
              },
            },

            correctIndex: {
              type: Number,
              required: [
                true,
                "Đáp án đúng là bắt buộc.",
              ],

              min: [
                0,
                "Đáp án đúng nhỏ nhất là 0.",
              ],

              max: [
                3,
                "Đáp án đúng lớn nhất là 3.",
              ],
            },

            explanation: {
              type: String,
              default: "",
              trim: true,
            },
          },
        ],

        default: [],
      },

      /**
       * Tọa độ X.
       *
       * Không có min hoặc max.
       */
      mapX: {
        type: Number,

        required: [
          true,
          "Tọa độ X là bắt buộc.",
        ],

        default: 50,

        validate: {
          validator(
            value: number,
          ) {
            return Number.isFinite(
              value,
            );
          },

          message:
            "Tọa độ X phải là một số hợp lệ.",
        },
      },

      /**
       * Tọa độ Y.
       *
       * Không có min hoặc max.
       */
      mapY: {
        type: Number,

        required: [
          true,
          "Tọa độ Y là bắt buộc.",
        ],

        default: 50,

        validate: {
          validator(
            value: number,
          ) {
            return Number.isFinite(
              value,
            );
          },

          message:
            "Tọa độ Y phải là một số hợp lệ.",
        },
      },

      flightOrder: {
        type: Number,

        required: [
          true,
          "Thứ tự bay là bắt buộc.",
        ],

        min: [
          0,
          "Thứ tự bay không được nhỏ hơn 0.",
        ],

        default: 0,
        index: true,
      },

      color: {
        type: String,
        default: "#34d399",
        trim: true,

        validate: {
          validator(
            value: string,
          ) {
            return /^#[0-9a-fA-F]{6}$/.test(
              value,
            );
          },

          message:
            "Màu phải có định dạng HEX, ví dụ #34d399.",
        },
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
    },
  );

/**
 * Tăng tốc truy vấn danh sách tỉnh đang hoạt động
 * theo thứ tự máy bay.
 */
regionSchema.index({
  isActive: 1,
  flightOrder: 1,
});

const RegionModel: Model<RegionData> =
  (models.Region as Model<RegionData>) ||
  model<RegionData>(
    "Region",
    regionSchema,
  );

export default RegionModel;