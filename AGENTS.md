# AGENTS.md

本文件是 `/Users/meteor/skeleton-anatomy` 的项目级 Codex 指南。若全局说明与本文件冲突，以本文件为准。

## 项目概况

- 这是一个 Vite + React + React Three Fiber 的人体骨骼 3D 图谱应用。
- 3D 模型来自 `public/models/skeletal_system.glb`，不是纯程序化几何体。
- 核心交互位于 `src/components/SkeletonModel.jsx`：GLB 点击、悬停、骨骼命中、选中高亮。
- 骨骼数据位于 `src/data/boneData.js`，骨骼坐标位于 `src/utils/bonePositions.js`。
- 全局状态使用 Zustand，入口为 `src/store/useStore.js`。

## 工作原则

- 使用中文回复；代码变量名、函数名、类名保持英文。
- 只做与用户请求直接相关的改动，避免顺手重构。
- 保护用户已有改动：开始前看 `git status --short`，不要回滚未确认的变更。
- 修改 3D 命中、坐标、骨骼数据时，必须同步考虑点击、悬停、相机飞行、测验和信息面板。
- 不要把调试用的 `window.__debug*`、`window.__find*` 当成稳定公共 API；若依赖它们测试，应在说明中标注。

## 常用命令

```bash
npm run dev
npm run build
npm run lint
node test-bone.cjs
```

说明：

- `npm run build` 用于确认生产构建是否通过。
- `npm run lint` 是提交前必须检查项；当前 ESLint 使用 React Hooks 推荐规则。
- `node test-bone.cjs` 依赖本地开发服务器，通常先启动 `npm run dev`，再运行脚本。

## 代码结构

```text
src/
  components/
    Canvas3D.jsx          # Three.js Canvas 容器
    CameraController.jsx  # 相机飞行动画
    InfoPanel.jsx         # 右侧骨骼详情
    QuizPanel.jsx         # 测验模式
    Sidebar.jsx           # 左侧搜索、分类、列表
    SkeletonModel.jsx     # GLB 模型、点击/悬停命中、高亮指示器
  data/
    boneData.js           # 206 块骨骼的名称、分类、描述
  store/
    useStore.js           # Zustand 状态
  utils/
    bonePositions.js      # 骨骼 3D 坐标与尺寸
    boneColorMap.js       # 骨骼查找与颜色编码工具
```

## 修改注意事项

- `boneData.js` 的骨骼 ID 必须与 `bonePositions.js` 保持一致。
- 新增、删除或重命名骨骼 ID 时，要检查：
  - `boneCategories` 分类计数
  - `getBonePositions()` 返回值
  - `boneColorMap.js` 的查找结果
  - `test-bone.cjs` 的测试覆盖
- `SkeletonModel.jsx` 中的命中顺序会直接影响用户点击结果。若调整 `face-to-bone`、手指、足部、躯干或脊柱判断，必须跑 `node test-bone.cjs` 并阅读失败详情。
- 不要只看脚本退出码判断命中测试是否成功；当前脚本会打印失败统计，需人工确认通过率和失败列表。
- 如果要修复测试脚本，优先让关键命中失败时返回非零退出码，避免 CI 或人工误判。

## 样式与前端体验

- 保持现有布局：左侧列表、中间 3D Canvas、右侧详情、顶部操作栏。
- 移动端改动要检查侧栏、详情面板和遮罩层是否互斥打开。
- 3D 场景改动后至少检查暗色和亮色主题。
- 不引入新的 UI 框架，除非用户明确要求。

## 验证要求

一般改动：

```bash
npm run lint
npm run build
```

涉及 3D 命中、骨骼坐标、GLB、骨骼数据：

```bash
npm run dev
node test-bone.cjs
```

若无法运行某项验证，最终回复中必须说明原因和剩余风险。

## 已知风险

- 主 JS chunk 构建后超过 Vite 默认 500 kB 提示阈值，后续可考虑代码分割或依赖拆分。
- `test-bone.cjs` 目前是根目录脚本，未接入 `package.json` scripts。
- README 中若仍描述“程序化渲染、无需外部模型文件”，需要更新为 GLB 模型实现，避免误导。

## Git 与交付

- 不主动提交；完成任务后询问用户是否需要 commit。
- commit 信息使用中文，简洁描述改动。
- 最终回复简要说明：做了什么、如何验证、风险或注意点。
