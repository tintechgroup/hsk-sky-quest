"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";

import {
  geoMercator,
  geoPath,
  geoArea,
  geoContains,
} from "d3-geo";

import type {
  Feature,
  FeatureCollection,
  Polygon,
  MultiPolygon,
} from "geojson";

// ======================================================
// TYPES
// ======================================================

interface ExploreQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface RegionItem {
  id: string;
  name: string;
  chineseName: string;
  pinyin: string;
  slug: string;
  geography: string;
  culture: string;
  landmark: string;
  exploreInfo: string;
  exploreQuestions: ExploreQuestion[];
  mapX: number;
  mapY: number;
  flightOrder: number;
  color: string;
  isActive: boolean;
}

interface RegionForm {
  name: string;
  chineseName: string;
  pinyin: string;
  slug: string;
  geography: string;
  culture: string;
  landmark: string;
  exploreInfo: string;
  exploreQuestionsJson: string;
  mapX: string;
  mapY: string;
  flightOrder: string;
  color: string;
  isActive: boolean;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  data?: unknown;
}

type Coordinate = [number, number];

type ChinaFeature = Feature<Polygon | MultiPolygon>;

type ChinaGeoData = FeatureCollection<
  Polygon | MultiPolygon
>;

type StatusFilter = "all" | "active" | "inactive";

// ======================================================
// CONFIG
// ======================================================

const MAP_WIDTH = 1200;
const MAP_HEIGHT = 780;
const MAP_URL = "/maps/china.geojson";

const INPUT =
  "min-h-12 w-full rounded-xl border border-white/10 bg-[#0d2c40] px-4 text-white outline-none transition focus:border-emerald-300 placeholder:text-slate-500 disabled:opacity-50";

const TEXTAREA =
  "w-full resize-y rounded-xl border border-white/10 bg-[#0d2c40] p-4 text-white outline-none transition focus:border-emerald-300 placeholder:text-slate-500";

const BUTTON =
  "min-h-11 rounded-xl border border-white/10 bg-white/5 px-4 font-bold transition hover:bg-white/10 disabled:opacity-50";

const PANEL =
  "min-w-0 rounded-3xl border border-emerald-300/20 bg-[#082132] p-4 shadow-xl sm:p-6";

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

const REGION_ALIASES: Record<string, string> = {
  "bac-kinh": "beijing",
  "thien-tan": "tianjin",
  "ha-bac": "hebei",
  "son-tay": "shanxi",
  "noi-mong-co": "neimenggu",
  "lieu-ninh": "liaoning",
  "cat-lam": "jilin",
  "hac-long-giang": "heilongjiang",
  "thuong-hai": "shanghai",
  "giang-to": "jiangsu",
  "chiet-giang": "zhejiang",
  "an-huy": "anhui",
  "phuc-kien": "fujian",
  "giang-tay": "jiangxi",
  "son-dong": "shandong",
  "ha-nam": "henan",
  "ho-bac": "hubei",
  "ho-nam": "hunan",
  "quang-dong": "guangdong",
  "quang-tay": "guangxi",
  "hai-nam": "hainan",
  "trung-khanh": "chongqing",
  "tu-xuyen": "sichuan",
  "quy-chau": "guizhou",
  "van-nam": "yunnan",
  "tay-tang": "xizang",
  "thiem-tay": "shanxii",
  "cam-tuc": "gansu",
  "thanh-hai": "qinghai",
  "ninh-ha": "ningxia",
  "tan-cuong": "xinjiang",
  "dai-loan": "taiwan",
  "hong-kong": "xianggang",
  "hong-cong": "xianggang",
  hongkong: "xianggang",
  "ma-cao": "aomen",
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

// ======================================================
// HELPERS
// ======================================================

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

function getString(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function getNumber(
  value: unknown,
  fallback = 0,
): number {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

function createEmptyForm(
  flightOrder = 0,
): RegionForm {
  return {
    name: "",
    chineseName: "",
    pinyin: "",
    slug: "",
    geography: "",
    culture: "",
    landmark: "",
    exploreInfo: "",
    exploreQuestionsJson: "[]",
    mapX: "",
    mapY: "",
    flightOrder: String(flightOrder),
    color: "#34d399",
    isActive: true,
  };
}

function getNextFlightOrder(
  regions: RegionItem[],
): number {
  return regions.length
    ? Math.max(
        ...regions.map((region) => region.flightOrder),
      ) + 1
    : 0;
}

function normalizeRegion(
  value: unknown,
): RegionItem | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const raw = value as Record<string, unknown>;

  const id =
    getString(raw.id) ||
    getString(raw._id);

  const name = getString(raw.name);

  if (!id || !name) {
    return null;
  }

  return {
    id,
    name,
    chineseName: getString(raw.chineseName),
    pinyin: getString(raw.pinyin),
    slug: getString(raw.slug),
    geography: getString(raw.geography),
    culture: getString(raw.culture),
    landmark: getString(raw.landmark),
    exploreInfo: getString(raw.exploreInfo),

    exploreQuestions: Array.isArray(
      raw.exploreQuestions,
    )
      ? raw.exploreQuestions
          .filter(
            (item) =>
              item !== null &&
              typeof item === "object",
          )
          .map((item, index) => ({
            id:
              getString(item.id) ||
              `q-${index + 1}`,

            question: getString(item.question),

            options: Array.isArray(item.options)
              ? item.options.map(getString)
              : [],

            correctIndex: getNumber(
              item.correctIndex,
            ),

            explanation: getString(
              item.explanation,
            ),
          }))
      : [],

    mapX: getNumber(raw.mapX),
    mapY: getNumber(raw.mapY),
    flightOrder: getNumber(raw.flightOrder),
    color: getString(raw.color) || "#34d399",
    isActive: raw.isActive !== false,
  };
}

async function readResponse(
  response: Response,
): Promise<ApiResponse> {
  try {
    return await response.json();
  } catch {
    return {
      success: false,
      message: "Máy chủ trả về dữ liệu không hợp lệ.",
    };
  }
}

// ======================================================
// XỬ LÝ BẢN ĐỒ ĐỊA LÝ
// ======================================================

function parseCoordinate(
  x: string | number,
  y: string | number,
): Coordinate | null {
  if (
    String(x).trim() === "" ||
    String(y).trim() === ""
  ) {
    return null;
  }

  const longitude = Number(x);
  const latitude = Number(y);

  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    Math.abs(longitude) > 180 ||
    Math.abs(latitude) > 90
  ) {
    return null;
  }

  return [longitude, latitude];
}

function getProvinceId(
  feature: ChinaFeature,
): string {
  return String(
    feature.properties?.adcode ?? "",
  );
}

function getProvinceName(
  feature: ChinaFeature,
): string {
  return String(
    feature.properties?.name ?? "Khu vực",
  );
}

function getProvinceForRegion(
  features: ChinaFeature[],
  region: {
    name: string;
    chineseName: string;
    slug: string;
  },
): ChinaFeature | undefined {
  const chineseName = region.chineseName.trim();

  if (chineseName.length >= 2) {
    const exact = features.find(
      (feature) =>
        getProvinceName(feature) === chineseName,
    );

    if (exact) return exact;

    const shortName = chineseName.replace(
      /(?:特别行政区|自治区|省|市)$/u,
      "",
    );

    const matches = features.filter(
      (feature) =>
        getProvinceName(feature).startsWith(
          shortName,
        ),
    );

    if (
      shortName.length >= 2 &&
      matches.length === 1
    ) {
      return matches[0];
    }
  }

  for (const candidate of [
    region.slug,
    region.name,
  ]) {
    const key = createSlug(candidate);
    const code =
      REGION_CODES[REGION_ALIASES[key] || key];

    if (code) {
      const feature = features.find(
        (item) =>
          Number(item.properties?.adcode) === code,
      );

      if (feature) {
        return feature;
      }
    }
  }

  return undefined;
}

function findProvinceAt(
  features: ChinaFeature[],
  coordinate: Coordinate,
) {
  return features.find((feature) =>
    geoContains(feature, coordinate),
  );
}

function normalizeChinaMap(
  data: ChinaGeoData,
): ChinaGeoData {
  if (
    data.type !== "FeatureCollection" ||
    !Array.isArray(data.features)
  ) {
    throw new Error(
      "Dữ liệu GeoJSON không hợp lệ.",
    );
  }

  const features = data.features
    .filter(
      (feature) =>
        feature.geometry &&
        (
          feature.geometry.type === "Polygon" ||
          feature.geometry.type === "MultiPolygon"
        ) &&
        getProvinceId(feature) !== "100000_JD",
    )
    .map((feature): ChinaFeature => {
      if (
        geoArea(feature) <= 2 * Math.PI
      ) {
        return feature;
      }

      const geometry = feature.geometry;

      if (geometry.type === "Polygon") {
        return {
          ...feature,
          geometry: {
            type: "Polygon",
            coordinates:
              geometry.coordinates.map(
                (ring) => [...ring].reverse(),
              ),
          },
        };
      }

      return {
        ...feature,
        geometry: {
          type: "MultiPolygon",
          coordinates:
            geometry.coordinates.map(
              (polygon) =>
                polygon.map(
                  (ring) => [...ring].reverse(),
                ),
            ),
        },
      };
    });

  if (!features.length) {
    throw new Error(
      "Không tìm thấy dữ liệu các tỉnh.",
    );
  }

  return {
    type: "FeatureCollection",
    features,
  };
}

function createChinaProjection(
  geoData: ChinaGeoData,
) {
  const fittingData: ChinaGeoData = {
    type: "FeatureCollection",

    features: geoData.features.flatMap(
      (feature): ChinaFeature[] => {
        const geometry = feature.geometry;

        if (geometry.type === "Polygon") {
          return geometry.coordinates[0]?.some(
            (coordinate) => coordinate[1] >= 18,
          )
            ? [feature]
            : [];
        }

        const polygons =
          geometry.coordinates.filter(
            (polygon) =>
              polygon[0]?.some(
                (coordinate) =>
                  coordinate[1] >= 18,
              ),
          );

        return polygons.length
          ? [
              {
                ...feature,
                geometry: {
                  type: "MultiPolygon",
                  coordinates: polygons,
                },
              },
            ]
          : [];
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
}

function pointInView(
  point: Coordinate | null,
): point is Coordinate {
  return (
    point !== null &&
    Number.isFinite(point[0]) &&
    Number.isFinite(point[1]) &&
    point[0] >= 0 &&
    point[0] <= MAP_WIDTH &&
    point[1] >= 0 &&
    point[1] <= MAP_HEIGHT
  );
}

// ======================================================
// COMPONENT BẢN ĐỒ CHỌN TỌA ĐỘ
// ======================================================

interface RegionMapProps {
  form: RegionForm;
  regions: RegionItem[];
  editingRegionId: string | null;
  disabled: boolean;
  onSelect: (x: string, y: string) => void;
}

function RegionMap({
  form,
  regions,
  editingRegionId,
  disabled,
  onSelect,
}: RegionMapProps) {
  const [geoData, setGeoData] =
    useState<ChinaGeoData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const [zoom, setZoom] = useState(1);

  const scrollRef =
    useRef<HTMLDivElement>(null);

  const {
    name,
    chineseName,
    slug,
    mapX,
    mapY,
  } = form;

  // Tải dữ liệu bản đồ hiện có trong public/maps
  useEffect(() => {
    const controller = new AbortController();

    async function loadMap() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          MAP_URL,
          {
            signal: controller.signal,
            cache: "force-cache",
          },
        );

        if (!response.ok) {
          throw new Error(
            `Không tải được ${MAP_URL}`,
          );
        }

        const data =
          (await response.json()) as ChinaGeoData;

        if (!controller.signal.aborted) {
          setGeoData(
            normalizeChinaMap(data),
          );
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Không tải được bản đồ.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadMap();

    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    setNotice("");
  }, [
    editingRegionId,
    name,
    chineseName,
    slug,
    mapX,
    mapY,
  ]);

  const projection = useMemo(
    () =>
      geoData
        ? createChinaProjection(geoData)
        : null,
    [geoData],
  );

  const pathGenerator = useMemo(
    () =>
      projection
        ? geoPath(projection)
        : null,
    [projection],
  );

  // Chỉ dựng lại đường biên khi dữ liệu thay đổi
  const provincePaths = useMemo(() => {
    if (!geoData || !pathGenerator) {
      return [];
    }

    return geoData.features.map(
      (feature, index) => ({
        id:
          getProvinceId(feature) ||
          String(index),

        name: getProvinceName(feature),

        path: pathGenerator(feature) || "",
      }),
    );
  }, [geoData, pathGenerator]);

  const expectedProvince = useMemo(() => {
    if (!geoData) return undefined;

    return getProvinceForRegion(
      geoData.features,
      {
        name,
        chineseName,
        slug,
      },
    );
  }, [geoData, name, chineseName, slug]);

  const coordinate = useMemo(
    () => parseCoordinate(mapX, mapY),
    [mapX, mapY],
  );

  const selectedProvince = useMemo(() => {
    if (!geoData || !coordinate) {
      return undefined;
    }

    if (
      expectedProvince &&
      geoContains(
        expectedProvince,
        coordinate,
      )
    ) {
      return expectedProvince;
    }

    return findProvinceAt(
      geoData.features,
      coordinate,
    );
  }, [
    geoData,
    coordinate,
    expectedProvince,
  ]);

  const selectedPoint = useMemo(() => {
    if (
      !projection ||
      !coordinate ||
      !selectedProvince
    ) {
      return null;
    }

    const point = projection(coordinate);

    return pointInView(point)
      ? point
      : null;
  }, [
    projection,
    coordinate,
    selectedProvince,
  ]);

  const markers = useMemo(() => {
    if (!geoData || !projection) {
      return {
        points: [],
        invalidCount: 0,
      };
    }

    const points: {
      region: RegionItem;
      point: Coordinate;
    }[] = [];

    let invalidCount = 0;

    for (const region of regions) {
      if (region.id === editingRegionId) {
        continue;
      }

      const coord = parseCoordinate(
        region.mapX,
        region.mapY,
      );

      if (!coord) {
        invalidCount++;
        continue;
      }

      const province =
        getProvinceForRegion(
          geoData.features,
          region,
        );

      const inside = province
        ? geoContains(province, coord)
        : Boolean(
            findProvinceAt(
              geoData.features,
              coord,
            ),
          );

      const point = inside
        ? projection(coord)
        : null;

      if (!pointInView(point)) {
        invalidCount++;
        continue;
      }

      points.push({
        region,
        point,
      });
    }

    return {
      points,
      invalidCount,
    };
  }, [
    geoData,
    projection,
    regions,
    editingRegionId,
  ]);

  const highlightedId = expectedProvince
    ? getProvinceId(expectedProvince)
    : selectedProvince
      ? getProvinceId(selectedProvince)
      : "";

  // ====================================================
  // PHÓNG TO / THU NHỎ
  // ====================================================

  function changeZoom(next: number) {
    const value = Math.max(
      1,
      Math.min(4, next),
    );

    const viewport = scrollRef.current;

    if (value === zoom) return;

    const centerX = viewport
      ? (
          viewport.scrollLeft +
          viewport.clientWidth / 2
        ) /
        Math.max(1, viewport.scrollWidth)
      : 0.5;

    const centerY = viewport
      ? (
          viewport.scrollTop +
          viewport.clientHeight / 2
        ) /
        Math.max(1, viewport.scrollHeight)
      : 0.5;

    setZoom(value);

    requestAnimationFrame(() => {
      const current = scrollRef.current;

      if (!current) return;

      current.scrollLeft =
        centerX * current.scrollWidth -
        current.clientWidth / 2;

      current.scrollTop =
        centerY * current.scrollHeight -
        current.clientHeight / 2;
    });
  }

  // ====================================================
  // BẤM BẢN ĐỒ -> LẤY KINH ĐỘ VÀ VĨ ĐỘ
  // ====================================================

  function handleMapClick(
    event: MouseEvent<SVGSVGElement>,
  ) {
    if (
      disabled ||
      !projection ||
      !projection.invert ||
      !geoData
    ) {
      return;
    }

    const svg = event.currentTarget;
    const matrix = svg.getScreenCTM();

    if (!matrix) return;

    let local: DOMPoint;

    try {
      local = new DOMPoint(
        event.clientX,
        event.clientY,
      ).matrixTransform(
        matrix.inverse(),
      );
    } catch {
      return;
    }

    // Chuyển từ tọa độ SVG sang kinh độ/vĩ độ thật
    const coord = projection.invert([
      local.x,
      local.y,
    ]);

    if (!coord) return;

    const province =
      expectedProvince &&
      geoContains(
        expectedProvince,
        coord,
      )
        ? expectedProvince
        : findProvinceAt(
            geoData.features,
            coord,
          );

    // Không chọn ra ngoài biển
    if (!province) {
      setNotice(
        "Vị trí nằm ngoài đường biên bản đồ. Vui lòng chọn trong một tỉnh.",
      );

      return;
    }

    // Không chọn nhầm tỉnh đang chỉnh sửa
    if (
      expectedProvince &&
      getProvinceId(province) !==
        getProvinceId(expectedProvince)
    ) {
      setNotice(
        `Bạn đang chọn ${getProvinceName(province)}. Hãy chọn trong vùng ${getProvinceName(expectedProvince)} đang tô sáng.`,
      );

      return;
    }

    const rounded: Coordinate = [
      Number(coord[0].toFixed(6)),
      Number(coord[1].toFixed(6)),
    ];

    const finalCoordinate = geoContains(
      province,
      rounded,
    )
      ? rounded
      : coord;

    setNotice("");

    onSelect(
      String(finalCoordinate[0]),
      String(finalCoordinate[1]),
    );
  }

  return (
    <div className="mt-5 min-w-0">

      {/* MAP TOOLBAR */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black">
            Bản đồ chọn vị trí
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Bấm trực tiếp vào tỉnh để lấy tọa độ.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0d2c40] p-1">

          <button
            type="button"
            aria-label="Thu nhỏ"
            disabled={zoom <= 1}
            onClick={() =>
              changeZoom(zoom - 0.5)
            }
            className="grid size-9 place-items-center rounded-lg text-xl hover:bg-white/10 disabled:opacity-30"
          >
            −
          </button>

          <button
            type="button"
            onClick={() => changeZoom(1)}
            title="Trở về toàn cảnh"
            className="min-w-12 text-xs font-bold text-cyan-200"
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            type="button"
            aria-label="Phóng to"
            disabled={zoom >= 4}
            onClick={() =>
              changeZoom(zoom + 0.5)
            }
            className="grid size-9 place-items-center rounded-lg text-xl hover:bg-white/10 disabled:opacity-30"
          >
            +
          </button>

        </div>
      </div>

      {/* MAP */}
      <div className="overflow-hidden rounded-2xl border border-cyan-300/20 bg-[#061520]">

        {loading ? (
          <div className="grid min-h-64 place-items-center text-sm text-slate-400">
            Đang tải bản đồ...
          </div>
        ) : error ? (
          <div className="grid min-h-64 place-items-center p-5 text-center">
            <div>
              <p className="font-bold text-red-300">
                Không tải được bản đồ
              </p>

              <p className="mt-2 text-xs text-slate-400">
                {error}
              </p>

              <button
                type="button"
                onClick={() =>
                  setRetry((value) => value + 1)
                }
                className={`${BUTTON} mt-4`}
              >
                Tải lại
              </button>
            </div>
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="max-h-[520px] overflow-auto overscroll-contain"
          >
            <svg
              viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
              preserveAspectRatio="xMidYMid meet"
              onClick={handleMapClick}
              aria-label="Bản đồ chọn tọa độ tỉnh"
              className={`block h-auto max-w-none ${
                disabled
                  ? "cursor-not-allowed"
                  : "cursor-crosshair"
              }`}
              style={{
                width: `${zoom * 100}%`,
                background:
                  "radial-gradient(ellipse at center, #123949, #061520 85%)",
              }}
            >

              <defs>
                <linearGradient
                  id="adminProvinceGradient"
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
              </defs>

              {/* ĐƯỜNG BIÊN CÁC TỈNH */}
              <g
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                {provincePaths.map(
                  (province) => (
                    <path
                      key={province.id}
                      d={province.path}
                      fill={
                        province.id === highlightedId
                          ? "#34d399"
                          : "url(#adminProvinceGradient)"
                      }
                      stroke={
                        province.id === highlightedId
                          ? "#ffffff"
                          : "#b7f0ee"
                      }
                      strokeWidth={
                        province.id === highlightedId
                          ? 2
                          : 0.8
                      }
                      vectorEffect="non-scaling-stroke"
                      className="transition-colors hover:fill-cyan-300"
                    >
                      <title>
                        {province.name}
                      </title>
                    </path>
                  ),
                )}
              </g>

              {/* ĐIỂM TỈNH ĐÃ TẠO */}
              {markers.points.map(
                ({ region, point }) => (
                  <g
                    key={region.id}
                    opacity={
                      region.isActive
                        ? 1
                        : 0.45
                    }
                  >
                    <title>
                      {region.name}
                      {" · "}
                      {region.mapX}
                      {", "}
                      {region.mapY}
                    </title>

                    <circle
                      cx={point[0]}
                      cy={point[1]}
                      r={8 / Math.sqrt(zoom)}
                      fill={region.color}
                      stroke="white"
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                ),
              )}

              {/* VỊ TRÍ ĐANG CHỌN */}
              {selectedPoint && (
                <g
                  pointerEvents="none"
                  transform={`translate(${selectedPoint[0]} ${selectedPoint[1]})`}
                >
                  <circle
                    r={22 / Math.sqrt(zoom)}
                    fill="#34d399"
                    opacity="0.28"
                  />

                  <circle
                    r={11 / Math.sqrt(zoom)}
                    fill={form.color}
                    stroke="white"
                    strokeWidth="2.5"
                    vectorEffect="non-scaling-stroke"
                  />

                  <circle
                    r={3 / Math.sqrt(zoom)}
                    fill="white"
                  />
                </g>
              )}

            </svg>
          </div>
        )}
      </div>

      {/* LEGEND */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-400">

        <span className="flex items-center gap-2">
          <span className="size-3 rounded-full border border-white bg-emerald-400" />
          Vị trí đang chọn
        </span>

        <span className="flex items-center gap-2">
          <span className="size-3 rounded-full border border-white bg-cyan-400" />
          Tỉnh đã tạo
        </span>

      </div>

      {/* THÔNG TIN TỌA ĐỘ */}
      <div className="mt-3 rounded-xl border border-white/10 bg-[#0d2c40] p-3 text-xs leading-6">

        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-slate-400">
              Kinh độ X
            </span>

            <strong className="block text-emerald-300">
              {mapX || "Chưa chọn"}
            </strong>
          </div>

          <div>
            <span className="text-slate-400">
              Vĩ độ Y
            </span>

            <strong className="block text-emerald-300">
              {mapY || "Chưa chọn"}
            </strong>
          </div>
        </div>

        {expectedProvince && (
          <p className="mt-2 text-cyan-200">
            Tỉnh đang chỉnh:{" "}
            {getProvinceName(expectedProvince)}
          </p>
        )}

        {selectedProvince && (
          <p className="text-emerald-300">
            Vị trí hiện tại:{" "}
            {getProvinceName(selectedProvince)}
          </p>
        )}

        {coordinate &&
          geoData &&
          !selectedPoint && (
            <p className="mt-2 text-amber-300">
              Tọa độ cũ không nằm trong vùng bản đồ.
              Hãy chọn lại vị trí.
            </p>
          )}

        {selectedProvince &&
          expectedProvince &&
          getProvinceId(selectedProvince) !==
            getProvinceId(expectedProvince) && (
            <p className="mt-2 text-amber-300">
              Tọa độ hiện tại đang nằm sai tỉnh.
            </p>
          )}

      </div>

      {notice && (
        <div
          role="status"
          className="mt-3 rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-xs text-amber-200"
        >
          {notice}
        </div>
      )}

      {markers.invalidCount > 0 && (
        <p className="mt-3 text-xs text-slate-400">
          Có {markers.invalidCount} điểm cũ chưa đúng
          vị trí nên không hiển thị trên bản đồ.
        </p>
      )}

    </div>
  );
}

// ======================================================
// ADMIN PAGE
// ======================================================

export default function AdminRegionsPage() {
  const [regions, setRegions] =
    useState<RegionItem[]>([]);

  const [form, setForm] =
    useState<RegionForm>(
      createEmptyForm(),
    );

  const [
    editingRegionId,
    setEditingRegionId,
  ] = useState<string | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isSaving, setIsSaving] =
    useState(false);

  const [
    processingRegionId,
    setProcessingRegionId,
  ] = useState<string | null>(null);

  const [
    isAuthorized,
    setIsAuthorized,
  ] = useState(true);

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [errorMessage, setErrorMessage] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  // ====================================================
  // LOAD REGIONS
  // ====================================================

  const loadRegions = useCallback(
    async (): Promise<RegionItem[] | null> => {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const response = await fetch(
          "/api/regions?scope=admin",
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          },
        );

        const result =
          await readResponse(response);

        if (
          response.status === 401 ||
          response.status === 403
        ) {
          setIsAuthorized(false);
          setRegions([]);

          throw new Error(
            result.message ||
              "Bạn không có quyền quản trị.",
          );
        }

        if (
          !response.ok ||
          result.success !== true
        ) {
          throw new Error(
            result.message ||
              "Không thể tải danh sách tỉnh.",
          );
        }

        const data = Array.isArray(result.data)
          ? result.data
              .map(normalizeRegion)
              .filter(
                (
                  region,
                ): region is RegionItem =>
                  region !== null,
              )
              .sort(
                (a, b) =>
                  a.flightOrder -
                  b.flightOrder,
              )
          : [];

        setRegions(data);
        setIsAuthorized(true);

        return data;
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Lỗi tải dữ liệu.",
        );

        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      const data = await loadRegions();

      if (!cancelled && data) {
        setForm(
          createEmptyForm(
            getNextFlightOrder(data),
          ),
        );
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [loadRegions]);

  // ====================================================
  // FILTER
  // ====================================================

  const filteredRegions = useMemo(() => {
    const keyword =
      search.trim().toLowerCase();

    return regions.filter((region) => {
      const matchSearch =
        !keyword ||
        [
          region.name,
          region.chineseName,
          region.pinyin,
          region.slug,
        ].some((value) =>
          value
            .toLowerCase()
            .includes(keyword),
        );

      const matchStatus =
        statusFilter === "all" ||
        (
          statusFilter === "active" &&
          region.isActive
        ) ||
        (
          statusFilter === "inactive" &&
          !region.isActive
        );

      return matchSearch && matchStatus;
    });
  }, [regions, search, statusFilter]);

  const activeCount = regions.filter(
    (region) => region.isActive,
  ).length;

  // ====================================================
  // FORM
  // ====================================================

  function clearMessages() {
    setErrorMessage("");
    setSuccessMessage("");
  }

  function updateForm<
    Key extends keyof RegionForm,
  >(
    key: Key,
    value: RegionForm[Key],
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    clearMessages();
  }

  function handleNameChange(value: string) {
    setForm((previous) => ({
      ...previous,
      name: value,

      slug:
        !previous.slug ||
        previous.slug ===
          createSlug(previous.name)
          ? createSlug(value)
          : previous.slug,
    }));

    clearMessages();
  }

  function handlePositionSelect(
    x: string,
    y: string,
  ) {
    setForm((previous) => ({
      ...previous,
      mapX: x,
      mapY: y,
    }));

    clearMessages();
  }

  function startEditing(region: RegionItem) {
    setEditingRegionId(region.id);

    setForm({
      name: region.name,
      chineseName: region.chineseName,
      pinyin: region.pinyin,
      slug: region.slug,
      geography: region.geography,
      culture: region.culture,
      landmark: region.landmark,
      exploreInfo: region.exploreInfo,

      exploreQuestionsJson: JSON.stringify(
        region.exploreQuestions,
        null,
        2,
      ),

      mapX: String(region.mapX),
      mapY: String(region.mapY),
      flightOrder: String(region.flightOrder),
      color: region.color,
      isActive: region.isActive,
    });

    clearMessages();

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function cancelEditing() {
    setEditingRegionId(null);

    setForm(
      createEmptyForm(
        getNextFlightOrder(regions),
      ),
    );

    clearMessages();
  }

  // ====================================================
  // VALIDATION
  // ====================================================

  function validateForm(): string {
    if (!form.name.trim()) {
      return "Vui lòng nhập tên tiếng Việt.";
    }

    if (!form.chineseName.trim()) {
      return "Vui lòng nhập tên tiếng Trung.";
    }

    if (!form.pinyin.trim()) {
      return "Vui lòng nhập Pinyin.";
    }

    if (!createSlug(form.slug)) {
      return "Vui lòng nhập slug hợp lệ.";
    }

    if (!form.geography.trim()) {
      return "Vui lòng nhập địa lý.";
    }

    if (!form.culture.trim()) {
      return "Vui lòng nhập văn hóa.";
    }

    if (!form.landmark.trim()) {
      return "Vui lòng nhập địa danh.";
    }

    if (
      !form.mapX.trim() ||
      !form.mapY.trim() ||
      !Number.isFinite(Number(form.mapX)) ||
      !Number.isFinite(Number(form.mapY))
    ) {
      return "Vui lòng chọn vị trí hoặc nhập tọa độ hợp lệ.";
    }

    const order = Number(form.flightOrder);

    if (
      !Number.isInteger(order) ||
      order < 0
    ) {
      return "Thứ tự bay phải là số nguyên không âm.";
    }

    if (
      !/^#[0-9a-fA-F]{6}$/.test(
        form.color,
      )
    ) {
      return "Màu không hợp lệ.";
    }

    try {
      const questions = JSON.parse(
        form.exploreQuestionsJson || "[]",
      );

      if (
        !Array.isArray(questions) ||
        questions.some(
          (question) =>
            !question ||
            typeof question !== "object" ||
            typeof question.question !== "string" ||
            !question.question.trim() ||
            !Array.isArray(question.options) ||
            question.options.length !== 4 ||
            question.options.some(
              (option: unknown) =>
                typeof option !== "string" ||
                !option.trim(),
            ) ||
            !Number.isInteger(
              question.correctIndex,
            ) ||
            question.correctIndex < 0 ||
            question.correctIndex > 3,
        )
      ) {
        return "Mỗi câu hỏi cần có question, 4 options và correctIndex từ 0 đến 3.";
      }
    } catch {
      return "Danh sách câu hỏi JSON không hợp lệ.";
    }

    return "";
  }

  // ====================================================
  // CREATE / UPDATE
  // ====================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSaving) return;

    const validationError =
      validateForm();

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    try {
      setIsSaving(true);
      clearMessages();

      const payload = {
        name: form.name.trim(),
        chineseName: form.chineseName.trim(),
        pinyin: form.pinyin.trim(),
        slug: createSlug(form.slug),
        geography: form.geography.trim(),
        culture: form.culture.trim(),
        landmark: form.landmark.trim(),
        exploreInfo: form.exploreInfo.trim(),

        exploreQuestions: JSON.parse(
          form.exploreQuestionsJson || "[]",
        ),

        mapX: Number(form.mapX),
        mapY: Number(form.mapY),
        flightOrder: Number(form.flightOrder),
        color: form.color,
        isActive: form.isActive,
      };

      const response = await fetch(
        editingRegionId
          ? `/api/regions/${editingRegionId}`
          : "/api/regions",
        {
          method: editingRegionId
            ? "PATCH"
            : "POST",

          credentials: "include",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify(payload),
        },
      );

      const result =
        await readResponse(response);

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        setIsAuthorized(false);
      }

      if (
        !response.ok ||
        result.success !== true
      ) {
        throw new Error(
          result.message ||
            "Không thể lưu tỉnh.",
        );
      }

      setSuccessMessage(
        editingRegionId
          ? "Cập nhật tỉnh thành công."
          : "Thêm tỉnh thành công.",
      );

      setEditingRegionId(null);

      const data = await loadRegions();

      setForm(
        createEmptyForm(
          getNextFlightOrder(
            data ?? regions,
          ),
        ),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Không thể lưu tỉnh.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  // ====================================================
  // ẨN / KÍCH HOẠT TỈNH
  // ====================================================

  async function toggleRegionStatus(
    region: RegionItem,
  ) {
    if (processingRegionId) return;

    if (
      region.isActive &&
      !window.confirm(
        `Bạn có chắc muốn ẩn tỉnh "${region.name}"?`,
      )
    ) {
      return;
    }

    try {
      clearMessages();

      setProcessingRegionId(region.id);

      const nextStatus = !region.isActive;

      const response = await fetch(
        `/api/regions/${region.id}`,
        {
          method: "PATCH",

          credentials: "include",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            isActive: nextStatus,
          }),
        },
      );

      const result =
        await readResponse(response);

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        setIsAuthorized(false);
      }

      if (
        !response.ok ||
        result.success !== true
      ) {
        throw new Error(
          result.message ||
            "Không thể cập nhật trạng thái.",
        );
      }

      setRegions((previous) =>
        previous.map((item) =>
          item.id === region.id
            ? {
                ...item,
                isActive: nextStatus,
              }
            : item,
        ),
      );

      if (editingRegionId === region.id) {
        setForm((previous) => ({
          ...previous,
          isActive: nextStatus,
        }));
      }

      setSuccessMessage(
        nextStatus
          ? "Đã kích hoạt tỉnh."
          : "Đã ẩn tỉnh.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Cập nhật thất bại.",
      );
    } finally {
      setProcessingRegionId(null);
    }
  }

  // ====================================================
  // GIAO DIỆN
  // ====================================================

  return (
    <main className="min-h-screen bg-[#04131f] px-3 py-5 font-sans text-white sm:px-6 lg:px-8">

      <div className="mx-auto max-w-[1800px]">

        {/* HEADER */}
        <header className={`${PANEL} mb-6 flex flex-col justify-between gap-5 lg:flex-row lg:items-center`}>

          <div>
            <p className="mb-2 text-xs font-black tracking-widest text-emerald-300">
              ADMIN · HSK SKY QUEST
            </p>

            <h1 className="text-2xl font-black sm:text-3xl">
              Quản lý tỉnh khám phá
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Quản lý tỉnh và tọa độ trên bản đồ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            <div className="rounded-xl bg-blue-300/10 px-4 py-2 text-center">
              <strong className="block text-blue-300">
                {regions.length}
              </strong>

              <span className="text-xs text-slate-400">
                Tổng tỉnh
              </span>
            </div>

            <div className="rounded-xl bg-emerald-300/10 px-4 py-2 text-center">
              <strong className="block text-emerald-300">
                {activeCount}
              </strong>

              <span className="text-xs text-slate-400">
                Hoạt động
              </span>
            </div>

            <div className="rounded-xl bg-amber-300/10 px-4 py-2 text-center">
              <strong className="block text-amber-300">
                {regions.length - activeCount}
              </strong>

              <span className="text-xs text-slate-400">
                Đã ẩn
              </span>
            </div>

            <Link
              href="/admin/questions"
              className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm font-bold text-amber-200"
            >
              Quản lý câu hỏi
            </Link>

            <Link
              href="/explore-china"
              className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm font-bold text-emerald-200"
            >
              Xem bản đồ
            </Link>

          </div>
        </header>

        {!isAuthorized ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-500/10 p-8 text-center">
            <h2 className="text-xl font-bold">
              Không có quyền truy cập
            </h2>

            <p className="mt-3 text-red-200">
              {errorMessage}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">

            {/* FORM */}
            <section className={`${PANEL} self-start`}>

              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-xl font-black sm:text-2xl">
                  {editingRegionId
                    ? "Cập nhật tỉnh"
                    : "Thêm tỉnh mới"}
                </h2>

                {editingRegionId && (
                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={isSaving}
                    className={BUTTON}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-5"
              >

                {/* THÔNG TIN CHUNG */}
                <div className="grid gap-4 sm:grid-cols-2">

                  <label>
                    <span className="mb-2 block text-sm font-bold">
                      Tên tiếng Việt *
                    </span>

                    <input
                      required
                      value={form.name}
                      onChange={(event) =>
                        handleNameChange(
                          event.target.value,
                        )
                      }
                      placeholder="Bắc Kinh"
                      className={INPUT}
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">
                      Tên tiếng Trung *
                    </span>

                    <input
                      required
                      value={form.chineseName}
                      onChange={(event) =>
                        updateForm(
                          "chineseName",
                          event.target.value,
                        )
                      }
                      placeholder="北京"
                      className={INPUT}
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">
                      Pinyin *
                    </span>

                    <input
                      required
                      value={form.pinyin}
                      onChange={(event) =>
                        updateForm(
                          "pinyin",
                          event.target.value,
                        )
                      }
                      placeholder="Běijīng"
                      className={INPUT}
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">
                      Slug *
                    </span>

                    <input
                      required
                      value={form.slug}
                      onChange={(event) =>
                        updateForm(
                          "slug",
                          createSlug(
                            event.target.value,
                          ),
                        )
                      }
                      placeholder="bac-kinh"
                      className={INPUT}
                    />
                  </label>

                </div>

                {/* BẢN ĐỒ CHỌN VỊ TRÍ */}
                <div className="rounded-2xl border border-emerald-300/20 bg-[#061a29] p-3 sm:p-4">

                  <h3 className="text-base font-black text-emerald-300">
                    Chọn vị trí trên bản đồ
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Chọn đúng vị trí trong đường biên
                    của tỉnh. Hệ thống tự cập nhật
                    kinh độ và vĩ độ.
                  </p>

                  <RegionMap
                    form={form}
                    regions={regions}
                    editingRegionId={editingRegionId}
                    disabled={isSaving}
                    onSelect={handlePositionSelect}
                  />

                  <div className="mt-4 grid grid-cols-2 gap-3">

                    <label>
                      <span className="mb-2 block text-sm font-bold">
                        Kinh độ X *
                      </span>

                      <input
                        required
                        type="number"
                        step="any"
                        value={form.mapX}
                        onChange={(event) =>
                          updateForm(
                            "mapX",
                            event.target.value,
                          )
                        }
                        placeholder="116.4074"
                        className={INPUT}
                      />
                    </label>

                    <label>
                      <span className="mb-2 block text-sm font-bold">
                        Vĩ độ Y *
                      </span>

                      <input
                        required
                        type="number"
                        step="any"
                        value={form.mapY}
                        onChange={(event) =>
                          updateForm(
                            "mapY",
                            event.target.value,
                          )
                        }
                        placeholder="39.9042"
                        className={INPUT}
                      />
                    </label>

                  </div>
                </div>

                {/* NỘI DUNG */}
                {(
                  [
                    {
                      key: "geography",
                      label: "Địa lý",
                      required: true,
                    },
                    {
                      key: "culture",
                      label: "Văn hóa",
                      required: true,
                    },
                    {
                      key: "landmark",
                      label: "Địa danh nổi bật",
                      required: true,
                    },
                    {
                      key: "exploreInfo",
                      label: "Nội dung khám phá",
                      required: false,
                    },
                  ] as const
                ).map((field) => (
                  <label
                    key={field.key}
                    className="block"
                  >
                    <span className="mb-2 block text-sm font-bold">
                      {field.label}
                      {field.required ? " *" : ""}
                    </span>

                    <textarea
                      rows={3}
                      required={field.required}
                      value={form[field.key]}
                      onChange={(event) =>
                        updateForm(
                          field.key,
                          event.target.value,
                        )
                      }
                      className={TEXTAREA}
                      placeholder={`Nhập ${field.label.toLowerCase()}...`}
                    />
                  </label>
                ))}

                {/* CÂU HỎI */}
                <label className="block">
                  <span className="mb-2 block text-sm font-bold">
                    Câu hỏi khám phá JSON
                  </span>

                  <textarea
                    rows={8}
                    spellCheck={false}
                    value={form.exploreQuestionsJson}
                    onChange={(event) =>
                      updateForm(
                        "exploreQuestionsJson",
                        event.target.value,
                      )
                    }
                    className={`${TEXTAREA} font-mono text-xs`}
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    Nếu chưa có câu hỏi, giữ nguyên [].
                  </p>
                </label>

                {/* KHÁC */}
                <div className="grid gap-3 sm:grid-cols-3">

                  <label>
                    <span className="mb-2 block text-sm font-bold">
                      Thứ tự bay
                    </span>

                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.flightOrder}
                      onChange={(event) =>
                        updateForm(
                          "flightOrder",
                          event.target.value,
                        )
                      }
                      className={INPUT}
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">
                      Màu điểm tỉnh
                    </span>

                    <input
                      type="color"
                      value={form.color}
                      onChange={(event) =>
                        updateForm(
                          "color",
                          event.target.value,
                        )
                      }
                      className="h-12 w-full cursor-pointer rounded-xl bg-[#0d2c40] p-1"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-sm font-bold">
                      Trạng thái
                    </span>

                    <select
                      value={
                        form.isActive
                          ? "active"
                          : "inactive"
                      }
                      onChange={(event) =>
                        updateForm(
                          "isActive",
                          event.target.value ===
                            "active",
                        )
                      }
                      className={INPUT}
                    >
                      <option value="active">
                        Hoạt động
                      </option>

                      <option value="inactive">
                        Tạm ẩn
                      </option>
                    </select>
                  </label>

                </div>

                {errorMessage && (
                  <div className="rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">
                    {errorMessage}
                  </div>
                )}

                {successMessage && (
                  <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                    {successMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSaving}
                  className="min-h-14 w-full rounded-xl bg-emerald-400 px-5 font-black text-[#052d31] transition hover:bg-emerald-300 disabled:opacity-50"
                >
                  {isSaving
                    ? "Đang lưu..."
                    : editingRegionId
                      ? "Lưu thay đổi"
                      : "Thêm tỉnh mới"}
                </button>

              </form>
            </section>

            {/* DANH SÁCH TỈNH */}
            <section className={`${PANEL} self-start`}>

              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black">
                    Danh sách tỉnh
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    {filteredRegions.length} /{" "}
                    {regions.length} tỉnh
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() =>
                    void loadRegions()
                  }
                  className={BUTTON}
                >
                  Làm mới
                </button>
              </div>

              <div className="mb-5 grid gap-3 sm:grid-cols-2">

                <input
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value,
                    )
                  }
                  placeholder="Tìm tên tỉnh..."
                  className={INPUT}
                />

                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value as StatusFilter,
                    )
                  }
                  className={INPUT}
                >
                  <option value="all">
                    Tất cả trạng thái
                  </option>

                  <option value="active">
                    Đang hoạt động
                  </option>

                  <option value="inactive">
                    Đã ẩn
                  </option>
                </select>

              </div>

              {isLoading ? (
                <div className="grid min-h-64 place-items-center text-slate-400">
                  Đang tải danh sách tỉnh...
                </div>
              ) : filteredRegions.length === 0 ? (
                <div className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-white/10 text-sm text-slate-400">
                  Không có tỉnh phù hợp.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">

                  {filteredRegions.map(
                    (region) => (
                      <article
                        key={region.id}
                        className={`min-w-0 overflow-hidden rounded-2xl border bg-[#0b2a3d] ${
                          editingRegionId === region.id
                            ? "border-emerald-400"
                            : "border-white/10"
                        }`}
                      >

                        <div
                          className="h-1.5"
                          style={{
                            backgroundColor:
                              region.color,
                          }}
                        />

                        <div className="p-4">

                          <div className="flex items-start justify-between gap-2">

                            <div className="min-w-0">
                              <h3 className="truncate text-lg font-black">
                                {region.name}
                              </h3>

                              <p className="mt-1 text-sm text-amber-200">
                                {region.chineseName}
                              </p>

                              <p className="mt-1 truncate text-xs text-slate-400">
                                {region.pinyin}
                              </p>
                            </div>

                            <span
                              className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${
                                region.isActive
                                  ? "bg-emerald-400/10 text-emerald-300"
                                  : "bg-red-400/10 text-red-300"
                              }`}
                            >
                              {region.isActive
                                ? "Hoạt động"
                                : "Đã ẩn"}
                            </span>

                          </div>

                          <p className="mt-2 truncate text-xs text-slate-500">
                            /{region.slug}
                          </p>

                          <div className="mt-4 grid grid-cols-3 gap-2">

                            <div className="rounded-lg bg-white/5 p-2 text-center">
                              <small className="block text-slate-400">
                                Thứ tự
                              </small>

                              <strong className="text-sm">
                                {region.flightOrder}
                              </strong>
                            </div>

                            <div className="min-w-0 rounded-lg bg-white/5 p-2 text-center">
                              <small className="block text-slate-400">
                                X
                              </small>

                              <strong className="block truncate text-sm">
                                {region.mapX}
                              </strong>
                            </div>

                            <div className="min-w-0 rounded-lg bg-white/5 p-2 text-center">
                              <small className="block text-slate-400">
                                Y
                              </small>

                              <strong className="block truncate text-sm">
                                {region.mapY}
                              </strong>
                            </div>

                          </div>

                          <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-400">
                            {region.geography}
                          </p>

                          <div className="mt-4 grid grid-cols-2 gap-2">

                            <button
                              type="button"
                              disabled={
                                isSaving ||
                                processingRegionId !== null
                              }
                              onClick={() =>
                                startEditing(region)
                              }
                              className="min-h-11 rounded-lg border border-blue-300/20 bg-blue-300/10 text-sm font-bold text-blue-200 hover:bg-blue-300/20 disabled:opacity-50"
                            >
                              Chỉnh sửa
                            </button>

                            <button
                              type="button"
                              disabled={
                                processingRegionId !== null
                              }
                              onClick={() =>
                                void toggleRegionStatus(
                                  region,
                                )
                              }
                              className={`min-h-11 rounded-lg border text-sm font-bold disabled:opacity-50 ${
                                region.isActive
                                  ? "border-amber-300/20 bg-amber-300/10 text-amber-200"
                                  : "border-emerald-300/20 bg-emerald-300/10 text-emerald-200"
                              }`}
                            >
                              {processingRegionId === region.id
                                ? "Đang xử lý..."
                                : region.isActive
                                  ? "Ẩn tỉnh"
                                  : "Kích hoạt"}
                            </button>

                          </div>
                        </div>
                      </article>
                    ),
                  )}

                </div>
              )}

            </section>
          </div>
        )}
      </div>
    </main>
  );
}