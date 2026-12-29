# Coze2Dify — Zero-Cost Cold-Start Launch Kit (`coze2dify.solxkit.com`)

> Strictly organic, value-first technical guides (zero paid ads). Covers both Chinese developer channels (掘金/CSDN/V2EX/开源社群) and global English developer channels (Dev.to / Hacker News / Reddit).

## 1. Dev.to Technical Migration Guide (English)

- **Title:** Migrating From Coze to Open-Source Dify Before Dec 31, 2026: Automated DSL Conversion & Plugin Bridge Guide
- **Tags:** `dify`, `ai`, `opensource`, `webdev`
- **Canonical URL:** `https://coze2dify.solxkit.com/en/`
- **Core Content:**
  - Exact node mapping table between Coze (`Start`, `LLM`, `Code`, `Selector`, `Intent`, `HTTP`, `Knowledge`, `Plugin`) and Dify 0.1.5 DSL (`start`, `llm`, `code`, `if-else`, `question-classifier`, `http-request`, `knowledge-retrieval`).
  - Why Coze's `async def main(args: Args)` crashes in Dify and the exact synchronous `def main(...) -> dict` wrapper.
  - Honest 80/20 breakdown: proprietary ByteDance plugins & managed DBs cannot be magically migrated — show the FastAPI HTTP bridge pattern.
  - Link to 100% browser-local converter (zero prompt uploads): `https://coze2dify.solxkit.com/en/`.

## 2. 中文技术社区实操文（掘金 / CSDN / V2EX / 知乎）

- **标题：** 扣子旧企业版 12 月 31 日下线实操搬家记录：如何把 Coze 工作流本地一键转成 Dify `.yml`（附独占插件 HTTP 桥接方案）
- **核心亮点：** 实测拆解「能直转的 80% 骨架 + 必须人工补绑的 20% 知识库/独占插件」，强调 **100% 浏览器本地跑、不上传公司提示词与密钥**，附线上直达地址 `https://coze2dify.solxkit.com/` 与开源仓库反链。

## 3. Hacker News / Reddit (`r/LocalLLaMA`, `r/selfhosted`, `r/LLMDevs`)

- **Title:** `Show HN: Coze2Dify – 100% browser-local Coze workflow JSON to Dify DSL YAML converter`
- **URL:** `https://coze2dify.solxkit.com/en/`

## 4. Free Directory & Backlinks

- GitHub Public Repository (`https://github.com/solxnp/coze2dify-solxkit`) with bilingual README & live tool links.
- Awesome-Dify / Dify Community Discussions / AlternativeTo / SaaSHub.
