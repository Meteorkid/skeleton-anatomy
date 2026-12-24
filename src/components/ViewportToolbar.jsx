import useStore from '../store/useStore'
import { CAMERA_PRESETS } from '../utils/meshBoneMap'

const PRESET_LABELS_EN = {
  anterior: 'Front',
  posterior: 'Back',
  lateral: 'Side',
  skull: 'Skull',
  thorax: 'Thorax',
  spine: 'Spine',
  hand: 'Hand',
  foot: 'Foot',
}

const CLIP_AXES = [
  { id: 'x', labelZh: '矢', labelEn: 'Sag', titleZh: '矢状面剖切 (X)', titleEn: 'Sagittal clipping (X)' },
  { id: 'z', labelZh: '冠', labelEn: 'Cor', titleZh: '冠状面剖切 (Z)', titleEn: 'Coronal clipping (Z)' },
  { id: 'y', labelZh: '横', labelEn: 'Axi', titleZh: '横断面剖切 (Y)', titleEn: 'Axial clipping (Y)' },
]

// 底部悬浮工具栏：双行紧凑布局，确保 1024px~1440px 下无裁剪且不遮挡足部
export default function ViewportToolbar({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const modelMode = useStore((s) => s.modelMode)
  const viewMode = useStore((s) => s.viewMode)
  const setViewMode = useStore((s) => s.setViewMode)
  const explodeFactor = useStore((s) => s.explodeFactor)
  const setExplodeFactor = useStore((s) => s.setExplodeFactor)
  const inventoryMode = useStore((s) => s.inventoryMode)
  const toggleInventoryMode = useStore((s) => s.toggleInventoryMode)
  const clipPlane = useStore((s) => s.clipPlane)
  const setClipPlane = useStore((s) => s.setClipPlane)
  const selectedBone = useStore((s) => s.selectedBone)
  const flyToPreset = useStore((s) => s.flyToPreset)
  const resetView = useStore((s) => s.resetView)

  const clipActive = clipPlane.axis !== 'none'
  const isMultiSystem = modelMode === 'male' || modelMode === 'female'

  return (
    <div className="viewport-toolbar" role="toolbar" aria-label={isZh ? '3D 视图控制' : '3D viewport controls'}>
      <div className="toolbar-row">
        <div className="toolbar-group toolbar-presets">
          {CAMERA_PRESETS.map((preset) => {
            const label = isZh ? preset.label : (PRESET_LABELS_EN[preset.id] || preset.label)
            return (
              <button
                key={preset.id}
                type="button"
                className="toolbar-btn"
                onClick={() => flyToPreset(preset)}
                title={isZh ? `切换至${preset.label}视角` : `Switch to ${label} view`}
              >
                {label}
              </button>
            )
          })}
        </div>

        <span className="toolbar-divider" aria-hidden="true" />

        <button
          type="button"
          className="toolbar-btn toolbar-reset"
          onClick={resetView}
          title={isZh ? '重置视角、剖面、拆解与显隐 (快捷键 R)' : 'Reset camera, clipping, explode, and visibility (R)'}
        >
          {isZh ? '↺ 重置' : '↺ Reset'}
        </button>
      </div>

      <div className="toolbar-row">
        {!isMultiSystem && (
          <>
            <div className="toolbar-group toolbar-modes">
              <button
                type="button"
                className={`toolbar-btn ${viewMode === 'normal' ? 'active' : ''}`}
                onClick={() => setViewMode('normal')}
                title={isZh ? '正常不透明渲染' : 'Normal opaque rendering'}
              >
                {isZh ? '正常' : 'Normal'}
              </button>
              <button
                type="button"
                className={`toolbar-btn ${viewMode === 'ghost' ? 'active' : ''}`}
                onClick={() => setViewMode('ghost')}
                title={isZh ? '选中骨骼时其余骨骼半透明虚化' : 'Fade other bones when one is selected'}
              >
                {isZh ? '透视' : 'Ghost'}
              </button>
              <button
                type="button"
                className={`toolbar-btn ${viewMode === 'isolate' ? 'active' : ''}`}
                onClick={() => setViewMode(viewMode === 'isolate' ? 'normal' : 'isolate')}
                disabled={!selectedBone}
                title={
                  selectedBone
                    ? (isZh ? '仅显示当前选中骨骼' : 'Show only the selected bone')
                    : (isZh ? '请先选中一块骨骼再隔离' : 'Select a bone first to isolate')
                }
              >
                {isZh ? '隔离' : 'Isolate'}
              </button>
            </div>
            <span className="toolbar-divider" aria-hidden="true" />
          </>
        )}

        <div className="toolbar-group toolbar-clip" aria-label={isZh ? '剖面裁剪' : 'Section clipping'}>
          <span className="toolbar-label">{isZh ? '剖面' : 'Clip'}</span>
          {CLIP_AXES.map((axis) => {
            const active = clipPlane.axis === axis.id
            return (
              <button
                key={axis.id}
                type="button"
                className={`toolbar-btn toolbar-btn-compact ${active ? 'active' : ''}`}
                onClick={() => setClipPlane({ axis: active ? 'none' : axis.id, position: 0.5 })}
                title={isZh ? axis.titleZh : axis.titleEn}
              >
                {isZh ? axis.labelZh : axis.labelEn}
              </button>
            )
          })}
          {clipActive && (
            <>
              <input
                type="range"
                min="0.02"
                max="0.98"
                step="0.01"
                value={clipPlane.position}
                onChange={(e) => setClipPlane({ position: parseFloat(e.target.value) })}
                aria-label={isZh ? '剖面位置' : 'Clipping position'}
                className="toolbar-clip-slider"
              />
              <button
                type="button"
                className="toolbar-btn toolbar-btn-compact"
                onClick={() => setClipPlane({ invert: !clipPlane.invert })}
                title={isZh ? '翻转剖切方向' : 'Flip clipping direction'}
                aria-label={isZh ? '翻转剖切方向' : 'Flip clipping direction'}
              >
                ⇅
              </button>
            </>
          )}
        </div>

        {!isMultiSystem && (
          <>
            <span className="toolbar-divider" aria-hidden="true" />
            <label
              className="toolbar-explode"
              title={isZh ? '将独立骨骼向外拆解展开' : 'Explode individual bones outward'}
            >
              <span className="toolbar-label">{isZh ? '拆解' : 'Explode'}</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={explodeFactor}
                onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                aria-label={isZh ? '骨骼拆解程度' : 'Bone explode amount'}
              />
              <span className="toolbar-value">{Math.round(explodeFactor * 100)}%</span>
            </label>
            <button
              type="button"
              className={`toolbar-btn ${inventoryMode ? 'active' : ''}`}
              onClick={toggleInventoryMode}
              title={isZh ? '将全部独立骨骼无重叠平铺陈列在展示墙上' : 'Lay out all individual bones without overlap'}
            >
              {isZh ? '陈列' : 'Grid'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
