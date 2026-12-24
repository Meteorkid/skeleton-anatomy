import useStore from '../store/useStore'
import { CAMERA_PRESETS } from '../utils/meshBoneMap'

const CLIP_AXES = [
  { id: 'x', label: '矢', title: '矢状面剖切 (X)' },
  { id: 'z', label: '冠', title: '冠状面剖切 (Z)' },
  { id: 'y', label: '横', title: '横断面剖切 (Y)' },
]

// 底部悬浮工具栏：双行紧凑布局，确保 1024px~1440px 下无裁剪且不遮挡足部
export default function ViewportToolbar() {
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
    <div className="viewport-toolbar" role="toolbar" aria-label="3D 视图控制">
      <div className="toolbar-row">
        <div className="toolbar-group toolbar-presets">
          {CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="toolbar-btn"
              onClick={() => flyToPreset(preset)}
              title={`切换至${preset.label}视角`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <span className="toolbar-divider" aria-hidden="true" />

        <button
          type="button"
          className="toolbar-btn toolbar-reset"
          onClick={resetView}
          title="重置视角、剖面、拆解与显隐 (快捷键 R)"
        >
          ↺ 重置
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
                title="正常不透明渲染"
              >
                正常
              </button>
              <button
                type="button"
                className={`toolbar-btn ${viewMode === 'ghost' ? 'active' : ''}`}
                onClick={() => setViewMode('ghost')}
                title="选中骨骼时其余骨骼半透明虚化"
              >
                透视
              </button>
              <button
                type="button"
                className={`toolbar-btn ${viewMode === 'isolate' ? 'active' : ''}`}
                onClick={() => setViewMode(viewMode === 'isolate' ? 'normal' : 'isolate')}
                disabled={!selectedBone}
                title={selectedBone ? '仅显示当前选中骨骼' : '请先选中一块骨骼再隔离'}
              >
                隔离
              </button>
            </div>
            <span className="toolbar-divider" aria-hidden="true" />
          </>
        )}

        <div className="toolbar-group toolbar-clip" aria-label="剖面裁剪">
          <span className="toolbar-label">剖面</span>
          {CLIP_AXES.map((axis) => {
            const active = clipPlane.axis === axis.id
            return (
              <button
                key={axis.id}
                type="button"
                className={`toolbar-btn toolbar-btn-compact ${active ? 'active' : ''}`}
                onClick={() => setClipPlane({ axis: active ? 'none' : axis.id, position: 0.5 })}
                title={axis.title}
              >
                {axis.label}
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
                aria-label="剖面位置"
                className="toolbar-clip-slider"
              />
              <button
                type="button"
                className="toolbar-btn toolbar-btn-compact"
                onClick={() => setClipPlane({ invert: !clipPlane.invert })}
                title="翻转剖切方向"
                aria-label="翻转剖切方向"
              >
                ⇅
              </button>
            </>
          )}
        </div>

        {!isMultiSystem && (
          <>
            <span className="toolbar-divider" aria-hidden="true" />
            <label className="toolbar-explode" title="将独立骨骼向外拆解展开">
              <span className="toolbar-label">拆解</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={explodeFactor}
                onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                aria-label="骨骼拆解程度"
              />
              <span className="toolbar-value">{Math.round(explodeFactor * 100)}%</span>
            </label>
            <button
              type="button"
              className={`toolbar-btn ${inventoryMode ? 'active' : ''}`}
              onClick={toggleInventoryMode}
              title="将全部独立骨骼无重叠平铺陈列在展示墙上"
            >
              陈列
            </button>
          </>
        )}
      </div>
    </div>
  )
}
