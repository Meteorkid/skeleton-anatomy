# AGENTS.md

本文件是 `/Users/meteor/github/skeleton-anatomy` 的项目级开发指南。若全局说明与本文件冲突，以本文件为准。

## 项目概况

- Vite 8 + React 19 + React Three Fiber 9 + Zustand 5 的人体骨骼 3D 图谱应用。
- 四套按需懒加载、全部本地 `MeshoptDecoder` 离线解码的 GLB 模型（详见 `public/models/ATTRIBUTION.md`）：
  - `ct_derived_human_skeleton.glb`（默认，183 mesh，3.25 MiB）
  - `bp3d_skeleton_242.glb`（精细 242 结构：23 块独立颅骨 + 23 椎间盘 + 16 肋软骨 + 真实 FMA ID，1.6 MiB，**CC BY-SA 2.1 JP**）
  - `anatomy-male.glb`（128 多系统结构，7.3 MiB，**CC BY 4.0**）与 `anatomy-female.glb`（133 多系统结构，7.8 MiB，**CC BY 4.0**）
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
npm run test:unit
npm run test:license
TEST_URL=http://localhost:4173 npm run test:bone
```

说明：

- `npm run lint`、`npm run test:unit` 与 `npm run build` 是提交前必查项。
- `npm run test:bone`（`node test-bone.cjs`）默认连接 `http://localhost:5173`，支持通过 `TEST_URL` 指定 `vite preview`；任意关键断言失败会返回非零退出码。
- 本机 Playwright 浏览器检测兼容 `chromium-*`、`chromium_headless_shell-*` 及系统 Chrome。

## 代码结构

```text
src/
  components/
    CameraController.jsx  # 单骨聚焦、后侧视角切入与命名预设飞行
    Canvas3D.jsx          # SkeletonViewer 薄封装入口
    InfoPanel.jsx         # 右侧详情（TA2 拉丁名/临床要点/标志/相邻关节骨/快捷操作）
    QuizPanel.jsx         # 右侧停靠四模式测验（识名/寻骨/关系/临床）与错题复习面板
    Sidebar.jsx           # 左侧搜索（含拉丁名/缩写）、分类显隐、列表/3级层级树切换
    SkeletonModel.jsx     # GLB 加载、真实 mesh 拾取、关节联动高亮/透视/隔离/拆解/陈列/剖面
    SkeletonViewer.jsx    # 可独立嵌入的 3D 骨骼浏览组件
    ViewportToolbar.jsx   # 底部悬浮双行 3D 工具栏
  data/
    boneAnatomyMeta.js    # 206 块骨骼 TA2 拉丁名、别名、3 级分组、双向关节邻接与临床题库
    boneData.js           # 206 块骨骼名称、分类、描述
  store/
    useStore.js           # Zustand 状态（Node 可测，含测验分数与错题本持久化）
  types/
    anatomy.d.ts          # 骨骼数据与 SkeletonViewer TypeScript 类型声明
  utils/
    boneColorMap.js       # 辅助颜色编码工具
    bonePositions.js      # 206 块骨骼 3D 坐标与包围盒尺寸
    inventoryLayout.js    # 无重叠陈列视图网格布局计算
    meshBoneMap.js        # 单一数据源：mesh 名称归一化映射、颅骨细分、对侧配对、相机预设
```

## 修改注意事项

- `boneData.js`、`bonePositions.js` 的骨骼 ID 必须保持 1:1 一致（206 块 = 180 独立网格 + 26 估算位置）。
- GLTFLoader 运行时会清洗节点名（空格→`_`、去除`.`），映射表查询必须走 `meshBoneMap.js` 的 `stripMeshSuffix` / `resolveBoneIdFromMeshName`。
- 压缩或替换 GLB 后，必须跑 `npm run test:bone` 确认 181 个骨骼 mesh + 2 个附属籽骨全部保留且 0 未映射。
- 修改代码不得混改 `public/models/ATTRIBUTION.md` 中的模型许可声明；代码协议为源码可用·非商业许可证（Source-Available, Non-Commercial License），第三方静态模型保留其上游许可（CC BY-SA 2.1 JP / CC BY 4.0）。
- `src/utils/gpuStateBatcher.js` 默认阈值 500 网格；当前 128–242 网格直出渲染帧率充足，不要对现有模型强行合并破坏点击拾取。

## 样式与体验约束

- 保持布局：左侧列表、中间 3D Canvas、右侧详情/测验面板、顶部操作栏、底部悬浮工具栏。
- 桌面端测验面板停靠右侧栏，不得遮挡 3D 画布；移动端检查抽屉与遮罩互斥打开。
- 3D 场景改动后至少检查暗色和亮色主题。
- 不引入新的 UI 框架，除非用户明确要求。

## Git 与交付

- 不主动提交；完成任务后询问用户是否需要 commit。
- commit 信息使用中文，简洁描述改动。
- 最终回复简要说明：做了什么、如何验证、风险或注意点。
