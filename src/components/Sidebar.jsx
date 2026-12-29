import { useMemo, useEffect, useRef, useState } from 'react'
import useStore from '../store/useStore'
import { bones, boneCategories, getBonesByCategory } from '../data/boneData'
import { buildAnatomyTree, matchesBoneQuery, getBoneMeta } from '../data/boneAnatomyMeta'
import { ANATOMY_SYSTEMS, SYSTEM_PRESETS } from '../data/multiSystemCatalog'
import { matchesClinicalMultiQuery } from '../data/clinicalAtlasData'
import { BP3D_CARTILAGE_COUNT } from '../data/bp3dManifest'
import { EAR_OSSICLE_IDS, ESTIMATED_BONE_IDS } from '../utils/meshBoneMap'

const EAR_OSSICLE_SET = new Set(EAR_OSSICLE_IDS)

function MultiSystemSidebar({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const modelMode = useStore((s) => s.modelMode)
  const systemStates = useStore((s) => s.systemStates)
  const multiParts = useStore((s) => s.multiParts)
  const selectedMultiPart = useStore((s) => s.selectedMultiPart)
  const hiddenMultiKeys = useStore((s) => s.hiddenMultiKeys)
  const searchQuery = useStore((s) => s.searchQuery)
  const setSearch = useStore((s) => s.setSearch)
  const toggleSystemVisibility = useStore((s) => s.toggleSystemVisibility)
  const setSystemOpacity = useStore((s) => s.setSystemOpacity)
  const applySystemPreset = useStore((s) => s.applySystemPreset)
  const selectMultiPart = useStore((s) => s.selectMultiPart)
  const unhideAll = useStore((s) => s.unhideAll)
  const sidebarOpen = useStore((s) => s.sidebarOpen)
  const closePanels = useStore((s) => s.closePanels)

  const filteredParts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return multiParts.filter((p) => {
      if (!q) return true
      return (
        p.nameZh.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        p.systemName.toLowerCase().includes(q) ||
        matchesClinicalMultiQuery(p.key, q)
      )
    })
  }, [multiParts, searchQuery])

  const hiddenSet = useMemo(() => new Set(hiddenMultiKeys), [hiddenMultiKeys])
  const activePresetId = useMemo(() => {
    const found = SYSTEM_PRESETS.find((preset) =>
      ANATOMY_SYSTEMS.every((sys) => {
        const cur = systemStates[sys.id]
        const tgt = preset.states[sys.id]
        return cur && tgt && cur.visible === tgt.visible && Math.abs(cur.opacity - tgt.opacity) < 0.02
      })
    )
    return found ? found.id : null
  }, [systemStates])

  return (
    <div id="skeleton-sidebar" className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="sidebar-search">
        <input
          type="text"
          placeholder={isZh ? '搜索器官/肌肉/血管/神经...' : 'Search structures...'}
          value={searchQuery}
          onChange={(e) => setSearch(e.target.value)}
        />
        {searchQuery && (
          <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label={isZh ? '清空搜索' : 'Clear search'}>
            ✕
          </button>
        )}
      </div>

      <div className="multi-systems-panel">
        <div className="bone-list-count" style={{ marginBottom: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>
            {isZh
              ? `${modelMode === 'female' ? '女性' : '男性'}六大系统图层（CC BY 4.0）`
              : `${modelMode === 'female' ? 'Female' : 'Male'} 6 Systems (CC BY 4.0)`}
          </span>
          {hiddenMultiKeys.length > 0 && (
            <button type="button" className="quiz-wrong-btn" onClick={unhideAll}>
              {isZh ? `恢复 (${hiddenMultiKeys.length})` : `Show (${hiddenMultiKeys.length})`}
            </button>
          )}
        </div>
        <div className="system-presets-row" role="group" aria-label={isZh ? '系统视图预设' : 'System presets'}>
          {SYSTEM_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`system-preset-chip ${activePresetId === preset.id ? 'active' : ''}`}
              aria-pressed={activePresetId === preset.id}
              onClick={() => applySystemPreset(preset.id)}
            >
              {isZh ? preset.labelZh : preset.labelEn}
            </button>
          ))}
        </div>
        {ANATOMY_SYSTEMS.map((sys) => {
          const st = systemStates[sys.id] || { visible: true, opacity: 1 }
          const count = multiParts.filter((p) => p.system === sys.id).length
          const sysLabel = isZh ? sys.name : sys.nameEn
          return (
            <div key={sys.id} className={`system-layer-row ${st.visible ? '' : 'is-hidden'}`}>
              <div className="system-layer-head">
                <button
                  type="button"
                  className="system-toggle-btn"
                  aria-pressed={st.visible}
                  onClick={() => toggleSystemVisibility(sys.id)}
                  title={isZh ? (st.visible ? `隐藏${sysLabel}` : `显示${sysLabel}`) : (st.visible ? `Hide ${sysLabel}` : `Show ${sysLabel}`)}
                >
                  <span className="system-dot" style={{ background: st.visible ? sys.color : 'transparent', borderColor: sys.color }} />
                  <span>{sysLabel}</span>
                  <span className="tree-count">{count}</span>
                </button>
                <span className="toolbar-value">{Math.round(st.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.08"
                max="1"
                step="0.02"
                value={st.opacity}
                onChange={(e) => setSystemOpacity(sys.id, parseFloat(e.target.value))}
                aria-label={isZh ? `${sysLabel}透明度` : `${sysLabel} opacity`}
                className="system-opacity-slider"
              />
            </div>
          )
        })}
      </div>

      <div className="sidebar-bone-list">
        <div className="bone-list-header">
          {isZh ? `${filteredParts.length} 个解剖结构` : `${filteredParts.length} STRUCTURES`}
        </div>
        {filteredParts.map((part) => {
          const isHidden = hiddenSet.has(part.key)
          return (
            <button
              key={part.key}
              type="button"
              className={`bone-list-item ${selectedMultiPart?.key === part.key ? 'selected' : ''} ${isHidden ? 'is-item-hidden' : ''}`}
              aria-pressed={selectedMultiPart?.key === part.key}
              onClick={() => { selectMultiPart(part); closePanels() }}
            >
              <div className="bone-list-row">
                <span className="bone-list-name-zh">{isZh ? part.nameZh : part.nameEn}</span>
                <span className="system-mini-tag">{isZh ? part.systemName : (ANATOMY_SYSTEMS.find((s) => s.id === part.system)?.nameEn || part.systemName)}</span>
              </div>
              <span className="bone-list-name-en">
                {isZh ? part.nameEn : part.nameZh}
                {isHidden ? (isZh ? ' · 已隐藏' : ' · hidden') : ''}
              </span>
            </button>
          )
        })}
        {filteredParts.length === 0 && (
          <div className="bone-list-empty">{isZh ? '未找到匹配的结构' : 'No matching structures'}</div>
        )}
      </div>
    </div>
  )
}

export default function Sidebar({ locale = 'zh' }) {
  const modelMode = useStore((s) => s.modelMode)
  if (modelMode === 'male' || modelMode === 'female') {
    return <MultiSystemSidebar locale={locale} />
  }
  return <SkeletonSidebar locale={locale} />
}

function SkeletonSidebar({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const modelMode = useStore((s) => s.modelMode)
  const searchQuery = useStore((s) => s.searchQuery)
  const activeCategory = useStore((s) => s.activeCategory)
  const selectedBone = useStore((s) => s.selectedBone)
  const hiddenCategories = useStore((s) => s.hiddenCategories)
  const hiddenBoneIds = useStore((s) => s.hiddenBoneIds)
  const boneNotes = useStore((s) => s.boneNotes)
  const importBoneNotes = useStore((s) => s.importBoneNotes)
  const showCartilage = useStore((s) => s.showCartilage)
  const sidebarViewMode = useStore((s) => s.sidebarViewMode)
  const setSearch = useStore((s) => s.setSearch)
  const setCategory = useStore((s) => s.setCategory)
  const setSidebarViewMode = useStore((s) => s.setSidebarViewMode)
  const toggleCategoryVisibility = useStore((s) => s.toggleCategoryVisibility)
  const toggleShowCartilage = useStore((s) => s.toggleShowCartilage)
  const unhideAll = useStore((s) => s.unhideAll)
  const selectBone = useStore((s) => s.selectBoneAndFly)
  const sidebarOpen = useStore((s) => s.sidebarOpen)
  const closePanels = useStore((s) => s.closePanels)
  const itemRefs = useRef(new Map())
  const noteFileRef = useRef(null)
  const [collapsedGroups, setCollapsedGroups] = useState({})
  const [noteStatus, setNoteStatus] = useState('')
  const noteCount = Object.keys(boneNotes).length

  const handleExportNotes = () => {
    const blob = new Blob([JSON.stringify(boneNotes, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'skeleton-anatomy-notes.json'
    a.click()
    URL.revokeObjectURL(url)
    setNoteStatus(isZh ? `已导出 ${noteCount} 条` : `Exported ${noteCount}`)
    setTimeout(() => setNoteStatus(''), 2000)
  }

  const handleImportNotes = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      const imported = importBoneNotes(parsed, 'merge')
      setNoteStatus(
        imported > 0
          ? (isZh ? `已导入 ${imported} 条` : `Imported ${imported}`)
          : (isZh ? '无有效笔记' : 'No valid notes')
      )
    } catch {
      setNoteStatus(isZh ? 'JSON 解析失败' : 'Invalid JSON')
    }
    setTimeout(() => setNoteStatus(''), 2200)
  }

  const filteredBones = useMemo(() => {
    const list = getBonesByCategory(activeCategory)
    if (!searchQuery.trim()) return list
    return list.filter((b) => matchesBoneQuery(b, searchQuery))
  }, [activeCategory, searchQuery])

  const anatomyTree = useMemo(
    () => buildAnatomyTree(filteredBones, boneCategories),
    [filteredBones]
  )

  const hiddenBoneSet = useMemo(() => new Set(hiddenBoneIds), [hiddenBoneIds])
  const totalHiddenCount = hiddenCategories.length + hiddenBoneIds.length

  useEffect(() => {
    if (!selectedBone) return
    const el = itemRefs.current.get(selectedBone)
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [selectedBone])

  const toggleGroup = (key) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const estimatedSet = modelMode === 'bp3d' ? EAR_OSSICLE_SET : ESTIMATED_BONE_IDS

  const renderBoneItem = (bone) => {
    const isEstimated = estimatedSet.has(bone.id)
    const isHidden = hiddenBoneSet.has(bone.id)
    const meta = getBoneMeta(bone.id)
    return (
      <button
        key={bone.id}
        type="button"
        ref={(node) => {
          if (node) itemRefs.current.set(bone.id, node)
          else itemRefs.current.delete(bone.id)
        }}
        className={`bone-list-item ${selectedBone === bone.id ? 'selected' : ''} ${isHidden ? 'is-item-hidden' : ''}`}
        aria-pressed={selectedBone === bone.id}
        onClick={() => { selectBone(bone.id); closePanels() }}
      >
        <div className="bone-list-row">
          <span className="bone-list-name-zh">
            {isZh ? bone.nameZh : bone.nameEn}
            {boneNotes[bone.id] && <span className="bone-note-dot" title={isZh ? '已保存学习笔记' : 'Has study note'} aria-hidden="true"> 📝</span>}
          </span>
          {isEstimated && (
            <span className="bone-estimated-dot" title={isZh ? '当前模型无独立网格（估算定位）' : 'Estimated position in current model'} />
          )}
        </div>
        <span className="bone-list-name-en">
          {isZh ? bone.nameEn : bone.nameZh}
          {searchQuery.trim() && meta?.latinName ? ` · ${meta.latinName}` : ''}
          {isHidden ? (isZh ? ' · 已隐藏' : ' · hidden') : ''}
        </span>
      </button>
    )
  }

  return (
    <div id="skeleton-sidebar" className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="sidebar-search">
        <input
          type="text"
          placeholder={isZh ? '搜索中/英/拉丁名/缩写...' : 'Search name, Latin, alias...'}
          value={searchQuery}
          onChange={(e) => setSearch(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            className="search-clear"
            onClick={() => setSearch('')}
            aria-label={isZh ? '清空搜索' : 'Clear search'}
          >
            ✕
          </button>
        )}
      </div>

      <div className="sidebar-categories">
        <button
          type="button"
          className={`category-btn ${activeCategory === 'all' ? 'active' : ''}`}
          onClick={() => setCategory('all')}
        >
          {isZh ? `全部 (${bones.length})` : `All (${bones.length})`}
        </button>
        {modelMode === 'bp3d' && (
          <button
            type="button"
            className={`category-btn ${showCartilage ? 'active-cartilage' : ''}`}
            onClick={toggleShowCartilage}
            title={isZh ? '显示或隐藏 23 个椎间盘与 16 个肋软骨' : 'Toggle 23 intervertebral discs & 16 costal cartilages'}
          >
            {isZh ? `软骨/椎间盘 (${BP3D_CARTILAGE_COUNT})` : `Cartilage/Discs (${BP3D_CARTILAGE_COUNT})`}
          </button>
        )}
        {totalHiddenCount > 0 && (
          <button
            type="button"
            className="category-btn category-show-all"
            onClick={unhideAll}
            title={isZh ? '恢复显示所有隐藏的骨骼与分类' : 'Show all hidden bones and categories'}
          >
            {isZh ? `显示全部 (${totalHiddenCount})` : `Show all (${totalHiddenCount})`}
          </button>
        )}
        {boneCategories.map((cat) => {
          const isHidden = hiddenCategories.includes(cat.id)
          const label = isZh ? cat.name : cat.nameEn
          return (
            <div key={cat.id} className={`category-chip ${isHidden ? 'is-hidden' : ''}`}>
              <button
                type="button"
                className={`category-btn ${activeCategory === cat.id ? 'active' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {label} ({cat.count})
              </button>
              <button
                type="button"
                className={`cat-eye-btn ${isHidden ? 'hidden' : ''}`}
                onClick={() => toggleCategoryVisibility(cat.id)}
                title={isZh ? (isHidden ? `显示${label}` : `隐藏${label}`) : (isHidden ? `Show ${label}` : `Hide ${label}`)}
                aria-label={isZh ? (isHidden ? `显示${label}` : `隐藏${label}`) : (isHidden ? `Show ${label}` : `Hide ${label}`)}
              >
                {isHidden ? (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          )
        })}
      </div>

      <div className="bone-list-toolbar">
        <span className="bone-list-count">{isZh ? `${filteredBones.length} 块骨骼` : `${filteredBones.length} BONES`}</span>
        <div className="sidebar-notes-tools">
          <input
            ref={noteFileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleImportNotes}
          />
          {noteCount > 0 && (
            <button
              type="button"
              className="notes-mini-btn"
              onClick={handleExportNotes}
              title={isZh ? `导出全部 ${noteCount} 条个人笔记 (JSON)` : `Export ${noteCount} notes (JSON)`}
              aria-label={isZh ? '导出笔记' : 'Export notes'}
            >
              ↑
            </button>
          )}
          <button
            type="button"
            className="notes-mini-btn"
            onClick={() => noteFileRef.current?.click()}
            title={isZh ? '导入个人笔记 JSON（合并到现有笔记）' : 'Import study notes JSON (merge)'}
            aria-label={isZh ? '导入笔记' : 'Import notes'}
          >
            ↓
          </button>
        </div>
        <div className="sidebar-view-toggle">
          <button
            type="button"
            className={sidebarViewMode === 'flat' ? 'active' : ''}
            onClick={() => setSidebarViewMode('flat')}
          >
            {isZh ? '列表' : 'List'}
          </button>
          <button
            type="button"
            className={sidebarViewMode === 'tree' ? 'active' : ''}
            onClick={() => setSidebarViewMode('tree')}
          >
            {isZh ? '层级' : 'Tree'}
          </button>
        </div>
      </div>
      {noteStatus && <div className="sidebar-note-status" role="status">{noteStatus}</div>}

      <div className="sidebar-bone-list">
        {sidebarViewMode === 'flat' ? (
          filteredBones.map(renderBoneItem)
        ) : (
          anatomyTree.map((cat) => {
            const catCollapsed = !searchQuery.trim() && Boolean(collapsedGroups[`cat-${cat.id}`])
            const catMeta = boneCategories.find((c) => c.id === cat.id)
            return (
              <div key={cat.id} className="tree-cat">
                <button
                  type="button"
                  className="tree-cat-header"
                  onClick={() => toggleGroup(`cat-${cat.id}`)}
                >
                  <span>{catCollapsed ? '▸' : '▾'} {isZh ? cat.name : (catMeta?.nameEn || cat.name)}</span>
                  <span className="tree-count">{cat.total}</span>
                </button>
                {!catCollapsed && cat.subGroups.map((sg) => {
                  const sgKey = `sg-${sg.id}`
                  const sgCollapsed = !searchQuery.trim() && Boolean(collapsedGroups[sgKey])
                  return (
                    <div key={sg.id} className="tree-subgroup">
                      <button
                        type="button"
                        className="tree-subgroup-header"
                        onClick={() => toggleGroup(sgKey)}
                      >
                        <span>{sgCollapsed ? '▸' : '▾'} {isZh ? sg.name : sg.nameEn}</span>
                        <span className="tree-count">{sg.bones.length}</span>
                      </button>
                      {!sgCollapsed && (
                        <div className="tree-children">
                          {sg.bones.map(renderBoneItem)}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })
        )}
        {filteredBones.length === 0 && (
          <div className="bone-list-empty">{isZh ? '未找到匹配的骨骼' : 'No matching bones'}</div>
        )}
      </div>
    </div>
  )
}
