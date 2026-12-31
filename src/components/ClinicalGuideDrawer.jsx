import { useEffect, useMemo, useRef, useState } from 'react'
import useStore from '../store/useStore'
import { CLINICAL_GUIDE_SECTIONS } from '../data/clinicalAtlasData'

// 面向医学生 / 医师的床旁临床速查弹窗（上肢神经 / 下肢肌节 / 颅底孔裂 / 脊柱标志 + 一键 3D 定位）
export default function ClinicalGuideDrawer({ open, onClose, locale = 'zh' }) {
  const isZh = locale !== 'en'
  const [activeTab, setActiveTab] = useState(CLINICAL_GUIDE_SECTIONS[0].id)
  const [filter, setFilter] = useState('')
  const closeBtnRef = useRef(null)

  const focusBone = useStore((s) => s.focusBone)
  const focusMultiPart = useStore((s) => s.focusMultiPart)
  const setModelMode = useStore((s) => s.setModelMode)
  const jumpToMultiMuscle = useStore((s) => s.jumpToMultiMuscle)
  const jumpToSkeletonBone = useStore((s) => s.jumpToSkeletonBone)

  useEffect(() => {
    if (!open) return undefined
    closeBtnRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose])

  const section = useMemo(
    () => CLINICAL_GUIDE_SECTIONS.find((s) => s.id === activeTab) || CLINICAL_GUIDE_SECTIONS[0],
    [activeTab]
  )

  const q = filter.toLowerCase().trim()

  const rows = useMemo(() => {
    const matchRow = (r) =>
      [r.nameZh, r.nameEn, r.siteZh, r.siteEn, r.deficitZh, r.deficitEn]
        .some((s) => s.toLowerCase().includes(q))

    if (!q) {
      return section.rows.map((r) => ({ ...r, sectionTitle: isZh ? section.titleZh : section.titleEn }))
    }
    // 输入筛选词时自动跨全部 8 个标签检索，避免停在错误标签误以为无结果
    const allHits = []
    for (const sec of CLINICAL_GUIDE_SECTIONS) {
      for (const r of sec.rows) {
        if (matchRow(r)) {
          allHits.push({ ...r, sectionId: sec.id, sectionTitle: isZh ? sec.titleZh : sec.titleEn })
        }
      }
    }
    return allHits
  }, [section, q, isZh])

  if (!open) return null

  const handleJump = (jump) => {
    if (!jump) return
    if (jump.kind === 'multi') {
      const curMode = useStore.getState().modelMode
      if (curMode === 'male' || curMode === 'female') {
        focusMultiPart(jump.id)
      } else {
        jumpToMultiMuscle(jump.id)
        const st = useStore.getState()
        const isVessel = /^(carotid|veins_|arteries_|aorta|vena_cava|coronary|pulmonary)/.test(jump.id)
        const sysKey = isVessel ? 'vessels' : jump.id === 'diaphragm' ? 'muscles' : 'organs'
        if (!st.systemStates[sysKey]?.visible) st.toggleSystemVisibility(sysKey)
      }
    } else if (jump.modelMode === 'bp3d') {
      setModelMode('bp3d')
      focusBone(jump.id)
    } else {
      const mode = useStore.getState().modelMode
      if (mode === 'male' || mode === 'female') jumpToSkeletonBone(jump.id)
      else focusBone(jump.id)
    }
    onClose()
  }

  return (
    <div className="clinical-modal-backdrop" onClick={onClose}>
      <div
        className="clinical-modal"
        role="dialog"
        aria-modal="true"
        aria-label={isZh ? '临床床旁速查表' : 'Clinical Bedside Reference'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="clinical-modal-head">
          <div>
            <h3>{isZh ? '临床床旁速查表' : 'Clinical Bedside Reference'}</h3>
            <p className="clinical-modal-sub">
              {isZh
                ? '神经损伤 · 肌节反射 · 颅底孔裂 · 脊柱标志 · 穿刺急救 · 手术入路 · 脑神经 I–XII · 骨折分型（点击一键定位 3D）'
                : 'Nerves · Myotomes · Foramina · Levels · Procedures · Approaches · CN I–XII · Fx Grades (click to locate in 3D)'}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="quiz-close"
            onClick={onClose}
            aria-label={isZh ? '关闭临床速查' : 'Close clinical reference'}
          >
            ✕
          </button>
        </div>

        <div className="clinical-modal-tabs" role="tablist">
          {CLINICAL_GUIDE_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={activeTab === sec.id}
              className={`clinical-tab ${activeTab === sec.id ? 'active' : ''}`}
              onClick={() => { setActiveTab(sec.id); setFilter('') }}
            >
              {isZh ? sec.titleZh : sec.titleEn}
            </button>
          ))}
        </div>

        <div className="clinical-modal-search">
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={isZh ? '跨全部 8 栏全局筛选（如：垂腕、CN III、Garden、L5、MMA、T4）...' : 'Search all 8 tabs (e.g. wrist drop, CN III, Garden, L5, MMA)...'}
          />
          {q && (
            <div className="clinical-search-meta">
              <span>{isZh ? `全部标签共匹配 ${rows.length} 条` : `${rows.length} matches across all 8 tabs`}</span>
              <button type="button" className="clinical-search-clear" onClick={() => setFilter('')}>
                {isZh ? '清除' : 'Clear'}
              </button>
            </div>
          )}
        </div>

        <div className="clinical-modal-body">
          {rows.length === 0 ? (
            <div className="clinical-empty">{isZh ? '未找到匹配条目' : 'No matching entries'}</div>
          ) : (
            rows.map((r) => (
              <div key={`${r.sectionId || section.id}_${r.key}`} className="clinical-guide-row">
                <div className="clinical-guide-main">
                  <div className="clinical-guide-title">
                    {q && <span className="clinical-section-badge">{r.sectionTitle}</span>}
                    <strong>{isZh ? r.nameZh : r.nameEn}</strong>
                    <span className="clinical-guide-site">{isZh ? r.siteZh : r.siteEn}</span>
                  </div>
                  <p className="clinical-guide-deficit">{isZh ? r.deficitZh : r.deficitEn}</p>
                </div>
                <button
                  type="button"
                  className="clinical-jump-btn"
                  onClick={() => handleJump(r.jump)}
                >
                  {isZh ? '定位 3D' : '3D'}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
