# 原神剧情游玩顺序导航站 — 设计文档

> 日期：2026-07-07 · 状态：待用户评审
> 前置调研：`docs/research/2026-07-07-方案调研报告.md`

## 1. 目标与边界

**做什么**：覆盖《原神》1.0 至空月之歌（6.x「月之七」）全部版本的**游玩/观看顺序导航站**——按版本组织主线（魔神）任务、传说任务、核心世界任务，标注"先看什么 PV → 做任务 → 通关后看什么"，聚合官方 PV 与高人气二创；叠加**人物与伏笔的关联跳转网络**。

**不做什么（Non-goals）**：
- 不收录逐句对话原文，不做剧情长文考据（后续可扩展）
- 不做多语言/海外版（纯国内受众，视频只用 B 站）
- 不做用户系统、评论、协作后台（个人 git 维护）
- 不自建视频播放（一律封面卡片跳转 B 站原视频页）

**成功标准**：新版本上线后，仅通过"跑一次骨架提取脚本 + 手工编辑 YAML + push"即可完成整版本内容更新，全程不改前端代码；任意人物/伏笔页可双向跳转到相关任务节点。

## 2. 信息架构

| 路由 | 页面 | 说明 |
|---|---|---|
| `/` | 首页 | 公告、最新版本入口、站点说明 |
| `/timeline` | 剧情总览 | 1.0→6.x 全版本编年轴；每版本节点挂**版本 PV、角色演示 PV**入口 |
| `/versions/{ver}` | 版本画布（核心页） | 「旅行历程」式横向流程画布，见 §4 |
| `/characters/{slug}` | 人物页 | 按时间序出场任务、关联人物、相关 PV/传说任务/二创 |
| `/connections` | 关联网络 | 人物-任务-伏笔全局关系图（Cytoscape），点击跳转 |
| `/videos` | PV 库 | 按类型（版本PV/角色演示/剧情PV/EP/短片）筛选 |
| `/fanworks` | 二创精选 | 人工精选，带推荐语 |
| `/guide` 等 | 萌新指南等 | Markdown 静态页 |

**任务节点交互**：版本画布中点击任务卡 → 右侧滑出详情面板：一句话简介、预计时长、涉及人物头像（→人物页）、伏笔条目（"埋设于此 → 于 X.X 揭示"，→目标任务/伏笔详情）、关联视频卡片。

**剧透控制**：`spoiler` 标记的视频/图片/伏笔揭示文本默认高斯模糊，全局开关（localStorage 记忆），沿用参考站交互。

## 3. 数据模型

内容全部为 git 管理的 YAML/Markdown，Astro Content Collections + Zod schema 构建期校验（引用不存在的 ID → 构建失败）。

```yaml
# content/versions/5.0.yaml
id: "5.0"
name: 炽烈的还魂之诗        # 版本名
chapter: 第五章·第一幕~第三幕 # 章节副标题
region: natlan
releaseDate: 2024-08-28
pv: [v-5.0-pv]              # 版本PV video id
characterDemos: [v-mualani-demo, ...]

# content/quests/aq-5-0-1.yaml
id: aq-5-0-1
type: archon | story | world   # 魔神/传说/核心世界
title: 炽烈的还魂之诗
chapter: 第五章·第一幕
version: "5.0"
region: natlan
cover: /covers/quests/aq-5-0-1.jpg
duration: 7h                   # 预计时长
characters: [mavuika, kachina]
prerequisites: [aq-4-2-1]      # 前置任务
note: 建议在5.2前做完          # 可选提示
steps:                         # 观看/游玩顺序
  - { when: before, video: v-xxx, label: 剧情PV }
  - { when: play,   label: 做任务 }
  - { when: after,  video: v-yyy, label: EP, spoiler: true }
  - { when: after,  image: /covers/eggs/xxx.png, label: 彩蛋位置, spoiler: true }
fanworks: [v-zzz]              # 二创推荐

# content/characters/mavuika.yaml (+ 可选 .md 简介)
id: mavuika
name: 玛薇卡
region: natlan
avatar: /avatars/mavuika.png
# 出场任务由 quests.characters 反查自动生成，不手工维护

# content/foreshadows/khaenriah-cataclysm.yaml
id: khaenriah-cataclysm
title: 坎瑞亚大灾变的真相
plantedAt: [{ quest: aq-1-4-1, desc: 首次提及五百年前灾变 }]
revealedAt: [{ quest: aq-4-2-1, desc: 揭示…, spoiler: true }]
characters: [dainsleif, kaeya]

# content/videos/v-5.0-pv.yaml
id: v-5.0-pv
bv: BV1xxxx
type: versionPV | charDemo | storyPV | ep | short | fanwork
title: （构建期脚本自动填充）
cover: /covers/videos/v-5.0-pv.jpg   # 本地化封面
spoiler: false
```

校验规则：所有 `quest/video/character/foreshadow` 引用必须存在；`prerequisites` 无环；每个 quest 的 version 必须存在。

## 4. 版本画布渲染（核心组件）

**布局**：复刻游戏内「旅行历程」界面——
- **横向主轴**：魔神任务大封面卡从左到右按顺序排列，细白连接线 + 菱形接头串联
- **向下分支**：传说任务（角色头像 + 米白标题条 + 章节副标题）、核心世界任务、活动横幅条，从对应主线节点垂直分支悬挂
- 顶部：版本切换页签（◀ 5.0 ▶）；底部：横向进度滑条
- 移动端降级为纵向单列时间线

**技术**：React Flow (xyflow) 岛屿组件（`client:visible` 懒加载），dagre 左右向自动布局（rankdir=LR），节点为自定义 React 卡片组件；节点/边数据构建期从 collections 生成，**无手工坐标**。

**视觉规范**（对照用户提供的游戏截图）：
- 背景：蓝紫渐变星空（#4a5fc1→#7a6fd8 基调），云雾层 + 缓动漂浮光点粒子，大范围柔光
- 主线卡：任务场景封面图，四角金色 ✕ 形装饰角标；下接米白标题条（左缘金色竖条、右侧地区纹样水印、可选完成态绿勾装饰）；卡下方章节副标题小字
- 传说任务条：圆形角色头像 + 米白条 + 章节副标题
- 活动/二创条：彩色艺术横幅样式
- 连接线：1px 半透明白线，交点用菱形装饰
- hover：卡片微光浮起 + 金色描边呼吸
- 字体：MiSans / 阿里巴巴普惠体（气质接近游戏 UI 的汉仪文黑且可免费商用授权友好），标题加字重
- 剧透卡片：`backdrop-filter: blur` + 点击确认显示

## 5. 技术栈

- **Astro 5 + React 19 岛屿 + Tailwind CSS 4**；长文/列表页零 JS 静态输出
- **React Flow + dagre**（版本画布）、**Cytoscape.js**（关联网络页）
- **Pagefind** 中文全站搜索（任务名/人物/伏笔关键词）
- TypeScript；内容 schema 用 Zod（Content Collections 原生）

## 6. 数据管线

```
scripts/extract-quests.ts
  输入：AnimeGameData 浅克隆（gitlab Dimbreath/animegamedata2 或 GitHub 镜像 DimbreathBot/AnimeGameData）
        只读 ExcelBinOutput/{ChapterExcelConfigData,MainQuestExcelConfigData}.json + TextMap/TextMapCHS.json
  输出：content/quests/ 下的骨架草稿 YAML（id/标题/章节/类型/版本推断），已存在的文件不覆盖人工字段
  频率：每个版本更新日跑一次

scripts/fetch-bili.ts
  输入：content/videos/*.yaml 中的 BV 号
  行为：调 api.bilibili.com（带 UA/Referer、限速 1req/s）补全标题、下载封面到 public/covers/videos/
  仅构建期/本地运行，页面展示快照数据
```

合规：仓库不提交任何 AnimeGameData 原始文件（.gitignore 隔离）；站点页脚注明素材版权归米哈游；视频只跳转不搬运；不收录 beta 泄露内容；不商业化。

## 7. 部署

- GitHub 私有/公开仓库 + GitHub Actions 构建 → **Cloudflare Pages**（起步，绑自定义域名）
- 后期访问量稳定后：ICP 备案 + 国内 OSS/CDN 主源，Actions 双推送
- 图片资源随站点静态托管（封面统一压缩为 WebP，宽 640px）

## 8. 错误处理与测试

- 构建期：Zod schema 校验 + 自定义引用完整性检查（quest/video/character/foreshadow 交叉引用、前置无环），任一失败即构建失败
- `extract-quests` 对混淆字段的解析做防御：关键字段缺失时输出警告清单而非崩溃
- `fetch-bili` 对 -412/-352 风控指数退避，失败保留旧快照
- 组件测试：画布节点渲染、剧透开关、详情面板跳转用 Vitest + Testing Library 覆盖核心路径
- 视觉验收：本地 `astro dev` 与游戏截图并排比对

## 9. 里程碑（供实施计划参考）

1. 脚手架：Astro+React+Tailwind、collections schema、示例数据跑通构建
2. 版本画布组件（核心视觉）+ 详情面板 + 剧透开关
3. 数据管线两个脚本
4. 时间线/人物页/关联网络/PV库
5. 内容填充（先做 1 个版本打样，再批量）
6. 部署与搜索
