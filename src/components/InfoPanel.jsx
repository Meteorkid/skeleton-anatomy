import useStore from '../store/useStore'
import { bones, getBoneById, boneCategories } from '../data/boneData'
import { getBoneMeta } from '../data/boneAnatomyMeta'
import { getVerifiedFmaId } from '../data/bp3dManifest'
import { EAR_OSSICLE_IDS, ESTIMATED_BONE_IDS, getPairedBoneId } from '../utils/meshBoneMap'

const ALL_BONE_IDS = new Set(bones.map((b) => b.id))
const EAR_OSSICLE_SET = new Set(EAR_OSSICLE_IDS)

export default function InfoPanel() {
  const modelMode = useStore((s) => s.modelMode)
  const selectedBone = useStore((s) => s.selectedBone)
  const selectedExtra = useStore((s) => s.selectedExtra)
  const selectedMultiPart = useStore((s) => s.selectedMultiPart)
  const infoPanelOpen = useStore((s) => s.infoPanelOpen)
  const viewMode = useStore((s) => s.viewMode)
  const showArticulations = useStore((s) => s.showArticulations)
  const setViewMode = useStore((s) => s.setViewMode)
  const toggleShowArticulations = useStore((s) => s.toggleShowArticulations)
  const focusBone = useStore((s) => s.focusBone)

  // 多系统男/女模型结构详情
  if (modelMode === 'male' || modelMode === 'female') {
    if (!selectedMultiPart) {
      return (
        <div className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
          <div className="info-placeholder">
            <div className="info-icon">🫀</div>
            <h3>点击任意解剖结构查看详情</h3>
            <p>
              当前模型：{modelMode === 'female' ? '女性全系统' : '男性全系统'}<br />
              数据来源：BodyParts3D 4.0 / HRA（CC BY 4.0）<br />
              左侧可调节各系统显隐与透明度
            </p>
          </div>
        </div>
      )
    }
    return (
      <div className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
        <div className="info-header">
          <span className="info-category-badge">{selectedMultiPart.systemName}</span>
          <span className="info-mesh-badge mesh">CC BY 4.0</span>
        </div>
        <h2 className="info-bone-name-zh">{selectedMultiPart.nameZh}</h2>
        <p className="info-bone-name-en">{selectedMultiPart.nameEn}</p>
        <div className="info-section">
          <h4>结构键名</h4>
          <p className="info-id">{selectedMultiPart.key}</p>
        </div>
        <div className="info-section">
          <h4>模型与许可说明</h4>
          <p>
            来自开源项目 open-anatomy-3d（基于 BodyParts3D 4.0 © DBCLS 与 HuBMAP HRA，CC BY 4.0），仅供解剖教学与可视化参考。
          </p>
        </div>
      </div>
    )
  }

  // BP3D 椎间盘 / 肋软骨 / 足底籽骨详情
  if (selectedExtra) {
    const kindLabel = { disc: '椎间盘', cartilage: '肋软骨', sesamoid: '籽骨' }[selectedExtra.kind] || '附属结构'
    return (
      <div className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
        <div className="info-header">
          <span className="info-category-badge">{kindLabel}</span>
          <span className="info-mesh-badge mesh">独立 3D 网格</span>
        </div>
        <h2 className="info-bone-name-zh">{selectedExtra.nameZh}</h2>
        <p className="info-bone-name-en">{selectedExtra.nameEn}</p>
        {selectedExtra.fma && (
          <p className="info-bone-name-latin">FMA · {selectedExtra.fma}</p>
        )}
        <div className="info-section">
          <h4>位置与功能</h4>
          <p>{selectedExtra.descriptionZh}</p>
        </div>
        <div className="info-section">
          <h4>Description</h4>
          <p className="info-desc-en">{selectedExtra.descriptionEn}</p>
        </div>
        <div className="info-section">
          <h4>数据来源</h4>
          <p>BodyParts3D 3.0 © DBCLS（CC BY-SA 2.1 JP），via organui/skeleton-3d。</p>
        </div>
      </div>
    )
  }

  const bone = selectedBone ? getBoneById(selectedBone) : null
  const category = bone ? boneCategories.find((c) => c.id === bone.category) : null
  const meta = bone ? getBoneMeta(bone.id) : null
  const fmaId = bone ? getVerifiedFmaId(bone.id) : null
  const pairedId = bone ? getPairedBoneId(bone.id, ALL_BONE_IDS) : null
  const pairedBone = pairedId ? getBoneById(pairedId) : null
  const estimatedSet = modelMode === 'bp3d' ? EAR_OSSICLE_SET : ESTIMATED_BONE_IDS
  const isEstimated = bone ? estimatedSet.has(bone.id) : false
  const isIsolated = viewMode === 'isolate'
  const articulatingBones = meta
    ? meta.articulations.map((id) => getBoneById(id)).filter(Boolean)
    : []

  if (!bone) {
    return (
      <div className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
        <div className="info-placeholder">
          <div className="info-icon">🦴</div>
          <h3>点击任意骨骼查看详情</h3>
          <p>
            左键旋转 · 滚轮缩放 · 右键平移<br />
            快捷键 R 重置视角 · Esc 取消选中<br />
            {modelMode === 'bp3d' ? '精细242 模式：23 块颅骨全部独立可选，含软骨/椎间盘' : '顶部可切换精细242与男女多系统模型'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
      <div className="info-header">
        <span className="info-category-badge">
          {category?.name || bone.category}
          {meta?.subGroupName ? ` · ${meta.subGroupName}` : ''}
        </span>
        <span className={`info-mesh-badge ${isEstimated ? 'estimated' : 'mesh'}`}>
          {isEstimated ? '估算定位' : '独立 3D 网格'}
        </span>
      </div>

      <h2 className="info-bone-name-zh">{bone.nameZh}</h2>
      <p className="info-bone-name-en">{bone.nameEn}</p>
      {(meta?.latinName || fmaId) && (
        <p className="info-bone-name-latin" title="Terminologia Anatomica 2 / BodyParts3D FMA">
          {meta?.latinName ? `TA2 · ${meta.latinName}` : ''}
          {fmaId ? ` · ${fmaId}` : ''}
        </p>
      )}

      <div className="info-actions">
        <button type="button" className="info-action-btn" onClick={() => focusBone(bone.id)} title="飞向并居中观察该骨骼">
          定位视角
        </button>
        <button
          type="button"
          className={`info-action-btn ${isIsolated ? 'active' : ''}`}
          onClick={() => setViewMode(isIsolated ? 'normal' : 'isolate')}
          title={isIsolated ? '恢复显示全部骨骼' : '仅保留当前骨骼'}
        >
          {isIsolated ? '退出隔离' : '隔离此骨'}
        </button>
        <button
          type="button"
          className={`info-action-btn ${viewMode === 'ghost' ? 'active' : ''}`}
          onClick={() => setViewMode(viewMode === 'ghost' ? 'normal' : 'ghost')}
          title="半透明虚化周围其他骨骼"
        >
          {viewMode === 'ghost' ? '关闭透视' : '透视周围'}
        </button>
        <button
          type="button"
          className={`info-action-btn ${showArticulations ? 'active' : ''}`}
          onClick={toggleShowArticulations}
          title="在 3D 场景中用浅金色联动高亮直接成关节的骨骼"
        >
          {showArticulations ? '关节联动 ✓' : '关节联动'}
        </button>
        {pairedBone && (
          <button
            type="button"
            className="info-action-btn"
            onClick={() => focusBone(pairedBone.id)}
            title={`切换至对侧：${pairedBone.nameZh}`}
          >
            对侧：{pairedBone.nameZh.slice(0, 1)}
          </button>
        )}
      </div>

      <div className="info-section">
        <h4>位置与功能</h4>
        <p>{bone.descriptionZh}</p>
      </div>

      {meta?.clinicalNote && (
        <div className="info-section info-clinical">
          <h4>临床要点</h4>
          <p>{meta.clinicalNote}</p>
        </div>
      )}

      {meta?.landmarks?.length > 0 && (
        <div className="info-section">
          <h4>骨性标志</h4>
          <div className="info-chip-list">
            {meta.landmarks.map((lm) => (
              <span key={lm} className="info-tag">{lm}</span>
            ))}
          </div>
        </div>
      )}

      {articulatingBones.length > 0 && (
        <div className="info-section">
          <h4>相邻关节骨 ({articulatingBones.length})</h4>
          <div className="info-chip-list">
            {articulatingBones.map((nb) => (
              <button
                key={nb.id}
                type="button"
                className="info-link-chip"
                onClick={() => focusBone(nb.id)}
                title={`${nb.nameEn} (${nb.id})`}
              >
                {nb.nameZh}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="info-section">
        <h4>Description</h4>
        <p className="info-desc-en">{bone.descriptionEn}</p>
      </div>

      {meta?.aliases?.length > 0 && (
        <div className="info-section">
          <h4>常用别名 / 缩写</h4>
          <div className="info-chip-list">
            {meta.aliases.map((al) => (
              <span key={al} className="info-tag muted">{al}</span>
            ))}
          </div>
        </div>
      )}

      <div className="info-section">
        <h4>所属分类与编号</h4>
        <p>{category?.name} ({category?.nameEn}) · 共 {category?.count} 块</p>
        <p className="info-id" style={{ marginTop: 8 }}>{bone.id}</p>
      </div>
    </div>
  )
}
