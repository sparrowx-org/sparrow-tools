import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import "@/index.css";
import { AppShell } from "@/components/app-shell";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: {
    default: "Sparrow Tools · 开发者工具箱",
    template: "%s · Sparrow Tools",
  },
  description:
    "Sparrow Tools — 轻量、纯本地运行的开发者工具箱。JSON、编码、哈希、时间戳、正则等常用工具。",
  icons: { icon: `${basePath}/favicon.svg` },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0f",
};

// 首屏前同步读取主题，避免深浅色闪烁。
const themeScript = `(function(){try{var raw=localStorage.getItem("sparrow:theme");var p=raw?JSON.parse(raw):null;if(p!=="light"&&p!=="dark"&&p!=="system"){p="system"}var t=p==="system"?(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):p;var r=document.documentElement;r.classList.toggle("dark",t==="dark");r.style.colorScheme=t}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="zh-CN"
      className="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
