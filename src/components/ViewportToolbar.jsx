import { useRef, useState } from 'react'
import useStore from '../store/useStore'
import { CAMERA_PRESETS } from '../utils/meshBoneMap'
import { CLINICAL_TOUR_TRACKS, buildShareUrl } from '../utils/viewStateUrl'
import { AXIAL_LEVEL_PRESETS } from '../data/clinicalAtlasData'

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

// 底部悬浮工具栏：双行紧凑布局，集成视角、模式、剖切、拆解、陈列、标志点、撤销/重做、分享/书签/截图
export default function ViewportToolbar({ locale = 'zh', poseGetterRef }) {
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
  const selectedMultiPart = useStore((s) => s.selectedMultiPart)
  const showPins = useStore((s) => s.showPins)
  const toggleShowPins = useStore((s) => s.toggleShowPins)
  const canUndo = useStore((s) => s.historyPast.length > 0)
  const canRedo = useStore((s) => s.historyFuture.length > 0)
  const undoViewAction = useStore((s) => s.undoViewAction)
  const redoViewAction = useStore((s) => s.redoViewAction)
  const savedViews = useStore((s) => s.savedViews)
  const saveViewBookmark = useStore((s) => s.saveViewBookmark)
  const deleteViewBookmark = useStore((s) => s.deleteViewBookmark)
  const importViewBookmarks = useStore((s) => s.importViewBookmarks)
  const loadStarterTour = useStore((s) => s.loadStarterTour)
  const loadTourTrack = useStore((s) => s.loadTourTrack)
  const applyViewSnapshot = useStore((s) => s.applyViewSnapshot)
  const requestCapture = useStore((s) => s.requestCapture)
  const measureMode = useStore((s) => s.measureMode)
  const setMeasureMode = useStore((s) => s.setMeasureMode)
  const togglePresentMode = useStore((s) => s.togglePresentMode)
  const flyToPreset = useStore((s) => s.flyToPreset)
  const resetView = useStore((s) => s.resetView)

  const [shareHint, setShareHint] = useState('')
  const [bookmarkOpen, setBookmarkOpen] = useState(false)
  const [bookmarkName, setBookmarkName] = useState('')
  const [tourIndex, setTourIndex] = useState(-1)
  const [bookmarkMsg, setBookmarkMsg] = useState('')
  const bookmarkFileRef = useRef(null)

  const stepTour = (delta) => {
    if (savedViews.length === 0) return
    const nextIdx = tourIndex < 0
      ? (delta > 0 ? 0 : savedViews.length - 1)
      : (tourIndex + delta + savedViews.length) % savedViews.length
    setTourIndex(nextIdx)
    applyViewSnapshot(savedViews[nextIdx].snapshot)
  }

  const handleExportBookmarks = () => {
    const blob = new Blob([JSON.stringify(savedViews, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'skeleton-anatomy-tour.json'
    a.click()
    URL.revokeObjectURL(url)
    setBookmarkMsg(isZh ? `已导出 ${savedViews.length} 站` : `Exported ${savedViews.length}`)
    setTimeout(() => setBookmarkMsg(''), 2000)
  }

  const handleImportBookmarks = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      const count = importViewBookmarks(parsed, 'merge')
      setTourIndex(-1)
      setBookmarkMsg(
        count > 0
          ? (isZh ? `已导入 ${count} 站` : `Imported ${count}`)
          : (isZh ? '无有效书签' : 'No valid views')
      )
    } catch {
      setBookmarkMsg(isZh ? 'JSON 解析失败' : 'Invalid JSON')
    }
    setTimeout(() => setBookmarkMsg(''), 2200)
  }

  const clipActive = clipPlane.axis !== 'none'
  const isMultiSystem = modelMode === 'male' || modelMode === 'female'

  const getCurrentSnapshot = () => {
    const st = useStore.getState()
    const camera = poseGetterRef?.current ? poseGetterRef.current() : null
    return {
      modelMode: st.modelMode,
      selectedBone: st.selectedBone,
      viewMode: st.viewMode,
      hiddenCategories: st.hiddenCategories,
      hiddenBoneIds: st.hiddenBoneIds,
      hiddenMultiKeys: st.hiddenMultiKeys,
      clipPlane: st.clipPlane,
      explodeFactor: st.explodeFactor,
      inventoryMode: st.inventoryMode,
      showPins: st.showPins,
      showCartilage: st.showCartilage,
      camera,
    }
  }

  const handleShare = async () => {
    const snap = getCurrentSnapshot()
    const url = buildShareUrl(window.location.href, snap, snap.camera)
    try {
      await navigator.clipboard.writeText(url)
      setShareHint(isZh ? '已复制' : 'Copied')
    } catch {
      window.history.replaceState(null, '', url)
      setShareHint(isZh ? '已更新地址栏' : 'URL updated')
    }
    setTimeout(() => setShareHint(''), 1800)
  }

  const handleSaveBookmark = () => {
    const snap = getCurrentSnapshot()
    const fallbackName = isZh
      ? `${modelMode.toUpperCase()} 视图 ${savedViews.length + 1}`
      : `${modelMode.toUpperCase()} View ${savedViews.length + 1}`
    saveViewBookmark(bookmarkName.trim() || fallbackName, snap)
    setBookmarkName('')
  }

  return (
    <>
      {bookmarkOpen && (
        <div className="bookmark-popover" role="dialog" aria-label={isZh ? '收藏视图与导览' : 'Saved views'}>
          <div className="bookmark-head">
            <span>{isZh ? '收藏视图 / 导览' : 'Saved Views / Tour'}</span>
            <div className="bookmark-head-actions">
              <input
                ref={bookmarkFileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={handleImportBookmarks}
              />
              {savedViews.length > 0 && (
                <button
                  type="button"
                  className="notes-mini-btn"
                  onClick={handleExportBookmarks}
                  title={isZh ? '导出导览 JSON' : 'Export tour JSON'}
                  aria-label={isZh ? '导出导览' : 'Export tour'}
                >
                  ↑
                </button>
              )}
              <button
                type="button"
                className="notes-mini-btn"
                onClick={() => bookmarkFileRef.current?.click()}
                title={isZh ? '导入导览 JSON' : 'Import tour JSON'}
                aria-label={isZh ? '导入导览' : 'Import tour'}
              >
                ↓
              </button>
              <button type="button" className="pin-detail-close" onClick={() => setBookmarkOpen(false)} aria-label="Close">✕</button>
            </div>
          </div>
          {savedViews.length > 0 && (
            <div className="bookmark-tour-bar">
              <button type="button" className="toolbar-btn toolbar-btn-compact" onClick={() => stepTour(-1)} title={isZh ? '上一站' : 'Previous stop'}>
                ◀
              </button>
              <span className="bookmark-tour-step">
                {tourIndex >= 0 && tourIndex < savedViews.length
                  ? `${tourIndex + 1}/${savedViews.length} · ${savedViews[tourIndex].name}`
                  : (isZh ? `共 ${savedViews.length} 站 · 点击开始巡游` : `${savedViews.length} stops · step tour`)}
              </span>
              <button type="button" className="toolbar-btn toolbar-btn-compact" onClick={() => stepTour(1)} title={isZh ? '下一站' : 'Next stop'}>
                ▶
              </button>
            </div>
          )}
          <div className="bookmark-add-row">
            <input
              type="text"
              value={bookmarkName}
              onChange={(e) => setBookmarkName(e.target.value)}
              placeholder={isZh ? '输入视角名称...' : 'Bookmark name...'}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSaveBookmark() }}
            />
            <button type="button" className="toolbar-btn active" onClick={handleSaveBookmark}>
              {isZh ? '保存' : 'Save'}
            </button>
          </div>
          {bookmarkMsg && <div className="bookmark-msg" role="status">{bookmarkMsg}</div>}
          <div className="tour-tracks-row" role="group" aria-label={isZh ? '专科临床导览路线' : 'Clinical tour tracks'}>
            {CLINICAL_TOUR_TRACKS.map((trk) => (
              <button
                key={trk.id}
                type="button"
                className="tour-track-chip"
                onClick={() => {
                  if (trk.id === 'overview') loadStarterTour(isZh)
                  else loadTourTrack(trk.id, isZh)
                  setTourIndex(0)
                  setBookmarkMsg(isZh ? `已载入「${trk.labelZh}」导览` : `Loaded ${trk.labelEn} tour`)
                }}
              >
                {isZh ? trk.labelZh : trk.labelEn}
              </button>
            ))}
          </div>
          <div className="bookmark-list">
            {savedViews.length === 0 ? (
              <div className="bookmark-empty">
                <p>{isZh ? '暂无收藏视图' : 'No saved views yet'}</p>
                <button
                  type="button"
                  className="toolbar-btn active"
                  onClick={() => { loadStarterTour(isZh); setTourIndex(0); setBookmarkMsg(isZh ? '已载入 5 站示范导览' : 'Loaded 5-stop tour') }}
                >
                  {isZh ? '载入 5 站示范导览' : 'Load 5-stop starter tour'}
                </button>
              </div>
            ) : (
              savedViews.map((v, idx) => (
                <div key={v.id} className="bookmark-item">
                  <button
                    type="button"
                    className={`bookmark-apply ${tourIndex === idx ? 'active' : ''}`}
                    onClick={() => { setTourIndex(idx); applyViewSnapshot(v.snapshot) }}
                  >
                    {v.name}
                  </button>
                  <button
                    type="button"
                    className="bookmark-del"
                    onClick={() => { deleteViewBookmark(v.id); if (tourIndex >= savedViews.length - 1) setTourIndex(-1) }}
                    aria-label={isZh ? '删除书签' : 'Delete bookmark'}
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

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

        <div className="toolbar-group">
          <button
            type="button"
            className="toolbar-btn toolbar-btn-compact"
            onClick={undoViewAction}
            disabled={!canUndo}
            title={isZh ? '撤销视图/隐藏操作 (Ctrl/Cmd+Z)' : 'Undo (Ctrl/Cmd+Z)'}
            aria-label={isZh ? '撤销' : 'Undo'}
          >
            ↶
          </button>
          <button
            type="button"
            className="toolbar-btn toolbar-btn-compact"
            onClick={redoViewAction}
            disabled={!canRedo}
            title={isZh ? '重做 (Ctrl/Cmd+Shift+Z)' : 'Redo (Ctrl/Cmd+Shift+Z)'}
            aria-label={isZh ? '重做' : 'Redo'}
          >
            ↷
          </button>
          <button
            type="button"
            className="toolbar-btn toolbar-btn-compact"
            onClick={() => setBookmarkOpen((v) => !v)}
            title={isZh ? '收藏视图 / 复习导览' : 'Saved views / tour'}
            aria-label={isZh ? '收藏视图' : 'Saved views'}
          >
            ★
          </button>
          <button
            type="button"
            className="toolbar-btn toolbar-btn-compact"
            onClick={handleShare}
            title={isZh ? '复制当前视角分享链接' : 'Copy shareable view link'}
            aria-label={isZh ? '分享链接' : 'Copy share link'}
          >
            {shareHint || '🔗'}
          </button>
          <button
            type="button"
            className="toolbar-btn toolbar-btn-compact"
            onClick={requestCapture}
            title={isZh ? '导出当前画面 PNG 截图' : 'Export PNG screenshot'}
            aria-label={isZh ? '导出 PNG 截图' : 'Export PNG'}
          >
            📷
          </button>
          <button
            type="button"
            className="toolbar-btn toolbar-btn-compact"
            onClick={togglePresentMode}
            title={isZh ? '课堂演示模式 / 自动环绕旋转 (快捷键 P)' : 'Presentation turntable mode (P)'}
            aria-label={isZh ? '课堂演示模式' : 'Presentation mode'}
          >
            🎬
          </button>
          <button
            type="button"
            className="toolbar-btn toolbar-reset"
            onClick={resetView}
            title={isZh ? '重置视角、剖面、拆解与显隐 (快捷键 R)' : 'Reset camera, clipping, explode, and visibility (R)'}
          >
            {isZh ? '↺ 重置' : '↺ Reset'}
          </button>
        </div>
      </div>

      <div className="toolbar-row">
        <div className="toolbar-group toolbar-modes">
          <button
            type="button"
            className={`toolbar-btn ${viewMode === 'normal' ? 'active' : ''}`}
            onClick={() => setViewMode('normal')}
            title={isZh ? '正常渲染模式' : 'Normal rendering'}
          >
            {isZh ? '正常' : 'Normal'}
          </button>
          <button
            type="button"
            className={`toolbar-btn ${viewMode === 'ghost' ? 'active' : ''}`}
            onClick={() => setViewMode('ghost')}
            title={isZh ? '选中目标时其余结构半透明虚化' : 'Fade other structures when one is selected'}
          >
            {isZh ? '透视' : 'Ghost'}
          </button>
          {!isMultiSystem && (
            <button
              type="button"
              className={`toolbar-btn ${viewMode === 'region' ? 'active' : ''}`}
              onClick={() => setViewMode(viewMode === 'region' ? 'normal' : 'region')}
              title={isZh ? '按六大解剖分区教学着色（颅骨/脊柱/胸廓/上肢/下肢/听小骨）' : 'Color-code bones by anatomical region'}
            >
              {isZh ? '着色' : 'Region'}
            </button>
          )}
          <button
            type="button"
            className={`toolbar-btn ${viewMode === 'isolate' ? 'active' : ''}`}
            onClick={() => setViewMode(viewMode === 'isolate' ? 'normal' : 'isolate')}
            disabled={isMultiSystem ? !selectedMultiPart : !selectedBone}
            title={
              (isMultiSystem ? selectedMultiPart : selectedBone)
                ? (isZh ? '仅显示当前选中结构' : 'Show only the selected structure')
                : (isZh ? '请先选中一个结构再隔离' : 'Select a structure first to isolate')
            }
          >
            {isZh ? '隔离' : 'Isolate'}
          </button>
          {!isMultiSystem && (
            <button
              type="button"
              className={`toolbar-btn ${showPins ? 'active' : ''}`}
              onClick={toggleShowPins}
              title={isZh ? '显示/隐藏 50 处 3D 高频骨性标志大头针（点击看定义）' : 'Toggle 50 3D osteology landmark pins'}
            >
              {isZh ? '标志' : 'Pins'}
            </button>
          )}
        </div>
        <span className="toolbar-divider" aria-hidden="true" />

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

        <span className="toolbar-divider" aria-hidden="true" />
        <div className="toolbar-group toolbar-measure" aria-label={isZh ? '空间测量' : 'Measurement'}>
          <button
            type="button"
            className={`toolbar-btn toolbar-btn-compact ${measureMode === 'distance' ? 'active' : ''}`}
            onClick={() => setMeasureMode('distance')}
            title={isZh ? '两点空间测距（按成人参考身高 170 cm 估算）' : 'Two-point distance (est. 170 cm stature)'}
          >
            {isZh ? '测距' : 'Dist'}
          </button>
          <button
            type="button"
            className={`toolbar-btn toolbar-btn-compact ${measureMode === 'angle' ? 'active' : ''}`}
            onClick={() => setMeasureMode('angle')}
            title={isZh ? '三点夹角测量（∠ABC，B 为顶点）' : 'Three-point angle (∠ABC)'}
          >
            {isZh ? '测角' : 'Angle'}
          </button>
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
      {clipPlane.axis === 'y' && (
        <div className="toolbar-axial-row" role="group" aria-label={isZh ? '横断面快捷层位' : 'Axial CT levels'}>
          <span className="toolbar-axial-label">{isZh ? 'CT 层位' : 'CT Level'}</span>
          {AXIAL_LEVEL_PRESETS.map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              className={`toolbar-axial-chip ${Math.abs(clipPlane.position - lvl.pos) < 0.03 ? 'active' : ''}`}
              onClick={() => setClipPlane({ position: lvl.pos })}
            >
              {isZh ? lvl.labelZh : lvl.labelEn}
            </button>
          ))}
        </div>
      )}
      </div>
    </>
  )
}
