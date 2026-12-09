# share 插件（Show Me Now）

贴代码 / 文本、Markdown、HTML 或上传任意文件，生成可预览的短链。

## 能力

- 代码自动识别语言并用 Shiki 高亮；Markdown 渲染；HTML 走沙箱 iframe
- 图片 / 音视频 / PDF 内联预览，内容接口支持 Range
- 过期时间、访问密码（scrypt）、自定义别名、删除令牌
- 内容按 sha256 去重落盘，元数据存 SQLite；过期内容由 `init.ts` 定期清理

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

宿主模型、manifest 字段和前端约定见 [docs/plugins.md](../../docs/plugins.md)。
