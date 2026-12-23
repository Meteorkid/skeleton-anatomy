# AGENTS.md

本文件是 `/Users/meteor/github/skeleton-anatomy` 的项目级开发指南。若全局说明与本文件冲突，以本文件为准。

## 项目概况

- Vite 8 + React 19 + React Three Fiber 9 + Zustand 5 的人体骨骼 3D 图谱应用。
- 3D 模型来自 `public/models/ct_derived_human_skeleton.glb`（183 个独立骨骼 mesh，Meshopt `--level high` 压缩至 3.25 MiB，`useGLTF(path, false, true)` 离线解码）。
- 核心映射单一数据源位于 `src/utils/meshBoneMap.js`（供 `SkeletonModel.jsx` 与 `test-bone.cjs` 共用）。
- 核心交互位于 `src/components/SkeletonModel.jsx`：O(1) 真实 mesh 拾取、`Cranium` 细分解析、高亮/透视/隔离、爆炸拆解、三轴剖面裁剪。
- 骨骼元数据位于 `src/data/boneData.js`（206 块），世界坐标位于 `src/utils/bonePositions.js`（206 块）。

## 工作原则

- 使用中文回复；代码变量名、函数名、类名保持英文。
- 只做与用户请求直接相关的改动，保护用户已有改动（开始前检查 `git status --short`，不要回滚未确认变更）。
- 修改 3D 拾取、坐标、映射或骨骼数据时，必须同步考虑点击、悬停、相机飞行、双模式测验、错题本和详情面板。
- 不要把调试用 `window.__debug*` / `window.__resolve*` 当成稳定公共 API。
- 操作 Three.js 场景对象属性时遵循 React Hooks v7 `react-hooks/immutability` 规则，将变更抽离为模块级辅助函数。

## 常用命令

```bash
npm run dev
npm run lint
npm run build
npm run preview
TEST_URL=http://localhost:4173 npm run test:bone
```

说明：

- `npm run lint` 与 `npm run build` 是提交前必查项。
- `npm run test:bone`（`node test-bone.cjs`）默认连接 `http://localhost:5173`，支持通过 `TEST_URL` 指定 `vite preview`；任意关键断言失败会返回非零退出码。
- 本机 Playwright 浏览器检测兼容 `chromium-*`、`chromium_headless_shell-*` 及系统 Chrome。

## 代码结构

```text
src/
  components/
    CameraController.jsx  # 单骨聚焦、后侧视角切入与命名预设飞行
    Canvas3D.jsx          # R3F Canvas、光照、localClippingEnabled、加载进度、悬停浮标
    InfoPanel.jsx         # 右侧详情与快捷操作（定位/隔离/透视/对侧切换）
    QuizPanel.jsx         # 右侧停靠双模式测验与错题复习面板
    Sidebar.jsx           # 左侧搜索、分类筛选/显隐与列表联动
    SkeletonModel.jsx     # GLB 加载、真实 mesh 拾取、高亮/透视/隔离/拆解/剖面
    ViewportToolbar.jsx   # 底部悬浮 3D 工具栏
  data/
    boneData.js           # 206 块骨骼名称、分类、描述
  store/
    useStore.js           # Zustand 状态（含测验分数与错题本 localStorage 持久化）
  utils/
    boneColorMap.js       # 辅助颜色编码工具
    bonePositions.js      # 206 块骨骼 3D 坐标与包围盒尺寸
    meshBoneMap.js        # 单一数据源：mesh 名称归一化映射、颅骨细分、对侧配对、相机预设
```

## 修改注意事项

- `boneData.js`、`bonePositions.js` 的骨骼 ID 必须保持 1:1 一致（206 块 = 180 独立网格 + 26 估算位置）。
- GLTFLoader 运行时会清洗节点名（空格→`_`、去除`.`），映射表查询必须走 `meshBoneMap.js` 的 `stripMeshSuffix` / `resolveBoneIdFromMeshName`。
- 压缩或替换 GLB 后，必须跑 `npm run test:bone` 确认 181 个骨骼 mesh + 2 个附属籽骨全部保留且 0 未映射。
- `SkeletonModel.jsx` 中切勿在滑块拖动（拆解/剖面）时每帧设 `material.needsUpdate = true` 或分配新 `clippingPlanes` 数组，避免 shader 重编译卡顿。

## 样式与体验约束

- 保持布局：左侧列表、中间 3D Canvas、右侧详情/测验面板、顶部操作栏、底部悬浮工具栏。
- 桌面端测验面板停靠右侧栏，不得遮挡 3D 画布；移动端检查抽屉与遮罩互斥打开。
- 3D 场景改动后至少检查暗色和亮色主题。
- 不引入新的 UI 框架，除非用户明确要求。

## Git 与交付

- 不主动提交；完成任务后询问用户是否需要 commit。
- commit 信息使用中文，简洁描述改动。
- 最终回复简要说明：做了什么、如何验证、风险或注意点。
