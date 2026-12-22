"use client";

import { useEffect, useMemo, useState } from "react";
import {
  geoMercator,
  geoPath,
  geoArea,
  geoContains,
} from "d3-geo";

import type {
  FeatureCollection,
  Polygon,
  MultiPolygon,
} from "geojson";

import { useRouter } from "next/navigation";
import { useLanguage } from "@/contexts/LanguageContext";

interface ApiResponse {
  success?: boolean;
  message?: string;
  data?: unknown;
}

type StickerType = "info" | "quiz";
type Coordinate = [number, number];

interface ExploreQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface ExploreSticker {
  id: string;
  type: StickerType;
  title: string;
  icon: string;
  content: string;
  questions: ExploreQuestion[];
  isActive: boolean;
}

interface ExploreRegion {
  id: string;
  name: string;
  chineseName: string;
  pinyin: string;
  slug: string;
  mapX: number;
  mapY: number;
  color: string;
  stickers: ExploreSticker[];
  isActive: boolean;
}

type ChinaGeoData = FeatureCollection<
  Polygon | MultiPolygon
>;

const MAP_WIDTH = 1200;
const MAP_HEIGHT = 780;

const REGION_CODES: Record<string, number> = {
  beijing: 110000,
  tianjin: 120000,
  hebei: 130000,
  shanxi: 140000,
  neimenggu: 150000,
  liaoning: 210000,
  jilin: 220000,
  heilongjiang: 230000,
  shanghai: 310000,
  jiangsu: 320000,
  zhejiang: 330000,
  anhui: 340000,
  fujian: 350000,
  jiangxi: 360000,
  shandong: 370000,
  henan: 410000,
  hubei: 420000,
  hunan: 430000,
  guangdong: 440000,
  guangxi: 450000,
  hainan: 460000,
  chongqing: 500000,
  sichuan: 510000,
  guizhou: 520000,
  yunnan: 530000,
  xizang: 540000,
  shanxii: 610000,
  gansu: 620000,
  qinghai: 630000,
  ningxia: 640000,
  xinjiang: 650000,
  taiwan: 710000,
  xianggang: 810000,
  aomen: 820000,
};

const ALIASES: Record<string, string> = {
  "hong-kong": "xianggang",
  hongkong: "xianggang",
  macau: "aomen",
  macao: "aomen",
  shaanxi: "shanxii",
  tibet: "xizang",
  "inner-mongolia": "neimenggu",
  "nei-mongol": "neimenggu",
  "ningxia-hui": "ningxia",
  "guangxi-zhuang": "guangxi",
  "xinjiang-uygur": "xinjiang",
};

const DEFAULT_COORDINATES: Record<
  string,
  Coordinate
> = {
  beijing: [116.4074, 39.9042],
  tianjin: [117.2, 39.1333],
  hebei: [114.5149, 38.0428],
  shanxi: [112.5489, 37.8706],
  neimenggu: [111.7492, 40.8426],
  liaoning: [123.4315, 41.8057],
  jilin: [125.3235, 43.8171],
  heilongjiang: [126.6424, 45.756],
  shanghai: [121.4737, 31.2304],
  jiangsu: [118.7969, 32.0603],
  zhejiang: [120.1551, 30.2741],
  anhui: [117.283, 31.861],
  fujian: [119.2965, 26.0745],
  jiangxi: [115.8582, 28.6829],
  shandong: [117.12, 36.65],
  henan: [113.6254, 34.7466],
  hubei: [114.3054, 30.5931],
  hunan: [112.9388, 28.2282],
  guangdong: [113.2644, 23.1291],
  guangxi: [108.3669, 22.817],
  hainan: [109.75, 19.2],
  chongqing: [106.5516, 29.563],
  sichuan: [104.0665, 30.5723],
  guizhou: [106.6302, 26.647],
  yunnan: [102.8329, 24.8801],
  xizang: [88.5, 31.5],
  shanxii: [108.9398, 34.3416],
  gansu: [103.8343, 36.0611],
  qinghai: [96.5, 35.5],
  ningxia: [106.2309, 38.4872],
  xinjiang: [85.5, 41.5],
  taiwan: [120.95, 23.75],
  xianggang: [114.1694, 22.3193],
  aomen: [113.5439, 22.1987],
};

function normalizeSlug(slug: string) {
  const key = slug.trim().toLowerCase();
  return ALIASES[key] || key;
}

function regionCode(slug: string) {
  return REGION_CODES[normalizeSlug(slug)];
}

function getText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function getNumber(
  value: unknown,
  fallback: number,
): number {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return fallback;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

// ======================================================
// CHUẨN HÓA DỮ LIỆU
// ======================================================

function normalizeQuestion(
  value: unknown,
  index: number,
): ExploreQuestion | null {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  const question = value as Record<string, unknown>;

  return {
    id:
      getText(question.id) ||
      `question-${index + 1}`,

    question: getText(question.question),

    options: Array.isArray(question.options)
      ? question.options.map(getText).slice(0, 4)
      : [],

    correctIndex: Math.max(
      0,
      Math.min(
        3,
        Math.trunc(
          getNumber(question.correctIndex, 0),
        ),
      ),
    ),

    explanation: getText(question.explanation),
  };
}

function normalizeSticker(
  value: unknown,
  index: number,
): ExploreSticker | null {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  const sticker = value as Record<string, unknown>;

  const type: StickerType =
    sticker.type === "quiz" ? "quiz" : "info";

  const rawQuestions = Array.isArray(
    sticker.questions,
  )
    ? sticker.questions
    : [];

  return {
    id:
      getText(sticker.id) ||
      `sticker-${index + 1}`,

    type,

    title:
      getText(sticker.title) ||
      (type === "quiz"
        ? "Trắc nghiệm"
        : "Nội dung tỉnh"),

    icon:
      getText(sticker.icon) ||
      getText(sticker.imageUrl) ||
      getText(sticker.image) ||
      getText(sticker.stickerImage) ||
      getText(sticker.stickerUrl),

    content:
      type === "info"
        ? getText(sticker.content)
        : "",

    questions:
      type === "quiz"
        ? rawQuestions
            .map(normalizeQuestion)
            .filter(
              (
                question,
              ): question is ExploreQuestion =>
                question !== null,
            )
        : [],

    isActive: sticker.isActive !== false,
  };
}

function normalizeRegion(
  value: unknown,
  index: number,
): ExploreRegion | null {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  const region = value as Record<string, unknown>;

  const id =
    getText(region.id) ||
    getText(region._id);

  const name = getText(region.name);

  if (!id || !name) return null;

  const rawStickers = Array.isArray(region.stickers)
    ? region.stickers
    : [];

  return {
    id,
    name,

    chineseName: getText(region.chineseName),

    pinyin: getText(region.pinyin),

    slug:
      getText(region.slug) ||
      `region-${index + 1}`,

    mapX: getNumber(region.mapX, NaN),

    mapY: getNumber(region.mapY, NaN),

    color: getText(region.color) || "#34d399",

    stickers: rawStickers
      .map(normalizeSticker)
      .filter(
        (sticker): sticker is ExploreSticker =>
          sticker !== null,
      ),

    isActive: region.isActive !== false,
  };
}

// ======================================================
// ẢNH STICKER
// ======================================================

interface StickerImageProps {
  src: string;
  alt: string;
  className: string;
  fallbackClassName: string;
  fallback: string;
}

function StickerImage({
  src,
  alt,
  className,
  fallbackClassName,
  fallback,
}: StickerImageProps) {
  const [failedSrc, setFailedSrc] = useState("");

  if (!src || failedSrc === src) {
    return (
      <div className={fallbackClassName}>
        {fallback}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}

// ======================================================
// COMPONENT CHÍNH
// ======================================================

interface Props {
  regions: ExploreRegion[];

  onBack: () => void;

  onOpenQuiz: (
    region: ExploreRegion,
    sticker: ExploreSticker,
  ) => void;
}

function ExploreChinaScreen({
  regions,
  onBack,
  onOpenQuiz,
}: Props) {
  const { language } = useLanguage();

  const localize = (
    vietnamese: string,
    chinese: string,
  ) =>
    language === "zh"
      ? chinese
      : vietnamese;

  const [selectedRegion, setSelectedRegion] =
    useState<ExploreRegion | null>(null);

  const [activeSticker, setActiveSticker] =
    useState<ExploreSticker | null>(null);

  const [questionIndex, setQuestionIndex] =
    useState(0);

  const [answerIndex, setAnswerIndex] =
    useState<number | null>(null);

  const [score, setScore] = useState(0);

  const [quizFinished, setQuizFinished] =
    useState(false);

  const [geoData, setGeoData] =
    useState<ChinaGeoData | null>(null);

  const [mapError, setMapError] =
    useState(false);

  const [zoom, setZoom] = useState(1);

  const visibleRegions = useMemo(
    () =>
      regions.filter(
        (region) => region.isActive,
      ),
    [regions],
  );

  // ====================================================
  // TẢI DỮ LIỆU BẢN ĐỒ
  // ====================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadMap() {
      try {
        const response = await fetch(
          "/maps/china.geojson",
          {
            signal: controller.signal,
            cache: "force-cache",
          },
        );

        if (!response.ok) {
          throw new Error("Map unavailable");
        }

        const data =
          (await response.json()) as ChinaGeoData;

        if (
          data.type !== "FeatureCollection" ||
          !Array.isArray(data.features)
        ) {
          throw new Error("Invalid map");
        }

        const features = data.features
          .filter(
            (feature) =>
              feature.geometry &&
              (
                feature.geometry.type === "Polygon" ||
                feature.geometry.type === "MultiPolygon"
              ) &&
              String(
                feature.properties?.adcode,
              ) !== "100000_JD",
          )
          .map((feature) => {
            if (
              geoArea(feature) <= 2 * Math.PI
            ) {
              return feature;
            }

            const geometry = feature.geometry;

            return {
              ...feature,

              geometry:
                geometry.type === "Polygon"
                  ? {
                      type: "Polygon" as const,

                      coordinates:
                        geometry.coordinates.map(
                          (ring) =>
                            [...ring].reverse(),
                        ),
                    }
                  : {
                      type: "MultiPolygon" as const,

                      coordinates:
                        geometry.coordinates.map(
                          (polygon) =>
                            polygon.map(
                              (ring) =>
                                [...ring].reverse(),
                            ),
                        ),
                    },
            };
          });

        if (!features.length) {
          throw new Error("Empty map");
        }

        if (!controller.signal.aborted) {
          setGeoData({
            type: "FeatureCollection",
            features,
          });

          setMapError(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setMapError(true);
        }
      }
    }

    void loadMap();

    return () => controller.abort();
  }, []);

  // ====================================================
  // PHÓNG TO BẢN ĐỒ CHÍNH
  // ====================================================
  // Chỉ sử dụng vùng địa lý chính để tính tỷ lệ.
  // Không để các cụm đảo xa làm thu nhỏ toàn bộ bản đồ.
  // Dữ liệu đường biên gốc vẫn được giữ nguyên.

  const projection = useMemo(() => {
    if (!geoData) return null;

    const fittingData: ChinaGeoData = {
      type: "FeatureCollection",

      features: geoData.features.flatMap(
        (feature) => {
          const geometry = feature.geometry;

          if (geometry.type === "Polygon") {
            const outerRing =
              geometry.coordinates[0];

            if (
              outerRing?.some(
                (coordinate) =>
                  coordinate[1] >= 18,
              )
            ) {
              return [feature];
            }

            return [];
          }

          const polygons =
            geometry.coordinates.filter(
              (polygon) =>
                polygon[0]?.some(
                  (coordinate) =>
                    coordinate[1] >= 18,
                ),
            );

          if (!polygons.length) return [];

          return [
            {
              ...feature,

              geometry: {
                type: "MultiPolygon" as const,
                coordinates: polygons,
              },
            },
          ];
        },
      ),
    };

    return geoMercator().fitExtent(
      [
        [24, 20],
        [MAP_WIDTH - 24, MAP_HEIGHT - 25],
      ],
      fittingData.features.length
        ? fittingData
        : geoData,
    );
  }, [geoData]);

  const path = useMemo(
    () =>
      projection
        ? geoPath(projection)
        : null,
    [projection],
  );

  const provincePaths = useMemo(() => {
    if (!geoData || !path) return [];

    return geoData.features.map(
      (feature, index) => ({
        id: String(
          feature.properties?.adcode ?? index,
        ),

        name: String(
          feature.properties?.name || "",
        ),

        d: path(feature) || "",
      }),
    );
  }, [geoData, path]);

  const regionsByCode = useMemo(() => {
    const result = new Map<
      string,
      ExploreRegion
    >();

    visibleRegions.forEach((region) => {
      const code = regionCode(region.slug);

      if (code) {
        result.set(String(code), region);
      }
    });

    return result;
  }, [visibleRegions]);

  // ====================================================
  // TỌA ĐỘ CÁC TỈNH
  // ====================================================

  const mapPoints = useMemo(() => {
    if (!geoData || !projection || !path) {
      return [];
    }

    return visibleRegions.flatMap(
      (region) => {
        const slug = normalizeSlug(region.slug);

        const feature = geoData.features.find(
          (item) =>
            Number(
              item.properties?.adcode,
            ) === regionCode(slug),
        );

        const inputCoordinate: Coordinate = [
          region.mapX,
          region.mapY,
        ];

        const validInput =
          Number.isFinite(inputCoordinate[0]) &&
          Number.isFinite(inputCoordinate[1]) &&
          Math.abs(inputCoordinate[0]) <= 180 &&
          Math.abs(inputCoordinate[1]) <= 90;

        let point: Coordinate | null = null;

        // Ưu tiên tọa độ đã nhập trong Admin.

        if (
          feature &&
          validInput &&
          geoContains(feature, inputCoordinate)
        ) {
          point = projection(inputCoordinate);
        }

        // Giữ cơ chế xác định vị trí
        // nằm trong đúng tỉnh.

        if (!point && feature) {
          const center = path.centroid(feature);

          const inverse =
            projection.invert?.(center);

          if (
            inverse &&
            geoContains(feature, inverse)
          ) {
            point = center;
          }

          if (!point) {
            const [
              [x0, y0],
              [x1, y1],
            ] = path.bounds(feature);

            let bestDistance = Infinity;

            for (let i = 0; i < 24; i++) {
              for (let j = 0; j < 24; j++) {
                const candidate: Coordinate = [
                  x0 +
                    ((i + 0.5) * (x1 - x0)) /
                      24,

                  y0 +
                    ((j + 0.5) * (y1 - y0)) /
                      24,
                ];

                const coordinate =
                  projection.invert?.(
                    candidate,
                  );

                if (
                  !coordinate ||
                  !geoContains(
                    feature,
                    coordinate,
                  )
                ) {
                  continue;
                }

                const distance =
                  (candidate[0] - center[0]) ** 2 +
                  (candidate[1] - center[1]) ** 2;

                if (distance < bestDistance) {
                  bestDistance = distance;
                  point = candidate;
                }
              }
            }
          }
        }

        if (!point && feature) {
          const fallback =
            DEFAULT_COORDINATES[slug];

          if (
            fallback &&
            geoContains(feature, fallback)
          ) {
            point = projection(fallback);
          }
        }

        if (
          !point &&
          !feature &&
          validInput &&
          geoData.features.some(
            (item) =>
              geoContains(
                item,
                inputCoordinate,
              ),
          )
        ) {
          point = projection(inputCoordinate);
        }

        if (
          !point ||
          !Number.isFinite(point[0]) ||
          !Number.isFinite(point[1])
        ) {
          return [];
        }

        return [
          {
            region,
            x: point[0],
            y: point[1],
          },
        ];
      },
    );
  }, [
    geoData,
    projection,
    path,
    visibleRegions,
  ]);

  const unplacedRegions = useMemo(() => {
    const ids = new Set(
      mapPoints.map(
        (point) => point.region.id,
      ),
    );

    return visibleRegions.filter(
      (region) => !ids.has(region.id),
    );
  }, [visibleRegions, mapPoints]);

  // ====================================================
  // PHÓNG TO / THU NHỎ
  // ====================================================

  function zoomIn() {
    setZoom((current) =>
      Math.min(
        2,
        Number((current + 0.15).toFixed(2)),
      ),
    );
  }

  function zoomOut() {
    setZoom((current) =>
      Math.max(
        0.85,
        Number((current - 0.15).toFixed(2)),
      ),
    );
  }

  function resetZoom() {
    setZoom(1);
  }

  // ====================================================
  // STICKER VÀ TRẮC NGHIỆM
  // ====================================================

  const visibleStickers = (
    selectedRegion?.stickers ?? []
  ).filter(
    (sticker) => sticker.isActive,
  );

  const quizQuestions =
    activeSticker?.questions ?? [];

  const currentQuestion =
    quizQuestions[questionIndex];

  function resetQuiz() {
    setQuestionIndex(0);
    setAnswerIndex(null);
    setScore(0);
    setQuizFinished(false);
  }

  function chooseRegion(region: ExploreRegion) {
    setSelectedRegion(region);
    setActiveSticker(null);
    resetQuiz();
  }

  function closeRegion() {
    setSelectedRegion(null);
    setActiveSticker(null);
    resetQuiz();
  }

  function openSticker(sticker: ExploreSticker) {
    setActiveSticker(sticker);
    resetQuiz();

    setQuizFinished(
      sticker.type === "quiz" &&
        sticker.questions.length === 0,
    );
  }

  function chooseAnswer(index: number) {
    if (
      answerIndex !== null ||
      !currentQuestion
    ) {
      return;
    }

    setAnswerIndex(index);

    if (
      index === currentQuestion.correctIndex
    ) {
      setScore(
        (current) => current + 1,
      );
    }
  }

  function nextQuestion() {
    if (
      questionIndex + 1 >=
      quizQuestions.length
    ) {
      setQuizFinished(true);
      return;
    }

    setQuestionIndex(
      (current) => current + 1,
    );

    setAnswerIndex(null);
  }

  function closeSticker() {
    setActiveSticker(null);
    resetQuiz();
  }

  useEffect(() => {
    if (!selectedRegion) return;

    function handleDialogKeyDown(
      event: KeyboardEvent,
    ) {
      if (event.key !== "Escape") return;

      if (activeSticker) {
        setActiveSticker(null);
      } else {
        setSelectedRegion(null);
        setActiveSticker(null);
      }

      setQuestionIndex(0);
      setAnswerIndex(null);
      setScore(0);
      setQuizFinished(false);
    }

    window.addEventListener(
      "keydown",
      handleDialogKeyDown,
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleDialogKeyDown,
      );
    };
  }, [selectedRegion, activeSticker]);

  // ====================================================
  // GIAO DIỆN
  // ====================================================

  return (
    <main
      lang={
        language === "zh"
          ? "zh-CN"
          : "vi"
      }
      className="flex min-h-dvh flex-col bg-[#04111b] text-white"
    >
      {/* HEADER */}

      <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#030b12]/95 px-3 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          aria-label={localize(
            "Đóng trang khám phá Trung Quốc",
            "关闭中国探索页面",
          )}
          className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-2xl transition hover:bg-white/10"
        >
          ×
        </button>

        <div className="text-center">
          <p className="text-[10px] font-black tracking-[.22em] text-emerald-300 sm:text-xs">
            HSK SKY QUEST · EXPLORE
          </p>

          <p className="text-sm font-black sm:text-base">
            {localize(
              "Khám phá Trung Quốc",
              "探索中国",
            )}
          </p>
        </div>

        <span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5 text-[10px] font-bold text-slate-300 sm:text-xs">
          {visibleRegions.length}{" "}
          {localize("tỉnh", "个省份")}
        </span>
      </header>

      {/* KHUNG BẢN ĐỒ */}

      <section className="w-full flex-1 p-2 lg:p-3">
        <div className="relative flex min-h-[calc(100dvh-5.5rem)] w-full flex-col overflow-hidden rounded-2xl border border-cyan-100/10 bg-[radial-gradient(ellipse_at_40%_40%,rgba(19,75,94,.48),transparent_75%),linear-gradient(145deg,#0b2332,#06121d)] lg:flex-row">

          {/* NỀN */}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute inset-0 bg-[linear-gradient(rgba(128,216,226,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(128,216,226,.035)_1px,transparent_1px)] bg-[size:36px_36px]" />
          </div>

          {/* BẢN ĐỒ CHIẾM TOÀN BỘ KHÔNG GIAN CÒN LẠI */}

          <div className="relative z-10 flex min-h-[65dvh] min-w-0 flex-1 items-center justify-center overflow-hidden lg:min-h-[calc(100dvh-5.5rem)]">

            <svg
              viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
              preserveAspectRatio="xMidYMid meet"
              className="block h-[65dvh] w-full lg:h-[calc(100dvh-5.5rem)]"
              role="group"
              aria-label={localize(
                "Bản đồ Trung Quốc",
                "中国地图",
              )}
            >
              <defs>
                <linearGradient
                  id="china-fill"
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#32bfd0"
                  />

                  <stop
                    offset="55%"
                    stopColor="#159bb8"
                  />

                  <stop
                    offset="100%"
                    stopColor="#08789d"
                  />
                </linearGradient>

                <filter
                  id="china-glow"
                  x="-10%"
                  y="-10%"
                  width="120%"
                  height="120%"
                >
                  <feGaussianBlur
                    stdDeviation="1.5"
                    result="blur"
                  />

                  <feMerge>
                    <feMergeNode in="blur" />

                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* BẢN ĐỒ VÀ TÊN TỈNH
                  CÙNG PHÓNG TO TRONG MỘT GROUP */}

              <g
                transform={`
                  translate(${MAP_WIDTH / 2}, ${MAP_HEIGHT / 2})
                  scale(${zoom})
                  translate(${-MAP_WIDTH / 2}, ${-MAP_HEIGHT / 2})
                `}
              >
                {/* ĐƯỜNG BIÊN */}

                <g
                  stroke="#b7f0ee"
                  strokeOpacity=".88"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                  filter="url(#china-glow)"
                >
                  {provincePaths.map(
                    (province) => {
                      const region =
                        regionsByCode.get(
                          province.id,
                        );

                      const selected =
                        Boolean(region) &&
                        selectedRegion?.id ===
                          region?.id;

                      return (
                        <path
                          key={province.id}
                          d={province.d}
                          fill={
                            selected
                              ? "#42cdb5"
                              : "url(#china-fill)"
                          }
                          onClick={() => {
                            if (region) {
                              chooseRegion(region);
                            }
                          }}
                          className={
                            region
                              ? "cursor-pointer transition-colors hover:fill-cyan-300"
                              : ""
                          }
                        >
                          <title>
                            {region
                              ? localize(
                                  region.name,
                                  region.chineseName ||
                                    region.name,
                                )
                              : province.name}
                          </title>
                        </path>
                      );
                    },
                  )}
                </g>

                {/* TÊN CÁC TỈNH */}

                {mapPoints.map(
                  ({ region, x, y }) => {
                    const selected =
                      selectedRegion?.id ===
                      region.id;

                    const name =
                      language === "zh"
                        ? region.chineseName ||
                          region.name
                        : region.name;

                    const subtitle =
                      language === "zh"
                        ? ""
                        : region.chineseName;

                    const width = Math.max(
                      42,
                      name.length * 6.2 + 14,
                      subtitle.length * 8 + 12,
                    );

                    const height =
                      subtitle ? 30 : 20;

                    return (
                      <g
                        key={region.id}
                        transform={`translate(${x}, ${y})`}
                        role="button"
                        tabIndex={0}
                        aria-label={name}
                        aria-pressed={selected}
                        onClick={() =>
                          chooseRegion(region)
                        }
                        onKeyDown={(event) => {
                          if (
                            event.key === "Enter" ||
                            event.key === " "
                          ) {
                            event.preventDefault();

                            chooseRegion(region);
                          }
                        }}
                        className="group cursor-pointer outline-none"
                      >
                        <title>
                          {region.name}{" "}
                          {region.chineseName}
                        </title>

                        <rect
                          x={-width / 2}
                          y={-height / 2}
                          width={width}
                          height={height}
                          rx="7"
                          fill={
                            selected
                              ? "#0b5367"
                              : "#09283c"
                          }
                          fillOpacity=".96"
                          stroke={
                            selected
                              ? "#fbbf24"
                              : region.color
                          }
                          strokeWidth={
                            selected ? 2 : 1.2
                          }
                          className="transition-colors group-hover:fill-[#0b5367] group-focus:stroke-white"
                        />

                        <text
                          textAnchor="middle"
                          y={subtitle ? -2 : 4}
                          fill="#ffffff"
                          fontSize="11"
                          fontWeight="700"
                          className="pointer-events-none"
                        >
                          {name}
                        </text>

                        {subtitle && (
                          <text
                            textAnchor="middle"
                            y="10"
                            fill="#d5edf5"
                            fontSize="8.5"
                            fontWeight="400"
                            className="pointer-events-none"
                          >
                            {subtitle}
                          </text>
                        )}
                      </g>
                    );
                  },
                )}
              </g>
            </svg>

            {/* THANH ĐIỀU KHIỂN ZOOM */}

            <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1 rounded-xl border border-white/10 bg-[#071725]/95 p-1.5 shadow-xl">
              <button
                type="button"
                onClick={zoomOut}
                disabled={zoom <= 0.85}
                aria-label={localize(
                  "Thu nhỏ",
                  "缩小",
                )}
                className="grid size-9 place-items-center rounded-lg text-xl transition hover:bg-white/10 disabled:opacity-30"
              >
                −
              </button>

              <button
                type="button"
                onClick={resetZoom}
                aria-label={localize(
                  "Đặt lại bản đồ",
                  "重置地图",
                )}
                className="min-w-14 rounded-lg px-2 py-2 text-xs font-bold text-cyan-100 hover:bg-white/10"
              >
                {Math.round(zoom * 100)}%
              </button>

              <button
                type="button"
                onClick={zoomIn}
                disabled={zoom >= 2}
                aria-label={localize(
                  "Phóng to",
                  "放大",
                )}
                className="grid size-9 place-items-center rounded-lg text-xl transition hover:bg-white/10 disabled:opacity-30"
              >
                +
              </button>
            </div>

            {/* LOADING */}

            {!geoData && (
              <div className="absolute inset-0 grid place-items-center">
                <div className="text-center">
                  {!mapError && (
                    <div className="mx-auto mb-3 size-8 animate-spin rounded-full border-2 border-cyan-200/20 border-t-cyan-200" />
                  )}

                  <p className="text-sm text-slate-300">
                    {mapError
                      ? localize(
                          "Không tải được bản đồ",
                          "无法加载地图",
                        )
                      : localize(
                          "Đang tải bản đồ...",
                          "正在加载地图...",
                        )}
                  </p>
                </div>
              </div>
            )}

            {/* TỈNH CHƯA CÓ VỊ TRÍ HỢP LỆ */}

            {geoData &&
              unplacedRegions.length > 0 && (
                <div className="absolute bottom-20 left-3 z-20 max-w-[80%] rounded-xl border border-white/10 bg-[#071725]/95 p-2">
                  <div className="flex flex-wrap gap-1">
                    {unplacedRegions.map(
                      (region) => (
                        <button
                          key={region.id}
                          type="button"
                          onClick={() =>
                            chooseRegion(region)
                          }
                          className="rounded-md bg-white/5 px-2 py-1 text-[10px] hover:bg-white/10"
                        >
                          {localize(
                            region.name,
                            region.chineseName ||
                              region.name,
                          )}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}
          </div>

          {/* SIDEBAR BÊN PHẢI */}

          <aside
            className={`relative z-20 shrink-0 p-3 lg:w-[320px] xl:w-[350px] 2xl:w-[380px] ${
              selectedRegion
                ? "block"
                : "hidden lg:flex lg:items-center"
            }`}
          >
            {/* CHƯA CHỌN TỈNH */}

            {!selectedRegion && (
              <section className="w-full rounded-3xl border border-white/10 bg-[#071725]/90 p-5 text-center shadow-xl">
                <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-cyan-300/10 text-3xl">
                  {visibleRegions.length
                    ? "🧭"
                    : "🗺️"}
                </div>

                <p className="mt-4 text-xs font-black tracking-[.18em] text-emerald-300">
                  {localize(
                    "BẮT ĐẦU HÀNH TRÌNH",
                    "开启探索之旅",
                  )}
                </p>

                <h2 className="mt-2 text-xl font-black">
                  {visibleRegions.length
                    ? localize(
                        "Chọn một tỉnh",
                        "选择一个省份",
                      )
                    : localize(
                        "Chưa có tỉnh khám phá",
                        "暂无可探索的省份",
                      )}
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  {visibleRegions.length
                    ? localize(
                        "Bấm điểm ghim trên bản đồ để xem sticker. Sticker nội dung mở bong bóng chat; sticker trắc nghiệm mở câu hỏi A–D.",
                        "点击地图上的标记查看贴纸。内容贴纸会打开聊天气泡，测验贴纸会打开 A–D 选择题。",
                      )
                    : localize(
                        "Admin cần thêm tỉnh riêng và bật hiển thị trên bản đồ.",
                        "请在管理页面添加省份并开启地图显示。",
                      )}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-2 text-left">
                  <div className="rounded-xl border border-cyan-200/15 bg-cyan-300/[.05] p-3">
                    <p className="text-xs font-black text-cyan-100">
                      💬{" "}
                      {localize(
                        "Nội dung",
                        "内容",
                      )}
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400">
                      {localize(
                        "Bong bóng chat",
                        "聊天气泡",
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-200/15 bg-amber-300/[.05] p-3">
                    <p className="text-xs font-black text-amber-100">
                      ❓{" "}
                      {localize(
                        "Trắc nghiệm",
                        "测验",
                      )}
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400">
                      {localize(
                        "Câu hỏi A–D",
                        "A–D 选择题",
                      )}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* CHI TIẾT TỈNH */}

            {selectedRegion && (
              <section
                aria-labelledby="explore-region-title"
                className="relative flex max-h-[75dvh] min-h-[400px] w-full flex-col overflow-hidden rounded-[26px] border border-cyan-100/20 bg-[#071a28]/95 shadow-xl lg:h-[calc(100dvh-7rem)] lg:max-h-none"
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-cyan-300/[.10] to-transparent" />

                {/* HEADER TỈNH */}

                <header className="relative flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-4 py-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-emerald-200/20 bg-emerald-300/10 text-xl">
                      🧭
                    </span>

                    <div className="min-w-0">
                      <p className="text-[9px] font-black tracking-[.16em] text-emerald-300">
                        {localize(
                          "ĐIỂM ĐẾN ĐÃ MỞ KHÓA",
                          "已解锁目的地",
                        )}
                      </p>

                      <h1
                        id="explore-region-title"
                        className="mt-1 break-words text-xl font-black"
                      >
                        {language === "zh"
                          ? selectedRegion.chineseName ||
                            selectedRegion.name
                          : selectedRegion.name}

                        {selectedRegion.chineseName &&
                          language !== "zh" && (
                            <span className="ml-2 text-sm font-medium text-slate-300">
                              {
                                selectedRegion.chineseName
                              }
                            </span>
                          )}
                      </h1>

                      {selectedRegion.pinyin && (
                        <p className="mt-1 text-xs text-slate-400">
                          {selectedRegion.pinyin}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeRegion}
                    aria-label={localize(
                      "Đóng cửa sổ tỉnh",
                      "关闭省份窗口",
                    )}
                    className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[.04] text-xl text-slate-300 transition hover:bg-white/10 hover:text-white"
                  >
                    ×
                  </button>
                </header>

                {/* NỘI DUNG SIDEBAR */}

                <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
                  {!activeSticker ? (
                    <>
                      <div className="flex items-end justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-black tracking-[.15em] text-cyan-200">
                            {localize(
                              "BỘ SƯU TẬP KHÁM PHÁ",
                              "探索收藏",
                            )}
                          </p>

                          <h2 className="mt-1 text-lg font-black">
                            {localize(
                              "Sticker của tỉnh",
                              "省份贴纸",
                            )}
                          </h2>

                          <p className="mt-1 text-xs leading-5 text-slate-400">
                            {localize(
                              "Chạm vào sticker để đọc nội dung hoặc bắt đầu thử thách.",
                              "点击贴纸阅读内容或开始挑战。",
                            )}
                          </p>
                        </div>

                        <span className="shrink-0 rounded-full border border-white/10 bg-white/[.04] px-2.5 py-1.5 text-[10px] font-bold text-slate-300">
                          {visibleStickers.length}{" "}
                          {localize(
                            "sticker",
                            "张贴纸",
                          )}
                        </span>
                      </div>

                      {visibleStickers.length ===
                      0 ? (
                        <div className="mt-4 rounded-2xl border border-dashed border-white/15 p-6 text-center">
                          <div className="text-3xl">
                            🖼️
                          </div>

                          <p className="mt-3 text-sm font-bold">
                            {localize(
                              "Tỉnh này chưa có sticker",
                              "该省份暂无贴纸",
                            )}
                          </p>
                        </div>
                      ) : (
                        <div className="mt-5 grid gap-3">
                          {visibleStickers.map(
                            (sticker) => (
                              <button
                                key={sticker.id}
                                type="button"
                                onClick={() =>
                                  sticker.type ===
                                  "quiz"
                                    ? onOpenQuiz(
                                        selectedRegion,
                                        sticker,
                                      )
                                    : openSticker(
                                        sticker,
                                      )
                                }
                                className={`group flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-xl ${
                                  sticker.type ===
                                  "quiz"
                                    ? "border-amber-200/20 bg-amber-200/[.06] hover:border-amber-200/50"
                                    : "border-cyan-200/20 bg-cyan-200/[.06] hover:border-cyan-200/50"
                                }`}
                              >
                                <div className="relative size-[76px] shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black/25">
                                  <StickerImage
                                    src={sticker.icon}
                                    alt={sticker.title}
                                    className="h-full w-full object-contain transition group-hover:scale-105"
                                    fallbackClassName="grid h-full w-full place-items-center text-3xl"
                                    fallback={
                                      sticker.type ===
                                      "quiz"
                                        ? "❓"
                                        : "💬"
                                    }
                                  />
                                </div>

                                <div className="min-w-0 flex-1 py-1">
                                  <span
                                    className={`text-[9px] font-black uppercase tracking-wider ${
                                      sticker.type ===
                                      "quiz"
                                        ? "text-amber-200"
                                        : "text-cyan-200"
                                    }`}
                                  >
                                    {sticker.type ===
                                    "quiz"
                                      ? localize(
                                          "Trắc nghiệm",
                                          "测验",
                                        )
                                      : localize(
                                          "Nội dung tỉnh",
                                          "省份内容",
                                        )}
                                  </span>

                                  <p className="mt-1 break-words text-sm font-black">
                                    {sticker.title}
                                  </p>

                                  <p className="mt-1 text-[11px] leading-5 text-slate-400">
                                    {sticker.type ===
                                    "quiz"
                                      ? `${sticker.questions.length} ${localize(
                                          "câu hỏi · chạm để làm",
                                          "道题 · 点击开始",
                                        )}`
                                      : localize(
                                          "Chạm để đọc nội dung",
                                          "点击阅读内容",
                                        )}
                                  </p>
                                </div>

                                <span className="shrink-0 text-lg text-slate-500 transition group-hover:text-white">
                                  ›
                                </span>
                              </button>
                            ),
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={closeSticker}
                        className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.04] px-3.5 py-2 text-xs font-bold text-cyan-100 transition hover:bg-white/10"
                      >
                        ←{" "}
                        {localize(
                          "Danh sách sticker",
                          "贴纸列表",
                        )}
                      </button>

                      {/* STICKER NỘI DUNG */}

                      {activeSticker.type ===
                      "info" ? (
                        <div className="mx-auto w-full py-2">
                          <div className="mb-3 flex items-center gap-2 px-1">
                            <span className="grid size-8 place-items-center rounded-full border border-cyan-200/20 bg-cyan-300/10 text-base">
                              🧭
                            </span>

                            <div>
                              <p className="text-xs font-bold text-white">
                                {localize(
                                  "Hướng dẫn viên",
                                  "导览员",
                                )}{" "}
                                ·{" "}
                                {language === "zh"
                                  ? selectedRegion.chineseName ||
                                    selectedRegion.name
                                  : selectedRegion.name}
                              </p>

                              <p className="text-[10px] text-slate-400">
                                {localize(
                                  "Vừa gửi cho bạn",
                                  "刚刚发送给你",
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="relative w-full pb-3">
                            <span
                              aria-hidden="true"
                              className="absolute -bottom-0.5 left-9 z-0 size-6 rotate-[-24deg] rounded-bl-md border-b border-l border-amber-100/80 bg-[#f1d7ad]"
                            />

                            <article className="relative z-10 w-full rounded-[24px] border border-amber-100/80 bg-gradient-to-br from-[#fff1d6] via-[#f4dfbd] to-[#e9c99e] text-[#3b2b1c] shadow-xl">
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-2 rounded-[18px] border border-white/45"
                              />

                              <div className="relative z-10 flex items-center gap-2.5 px-4 pb-2 pt-4">
                                <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-amber-900/10 bg-white/65 p-1">
                                  <StickerImage
                                    src={activeSticker.icon}
                                    alt={activeSticker.title}
                                    className="max-h-full max-w-full object-contain"
                                    fallbackClassName="grid size-full place-items-center text-xl"
                                    fallback="💬"
                                  />
                                </div>

                                <h2 className="min-w-0 break-words text-sm font-black leading-snug">
                                  {activeSticker.title}
                                </h2>
                              </div>

                              <div className="relative z-10 px-4 pb-5 text-sm font-medium leading-6 [overflow-wrap:anywhere]">
                                <p className="whitespace-pre-wrap break-words">
                                  {activeSticker.content ||
                                    localize(
                                      "Chưa có nội dung cho sticker này.",
                                      "这张贴纸暂无内容。",
                                    )}
                                </p>
                              </div>
                            </article>
                          </div>
                        </div>
                      ) : (
                        /* TRẮC NGHIỆM */

                        <section className="rounded-2xl border border-amber-200/20 bg-amber-300/[.06] p-4">
                          <div className="mb-4 flex items-center gap-3">
                            <div className="size-12 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950/40">
                              <StickerImage
                                src={activeSticker.icon}
                                alt={activeSticker.title}
                                className="h-full w-full object-cover"
                                fallbackClassName="grid h-full w-full place-items-center text-xl"
                                fallback="❓"
                              />
                            </div>

                            <div>
                              <p className="text-[10px] font-black tracking-widest text-amber-200">
                                {localize(
                                  "THỬ THÁCH TRẮC NGHIỆM",
                                  "答题挑战",
                                )}
                              </p>

                              <h2 className="font-black">
                                {activeSticker.title}
                              </h2>
                            </div>
                          </div>

                          {quizFinished ? (
                            <div className="py-5 text-center">
                              <div className="text-5xl">
                                {quizQuestions.length ===
                                0
                                  ? "📝"
                                  : score ===
                                      quizQuestions.length
                                    ? "🥳"
                                    : score > 0
                                      ? "😊"
                                      : "😢"}
                              </div>

                              <h3 className="mt-3 text-xl font-black">
                                {quizQuestions.length ===
                                0
                                  ? localize(
                                      "Chưa có câu hỏi",
                                      "暂无题目",
                                    )
                                  : localize(
                                      "Hoàn thành thử thách!",
                                      "挑战完成！",
                                    )}
                              </h3>

                              <p className="mt-2 text-sm text-slate-300">
                                {quizQuestions.length ===
                                0
                                  ? localize(
                                      "Admin chưa thêm câu hỏi cho sticker này.",
                                      "管理员尚未为这张贴纸添加题目。",
                                    )
                                  : localize(
                                      `Bạn trả lời đúng ${score}/${quizQuestions.length} câu.`,
                                      `你答对了 ${score}/${quizQuestions.length} 题。`,
                                    )}
                              </p>

                              <button
                                type="button"
                                onClick={closeSticker}
                                className="mt-5 rounded-xl bg-amber-200 px-5 py-3 text-sm font-black text-slate-900"
                              >
                                {localize(
                                  "Quay lại sticker",
                                  "返回贴纸",
                                )}
                              </button>
                            </div>
                          ) : currentQuestion ? (
                            <>
                              <div className="flex items-center justify-between">
                                <span className="rounded-full bg-amber-200/10 px-3 py-1 text-[10px] font-black text-amber-200">
                                  {localize(
                                    `CÂU ${questionIndex + 1}/${quizQuestions.length}`,
                                    `第 ${questionIndex + 1}/${quizQuestions.length} 题`,
                                  )}
                                </span>

                                <span className="text-xs font-bold text-slate-300">
                                  ⭐ {score}{" "}
                                  {localize(
                                    "điểm",
                                    "分",
                                  )}
                                </span>
                              </div>

                              <h3 className="mt-4 text-lg font-black leading-7">
                                {currentQuestion.question}
                              </h3>

                              <div className="mt-4 space-y-2.5">
                                {currentQuestion.options.map(
                                  (option, index) => {
                                    const isCorrect =
                                      index ===
                                      currentQuestion.correctIndex;

                                    const isChosen =
                                      answerIndex === index;

                                    let optionStyle =
                                      "border-white/10 bg-slate-950/20 hover:border-amber-200/40";

                                    if (
                                      answerIndex !== null
                                    ) {
                                      if (isCorrect) {
                                        optionStyle =
                                          "border-emerald-300/50 bg-emerald-300/10";
                                      } else if (isChosen) {
                                        optionStyle =
                                          "border-rose-300/50 bg-rose-300/10";
                                      } else {
                                        optionStyle =
                                          "border-white/5 bg-slate-950/10 opacity-60";
                                      }
                                    }

                                    return (
                                      <button
                                        key={`${currentQuestion.id}-${index}`}
                                        type="button"
                                        onClick={() =>
                                          chooseAnswer(index)
                                        }
                                        disabled={
                                          answerIndex !== null
                                        }
                                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm font-semibold transition ${optionStyle}`}
                                      >
                                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 text-xs font-black">
                                          {String.fromCharCode(
                                            65 + index,
                                          )}
                                        </span>

                                        <span className="flex-1">
                                          {option}
                                        </span>

                                        {answerIndex !==
                                          null &&
                                          isCorrect && (
                                            <span>😊</span>
                                          )}

                                        {isChosen &&
                                          !isCorrect && (
                                            <span>😢</span>
                                          )}
                                      </button>
                                    );
                                  },
                                )}
                              </div>

                              {answerIndex !== null && (
                                <div
                                  className={`mt-4 rounded-xl p-3 text-sm leading-6 ${
                                    answerIndex ===
                                    currentQuestion.correctIndex
                                      ? "bg-emerald-300/10 text-emerald-100"
                                      : "bg-rose-300/10 text-rose-100"
                                  }`}
                                >
                                  <strong>
                                    {answerIndex ===
                                    currentQuestion.correctIndex
                                      ? `😊 ${localize(
                                          "Chính xác!",
                                          "回答正确！",
                                        )} `
                                      : `😢 ${localize(
                                          "Chưa đúng.",
                                          "回答错误。",
                                        )} `}
                                  </strong>

                                  {currentQuestion.explanation ||
                                    (
                                      answerIndex ===
                                      currentQuestion.correctIndex
                                        ? localize(
                                            "Bạn đã chọn đáp án đúng.",
                                            "你选对了。",
                                          )
                                        : localize(
                                            `Đáp án đúng: ${currentQuestion.options[currentQuestion.correctIndex]}`,
                                            `正确答案：${currentQuestion.options[currentQuestion.correctIndex]}`,
                                          )
                                    )}
                                </div>
                              )}

                              {answerIndex !== null && (
                                <button
                                  type="button"
                                  onClick={nextQuestion}
                                  className="mt-4 w-full rounded-xl bg-gradient-to-r from-amber-200 to-orange-200 py-3 font-black text-slate-900"
                                >
                                  {questionIndex + 1 ===
                                  quizQuestions.length
                                    ? localize(
                                        "Xem kết quả",
                                        "查看结果",
                                      )
                                    : localize(
                                        "Câu tiếp theo →",
                                        "下一题 →",
                                      )}
                                </button>
                              )}
                            </>
                          ) : null}
                        </section>
                      )}
                    </div>
                  )}
                </div>
              </section>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}

// ======================================================
// PAGE CHÍNH
// ======================================================

export default function ExploreChinaPage() {
  const router = useRouter();

  const { language } = useLanguage();

  const localize = (
    vietnamese: string,
    chinese: string,
  ) =>
    language === "zh"
      ? chinese
      : vietnamese;

  const [regions, setRegions] =
    useState<ExploreRegion[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadRegions(
      showLoader = true,
    ) {
      if (showLoader) {
        setLoading(true);
        setError("");
      }

      try {
        const response = await fetch(
          "/api/explore-regions",
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const result =
          (await response.json()) as ApiResponse;

        if (
          !response.ok ||
          !result.success
        ) {
          throw new Error("MAP_LOAD_ERROR");
        }

        const rows = Array.isArray(result.data)
          ? result.data
          : [];

        if (!controller.signal.aborted) {
          setRegions(
            rows
              .map(normalizeRegion)
              .filter(
                (
                  region,
                ): region is ExploreRegion =>
                  region !== null,
              ),
          );

          setError("");
        }
      } catch {
        if (
          !controller.signal.aborted &&
          showLoader
        ) {
          setError("MAP_LOAD_ERROR");
        }
      } finally {
        if (
          showLoader &&
          !controller.signal.aborted
        ) {
          setLoading(false);
        }
      }
    }

    void loadRegions();

    const refreshWhenVisible = () => {
      if (
        document.visibilityState === "visible"
      ) {
        void loadRegions(false);
      }
    };

    window.addEventListener(
      "focus",
      refreshWhenVisible,
    );

    document.addEventListener(
      "visibilitychange",
      refreshWhenVisible,
    );

    return () => {
      controller.abort();

      window.removeEventListener(
        "focus",
        refreshWhenVisible,
      );

      document.removeEventListener(
        "visibilitychange",
        refreshWhenVisible,
      );
    };
  }, []);

  // LOADING

  if (loading) {
    return (
      <main
        lang={
          language === "zh"
            ? "zh-CN"
            : "vi"
        }
        className="grid min-h-dvh place-items-center bg-[#020b12] text-white"
      >
        <div className="text-center">
          <div className="mx-auto mb-4 size-8 animate-spin rounded-full border-2 border-cyan-200/20 border-t-cyan-200" />

          <p className="text-sm text-slate-300">
            {localize(
              "Đang tải bản đồ khám phá...",
              "正在加载探索地图…",
            )}
          </p>
        </div>
      </main>
    );
  }

  // ERROR

  if (error) {
    return (
      <main
        lang={
          language === "zh"
            ? "zh-CN"
            : "vi"
        }
        className="grid min-h-dvh place-items-center bg-[#020b12] px-4 text-white"
      >
        <section className="max-w-lg rounded-2xl border border-rose-300/20 bg-rose-300/10 p-6 text-center">
          <h1 className="text-lg font-black">
            {localize(
              "Không mở được bản đồ",
              "无法打开地图",
            )}
          </h1>

          <p className="mt-2 text-sm text-rose-100">
            {localize(
              "Không tải được dữ liệu bản đồ. Vui lòng thử lại.",
              "无法加载地图数据，请重试。",
            )}
          </p>

          <button
            type="button"
            onClick={() =>
              window.location.reload()
            }
            className="mt-5 rounded-xl border border-white/15 px-4 py-2 text-sm font-bold hover:bg-white/10"
          >
            {localize(
              "Tải lại trang",
              "重新加载页面",
            )}
          </button>
        </section>
      </main>
    );
  }

  return (
    <ExploreChinaScreen
      regions={regions}
      onBack={() => router.push("/")}
      onOpenQuiz={(region, sticker) =>
        router.push(
          `/explore-china/quiz?regionId=${encodeURIComponent(
            region.id,
          )}&stickerId=${encodeURIComponent(
            sticker.id,
          )}`,
        )
      }
    />
  );
}