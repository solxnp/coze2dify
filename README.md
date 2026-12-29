# Coze2Dify — 扣子 (Coze) 工作流一键转 Dify DSL 配置文件搬家工具站

**Live Tool / 线上直达:** https://coze2dify.solxkit.com/  
**English Version:** https://coze2dify.solxkit.com/en/

字节扣子（Coze）火山引擎旧个人进阶版、旧团队版与旧企业版于 **2026 年 12 月 31 日** 正式下线（新版企业套餐将于 2027 年 12 月 31 日停服）。**Coze2Dify** 是一款 **100% 浏览器本地运行、零数据上传** 的工作流搬家工具，帮助开发者与中小团队把扣子工作流 JSON 快速转成可直接导入开源 **Dify** 的标准 `.yml` DSL 文件，并自动识别字节独占插件、生成 HTTP 桥接代码与人工替换清单。

## 核心能力 / Key Capabilities

- **100% 本地解析转换（提示词与业务密钥绝不离机）**：支持上传或粘贴扣子 / Coze Studio 工作流 JSON，秒级输出 Dify `version: 0.1.5` 标准 `.yml` 文件（兼容 Workflow 与 Chatflow 两种模式）。
- **智能变量引用与代码节点改写**：自动把扣子 `{{var}}` 转为 Dify `{{#nodeId.var#}}` 引用格式，并把扣子 `async def main(args: Args)` 改写成 Dify `def main(...) -> dict:` 入口骨架。
- **诚实透明的 80%+20% 搬家体检报告**：绝不虚标「100% 无损」，自动标注所有字节系独占插件、知识库与数据库节点，并自动生成 **HTTP / OpenAPI 桥接代码** 与 **导入前 DSL 体检校验结果**。
- **扣子平替 12 个月账单对比**：横向测算 Dify 自部署、Dify Cloud、FastGPT、n8n 与人工外包重写的 12 个月/24 个月真实成本（支持人民币 / 美元一键切换）。

## 快捷直达

- 扣子转 Dify 在线工作台：https://coze2dify.solxkit.com/
- 扣子迁移 Dify 全流程指南：https://coze2dify.solxkit.com/migrate/coze-to-dify.html
- 扣子独占插件改写 HTTP 桥接指南：https://coze2dify.solxkit.com/migrate/coze-plugins-bridge.html
- 扣子代码节点改写 Dify 指南：https://coze2dify.solxkit.com/migrate/coze-code-node.html
- Dify vs FastGPT vs n8n 成本横评：https://coze2dify.solxkit.com/compare/dify-vs-fastgpt-vs-n8n.html
- English Converter & Calculator: https://coze2dify.solxkit.com/en/
