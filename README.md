<p align="center">
  <img src="docs/screenshots/skeleton-anatomy-main.png" alt="人体骨骼 3D 图谱" width="100%">
</p>

<h1 align="center">人体骨骼 3D 图谱</h1>

<p align="center">
  <strong>Human Skeleton 3D Atlas</strong><br>
  交互式人体骨骼解剖学习应用 · 206 块骨骼 · 高精度 CT 模型 · 100% 检测准确率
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

### 精准的 3D 骨骼识别

基于 **CT Derived Human Skeleton** 模型（183 块独立骨骼 mesh，284,425 顶点），通过五级启发式检测管线实现 **100% 骨骼识别准确率**。点击模型上任意位置，即可精准定位到对应的骨骼。

<p align="center">
  <img src="docs/screenshots/skeleton-anatomy-detail.png" alt="骨骼详情面板" width="100%">
</p>

### 完整的 206 块骨骼覆盖

| 分类 | 数量 | 包含 |
|------|------|------|
| 颅骨 | 23 | 额骨、顶骨、颞骨、枕骨、蝶骨、筛骨、鼻骨、泪骨、颧骨、上颌骨、腭骨、犁骨、下鼻甲、下颌骨、舌骨 |
| 脊柱 | 26 | 寰椎、枢椎、C3-C7、T1-T12、L1-L5、骶骨、尾骨 |
| 胸廓 | 25 | 胸骨、肋骨 1-12（左右） |
| 上肢 | 64 | 锁骨、肩胛骨、肱骨、桡骨、尺骨、腕骨×16、掌骨×10、指骨×20 |
| 下肢 | 62 | 髋骨、股骨、髌骨、胫骨、腓骨、跗骨×14、跖骨×10、趾骨×28 |
| 听小骨 | 6 | 锤骨、砧骨、镫骨（左右） |

### 交互式学习体验

- **3D 自由视角** — 鼠标旋转、缩放、平移，全方位观察骨骼结构
- **智能点击识别** — 点击任意骨骼位置，自动高亮并显示详细信息
- **分类筛选** — 按解剖学分类快速定位，支持中英文搜索
- **相机飞行** — 从列表选择骨骼时，相机自动飞向目标位置
- **测验模式** — 随机出题，输入骨骼名称判分，支持提示功能
- **暗色/亮色主题** — 适应不同使用场景

---

## 技术架构

### 检测管线

骨骼识别采用五级优先级管线，从最具体到最宽泛逐级匹配：

```
点击/悬停事件
    │
    ▼
┌─────────────────────┐
│  findFingerBone     │  手指区域 (|X|>1.18, Y 1.7-2.25)
│  3D 距离 + tiebreaker│  Z 权重 0.15，同 blob 消歧
└─────────┬───────────┘
          │ miss
          ▼
┌─────────────────────┐
│  findFootBone       │  足部区域 (Y<-1.3, |X|<0.5)
│  射线分段 + 3D 距离  │  趾骨/跖骨/跗骨分层检测
└─────────┬───────────┘
          │ miss
          ▼
┌─────────────────────┐
│  findTorsoBone      │  躯干特殊骨骼
│  胸骨 Z>0.2         │  锁骨 |X|>0.3，额骨 |X|<0.1
└─────────┬───────────┘
          │ miss
          ▼
┌─────────────────────┐
│  findSpineBone      │  脊柱区域 (|X|<0.10, Z<0.30)
│  Y 坐标查找表       │  26 节椎骨精确匹配
└─────────┬───────────┘
          │ miss
          ▼
┌─────────────────────┐
│  findRibBone        │  肋骨区域 (|X| 0.10-0.50)
│  Y 坐标匹配         │  排除肩胛骨 (|X|>0.45)
└─────────┬───────────┘
          │ miss
          ▼
┌─────────────────────┐
│  findNearestBone    │  全局兜底
│  最近距离 + 小骨骼  │  距离接近时偏向更小骨骼
│  tiebreaker         │
└─────────────────────┘
```

### 技术栈

| 层 | 技术 | 说明 |
|---|---|---|
| 框架 | React 19 + Vite 8 | 快速 HMR，ESM 原生支持 |
| 3D 引擎 | Three.js 0.184 | React Three Fiber + Drei |
| 状态管理 | Zustand 5 | 轻量级全局状态 |
| 模型格式 | GLB (glTF Binary) | 16MB CT 扫描衍生模型 |
| 测试 | Playwright + Chromium | 自动化骨骼识别验证 |

### 骨骼坐标系统

所有 206 块骨骼的 3D 位置和包围盒尺寸存储在 `bonePositions.js` 中，通过非均匀缩放映射到场景坐标：

```
缩放: X=4.7202, Y=4.8167, Z=4.6351
偏移: [0.0452, 2.655, 0.1345]
```

每个骨骼条目包含：
- `p: [x, y, z]` — 骨骼中心世界坐标
- `s: [sx, sy, sz]` 或 `s: number` — 包围盒尺寸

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
| `npm run preview` | 预览构建结果 |
| `npm run lint` | ESLint 检查 |
| `npm run test:bone` | 运行骨骼识别验证（需先启动 dev server） |
| `npm run test:license` | 运行授权客户端单元测试（试用/激活/解绑/离线宽限） |

### 验证骨骼检测

```bash
# 终端 1：启动开发服务器
npm run dev

# 终端 2：运行自动化测试
npm run test:bone
```

测试会启动 headless Chromium，对 206 块骨骼逐一验证检测管线输出，期望结果：

```
===== 启发式检测管线正确性 =====
总计: 206 | 通过: 206 | 失败: 0 | 通过率: 100.0%
```

---

## 项目结构

```
skeleton-anatomy/
├── src/
│   ├── components/
│   │   ├── CameraController.jsx  # 相机飞行动画（lerp 平滑过渡）
│   │   ├── Canvas3D.jsx          # Three.js Canvas 容器 + 模型预加载
│   │   ├── InfoPanel.jsx         # 右侧骨骼详情面板
│   │   ├── QuizPanel.jsx         # 测验模式面板
│   │   ├── Sidebar.jsx           # 左侧分类/搜索/列表
│   │   └── SkeletonModel.jsx     # 核心：GLB 加载 + 五级检测管线
│   ├── data/
│   │   └── boneData.js           # 206 块骨骼元数据（中英文名称、描述、分类）
│   ├── store/
│   │   └── useStore.js           # Zustand 全局状态
│   ├── utils/
│   │   └── bonePositions.js      # 186 块骨骼 3D 坐标 + 包围盒
│   ├── App.jsx
│   └── App.css
├── public/
│   └── models/
│       └── ct_derived_human_skeleton.glb  # CT 高精度骨骼模型 (16MB)
├── docs/
│   └── screenshots/              # 应用截图
├── test-bone.cjs                 # Playwright 自动化验证脚本
├── index.html
├── package.json
└── vite.config.js
```

### 核心文件说明

**`SkeletonModel.jsx`** — 应用核心，包含：
- GLB 模型加载与材质配置
- 五级启发式检测管线（finger → foot → torso → spine → rib → nearest）
- 三角面→骨骼映射表构建（buildFaceToBoneMap）
- 选中/悬停发光指示器

**`bonePositions.js`** — 骨骼坐标数据库，包含：
- 183 块从 CT 模型精确提取的骨骼坐标
- 20 块基于解剖学估算的颅骨细分位置
- 6 块听小骨近似位置

**`test-bone.cjs`** — 自动化验证，支持：
- 测试 1：骨骼中心位置输入，验证检测管线输出
- 测试 2：mesh 名称映射 / 顶点搜索法验证
- 测试 3：三角面映射表验证（旧模型）
- 增强诊断：失败骨骼的详细分析

---

## 使用指南

| 操作 | 方式 |
|------|------|
| 旋转视角 | 鼠标左键拖拽 |
| 缩放 | 鼠标滚轮 |
| 平移 | 鼠标右键拖拽 |
| 选中骨骼 | 左键点击骨骼 |
| 搜索 | 左侧面板输入中英文关键词 |
| 测验 | 点击"测验模式"按钮 |
| 切换主题 | 点击右上角主题切换按钮 |

---

## 数据来源

3D 模型来自 [CT Derived Human Skeleton](https://sketchfab.com/3d-models/ct-derived-human-skeleton-f38d6a20c8db4a6198f20655a8a6a6de)（Sketchfab），基于 CT 扫描数据重建，包含 183 块独立骨骼 mesh。

骨骼解剖数据（中英文名称、描述、分类）为原创编写。

---

## 未来计划

- [ ] 肌肉系统图谱
- [ ] 血管/神经系统图谱
- [ ] 骨骼动画（行走、跑步）
- [ ] AR 增强现实模式
- [ ] 骨骼测量工具（长度、角度）
- [ ] 多语言支持（日语、韩语等）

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
