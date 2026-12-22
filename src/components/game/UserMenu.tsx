
"use client";

import Link from "next/link";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import { useLanguage } from "@/contexts/LanguageContext";

// ==================================================
// TYPES
// ==================================================

interface CurrentUser {
  id: string;
  name: string;
  username: string;
  email?: string;
  phone?: string;
  role: "user" | "admin";
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  totalScore: number;
}

interface MeResponse {
  success: boolean;
  authenticated?: boolean;
  message?: string;
  user?: CurrentUser;
}

interface UserMenuProps {
  className?: string;
}

// ==================================================
// TRANSLATIONS
// ==================================================

const translations = {
  vi: {
    loading: "Đang tải tài khoản",
    login: "Đăng nhập",
    register: "Đăng ký",
    admin: "QUẢN TRỊ",
    user: "Người chơi",
    accountMenu: "Menu tài khoản",
    gamesPlayed: "Số trận",
    wins: "Thắng",
    totalScore: "Điểm",
    profile: "Hồ sơ và thành tích",
    history: "Lịch sử thi đấu",
    adminPage: "Trang quản trị",
    logout: "Đăng xuất",
    loggingOut: "Đang đăng xuất...",
    logoutError:
      "Không thể đăng xuất. Vui lòng thử lại.",
  },

  zh: {
    loading: "正在加载账户",
    login: "登录",
    register: "注册",
    admin: "管理员",
    user: "玩家",
    accountMenu: "账户菜单",
    gamesPlayed: "比赛场次",
    wins: "胜场",
    totalScore: "积分",
    profile: "个人资料与成就",
    history: "比赛记录",
    adminPage: "管理后台",
    logout: "退出登录",
    loggingOut: "正在退出...",
    logoutError: "退出登录失败，请重试。",
  },
} as const;

// ==================================================
// GET INITIALS
// ==================================================

function getInitials(name: string) {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return "U";
  }

  if (words.length === 1) {
    return Array.from(words[0])[0].toUpperCase();
  }

  return (
    Array.from(words[0])[0] +
    Array.from(words[words.length - 1])[0]
  ).toUpperCase();
}

// ==================================================
// USER MENU
// ==================================================

export default function UserMenu({
  className = "",
}: UserMenuProps) {
  const router = useRouter();

  const { language } = useLanguage();

  const text = translations[language];

  const menuRef = useRef<HTMLDivElement>(null);

  const buttonRef = useRef<HTMLButtonElement>(null);

  const [user, setUser] =
    useState<CurrentUser | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [isOpen, setIsOpen] =
    useState(false);

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const [hasLogoutError, setHasLogoutError] =
    useState(false);

  // ================================================
  // LOAD CURRENT USER
  // ================================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadCurrentUser() {
      try {
        const response = await fetch(
          "/api/auth/me",
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const result =
          (await response.json()) as MeResponse;

        if (controller.signal.aborted) {
          return;
        }

        if (
          response.ok &&
          result.success &&
          result.authenticated &&
          result.user
        ) {
          setUser(result.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.error(
          "Không thể tải thông tin tài khoản:",
          error,
        );

        setUser(null);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadCurrentUser();

    return () => {
      controller.abort();
    };
  }, []);

  // ================================================
  // CLOSE MENU
  // ================================================

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(
      event: PointerEvent,
    ) {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target as Node,
        )
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(
      event: KeyboardEvent,
    ) {
      if (event.key === "Escape") {
        setIsOpen(false);

        buttonRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handlePointerDown,
    );

    document.addEventListener(
      "keydown",
      handleEscape,
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown,
      );

      document.removeEventListener(
        "keydown",
        handleEscape,
      );
    };
  }, [isOpen]);

  // ================================================
  // LOGOUT
  // ================================================

  async function handleLogout() {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);

    setHasLogoutError(false);

    try {
      const response = await fetch(
        "/api/auth/logout",
        {
          method: "POST",
          credentials: "include",
          cache: "no-store",
        },
      );

      if (!response.ok) {
        throw new Error(
          `Logout HTTP ${response.status}`,
        );
      }

      setUser(null);

      setIsOpen(false);

      router.replace("/");

      router.refresh();
    } catch (error) {
      console.error(
        "Không thể đăng xuất:",
        error,
      );

      // Không giả định đã đăng xuất
      // nếu server trả về lỗi.
      setHasLogoutError(true);
    } finally {
      setIsLoggingOut(false);
    }
  }

  // ================================================
  // LOADING
  // ================================================

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label={text.loading}
        className={`
          h-11 w-24 animate-pulse
          rounded-2xl bg-white/5
          sm:w-32
          ${className}
        `}
      />
    );
  }

  // ================================================
  // NOT AUTHENTICATED
  // ================================================

  if (!user) {
    return (
      <div
        className={`
          flex items-center gap-2
          ${className}
        `}
      >
        <Link
          href="/login"
          className="
            inline-flex min-h-11
            items-center justify-center
            rounded-xl border border-white/10
            bg-white/5 px-3
            text-xs font-bold text-slate-200
            transition-colors
            hover:border-emerald-300/40
            hover:bg-emerald-300/10
            hover:text-emerald-200
            sm:px-4 sm:text-sm
          "
        >
          {text.login}
        </Link>

        <Link
          href="/register"
          className="
            hidden min-h-11
            items-center justify-center
            rounded-xl bg-emerald-300
            px-4 text-sm font-bold
            text-[#06272d]
            transition-colors
            hover:bg-emerald-200
            sm:inline-flex
          "
        >
          {text.register}
        </Link>
      </div>
    );
  }

  // ================================================
  // USER INFORMATION
  // ================================================

  const isAdmin = user.role === "admin";

  // Lấy tên thật từ API.
  // Không ghi đè tên tài khoản Admin tại UI.
  const displayName =
    user.name?.trim() ||
    user.username?.trim() ||
    text.user;

  const username =
    user.username?.trim() || "";

  const initials = getInitials(displayName);

  const statistics = [
    {
      id: "games",
      label: text.gamesPlayed,
      value: user.gamesPlayed ?? 0,
      background: "bg-white/5",
      color: "text-white",
    },
    {
      id: "wins",
      label: text.wins,
      value: user.wins ?? 0,
      background: "bg-emerald-300/[0.08]",
      color: "text-emerald-300",
    },
    {
      id: "score",
      label: text.totalScore,
      value: user.totalScore ?? 0,
      background: "bg-amber-300/[0.08]",
      color: "text-amber-200",
    },
  ];

  const navigation = [
    {
      href: "/profile",
      label: text.profile,
      icon: "👤",
      color: "bg-sky-300/10",
    },
    {
      href: "/history",
      label: text.history,
      icon: "📜",
      color: "bg-violet-300/10",
    },
  ];

  // ================================================
  // AUTHENTICATED USER MENU
  // ================================================

  return (
    <div
      ref={menuRef}
      className={`relative ${className}`}
    >
      {/* ============================================
          MENU BUTTON
      ============================================ */}

      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setIsOpen((previous) => !previous);
        }}
        aria-expanded={isOpen}
        aria-label={text.accountMenu}
        className="
          flex min-h-12 items-center gap-2
          rounded-2xl
          border border-emerald-300/15
          bg-[#0b293b]/95
          p-1.5 pr-2.5
          text-left shadow-lg shadow-black/10
          transition-colors
          hover:border-emerald-300/35
          hover:bg-[#0e3247]
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-emerald-300/60
          sm:gap-3 sm:pr-3
        "
      >
        {/* Avatar */}

        <span
          aria-hidden="true"
          className="
            grid size-9 shrink-0
            place-items-center rounded-xl
            bg-gradient-to-br
            from-emerald-300 to-cyan-300
            text-sm font-black text-[#05252c]
          "
        >
          {initials}
        </span>

        {/* Tên tài khoản */}

        <span className="hidden min-w-0 sm:block">
          <strong
            title={displayName}
            className="
              block max-w-36 truncate
              text-sm font-bold text-white
            "
          >
            {displayName}
          </strong>

          {username && (
            <small
              className="
                block max-w-36 truncate
                text-xs text-emerald-300
              "
            >
              @{username}
            </small>
          )}
        </span>

        {/* Arrow */}

        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`
            shrink-0 text-slate-400
            transition-transform
            ${isOpen ? "rotate-180" : ""}
          `}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* ============================================
          DROPDOWN MENU
      ============================================ */}

      {isOpen && (
        <div
          className="
            absolute right-0
            top-[calc(100%+0.65rem)]
            z-[100]
            w-[min(330px,calc(100vw-2rem))]
            max-h-[calc(100dvh-7rem)]
            overflow-y-auto
            overscroll-contain
            rounded-3xl
            border border-emerald-300/15
            bg-[#071d2c]
            shadow-[0_25px_80px_rgba(0,0,0,0.55)]
          "
        >
          {/* ========================================
              USER INFORMATION
          ======================================== */}

          <div
            className="
              border-b border-white/5
              bg-gradient-to-br
              from-emerald-300/10
              to-cyan-300/5
              p-4 sm:p-5
            "
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="
                  grid size-14 shrink-0
                  place-items-center
                  rounded-2xl
                  bg-gradient-to-br
                  from-emerald-300
                  to-cyan-300
                  text-lg font-black
                  text-[#05252c]
                "
              >
                {initials}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong
                    title={displayName}
                    className="
                      max-w-full truncate
                      text-base font-bold
                      text-white
                    "
                  >
                    {displayName}
                  </strong>

                  {isAdmin && (
                    <span
                      className="
                        shrink-0 rounded-full
                        border border-amber-300/20
                        bg-amber-300/10
                        px-2 py-1
                        text-[10px] font-bold
                        text-amber-200
                      "
                    >
                      {text.admin}
                    </span>
                  )}
                </div>

                {username && (
                  <p
                    className="
                      mt-1 truncate text-sm
                      text-emerald-300
                    "
                  >
                    @{username}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* ========================================
              STATISTICS
          ======================================== */}

          <div
            className="
              grid grid-cols-3 gap-2
              border-b border-white/5
              p-3 sm:p-4
            "
          >
            {statistics.map((item) => (
              <article
                key={item.id}
                className={`
                  min-w-0 rounded-2xl
                  p-2.5 text-center
                  sm:p-3
                  ${item.background}
                `}
              >
                <strong
                  className={`
                    block break-all
                    text-lg font-black
                    tabular-nums
                    ${item.color}
                  `}
                >
                  {item.value}
                </strong>

                <span
                  className="
                    mt-1 block text-[10px]
                    font-bold leading-4
                    text-slate-400
                  "
                >
                  {item.label}
                </span>
              </article>
            ))}
          </div>

          {/* ========================================
              NAVIGATION
          ======================================== */}

          <nav
            aria-label={text.accountMenu}
            className="space-y-1 p-3"
          >
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className="
                  flex min-h-11
                  items-center gap-3
                  rounded-2xl px-3
                  text-sm font-bold
                  text-slate-300
                  transition-colors
                  hover:bg-white/5
                  hover:text-white
                "
              >
                <span
                  aria-hidden="true"
                  className={`
                    grid size-8 shrink-0
                    place-items-center
                    rounded-xl
                    ${item.color}
                  `}
                >
                  {item.icon}
                </span>

                <span>{item.label}</span>
              </Link>
            ))}

            {/* ======================================
                ADMIN PAGE
            ====================================== */}

            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setIsOpen(false)}
                className="
                  flex min-h-11
                  items-center gap-3
                  rounded-2xl px-3
                  text-sm font-bold
                  text-amber-200
                  transition-colors
                  hover:bg-amber-300/10
                "
              >
                <span
                  aria-hidden="true"
                  className="
                    grid size-8 shrink-0
                    place-items-center
                    rounded-xl bg-amber-300/10
                  "
                >
                  ⚙
                </span>

                <span>{text.adminPage}</span>
              </Link>
            )}

            <div className="my-2 h-px bg-white/5" />

            {/* ======================================
                LOGOUT
            ====================================== */}

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="
                flex min-h-11 w-full
                items-center gap-3
                rounded-2xl px-3
                text-left text-sm font-bold
                text-red-300
                transition-colors
                hover:bg-red-400/10
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              <span
                aria-hidden="true"
                className="
                  grid size-8 shrink-0
                  place-items-center
                  rounded-xl bg-red-400/10
                "
              >
                {isLoggingOut ? (
                  <span
                    className="
                      size-4 animate-spin
                      rounded-full
                      border-2 border-red-300/20
                      border-t-red-300
                    "
                  />
                ) : (
                  "↪"
                )}
              </span>

              <span>
                {isLoggingOut
                  ? text.loggingOut
                  : text.logout}
              </span>
            </button>

            {/* Logout error */}

            {hasLogoutError && (
              <p
                role="alert"
                className="
                  rounded-xl
                  border border-red-400/15
                  bg-red-400/10
                  px-3 py-2
                  text-xs leading-5
                  text-red-300
                "
              >
                {text.logoutError}
              </p>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
