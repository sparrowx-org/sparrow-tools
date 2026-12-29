# share 插件（Show Me Now）

贴代码 / 文本、Markdown、HTML 或上传任意文件，生成可预览的短链。

## 能力

- 代码自动识别语言并用 Shiki 高亮；Markdown 渲染；HTML 走沙箱 iframe
- 图片 / 音视频 / PDF 内联预览，内容接口支持 Range
- 过期时间、访问密码（scrypt）、自定义别名、删除令牌
- 内容按 sha256 去重落盘，元数据存 SQLite；过期内容由 `init.ts` 定期清理
- 暴露 MCP 工具 `share_create_text` 和 `share_create_file`

## 路由

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/p/share/shares` | 创建（JSON 或 multipart） |
| GET | `/api/p/share/shares/{id}` | 元信息 |
| POST | `/api/p/share/shares/{id}/unlock` | 访问密码解锁 |
| DELETE | `/api/p/share/shares/{id}` | 凭 `X-Delete-Token` 删除 |
| GET | `/api/p/share/config` | 上传上限 / TTL 配置 |
| GET | `/raw/{id}` | 原始文本 |
| GET | `/p/{id}` | 内联预览（带 CSP sandbox） |
| GET | `/d/{id}` | 下载 |
| 页面 | `/s/{id}` | 短链预览页 |

## MCP

宿主聚合入口为 `/api/mcp`，使用 `Authorization: Bearer <MCP_AUTH_TOKEN>` 鉴权：

- `share_create_text`：分享文本、代码、Markdown 或 HTML
- `share_create_file`：通过 `filename` + Base64 编码的 `contentBase64` 分享文件

两个工具都复用创建分享的服务端逻辑，返回短链和删除令牌，不要求额外传 `UPLOAD_TOKEN`。

宿主模型、manifest 字段和前端约定见 [docs/plugins.md](../../docs/plugins.md)。
