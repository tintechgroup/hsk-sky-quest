
import type {
  Metadata,
  Viewport,
} from "next";

import { Roboto } from "next/font/google";

import { LanguageProvider } from "@/contexts/LanguageContext";

import "./globals.css";

// ==================================================
// FONT CHỮ
// ==================================================

const roboto = Roboto({
  subsets: ["latin", "vietnamese"],
  weight: [
    "300",
    "400",
    "500",
    "600",
    "700",
    "800",
    "900",
  ],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-roboto",
  fallback: [
    "Arial",
    "Helvetica",
    "sans-serif",
  ],
});

// ==================================================
// THÔNG TIN THƯƠNG HIỆU
// ==================================================

const GAME_NAME = "学霸，你好！";

const GAME_NAME_VI = "Học bá, xin chào!";

const GAME_SLOGAN = "遇见中文，探索中国";

const GAME_SLOGAN_VI =
  "Gặp gỡ tiếng Trung, khám phá Trung Quốc";

const GAME_TITLE =
  `${GAME_NAME} – ${GAME_NAME_VI}`;

const GAME_DESCRIPTION =
  `${GAME_TITLE} | ${GAME_SLOGAN} – ${GAME_SLOGAN_VI}. ` +
  "Trò chơi học tiếng Trung kết hợp luyện tập HSK, " +
  "khám phá văn hóa địa phương, thi đấu trực tuyến " +
  "và thực hiện hành trình tuần thị Trung Quốc.";

// ==================================================
// ĐỊA CHỈ WEBSITE
// ==================================================

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "http://localhost:3000";

// ==================================================
// SEO METADATA
// ==================================================

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: GAME_TITLE,
    template: `%s | ${GAME_NAME}`,
  },

  description: GAME_DESCRIPTION,

  applicationName: GAME_NAME,

  authors: [
    {
      name: GAME_NAME,
    },
  ],

  creator: GAME_NAME,

  publisher: GAME_NAME,

  keywords: [
    GAME_NAME,
    GAME_NAME_VI,
    GAME_SLOGAN,
    GAME_SLOGAN_VI,
    "HSK",
    "học tiếng Trung",
    "luyện thi HSK",
    "trò chơi HSK",
    "khám phá Trung Quốc",
    "văn hóa Trung Quốc",
    "bản đồ Trung Quốc",
    "thi đấu tiếng Trung",
    "câu hỏi tiếng Trung",
    "học tiếng Trung online",
    "tuần thị Trung Quốc",
    "中文学习",
    "中国文化",
    "汉语学习",
    "探索中国",
    "HSK 游戏",
  ],

  // ================================================
  // OPEN GRAPH
  // ================================================

  openGraph: {
    type: "website",

    locale: "vi_VN",

    alternateLocale: ["zh_CN"],

    url: "/",

    siteName: GAME_NAME,

    title: GAME_TITLE,

    description: GAME_DESCRIPTION,
  },

  // ================================================
  // TWITTER
  // ================================================

  twitter: {
    card: "summary",

    title: GAME_TITLE,

    description: GAME_DESCRIPTION,
  },

  // ================================================
  // SEARCH ENGINE
  // ================================================

  robots: {
    index: true,

    follow: true,

    googleBot: {
      index: true,

      follow: true,

      "max-image-preview": "large",

      "max-snippet": -1,

      "max-video-preview": -1,
    },
  },

  category: "education",

  // ================================================
  // FAVICON
  // ================================================

  icons: {
    icon: "/favicon.ico",

    shortcut: "/favicon.ico",
  },
};

// ==================================================
// VIEWPORT - RESPONSIVE MOBILE
// ==================================================

export const viewport: Viewport = {
  width: "device-width",

  initialScale: 1,

  maximumScale: 5,

  themeColor: "#071f31",

  colorScheme: "dark",
};

// ==================================================
// ROOT LAYOUT
// ==================================================

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={roboto.variable}
    >
      <body
        className="
          min-h-screen
          bg-[#061b2b]
          antialiased
        "
      >
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
