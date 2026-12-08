# Anhui Job Copilot 工作台升级
基于原仓库 123anhui/anhui-job-copilot 的 main（6995c12），保留原岗位记录、筛选、候选清单与 PDF 入口。
这是可部署的更新；原网站所有岗位记录保留。V3.1 默认个人精选，不再追求 30,000 条岗位。

## 功能
- 原始岗位：保留历史收录；没有 JD 原文的记录显示待评分，旧主观分数不用于排序。
- 公开 ATS 采集：Greenhouse / Lever（分页）/ Ashby，使用配置的企业板块。记录来源、招聘原文、采集时间与采集状态。失败时缓存记录标 stale，不标当前开放。
- V3.1 只采集法务合规、跨境数据/科技政策、双语政策研究等方向的实习、校招、初级职位，并排除明显高年资岗；每个来源最多保留 12 条，总快照最多 60 条，首页展示最多 25 条。已有精选与重新核验来源分开标记；个人 CV 不进入公共仓库。
- 简历顾问：中英文原文输入、词条证据提取、最多三项优势和三个方向、未发现证据的缺口、检索关键词。
- JD 匹配：已识别的关键词类别等权，给出 0–100 覆盖分和原文证据；简历中没有的补充经历由本人录入，未审核不计分。无需 API key；规则初筛不等同于 AI 语义评分、资格确认或录用概率。
- 中英文材料：对各自已提供的原稿提取原文摘要，附完整原稿，支持审阅编辑、TXT、浏览器打印 PDF。未提供一种语言时不自动翻译；可导出给 ChatGPT 的精修指令。不直接生成虚构经历或数字。
- 进度：候选、准备材料、已投递、面试、录用、拒绝、暂停；可记跟进日期与备注；默认简历不持久化；其他数据保留在本浏览器。页面不自动投递。
- 数据来源及状态详情、JSON 导入（当前会话）、搜索/过滤/分页。

## GitHub 部署
1. 将更新文件覆盖到原仓库根目录（不要删除 assets / .nojekyll 或原来的记录）。
2. 仓库 Settings > Pages > Build and deployment > Source 选择 GitHub Actions。
3. 确认 Actions 被允许执行，运行 Refresh and deploy public job boards 工作流；第一次需要允许 Pages 环境部署。
4. 工作流每天 02:35 UTC（北京时间 10:35）读取配置来源并生成快照，成功后部署到原 GitHub Pages 地址；手动也可触发。GitHub 定时任务可能延迟。
5. 公开招聘板块清单 data/boards.json 包含配置种子（尚需联网核对板块是否仍有效）。仅添加招聘方公开板块，不抓取登录受限页面，不绕过访问限制。
6. 需要更多真实岗位时扩展板块清单，并查看来源状态。没有成功响应的板块不计入成功数。
7. 原岗位历史记录含个人求职材料链接；已有内容保留。请自行检查哪些旧 PDF 可公开；新录入简历不写入仓库。不要把个人简历存进 data/jobs.json。
8. 要保留分支部署方式，可在本地执行采集后手动提交 data/jobs.json；不要同时启用两种 Pages 发布模式。

## 本地预览和测试
在 Windows PowerShell 或 Codex 仓库终端：
```powershell
python -m http.server 8765
```
打开 http://localhost:8765/ （必须是实际运行服务的机器；云机器的 localhost 不等于你的 Windows）。
```powershell
node tests/test_advisor.js
node tests/test_capacity.js
python -m unittest discover -s tests -p "test_collector.py" -v
python scripts/collect_jobs.py
```
浏览器测试需 Playwright 及可运行 Chromium，本次环境只有 Python Playwright 包，Chromium 目标二进制不存在，未能执行。
真实采集接口尝试连接超时；快照为空而非伪造数据。
当前 GitHub 未授权写入；未推送。代码语法、规则、模拟采集、3 万条合成数据批量评分已测试。

## API 文档
- Greenhouse Job Board API: https://developers.greenhouse.io/job-board.html
- Lever Postings API: https://github.com/lever/postings-api
- Ashby public Job Posting API: https://developers.ashbyhq.com/docs/public-job-posting-api

## 后续真正的高质量升级
引入经用户授权的私有后端来处理跨语言语义分析、完整 JD 硬门槛识别和 ATS 友好 PDF 排版；不要将 API 密钥放在 GitHub Pages 或把 CV 上传公共仓库。
