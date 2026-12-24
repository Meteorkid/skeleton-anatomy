<p align="center">
  <img src="docs/screenshots/skeleton-anatomy-main.png" alt="人体骨骼 3D 图谱" width="100%">
</p>

<h1 align="center">人体骨骼 3D 图谱</h1>

<p align="center">
  <strong>Human Skeleton 3D Atlas</strong><br>
  交互式人体骨骼解剖学习应用 · 206 块骨骼 · Meshopt 压缩高精度 CT 模型（3.25 MiB）
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-Source--Available%20Non--Commercial-blue.svg" alt="License: Source-Available, Non-Commercial"></a>
  <a href="https://github.com/Meteorkid/skeleton-anatomy/releases"><img src="https://img.shields.io/github/v/release/Meteorkid/skeleton-anatomy?include_prereleases" alt="Release"></a>
  <img src="https://img.shields.io/badge/React-19-61dafb?logo=react" alt="React">
  <img src="https://img.shields.io/badge/Three.js-0.184-049ef4?logo=three.js" alt="Three.js">
  <img src="https://img.shields.io/badge/Vite-8-646cff?logo=vite" alt="Vite">
</p>

> 下载 · 文档 · 更新：<https://www.imagentx.top/zh/products/skeleton-anatomy>

---

## 功能特性

### 四套可切换 3D 解剖模型（按需懒加载，全部本地 Meshopt 离线解码）

| 模式 | 文件 | 体积 | 许可 | 内容 |
|---|---|---|---|---|
| **CT 骨骼**（默认） | `ct_derived_human_skeleton.glb` | 3.25 MiB | 原仓库来源 | 183 独立 CT 骨骼 mesh，覆盖 206 块骨骼 |
| **精细 242** | `bp3d_skeleton_242.glb` | 1.6 MiB | CC BY-SA 2.1 JP | BodyParts3D **242 个真实独立网格**：全部 23 块颅骨分块、23 椎间盘、16 肋软骨、真实 FMA ID |
| **男多系统** | `anatomy-male.glb` | 7.3 MiB | CC BY 4.0 | 128 个多系统结构（皮肤/骨骼/肌肉/器官/血管/神经） |
| **女多系统** | `anatomy-female.glb` | 7.8 MiB | CC BY 4.0 | 133 个多系统结构（含 HuBMAP HRA 女性专属器官） |

完整模型来源、修改记录与许可隔离声明见 [public/models/ATTRIBUTION.md](public/models/ATTRIBUTION.md)。

### 精准的 3D 骨骼拾取与渲染

基于 **CT Derived Human Skeleton** 模型（183 个独立骨骼 mesh，经 **Meshopt** 压缩后由 15.52 MiB 降至 **3.25 MiB**，本地离线解码无需外部 CDN）：

- **O(1) 独立 mesh 名称映射**：181 个 mesh 精确映射至 180 块独立骨骼（含剑突 `Xiphoid process` 归入 `sternum`），2 块附属籽骨标记为非计入对象。
- **兼容 GLTFLoader 节点名清洗**：运行时统一归一化空格与点号，消除 `l cuboid`、`Xiphoid process`、`sesamoids.001` 等名称失配。
- **颅骨细分透视**：点击 `Cranium` 表面按 21 块颅骨细分 3D 坐标解析；选中 20 块颅骨细分或 6 块听小骨时自动半透明化颅骨并叠加发光定位球。

<p align="center">
  <img src="docs/screenshots/skeleton-anatomy-detail.png" alt="骨骼详情面板" width="100%">
</p>

### 完整的 206 块骨骼覆盖

| 分类 | 数量 | 包含 |
|------|------|------|
| 颅骨 | 23 | 额骨、顶骨、颞骨、枕骨、蝶骨、筛骨、鼻骨、泪骨、颧骨、上颌骨、腭骨、犁骨、下鼻甲、下颌骨、舌骨 |
| 脊柱 | 26 | 寰椎、枢椎、C3-C7、T1-T12、L1-L5、骶骨、尾骨 |
| 胸廓 | 25 | 胸骨（含剑突）、肋骨 1-12（左右） |
| 上肢 | 64 | 锁骨、肩胛骨、肱骨、桡骨、尺骨、腕骨×16、掌骨×10、指骨×28 |
| 下肢 | 62 | 髋骨、股骨、髌骨、胫骨、腓骨、跗骨×14、跖骨×10、趾骨×28 |
| 听小骨 | 6 | 锤骨、砧骨、镫骨（左右） |

### 交互式学习体验

- **真实网格高亮 / 透视 / 隔离 / 关节联动**：选中骨骼直接发光高亮并保留骨面立体阴影，自动以浅金色联动高亮相邻关节骨（可一键开关）；支持「正常 / 透视（Ghost）/ 隔离（Isolate）」。
- **爆炸拆解 + 无重叠陈列视图**：0%–100% 平滑径向拆解 183 个独立骨骼，或一键切换「陈列」将全部独立骨骼按分类无重叠平铺展示在展示墙上。
- **三轴剖面裁剪**：支持矢状面（X）/ 冠状面（Z）/ 横断面（Y）实时剖切、位置滑块与方向翻转，配备半透明剖面参考面与背面皮质骨压暗着色增强切面厚壁感。
- **8 个区域相机预设**：前视、后视、侧视、颅骨、胸廓、脊柱、手部、足部 + 重置（快捷键 `R`，取消选中 `Esc`）；后侧骨骼自动从背面切入。
- **3 级解剖层级树与 TA2 术语**：左侧支持「列表 / 层级（分类 → 子分组 → 骨骼）」切换与分类眼睛图标显隐，搜索支持中文、英文、TA2 拉丁学名、别名缩写与 ID；右侧详情展示 TA2 拉丁名、骨性标志、临床要点、可点击相邻关节骨与 86 对左右对侧一键切换。
- **零重渲染悬停浮标**：鼠标滑过骨骼即时显示中文、英文与 TA2 拉丁学名（测验识名/关系模式自动隐藏防剧透）。
- **四模式测验 + 错题本**：
  - **识名（看骨识名）**：桌面端停靠右侧栏不挡画布，自动飞向并青色脉动高亮目标骨骼，支持「四选一」与「文本输入」（支持中文/英文/拉丁名/缩写）。
  - **寻骨（听名寻骨）**：给出中/英/拉丁名称，直接在 3D 模型上点击对应骨骼判分。
  - **关系（关节关系）**：高亮参考骨并推理与其直接构成关节的相邻骨骼，作答后双色联动揭示。
  - **临床（临床病例）**：基于骨折/神经损伤/解剖标志等临床题干推理目标骨骼。
  - **出题范围与错题复习**：支持独立网格（180）/ 全部（206）/ 单分类 / 错题复习队列（答错自动收录至 `localStorage`，答对自动移出）。
- **GPU 状态纹理合批工具**：内置 [gpuStateBatcher.js](src/utils/gpuStateBatcher.js)（`DataTexture` RGBA 状态编码与 GLSL 注入，默认阈值 500 网格；当前 4 套模型 128–242 网格直出已充足，扩展至千级结构时可直接启用）。
- **可嵌入组件与类型声明**：核心 3D 视图已封装为 [SkeletonViewer.jsx](src/components/SkeletonViewer.jsx)，附 `src/types/anatomy.d.ts` 与 Node 22 原生单元测试。
- **暗色 / 亮色主题**与移动端抽屉适配。

---

## 技术栈

| 层 | 技术 | 说明 |
|---|---|---|
| 框架 | React 19 + Vite 8 | Rolldown 分包拆分 `vendor-three`，业务主包约 90 kB |
| 3D 引擎 | Three.js 0.184 | React Three Fiber + Drei + 本地 Meshopt 解码 |
| 状态管理 | Zustand 5 | 选择、视图模式、剖面、拆解、测验与错题本持久化 |
| 模型格式 | GLB + Meshopt | 3.25 MiB CT 扫描衍生模型（183 独立 mesh） |
| 测试 | Playwright + Chromium | 数据一致性、真实 GLB 映射、交互与测验回归 |

---

## 快速开始

```bash
# 克隆仓库
git clone https://github.com/Meteorkid/skeleton-anatomy.git
cd skeleton-anatomy

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

浏览器打开 http://localhost:5173

### 可用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run lint` | ESLint 检查（含 React Hooks 推荐规则） |
| `npm run preview` | 预览生产构建 |
| `npm run test:unit` | 运行 Node 22 原生纯函数单元测试（`tests/anatomy.test.mjs`） |
| `npm run test:bone` | 运行骨骼数据、GLB 映射、交互与测验回归验证 |
| `npm run test:license` | 运行授权客户端单元测试（试用/激活/解绑/离线宽限） |

指定预览服务地址运行测试：

```bash
TEST_URL=http://localhost:4173 npm run test:bone
```

---

## 项目结构

```text
skeleton-anatomy/
├── src/
│   ├── components/
│   │   ├── CameraController.jsx  # 单骨聚焦、后侧视角切入与命名预设飞行
│   │   ├── Canvas3D.jsx          # R3F Canvas、光照、真实加载进度、悬停浮标
│   │   ├── InfoPanel.jsx         # 右侧骨骼详情与快捷操作（定位/隔离/对侧切换）
│   │   ├── QuizPanel.jsx         # 右侧停靠双模式测验与错题复习面板
│   │   ├── Sidebar.jsx           # 左侧搜索、分类筛选/显隐与列表联动
│   │   ├── SkeletonModel.jsx     # GLB 加载、O(1) 拾取、高亮/透视/隔离/拆解/剖面
│   │   └── ViewportToolbar.jsx   # 底部悬浮 3D 工具栏（视角/模式/剖面/拆解/重置）
│   ├── data/
│   │   └── boneData.js           # 206 块骨骼元数据（中英文名称、描述、分类）
│   ├── store/
│   │   └── useStore.js           # Zustand 全局状态
│   ├── utils/
│   │   ├── boneColorMap.js       # 辅助颜色编码与查找工具
│   │   ├── bonePositions.js      # 206 块骨骼 3D 世界坐标与包围盒尺寸
│   │   └── meshBoneMap.js        # 单一数据源：mesh 名称映射、颅骨细分、相机预设
│   ├── App.jsx
│   └── App.css
├── public/models/
│   └── ct_derived_human_skeleton.glb  # Meshopt 压缩 CT 模型 (3.25 MiB)
├── docs/screenshots/             # 应用截图
├── test-bone.cjs                 # Playwright 自动化验证脚本
├── index.html
├── package.json
└── vite.config.js
```

---

## 操作指南

| 操作 | 方式 |
|------|------|
| 旋转 / 缩放 / 平移 | 左键拖拽 / 滚轮 / 右键拖拽 |
| 选中骨骼 | 左键点击骨骼或左侧列表项 |
| 透视 / 隔离 / 剖面 / 拆解 | 底部悬浮工具栏 |
| 重置视图 | 工具栏「↺ 重置」或按 `R` |
| 取消选中 / 关闭面板 | 按 `Esc` |
| 测验模式 | 点击右上角「开始测验」 |
| 切换主题 | 点击右上角主题按钮 |

---

## 数据来源

3D 模型来自 [CT Derived Human Skeleton](https://sketchfab.com/3d-models/ct-derived-human-skeleton-f38d6a20c8db4a6198f20655a8a6a6de)（Sketchfab），基于 CT 扫描数据重建，包含 183 个独立骨骼 mesh，使用 `@gltf-transform/cli`（Meshopt `--level high`）压缩至 3.25 MiB。

骨骼解剖数据（中英文名称、描述、分类）为原创编写。

---

## 试用与授权

- **7 天免费试用**：首次打开自动开始，无需注册，试用期间功能完整开放。
- **激活码**：试用到期后输入激活码继续使用；一枚激活码最多绑定 3 台设备，
  可在已绑定设备上解绑后换绑。建议价 ¥6.9（待确认，正式售价与购买入口以
  [产品页](https://www.imagentx.top/zh/products/skeleton-anatomy)为准）。
- **到期锁定保留数据**：试用或授权到期只锁定界面，主题、测验成绩等本地
  学习数据不会被删除，激活后接着用。
- **离线使用**：凭本机缓存的授权状态可离线使用；已激活授权到期后另有
  7 天离线宽限，联网后自动重新校验。试用到期不延长。

授权校验走 imagentx.top 的授权服务
（`POST /api/software-licenses/{trial,activate,refresh,deactivate}`，
`productId` 为 `skeleton-anatomy`）。服务地址可用构建期环境变量
`VITE_LICENSE_API_BASE_URL` 配置（见 `.env.example`），客户端不持有任何密钥。
本地开发调试可设 `VITE_LICENSE_GATE_ENABLED=false` 关闭授权门，正式构建不要关闭。
授权服务上线前，请勿发布启用了授权门的构建。

---

## License

本项目采用**源码可用 — 非商业许可证（Source-Available, Non-Commercial
License）**，不是开源许可证；具体条款以 [LICENSE](LICENSE) 原文为准。

简要说明（不替代原文）：允许出于个人学习、研究、安全评估或非商业测试目的
查看源码并在本机运行；禁止任何商业用途，禁止复制、分叉、重新分发或打包进
其他产品，禁止绕过授权校验与试用限制。商业授权请联系
meteor@stu.gpnu.edu.cn。
