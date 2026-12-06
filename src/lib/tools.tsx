import { lazy, type LazyExoticComponent, type ComponentType } from "react";
import {
  Braces,
  Binary,
  Link2,
  KeyRound,
  Fingerprint,
  QrCode,
  Regex,
  Diff,
  ShieldCheck,
  Hash,
  Clock,
  Palette,
  Calculator,
  Network,
  type LucideIcon,
} from "lucide-react";

export type ToolCategory =
  | "数据格式"
  | "编码转换"
  | "生成器"
  | "文本处理"
  | "安全与加密"
  | "时间日期"
  | "Web 开发"
  | "网络";

export interface Tool {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: ToolCategory;
  icon: LucideIcon;
  keywords: string[];
  accent: string;
  /** 工作区型工具：自行铺满剩余高度并管理内部滚动 */
  workspace?: boolean;
  component: LazyExoticComponent<ComponentType>;
}

export const categories: { name: ToolCategory; label: string }[] = [
  { name: "数据格式", label: "数据格式" },
  { name: "编码转换", label: "编码转换" },
  { name: "生成器", label: "生成器" },
  { name: "文本处理", label: "文本处理" },
  { name: "安全与加密", label: "安全与加密" },
  { name: "时间日期", label: "时间日期" },
  { name: "Web 开发", label: "Web 开发" },
  { name: "网络", label: "网络" },
];

export const tools: Tool[] = [
  {
    id: "json",
    name: "JSON 工具箱",
    tagline: "类 VS Code 编辑器 · 格式化 · 查询 · 转换",
    description:
      "带语法高亮、折叠与错误提示的 JSON 编辑器：格式化 / 压缩、键名排序、树形与表格视图、JSONPath 查询、字符串转义，还能转 YAML、生成 TypeScript 类型。",
    category: "数据格式",
    icon: Braces,
    keywords: [
      "json",
      "格式化",
      "压缩",
      "校验",
      "美化",
      "转义",
      "去转义",
      "escape",
      "unescape",
      "yaml",
      "树形",
      "表格",
      "编辑器",
      "vscode",
      "jsonpath",
      "查询",
      "排序",
      "typescript",
      "类型",
    ],
    accent: "from-violet-500 to-fuchsia-500",
    workspace: true,
    component: lazy(() => import("@/tools/json")),
  },
  {
    id: "base64",
    name: "Base64 编解码",
    tagline: "文本 / 文件 · 支持 Unicode",
    description:
      "文本与文件的双向 Base64 转换，正确支持 UTF-8 中文与 emoji，本地读取文件不上传。",
    category: "编码转换",
    icon: Binary,
    keywords: ["base64", "编码", "解码", "encode", "decode", "文件", "图片"],
    accent: "from-sky-500 to-cyan-500",
    component: lazy(() => import("@/tools/base64")),
  },
  {
    id: "url",
    name: "URL 编解码",
    tagline: "编码 · 解码 · 查询参数解析",
    description:
      "对 URL 或参数值进行 encodeURIComponent / decodeURIComponent，并把查询字符串拆解成可读的键值表格。",
    category: "编码转换",
    icon: Link2,
    keywords: ["url", "encode", "decode", "编码", "解码", "query", "参数", "查询"],
    accent: "from-teal-500 to-emerald-500",
    component: lazy(() => import("@/tools/url")),
  },
  {
    id: "password",
    name: "密码生成器",
    tagline: "长度 · 字符集 · 强度提示",
    description:
      "使用浏览器加密随机源生成强密码，可配置长度、大小写、数字与符号，并实时给出强度评估。",
    category: "生成器",
    icon: KeyRound,
    keywords: ["密码", "password", "随机", "生成", "强度", "安全"],
    accent: "from-amber-500 to-orange-500",
    component: lazy(() => import("@/tools/password")),
  },
  {
    id: "uuid",
    name: "UUID / 随机串",
    tagline: "UUID v4 · NanoID · 批量",
    description:
      "批量生成 UUID v4 或自定义字符集的随机字符串，支持数量、长度与格式选项，一键复制。",
    category: "生成器",
    icon: Fingerprint,
    keywords: ["uuid", "guid", "随机", "random", "nanoid", "字符串", "生成"],
    accent: "from-indigo-500 to-blue-500",
    component: lazy(() => import("@/tools/uuid")),
  },
  {
    id: "qrcode",
    name: "二维码生成",
    tagline: "文本 / 链接 · 可下载",
    description:
      "把文本或链接生成二维码，支持尺寸、纠错级别与前景背景色调整，可导出 PNG 图片。",
    category: "生成器",
    icon: QrCode,
    keywords: ["二维码", "qrcode", "qr", "生成", "链接", "图片", "下载"],
    accent: "from-rose-500 to-pink-500",
    component: lazy(() => import("@/tools/qrcode")),
  },
  {
    id: "regex",
    name: "正则测试",
    tagline: "匹配高亮 · 分组 · 替换",
    description:
      "实时测试正则表达式，高亮所有匹配项，查看分组结果、索引位置，并预览替换效果。",
    category: "文本处理",
    icon: Regex,
    keywords: ["正则", "regex", "regexp", "匹配", "替换", "分组", "表达式"],
    accent: "from-lime-500 to-green-500",
    component: lazy(() => import("@/tools/regex")),
  },
  {
    id: "diff",
    name: "文本 Diff",
    tagline: "逐行对比 · 差异高亮",
    description:
      "并排比较两段文本的逐行差异，新增与删除一目了然，适合校对配置、代码或文案。",
    category: "文本处理",
    icon: Diff,
    keywords: ["diff", "对比", "比较", "差异", "文本", "代码", "行"],
    accent: "from-cyan-500 to-blue-500",
    component: lazy(() => import("@/tools/diff")),
  },
  {
    id: "jwt",
    name: "JWT 解析",
    tagline: "Header · Payload · 过期检查",
    description:
      "在本地解码 JWT 的 Header 与 Payload，检查过期时间与常用声明。仅解码，不验证签名。",
    category: "安全与加密",
    icon: ShieldCheck,
    keywords: ["jwt", "token", "解析", "解码", "header", "payload", "过期"],
    accent: "from-emerald-500 to-teal-500",
    component: lazy(() => import("@/tools/jwt")),
  },
  {
    id: "hash",
    name: "哈希计算",
    tagline: "MD5 · SHA-1 / 256 / 512",
    description:
      "在浏览器本地计算文本的 MD5、SHA-1、SHA-256、SHA-512 摘要，支持大小写与批量输出。",
    category: "安全与加密",
    icon: Hash,
    keywords: ["hash", "哈希", "md5", "sha", "sha256", "摘要", "加密", "校验"],
    accent: "from-slate-500 to-zinc-500",
    component: lazy(() => import("@/tools/hash")),
  },
  {
    id: "timestamp",
    name: "时间戳转换",
    tagline: "Unix ⇄ 日期 · 多时区",
    description:
      "Unix 时间戳与日期时间双向转换，实时显示当前时间戳，支持秒 / 毫秒与本地、UTC 展示。",
    category: "时间日期",
    icon: Clock,
    keywords: ["时间戳", "timestamp", "unix", "日期", "时间", "时区", "转换"],
    accent: "from-orange-500 to-red-500",
    component: lazy(() => import("@/tools/timestamp")),
  },
  {
    id: "color",
    name: "颜色转换",
    tagline: "HEX · RGB · HSL · 对比度",
    description:
      "在 HEX、RGB、HSL 之间转换颜色，可视化预览，并计算与黑白的 WCAG 对比度。",
    category: "Web 开发",
    icon: Palette,
    keywords: ["颜色", "color", "hex", "rgb", "hsl", "对比度", "contrast", "wcag"],
    accent: "from-fuchsia-500 to-purple-500",
    component: lazy(() => import("@/tools/color")),
  },
  {
    id: "ip",
    name: "本机 IP 检测",
    tagline: "局域网 IP · 热点 IP · 公网 IP",
    description:
      "通过 WebRTC 探测浏览器能看到的局域网地址，手机开热点时可找到其他设备需要填写的热点 IP，并附带公网出口 IP。",
    category: "网络",
    icon: Network,
    keywords: [
      "ip",
      "ipv4",
      "ipv6",
      "局域网",
      "热点",
      "公网",
      "gateway",
      "网关",
      "webrtc",
      "网络",
      "v2ray",
      "clash",
    ],
    accent: "from-cyan-500 to-sky-500",
    component: lazy(() => import("@/tools/ip")),
  },
  {
    id: "radix",
    name: "进制转换",
    tagline: "2 / 8 / 10 / 16 进制互转",
    description:
      "在二、八、十、十六进制之间实时转换整数，支持大整数与常见前缀输入。",
    category: "Web 开发",
    icon: Calculator,
    keywords: ["进制", "radix", "二进制", "八进制", "十六进制", "hex", "binary", "转换"],
    accent: "from-blue-500 to-indigo-500",
    component: lazy(() => import("@/tools/radix")),
  },
];

export const toolMap = new Map(tools.map((tool) => [tool.id, tool]));

export function searchTools(query: string): Tool[] {
  const q = query.trim().toLowerCase();
  if (!q) return tools;
  return tools.filter((tool) => {
    const haystack = [
      tool.name,
      tool.tagline,
      tool.description,
      tool.category,
      ...tool.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return q.split(/\s+/).every((part) => haystack.includes(part));
  });
}
