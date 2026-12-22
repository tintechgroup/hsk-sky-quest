
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { usePathname } from "next/navigation";

// ==================================================
// LANGUAGE TYPES
// ==================================================

export type Language = "vi" | "zh";

// ==================================================
// TRANSLATIONS
// ==================================================

const translations = {
  vi: {
    // ==============================================
    // THƯƠNG HIỆU GAME
    // ==============================================

    gameName: "Học bá, xin chào!",
    gameNameChinese: "学霸，你好！",
    gameNameVietnamese: "Học bá, xin chào!",

    slogan: "Gặp gỡ tiếng Trung, khám phá Trung Quốc",
    sloganChinese: "遇见中文，探索中国",

    destination: "Trung Quốc",
    destinationName: "Trung Quốc",

    tagline: "Gặp gỡ tiếng Trung, khám phá Trung Quốc",

    journeyLabel: "HÀNH TRÌNH KHÁM PHÁ",

    // ==============================================
    // MÀN HÌNH CHÀO MỪNG
    // ==============================================

    welcomeHeadline: "Học bá, xin chào!",

    welcomeDescription:
      "Gặp gỡ tiếng Trung, khám phá Trung Quốc. " +
      "Bay qua các tỉnh thành, tìm hiểu văn hóa địa phương " +
      "và chinh phục những thử thách HSK.",

    exploreFeatureTitle: "Khám phá Trung Quốc",

    exploreFeatureDescription:
      "Khám phá 34 đơn vị hành chính, tìm hiểu văn hóa, " +
      "lịch sử và những nét đặc trưng của từng địa phương.",

    lootFeatureTitle: "Thu thập vật phẩm",

    lootFeatureDescription:
      "Tìm vật phẩm hỗ trợ trước khi bước vào trận đấu.",

    battleFeatureTitle: "Thử thách kiến thức",

    battleFeatureDescription:
      "Trả lời câu hỏi HSK và thi đấu cùng người chơi khác.",

    questionsByRegion: "Câu hỏi theo khu vực",
    saveGameHistory: "Lưu lịch sử chơi",
    multiplayer: "Nhiều người chơi",

    // ==============================================
    // TRÌNH ĐỘ HSK
    // ==============================================

    challengeLabel: "THỬ THÁCH",

    levelHeading: "Chọn trình độ HSK",

    levelDescription:
      "Chọn cấp độ phù hợp với trình độ tiếng Trung của bạn.",

    level3Description:
      "Từ vựng và câu giao tiếp cơ bản.",

    level4Description:
      "Mở rộng vốn từ và cấu trúc câu.",

    level5Description:
      "Thử thách với nội dung nâng cao hơn.",

    level6Description:
      "Dành cho người học đã vững tiếng Trung.",

    selectedLevel: "Đang chọn",

    canChangeLevel:
      "Bạn có thể đổi cấp độ trước khi bắt đầu.",

    beginJourney: "Bắt đầu hành trình",

    exploreChina: "Khám phá Trung Quốc",

    signInToSave: "Đăng nhập để lưu tiến trình",

    // ==============================================
    // CỐT TRUYỆN NHẬP VAI
    // ==============================================

    inspectionTitle: "Tuần thị thiên hạ",

    inspectionSubtitle: "Hành trình của Tuần án Ngự sử",

    inspectionRole: "Tuần án Ngự sử",

    inspectionStory:
      "Bạn là một Tuần án Ngự sử được hoàng đế phái đi " +
      "tuần thị thiên hạ. Hãy đặt chân đến 34 đơn vị hành chính " +
      "của Trung Quốc, tìm hiểu văn hóa địa phương, trả lời " +
      "các câu hỏi và hoàn thành nhiệm vụ được giao.",

    inspectionMissionTitle: "Nhiệm vụ tuần thị",

    inspectionMissionDescription:
      "Đi qua 34 đơn vị hành chính của Trung Quốc, " +
      "trả lời đúng các câu hỏi văn hóa địa phương, " +
      "hoàn thành hồ sơ tuần thị và thu thập ấn tín.",

    inspectionRewardDescription:
      "Mỗi câu trả lời đúng giúp bạn nhận thêm 1 điểm uy tín " +
      "và 1 mảnh bản đồ để hoàn thành bản đồ tuần thị.",

    startInspection: "Bắt đầu tuần thị",

    continueInspection: "Tiếp tục tuần thị",

    completeInspection: "Hoàn thành tuần thị",

    // ==============================================
    // TIẾN ĐỘ TUẦN THỊ
    // ==============================================

    inspectionProgress: "Tiến độ tuần thị",

    inspectionRecord: "Hồ sơ tuần thị",

    inspectionMap: "Bản đồ tuần thị",

    inspectionHistory: "Lịch sử tuần thị",

    visitedRegions: "Khu vực đã khám phá",

    completedRegions: "Khu vực đã hoàn thành",

    totalRegions: "Tổng số đơn vị hành chính",

    remainingRegions: "Khu vực chưa hoàn thành",

    currentRegion: "Khu vực hiện tại",

    regionCulture: "Văn hóa địa phương",

    regionMission: "Nhiệm vụ địa phương",

    missionCompleted: "Đã hoàn thành nhiệm vụ",

    missionIncomplete: "Chưa hoàn thành nhiệm vụ",

    // ==============================================
    // PHẦN THƯỞNG
    // ==============================================

    reputation: "Điểm uy tín",

    reputationReward: "+1 điểm uy tín",

    mapFragment: "Mảnh bản đồ",

    mapFragments: "Mảnh bản đồ đã thu thập",

    mapFragmentReward: "+1 mảnh bản đồ",

    officialSeal: "Ấn tín",

    collectedSeals: "Ấn tín đã thu thập",

    collectSeal: "Thu thập ấn tín",

    sealReceived: "Đã nhận ấn tín",

    rewardReceived: "Đã nhận phần thưởng",

    rewards: "Phần thưởng",

    // ==============================================
    // CẤP BẬC
    // ==============================================

    officialRank: "Cấp bậc",

    currentRank: "Cấp bậc hiện tại",

    nextRank: "Cấp bậc tiếp theo",

    rankProgress: "Tiến độ thăng cấp",

    rankInspector: "Tuần án",

    rankPrefect: "Tri phủ",

    rankGovernor: "Tuần phủ",

    rankGovernorGeneral: "Tổng đốc",

    rankPromotion: "Thăng cấp",

    rankPromoted: "Chúc mừng bạn đã được thăng cấp!",

    highestRank: "Đã đạt cấp bậc cao nhất",

    // ==============================================
    // TRẮC NGHIỆM VĂN HÓA
    // ==============================================

    cultureQuiz: "Trắc nghiệm văn hóa",

    cultureChallenge: "Thử thách văn hóa địa phương",

    question: "Câu hỏi",

    correctAnswer: "Trả lời chính xác!",

    wrongAnswer: "Câu trả lời chưa chính xác!",

    answerExplanation: "Giải thích đáp án",

    nextQuestion: "Câu hỏi tiếp theo",

    submitAnswer: "Xác nhận câu trả lời",

    quizCompleted: "Hoàn thành bài trắc nghiệm",

    quizResult: "Kết quả trắc nghiệm",

    correctAnswers: "Số câu đúng",

    wrongAnswers: "Số câu sai",

    totalQuestions: "Tổng số câu hỏi",

    accuracy: "Tỷ lệ chính xác",

    totalReputation: "Tổng điểm uy tín",

    totalMapFragments: "Tổng số mảnh bản đồ",

    retryQuiz: "Làm lại bài trắc nghiệm",

    backToMap: "Quay lại bản đồ",

    viewHistory: "Xem lịch sử",

    noQuestions: "Khu vực này chưa có câu hỏi.",

    // ==============================================
    // BẢN ĐỒ
    // ==============================================

    chinaMap: "Bản đồ Trung Quốc",

    longitude: "Kinh độ",

    latitude: "Vĩ độ",

    geographicCoordinates: "Tọa độ địa lý",

    zoomIn: "Phóng to",

    zoomOut: "Thu nhỏ",

    resetMap: "Đặt lại bản đồ",

    selectRegion: "Chọn khu vực",

    exploreRegion: "Khám phá khu vực",

    // ==============================================
    // TRẠNG THÁI CHUNG
    // ==============================================

    loading: "Đang tải dữ liệu...",

    loadingError: "Không thể tải dữ liệu.",

    tryAgain: "Thử lại",

    close: "Đóng",

    cancel: "Hủy",

    confirm: "Xác nhận",

    continue: "Tiếp tục",

    back: "Quay lại",

    completed: "Đã hoàn thành",

    notCompleted: "Chưa hoàn thành",

    // ==============================================
    // NGÔN NGỮ
    // ==============================================

    languageName: "Tiếng Việt",

    switchLanguage: "切换到中文",
  },

  zh: {
    // ==============================================
    // 游戏品牌
    // ==============================================

    gameName: "学霸，你好！",

    gameNameChinese: "学霸，你好！",

    gameNameVietnamese: "Học bá, xin chào!",

    slogan: "遇见中文，探索中国",

    sloganChinese: "遇见中文，探索中国",

    destination: "中国",

    destinationName: "中国",

    tagline: "遇见中文，探索中国",

    journeyLabel: "中国探索之旅",

    // ==============================================
    // 欢迎页面
    // ==============================================

    welcomeHeadline: "学霸，你好！",

    welcomeDescription:
      "遇见中文，探索中国。" +
      "飞越各个地区，了解当地文化，" +
      "完成精彩的 HSK 挑战。",

    exploreFeatureTitle: "探索中国",

    exploreFeatureDescription:
      "探索中国的34个省级行政区，" +
      "了解各地的历史、文化和地方特色。",

    lootFeatureTitle: "收集道具",

    lootFeatureDescription:
      "在比赛开始前寻找辅助道具。",

    battleFeatureTitle: "知识挑战",

    battleFeatureDescription:
      "回答 HSK 问题，与其他玩家进行比赛。",

    questionsByRegion: "各地区题目",

    saveGameHistory: "保存游戏记录",

    multiplayer: "多人游戏",

    // ==============================================
    // HSK 等级
    // ==============================================

    challengeLabel: "挑战",

    levelHeading: "选择 HSK 等级",

    levelDescription:
      "请选择适合自己中文水平的等级。",

    level3Description:
      "基础词汇和日常交流。",

    level4Description:
      "扩展词汇量并学习更多句型。",

    level5Description:
      "挑战更高级的中文内容。",

    level6Description:
      "适合中文基础扎实的学习者。",

    selectedLevel: "当前选择",

    canChangeLevel:
      "开始前可以更改等级。",

    beginJourney: "开始旅程",

    exploreChina: "探索中国",

    signInToSave: "登录以保存进度",

    // ==============================================
    // 角色扮演故事
    // ==============================================

    inspectionTitle: "巡察天下",

    inspectionSubtitle: "巡按御史的巡察之旅",

    inspectionRole: "巡按御史",

    inspectionStory:
      "你是一名奉皇帝之命巡察天下的巡按御史。" +
      "走遍中国的34个省级行政区，了解当地文化，" +
      "回答文化知识问题，完成皇帝交付的使命。",

    inspectionMissionTitle: "巡察任务",

    inspectionMissionDescription:
      "走遍中国的34个省级行政区，" +
      "正确回答当地文化知识问题，" +
      "完成巡察档案并收集印信。",

    inspectionRewardDescription:
      "每答对一道题，即可获得1点声望和1块地图碎片，" +
      "最终拼成完整的巡察地图。",

    startInspection: "开始巡察",

    continueInspection: "继续巡察",

    completeInspection: "完成巡察",

    // ==============================================
    // 巡察进度
    // ==============================================

    inspectionProgress: "巡察进度",

    inspectionRecord: "巡察档案",

    inspectionMap: "巡察地图",

    inspectionHistory: "巡察记录",

    visitedRegions: "已探索地区",

    completedRegions: "已完成地区",

    totalRegions: "行政区总数",

    remainingRegions: "未完成地区",

    currentRegion: "当前地区",

    regionCulture: "地方文化",

    regionMission: "地方任务",

    missionCompleted: "任务已完成",

    missionIncomplete: "任务未完成",

    // ==============================================
    // 奖励
    // ==============================================

    reputation: "声望值",

    reputationReward: "+1 声望值",

    mapFragment: "地图碎片",

    mapFragments: "已收集的地图碎片",

    mapFragmentReward: "+1 地图碎片",

    officialSeal: "印信",

    collectedSeals: "已收集的印信",

    collectSeal: "收集印信",

    sealReceived: "已获得印信",

    rewardReceived: "已获得奖励",

    rewards: "奖励",

    // ==============================================
    // 官职等级
    // ==============================================

    officialRank: "官职",

    currentRank: "当前官职",

    nextRank: "下一官职",

    rankProgress: "晋升进度",

    rankInspector: "巡按",

    rankPrefect: "知府",

    rankGovernor: "巡抚",

    rankGovernorGeneral: "总督",

    rankPromotion: "官职晋升",

    rankPromoted: "恭喜你成功晋升！",

    highestRank: "已达到最高官职",

    // ==============================================
    // 文化知识问答
    // ==============================================

    cultureQuiz: "文化知识问答",

    cultureChallenge: "地方文化挑战",

    question: "题目",

    correctAnswer: "回答正确！",

    wrongAnswer: "回答错误！",

    answerExplanation: "答案解析",

    nextQuestion: "下一题",

    submitAnswer: "确认答案",

    quizCompleted: "问答已完成",

    quizResult: "答题结果",

    correctAnswers: "正确题数",

    wrongAnswers: "错误题数",

    totalQuestions: "题目总数",

    accuracy: "正确率",

    totalReputation: "总声望值",

    totalMapFragments: "地图碎片总数",

    retryQuiz: "重新答题",

    backToMap: "返回地图",

    viewHistory: "查看记录",

    noQuestions: "该地区暂无题目。",

    // ==============================================
    // 地图
    // ==============================================

    chinaMap: "中国地图",

    longitude: "经度",

    latitude: "纬度",

    geographicCoordinates: "地理坐标",

    zoomIn: "放大",

    zoomOut: "缩小",

    resetMap: "重置地图",

    selectRegion: "选择地区",

    exploreRegion: "探索地区",

    // ==============================================
    // 通用状态
    // ==============================================

    loading: "正在加载数据...",

    loadingError: "无法加载数据。",

    tryAgain: "重试",

    close: "关闭",

    cancel: "取消",

    confirm: "确认",

    continue: "继续",

    back: "返回",

    completed: "已完成",

    notCompleted: "未完成",

    // ==============================================
    // 语言
    // ==============================================

    languageName: "中文",

    switchLanguage: "切换到越南语",
  },
} as const;

// ==================================================
// TRANSLATION TYPES
// ==================================================

export type TranslationKey =
  keyof typeof translations.vi;

interface LanguageContextValue {
  language: Language;

  setLanguage: (language: Language) => void;

  t: (key: TranslationKey) => string;
}

// ==================================================
// CONTEXT
// ==================================================

const LanguageContext = createContext<
  LanguageContextValue | undefined
>(undefined);

// ==================================================
// STORAGE CONFIGURATION
// ==================================================

const STORAGE_KEY = "hsk-language";

const LANGUAGE_CHANGE_EVENT =
  "hsk-language-change";

const ANALYTICS_VISITOR_KEY =
  "hsk-analytics-visitor-id";

// Dự phòng khi localStorage không khả dụng.
let memoryLanguage: Language = "vi";

// ==================================================
// LANGUAGE SNAPSHOT
// ==================================================

function getLanguageSnapshot(): Language {
  if (typeof window === "undefined") {
    return "vi";
  }

  try {
    const savedLanguage =
      window.localStorage.getItem(STORAGE_KEY);

    if (
      savedLanguage === "vi" ||
      savedLanguage === "zh"
    ) {
      return savedLanguage;
    }

    return memoryLanguage;
  } catch {
    return memoryLanguage;
  }
}

function getServerLanguageSnapshot(): Language {
  return "vi";
}

// ==================================================
// LANGUAGE SUBSCRIPTION
// ==================================================

function subscribeToLanguage(
  callback: () => void,
) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (
    event: StorageEvent,
  ) => {
    if (
      event.key === STORAGE_KEY ||
      event.key === null
    ) {
      memoryLanguage =
        event.key === STORAGE_KEY &&
        event.newValue === "zh"
          ? "zh"
          : "vi";

      callback();
    }
  };

  window.addEventListener(
    "storage",
    handleStorage,
  );

  window.addEventListener(
    LANGUAGE_CHANGE_EVENT,
    callback,
  );

  return () => {
    window.removeEventListener(
      "storage",
      handleStorage,
    );

    window.removeEventListener(
      LANGUAGE_CHANGE_EVENT,
      callback,
    );
  };
}

// ==================================================
// SAVE LANGUAGE
// ==================================================

function saveLanguage(language: Language) {
  if (typeof window === "undefined") {
    return;
  }

  if (language !== "vi" && language !== "zh") {
    return;
  }

  memoryLanguage = language;

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      language,
    );
  } catch {
    // Sử dụng memoryLanguage khi storage bị chặn.
  }

  window.dispatchEvent(
    new Event(LANGUAGE_CHANGE_EVENT),
  );
}

// ==================================================
// ADMIN ROUTE
// ==================================================

function isAdminRoute(
  pathname: string | null,
): boolean {
  if (!pathname) {
    return false;
  }

  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/tintech-admin" ||
    pathname.startsWith("/tintech-admin/")
  );
}

// ==================================================
// ANALYTICS VISITOR
// ==================================================

function getAnalyticsVisitorId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const savedId =
      window.localStorage.getItem(
        ANALYTICS_VISITOR_KEY,
      );

    if (savedId) {
      return savedId;
    }

    const newId =
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}`;

    window.localStorage.setItem(
      ANALYTICS_VISITOR_KEY,
      newId,
    );

    return newId;
  } catch {
    return null;
  }
}

// ==================================================
// LANGUAGE PROVIDER
// ==================================================

export function LanguageProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  const savedLanguage = useSyncExternalStore(
    subscribeToLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot,
  );

  // Admin luôn sử dụng tiếng Việt.
  // Không làm mất ngôn ngữ đã chọn của người chơi.
  const language: Language =
    isAdminRoute(pathname)
      ? "vi"
      : savedLanguage;

  // Đồng bộ thuộc tính lang của HTML.
  useEffect(() => {
    document.documentElement.lang =
      language === "zh" ? "zh-CN" : "vi";
  }, [language]);

  // Chuyển đổi ngôn ngữ.
  const setLanguage = useCallback(
    (nextLanguage: Language) => {
      saveLanguage(nextLanguage);
    },
    [],
  );

  // Lấy nội dung dịch.
  const t = useCallback(
    (key: TranslationKey): string => {
      return (
        translations[language][key] ??
        translations.vi[key] ??
        key
      );
    },
    [language],
  );

  // Giữ context ổn định giữa các lần render.
  const contextValue = useMemo(
    () => ({
      language,
      setLanguage,
      t,
    }),
    [language, setLanguage, t],
  );

  return (
    <LanguageContext.Provider
      value={contextValue}
    >
      {children}

      <PageViewTracker />

      <LanguageSwitcher />
    </LanguageContext.Provider>
  );
}

// ==================================================
// USE LANGUAGE
// ==================================================

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage phải được sử dụng bên trong LanguageProvider.",
    );
  }

  return context;
}

// ==================================================
// PAGE VIEW TRACKER
// ==================================================

function PageViewTracker() {
  const pathname = usePathname();

  const lastTrackedPath =
    useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) {
      return;
    }

    // Không thống kê trang quản trị.
    if (isAdminRoute(pathname)) {
      lastTrackedPath.current = null;
      return;
    }

    // Không ghi nhận trùng cùng một đường dẫn.
    if (
      lastTrackedPath.current === pathname
    ) {
      return;
    }

    const visitorId =
      getAnalyticsVisitorId();

    if (!visitorId) {
      return;
    }

    lastTrackedPath.current = pathname;

    void fetch("/api/auth/me", {
      method: "POST",

      credentials: "include",

      keepalive: true,

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        action: "page-view",

        path: pathname,

        visitorId,
      }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            `Analytics HTTP ${response.status}`,
          );
        }
      })
      .catch((error) => {
        console.error(
          "Không thể ghi nhận lượt xem:",
          error,
        );
      });
  }, [pathname]);

  return null;
}

// ==================================================
// LANGUAGE SWITCHER
// ==================================================

function LanguageSwitcher() {
  const pathname = usePathname();

  const { language, setLanguage } =
    useLanguage();

  // Không hiển thị trong Admin.
  if (isAdminRoute(pathname)) {
    return null;
  }

  const nextLanguage: Language =
    language === "vi" ? "zh" : "vi";

  const switchLabel =
    language === "vi"
      ? "Chuyển sang tiếng Trung"
      : "切换到越南语";

  return (
    <button
      type="button"
      onClick={() =>
        setLanguage(nextLanguage)
      }
      aria-label={switchLabel}
      title={switchLabel}
      className="
        fixed
        bottom-[max(1rem,env(safe-area-inset-bottom))]
        right-3
        z-[200]
        inline-flex
        min-h-11
        items-center
        justify-center
        gap-2
        rounded-full
        border
        border-white/15
        bg-slate-950/90
        px-3
        text-xs
        font-bold
        text-white
        shadow-lg
        backdrop-blur-md
        transition-colors
        hover:border-emerald-300/50
        hover:bg-slate-900
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-emerald-300/60
        sm:bottom-5
        sm:right-5
        sm:px-4
        sm:text-sm
      "
    >
      <span
        className="text-base leading-none"
        aria-hidden="true"
      >
        {language === "vi" ? "🇻🇳" : "🇨🇳"}
      </span>

      <span>
        {language === "vi"
          ? "VI · 中文"
          : "中文 · VI"}
      </span>
    </button>
  );
}
