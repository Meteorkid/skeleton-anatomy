# 3D 模型资产署名与许可说明（Attribution & Model Licenses）

本仓库源代码采用**源码可用 — 非商业许可证（Source-Available, Non-Commercial License）**（见根目录 `LICENSE`）。以下 `public/models/*.glb` 为独立静态 3D 模型资产，**保留其各自上游开源许可，不因本项目代码协议而重新授权**：

---

## 1. `ct_derived_human_skeleton.glb`（3.25 MiB，默认 CT 高精度骨骼）

- **来源**：[CT Derived Human Skeleton](https://sketchfab.com/3d-models/ct-derived-human-skeleton-f38d6a20c8db4a6198f20655a8a6a6de)（Sketchfab）。
- **处理**：使用 `@gltf-transform/cli` `meshopt --level high` 压缩（15.52 MiB → 3.25 MiB），保留全部 183 个 mesh 名称。

---

## 2. `bp3d_skeleton_242.glb`（1.6 MiB，精细 242 结构骨骼/软骨/椎间盘）

- **上游数据**：BodyParts3D © The Database Center for Life Science (DBCLS)，release 3.0 (20110915)，via [organui/skeleton-3d](https://github.com/organui/skeleton-3d)。
- **模型许可**：**[CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)**（署名—相同方式共享）。
  - *说明*：本文件作为独立静态资产随应用分发，其自身及对它的衍生模型须继续遵循 CC BY-SA 2.1 Japan 并保留以下署名。
- **署名行**：
  > BodyParts3D, © The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan. Adapted by OrganUI (`skeleton-3d`, 242 bone/cartilage/disc meshes) and compressed with Meshopt (`--level high`) by `skeleton-anatomy`.
- **参考文献**：Mitsuhashi et al., “BodyParts3D: 3D structure database for anatomical concepts”, *Nucleic Acids Research* 37 (2009), D782–D785. DOI: `10.1093/nar/gkn613`.
- **处理**：基于 `organui/skeleton-3d` 公开的 `skeleton.glb`（4.98 MiB，242 网格，含全部 23 块独立颅骨、23 个椎间盘、16 个肋软骨及真实 FMA ID），执行 Meshopt `--level high` 压缩至 1.6 MiB，全部 242 个 mesh 名称保持不变。

---

## 3. `anatomy-male.glb`（7.3 MiB）与 `anatomy-female.glb`（7.8 MiB）

- **来源**：[MervinR07/open-anatomy-3d](https://github.com/MervinR07/open-anatomy-3d)。
- **模型许可**：**[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode)**（署名 4.0 国际）。
- **署名行**：
  > Anatomy: BodyParts3D 4.0 © The Database Center for Life Science (CC BY 4.0);
  > female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0);
  > female body: MakeHuman (CC0 1.0). Modified by open-anatomy-3d (https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0.
- **处理**：原文件已采用 `EXT_meshopt_compression` + `KHR_mesh_quantization` 压缩，未修改几何拓扑；加载时于运行时自动归一化到应用统一坐标系。

---

*声明：以上 3D 模型仅用于医学解剖教学与可视化演示，不用于临床诊断或医疗决策。DBCLS 及各上游作者不为本应用提供背书。*
