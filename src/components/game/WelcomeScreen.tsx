
"use client";

import Link from "next/link";

import type { HSKLevel } from "@/types/game";

import {
  useLanguage,
  type TranslationKey,
} from "@/contexts/LanguageContext";

// ==================================================
// TYPES
// ==================================================

interface WelcomeScreenProps {
  level: HSKLevel;
  onLevelChange: (level: HSKLevel) => void;
  onStart: () => void;
}

interface LevelOption {
  value: HSKLevel;
  label: string;
  color: string;
  descriptionKey: TranslationKey;
}

interface FeatureOption {
  id: string;
  icon: string;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
}

// ==================================================
// HSK LEVELS
// ==================================================

const LEVELS: LevelOption[] = [
  {
    value: 3,
    label: "HSK 3",
    descriptionKey: "level3Description",
    color:
      "border-emerald-300/30 bg-emerald-300/10 text-emerald-200",
  },
  {
    value: 4,
    label: "HSK 4",
    descriptionKey: "level4Description",
    color:
      "border-cyan-300/30 bg-cyan-300/10 text-cyan-200",
  },
  {
    value: 5,
    label: "HSK 5",
    descriptionKey: "level5Description",
    color:
      "border-blue-300/30 bg-blue-300/10 text-blue-200",
  },
  {
    value: 6,
    label: "HSK 6",
    descriptionKey: "level6Description",
    color:
      "border-violet-300/30 bg-violet-300/10 text-violet-200",
  },
];

// ==================================================
// GAME FEATURES
// ==================================================

const FEATURES: FeatureOption[] = [
  {
    id: "explore",
    icon: "✈️",
    titleKey: "exploreFeatureTitle",
    descriptionKey: "exploreFeatureDescription",
  },
  {
    id: "loot",
    icon: "🪂",
    titleKey: "lootFeatureTitle",
    descriptionKey: "lootFeatureDescription",
  },
  {
    id: "battle",
    icon: "⚔️",
    titleKey: "battleFeatureTitle",
    descriptionKey: "battleFeatureDescription",
  },
];

// ==================================================
// WELCOME SCREEN
// ==================================================

export default function WelcomeScreen({
  level,
  onLevelChange,
  onStart,
}: WelcomeScreenProps) {
  const { language, t } = useLanguage();

  const isChinese = language === "zh";

  const gameName = t("gameNameChinese");

  const vietnameseName = t(
    "gameNameVietnamese",
  );

  const slogan = t("slogan");

  return (
    <section
      lang={isChinese ? "zh-CN" : "vi"}
      className="
        relative isolate w-full overflow-hidden
        rounded-[24px]
        border border-emerald-300/20
        bg-[#071c2d]
        shadow-[0_25px_80px_rgba(0,8,20,0.5)]
        sm:rounded-[30px]
      "
    >
      {/* ============================================
          HIỆU ỨNG NỀN
      ============================================ */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute inset-0 -z-10
          bg-[radial-gradient(circle_at_10%_10%,rgba(52,211,153,0.15),transparent_32%),radial-gradient(circle_at_90%_80%,rgba(56,189,248,0.12),transparent_34%),linear-gradient(145deg,#102f43_0%,#071c2d_52%,#04131f_100%)]
        "
      />

      {/* ============================================
          HEADER
      ============================================ */}

      <header
        className="
          flex flex-col gap-4
          border-b border-white/[0.07]
          bg-[#061a29]/80
          px-4 py-4
          sm:px-6 sm:py-5
          md:flex-row md:items-center
          md:justify-between
          lg:px-8
        "
      >
        {/* Thương hiệu */}

        <div className="flex min-w-0 items-center gap-3">
          <div
            aria-hidden="true"
            className="
              grid size-11 shrink-0 place-items-center
              rounded-2xl
              bg-gradient-to-br
              from-emerald-300 to-cyan-300
              text-xl
              shadow-[0_8px_25px_rgba(52,211,153,0.2)]
              sm:size-12
            "
          >
            ✈️
          </div>

          <div className="min-w-0">
            <strong
              lang="zh-CN"
              className="
                block text-base font-black
                tracking-wide text-white
                sm:text-lg
              "
            >
              {gameName}
            </strong>

            <span
              lang="zh-CN"
              className="
                mt-1 block text-[10px]
                font-bold tracking-wide
                text-emerald-300
                sm:text-xs
              "
            >
              {t("sloganChinese")}
            </span>
          </div>
        </div>

        {/* Điểm đến */}

        <div
          className="
            flex w-full items-center
            justify-between gap-3
            rounded-xl border border-white/10
            bg-white/[0.04]
            px-3 py-2.5
            md:w-auto md:justify-start
          "
        >
          <span
            className="
              text-[10px] font-black
              tracking-widest text-slate-400
            "
          >
            {isChinese
              ? "目的地"
              : "ĐIỂM ĐẾN"}
          </span>

          <strong className="text-sm text-amber-200">
            {t("destinationName")}
          </strong>

          {!isChinese && (
            <span
              lang="zh-CN"
              className="text-sm font-bold text-white"
            >
              中国
            </span>
          )}
        </div>
      </header>

      {/* ============================================
          NỘI DUNG CHÍNH
      ============================================ */}

      <div
        className="
          grid gap-7
          px-4 py-6
          sm:px-6 sm:py-8
          lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]
          lg:items-center lg:gap-8
          lg:px-10 lg:py-10
          xl:px-14 xl:py-12
        "
      >
        {/* ==========================================
            GIỚI THIỆU GAME
        ========================================== */}

        <div className="min-w-0">
          <div className="mb-5 flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-0.5 w-7 shrink-0 bg-emerald-300 sm:w-10"
            />

            <span
              className="
                text-[10px] font-black
                tracking-[0.12em]
                text-emerald-300
                sm:text-xs
              "
            >
              {t("journeyLabel")}
            </span>
          </div>

          {/* Tên game chính thức */}

          <h1
            className="
              max-w-3xl font-black
              leading-[1.15]
              tracking-[-0.025em]
              text-white
            "
          >
            <span
              lang="zh-CN"
              className="
                block text-[34px]
                sm:text-5xl
                lg:text-6xl
              "
            >
              {gameName}
            </span>

            {!isChinese && (
              <span
                lang="vi"
                className="
                  mt-3 block text-2xl
                  text-amber-200
                  sm:text-3xl
                  lg:text-4xl
                "
              >
                {vietnameseName}
              </span>
            )}
          </h1>

          {/* Slogan chính thức */}

          <div className="mt-4">
            <p
              className="
                bg-gradient-to-r
                from-amber-200
                via-yellow-300
                to-orange-300
                bg-clip-text
                text-xl font-bold
                leading-relaxed
                text-transparent
                sm:text-2xl
                lg:text-[28px]
              "
            >
              {slogan}
            </p>

            {!isChinese && (
              <p
                lang="zh-CN"
                className="
                  mt-1 text-sm font-medium
                  text-emerald-300
                  sm:text-base
                "
              >
                {t("sloganChinese")}
              </p>
            )}
          </div>

          {/* Mô tả */}

          <p
            className="
              mt-4 max-w-2xl
              text-sm leading-7
              text-slate-300
              sm:text-base
              sm:leading-8
            "
          >
            {t("welcomeDescription")}
          </p>

          {/* ========================================
              DANH SÁCH TÍNH NĂNG
          ======================================== */}

          <div
            className="
              mt-6 grid grid-cols-1
              gap-3 sm:grid-cols-3
            "
          >
            {FEATURES.map((feature) => (
              <article
                key={feature.id}
                className="
                  flex items-start gap-3
                  rounded-2xl
                  border border-white/[0.08]
                  bg-white/[0.04]
                  p-4
                  transition-colors
                  hover:border-emerald-300/20
                  hover:bg-white/[0.06]
                  sm:block
                "
              >
                <div
                  aria-hidden="true"
                  className="
                    grid size-10 shrink-0
                    place-items-center
                    rounded-xl
                    bg-emerald-300/10
                    text-xl sm:mb-3
                  "
                >
                  {feature.icon}
                </div>

                <div className="min-w-0">
                  <h2
                    className="
                      text-sm font-black
                      leading-5 text-white
                    "
                  >
                    {t(feature.titleKey)}
                  </h2>

                  <p
                    className="
                      mt-1 text-xs
                      leading-5 text-slate-400
                    "
                  >
                    {t(feature.descriptionKey)}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {/* Thông tin phụ */}

          <div
            className="
              mt-5 flex flex-wrap
              gap-x-5 gap-y-2
              text-xs font-medium
              text-slate-400
            "
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="text-emerald-300"
              >
                ✓
              </span>

              {t("questionsByRegion")}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="text-emerald-300"
              >
                ✓
              </span>

              {t("saveGameHistory")}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="text-emerald-300"
              >
                ✓
              </span>

              {t("multiplayer")}
            </span>
          </div>
        </div>

        {/* ==========================================
            CHỌN CẤP ĐỘ HSK
        ========================================== */}

        <aside
          className="
            min-w-0 rounded-[22px]
            border border-white/10
            bg-[#0b263a]/90
            p-4 shadow-xl
            sm:p-6 lg:p-7
          "
        >
          <div className="text-center">
            <span
              className="
                inline-flex rounded-full
                bg-emerald-300/10
                px-3 py-1
                text-[10px] font-black
                tracking-widest
                text-emerald-300
              "
            >
              {t("challengeLabel")}
            </span>

            <h2
              className="
                mt-3 text-xl
                font-black text-white
                sm:text-2xl
              "
            >
              {t("levelHeading")}
            </h2>

            <p
              className="
                mt-2 text-sm
                leading-6 text-slate-400
              "
            >
              {t("levelDescription")}
            </p>
          </div>

          {/* Danh sách cấp độ */}

          <div className="mt-5 grid grid-cols-2 gap-3">
            {LEVELS.map((item) => {
              const selected =
                level === item.value;

              const description = t(
                item.descriptionKey,
              );

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() =>
                    onLevelChange(item.value)
                  }
                  aria-pressed={selected}
                  aria-label={`${item.label} - ${description}`}
                  className={`
                    relative min-h-[100px]
                    rounded-2xl border
                    p-3 text-left
                    transition-colors
                    focus-visible:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-emerald-300/60
                    sm:min-h-[108px]
                    sm:p-4
                    ${
                      selected
                        ? item.color
                        : "border-white/[0.08] bg-white/[0.035] text-slate-300 hover:border-emerald-300/30 hover:bg-emerald-300/[0.06]"
                    }
                  `}
                >
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="
                        absolute right-2.5 top-2.5
                        grid size-5
                        place-items-center
                        rounded-full
                        bg-emerald-300
                        text-[10px]
                        font-black
                        text-[#062d32]
                      "
                    >
                      ✓
                    </span>
                  )}

                  <strong
                    className="
                      block pr-5
                      text-base font-black
                      sm:text-lg
                    "
                  >
                    {item.label}
                  </strong>

                  <span
                    className="
                      mt-2 block
                      text-[11px]
                      leading-5
                      opacity-80
                      sm:text-xs
                    "
                  >
                    {description}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Cấp độ hiện tại */}

          <div
            className="
              mt-5 rounded-2xl
              border border-amber-300/20
              bg-amber-300/[0.07]
              p-4
            "
            aria-live="polite"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="text-xl"
              >
                💡
              </span>

              <div className="min-w-0">
                <p className="text-sm text-amber-100/90">
                  {t("selectedLevel")}:{" "}

                  <strong className="font-black text-amber-200">
                    HSK {level}
                  </strong>
                </p>

                <p
                  className="
                    mt-1 text-xs
                    leading-5
                    text-amber-100/70
                  "
                >
                  {t("canChangeLevel")}
                </p>
              </div>
            </div>
          </div>

          {/* ========================================
              BẮT ĐẦU TRÒ CHƠI
          ======================================== */}

          <button
            type="button"
            onClick={onStart}
            className="
              mt-5 flex min-h-14 w-full
              items-center justify-center
              gap-2 rounded-2xl
              bg-gradient-to-r
              from-emerald-300
              via-emerald-300
              to-cyan-300
              px-4 text-sm
              font-black text-[#052a30]
              shadow-[0_15px_35px_rgba(52,211,153,0.18)]
              transition
              hover:brightness-110
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-emerald-200/70
              active:scale-[0.99]
              sm:text-base
            "
          >
            <span>
              {t("beginJourney")}
            </span>

            <span aria-hidden="true">
              →
            </span>
          </button>

          {/* ========================================
              KHÁM PHÁ TRUNG QUỐC
          ======================================== */}

          <Link
            href="/explore-china"
            className="
              mt-3 flex min-h-14 w-full
              items-center justify-center
              gap-2 rounded-2xl
              border border-cyan-200/25
              bg-cyan-200/[0.08]
              px-4 text-sm
              font-black text-cyan-100
              no-underline
              transition-colors
              hover:border-cyan-200/50
              hover:bg-cyan-200/[0.14]
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-cyan-200/60
              sm:text-base
            "
          >
            <span aria-hidden="true">
              🗺️
            </span>

            <span>
              {t("exploreChina")}
            </span>

            <span aria-hidden="true">
              →
            </span>
          </Link>

          {/* Thông báo đăng nhập */}

          <p
            className="
              mt-3 text-center
              text-[11px] leading-5
              text-slate-400
            "
          >
            {t("signInToSave")}
          </p>
        </aside>
      </div>
    </section>
  );
}
