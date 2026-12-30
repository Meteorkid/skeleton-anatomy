import { useEffect, useRef } from 'react'
import useStore from '../store/useStore'
import { bones } from '../data/boneData'
import { getPairedBoneId } from '../utils/meshBoneMap'

const ALL_BONE_IDS = new Set(bones.map((b) => b.id))

// 3D 右键上下文菜单（隔离、透视、隐藏、切换对侧、添加笔记、单骨测验）
export default function ContextMenu({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const menu = useStore((s) => s.contextMenu)
  const closeContextMenu = useStore((s) => s.closeContextMenu)
  const focusBone = useStore((s) => s.focusBone)
  const focusMultiPart = useStore((s) => s.focusMultiPart)
  const setViewMode = useStore((s) => s.setViewMode)
  const hideBone = useStore((s) => s.hideBone)
  const hideMultiPart = useStore((s) => s.hideMultiPart)
  const startQuiz = useStore((s) => s.startQuiz)
  const requestFocusNote = useStore((s) => s.requestFocusNote)
  const setMeasureMode = useStore((s) => s.setMeasureMode)
  const resetView = useStore((s) => s.resetView)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!menu) return
    const onPointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        closeContextMenu()
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [menu, closeContextMenu])

  if (!menu) return null

  const pairedId = menu.kind === 'bone' ? getPairedBoneId(menu.id, ALL_BONE_IDS) : null
  const left = Math.max(8, menu.x)
  const top = Math.max(8, menu.y)

  const run = (fn) => () => {
    fn()
    closeContextMenu()
  }

  return (
    <div
      ref={menuRef}
      className="ctx-menu"
      role="menu"
      style={{ left: `${left}px`, top: `${top}px` }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="ctx-menu-title">
        {isZh ? menu.labelZh : menu.labelEn}
      </div>

      {menu.kind === 'bone' ? (
        <>
          <button type="button" role="menuitem" onClick={run(() => focusBone(menu.id))}>
            {isZh ? '定位视角' : 'Focus bone'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={run(() => {
              focusBone(menu.id)
              setViewMode('isolate')
            })}
          >
            {isZh ? '隔离此骨' : 'Isolate bone'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={run(() => {
              focusBone(menu.id)
              setViewMode('ghost')
            })}
          >
            {isZh ? '透视周围' : 'Ghost others'}
          </button>
          <button type="button" role="menuitem" onClick={run(() => hideBone(menu.id))}>
            {isZh ? '隐藏剥离' : 'Hide layer'}
          </button>
          {pairedId && (
            <button type="button" role="menuitem" onClick={run(() => focusBone(pairedId))}>
              {isZh ? '切换至对侧' : 'Flip to opposite side'}
            </button>
          )}
          <div className="ctx-menu-sep" />
          <button
            type="button"
            role="menuitem"
            onClick={run(() => {
              focusBone(menu.id)
              requestFocusNote()
            })}
          >
            {isZh ? '📝 添加/编辑笔记' : '📝 Study note'}
          </button>
          <button type="button" role="menuitem" onClick={run(() => startQuiz(menu.id))}>
            {isZh ? '从该骨开始测验' : 'Quiz this bone'}
          </button>
          <button type="button" role="menuitem" onClick={run(() => setMeasureMode('distance'))}>
            {isZh ? '开启空间测距' : 'Measure distance'}
          </button>
        </>
      ) : (
        <>
          <button type="button" role="menuitem" onClick={run(() => focusMultiPart(menu.id))}>
            {isZh ? '定位视角' : 'Focus structure'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={run(() => {
              focusMultiPart(menu.id)
              setViewMode('isolate')
            })}
          >
            {isZh ? '隔离结构' : 'Isolate structure'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={run(() => {
              focusMultiPart(menu.id)
              setViewMode('ghost')
            })}
          >
            {isZh ? '透视周围' : 'Ghost others'}
          </button>
          <button type="button" role="menuitem" onClick={run(() => hideMultiPart(menu.id))}>
            {isZh ? '隐藏剥离' : 'Hide layer'}
          </button>
          <div className="ctx-menu-sep" />
          <button type="button" role="menuitem" onClick={run(() => startQuiz(menu.id))}>
            {isZh ? '从该结构开始测验' : 'Quiz this structure'}
          </button>
          <button type="button" role="menuitem" onClick={run(() => setMeasureMode('distance'))}>
            {isZh ? '开启空间测距' : 'Measure distance'}
          </button>
        </>
      )}

      <div className="ctx-menu-sep" />
      <button type="button" role="menuitem" onClick={run(resetView)}>
        {isZh ? '↺ 重置视图' : '↺ Reset view'}
      </button>
    </div>
  )
}
