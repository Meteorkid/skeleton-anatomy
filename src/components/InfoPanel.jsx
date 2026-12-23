import useStore from '../store/useStore'
import { bones, getBoneById, boneCategories } from '../data/boneData'
import { ESTIMATED_BONE_IDS, getPairedBoneId } from '../utils/meshBoneMap'

const ALL_BONE_IDS = new Set(bones.map((b) => b.id))

export default function InfoPanel() {
  const selectedBone = useStore((s) => s.selectedBone)
  const infoPanelOpen = useStore((s) => s.infoPanelOpen)
  const viewMode = useStore((s) => s.viewMode)
  const setViewMode = useStore((s) => s.setViewMode)
  const focusBone = useStore((s) => s.focusBone)
  const quizMode = useStore((s) => s.quizMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizResult = useStore((s) => s.quizResult)

  // 看骨识名测验作答前隐藏详情，防止剧透答案
  if (quizMode && quizModeType === 'identify' && !quizResult) {
    return (
      <div className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
        <div className="info-placeholder">
          <div className="info-icon">🎯</div>
          <h3>测验进行中</h3>
          <p>请先观察 3D 中高亮的青色骨骼并提交答案，作答后将显示完整解剖详情。</p>
        </div>
      </div>
    )
  }

  const bone = selectedBone ? getBoneById(selectedBone) : null
  const category = bone
    ? boneCategories.find((c) => c.id === bone.category)
    : null
  const pairedId = bone ? getPairedBoneId(bone.id, ALL_BONE_IDS) : null
  const pairedBone = pairedId ? getBoneById(pairedId) : null
  const isEstimated = bone ? ESTIMATED_BONE_IDS.has(bone.id) : false
  const isIsolated = viewMode === 'isolate'

  if (!bone) {
    return (
      <div className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
        <div className="info-placeholder">
          <div className="info-icon">🦴</div>
          <h3>点击任意骨骼查看详情</h3>
          <p>左键旋转 · 滚轮缩放 · 右键平移<br />快捷键 R 重置视角 · Esc 取消选中</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
      <div className="info-header">
        <span className="info-category-badge">
          {category?.name || bone.category}
        </span>
        <span className={`info-mesh-badge ${isEstimated ? 'estimated' : 'mesh'}`}>
          {isEstimated ? '估算定位' : '独立 3D 网格'}
        </span>
      </div>

      <h2 className="info-bone-name-zh">{bone.nameZh}</h2>
      <p className="info-bone-name-en">{bone.nameEn}</p>

      <div className="info-actions">
        <button
          type="button"
          className="info-action-btn"
          onClick={() => focusBone(bone.id)}
          title="飞向并居中观察该骨骼"
        >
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

      <div className="info-section">
        <h4>Description</h4>
        <p className="info-desc-en">{bone.descriptionEn}</p>
      </div>

      <div className="info-section">
        <h4>所属分类</h4>
        <p>{category?.name} ({category?.nameEn}) · 共 {category?.count} 块</p>
      </div>

      <div className="info-section">
        <h4>编号</h4>
        <p className="info-id">{bone.id}</p>
      </div>
    </div>
  )
}
