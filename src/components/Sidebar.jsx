import { useMemo, useEffect, useRef, useState } from 'react'
import useStore from '../store/useStore'
import { bones, boneCategories, getBonesByCategory } from '../data/boneData'
import { buildAnatomyTree, matchesBoneQuery, getBoneMeta } from '../data/boneAnatomyMeta'
import { ANATOMY_SYSTEMS } from '../data/multiSystemCatalog'
import { BP3D_CARTILAGE_COUNT } from '../data/bp3dManifest'
import { EAR_OSSICLE_IDS } from '../utils/meshBoneMap'
import { ESTIMATED_BONE_IDS } from '../utils/meshBoneMap'

const EAR_OSSICLE_SET = new Set(EAR_OSSICLE_IDS)

function MultiSystemSidebar() {
  const modelMode = useStore((s) => s.modelMode)
  const systemStates = useStore((s) => s.systemStates)
  const multiParts = useStore((s) => s.multiParts)
  const selectedMultiPart = useStore((s) => s.selectedMultiPart)
  const searchQuery = useStore((s) => s.searchQuery)
  const setSearch = useStore((s) => s.setSearch)
  const toggleSystemVisibility = useStore((s) => s.toggleSystemVisibility)
  const setSystemOpacity = useStore((s) => s.setSystemOpacity)
  const selectMultiPart = useStore((s) => s.selectMultiPart)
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
        p.systemName.toLowerCase().includes(q)
      )
    })
  }, [multiParts, searchQuery])

  return (
    <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="sidebar-search">
        <input
          type="text"
          placeholder="搜索器官/肌肉/血管/神经..."
          value={searchQuery}
          onChange={(e) => setSearch(e.target.value)}
        />
        {searchQuery && (
          <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="清空搜索">
            ✕
          </button>
        )}
      </div>

      <div className="multi-systems-panel">
        <div className="bone-list-count" style={{ marginBottom: 6 }}>
          {modelMode === 'female' ? '女性' : '男性'}六大系统图层（CC BY 4.0）
        </div>
        {ANATOMY_SYSTEMS.map((sys) => {
          const st = systemStates[sys.id] || { visible: true, opacity: 1 }
          const count = multiParts.filter((p) => p.system === sys.id).length
          return (
            <div key={sys.id} className={`system-layer-row ${st.visible ? '' : 'is-hidden'}`}>
              <div className="system-layer-head">
                <button
                  type="button"
                  className="system-toggle-btn"
                  onClick={() => toggleSystemVisibility(sys.id)}
                  title={st.visible ? `隐藏${sys.name}` : `显示${sys.name}`}
                >
                  <span className="system-dot" style={{ background: st.visible ? sys.color : 'transparent', borderColor: sys.color }} />
                  <span>{sys.name}</span>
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
                aria-label={`${sys.name}透明度`}
                className="system-opacity-slider"
              />
            </div>
          )
        })}
      </div>

      <div className="sidebar-bone-list">
        <div className="bone-list-header">{filteredParts.length} 个解剖结构</div>
        {filteredParts.map((part) => (
          <div
            key={part.key}
            className={`bone-list-item ${selectedMultiPart?.key === part.key ? 'selected' : ''}`}
            onClick={() => { selectMultiPart(part); closePanels() }}
          >
            <div className="bone-list-row">
              <span className="bone-list-name-zh">{part.nameZh}</span>
              <span className="system-mini-tag">{part.systemName}</span>
            </div>
            <span className="bone-list-name-en">{part.nameEn}</span>
          </div>
        ))}
        {filteredParts.length === 0 && (
          <div className="bone-list-empty">未找到匹配的结构</div>
        )}
      </div>
    </div>
  )
}

export default function Sidebar() {
  const modelMode = useStore((s) => s.modelMode)
  if (modelMode === 'male' || modelMode === 'female') {
    return <MultiSystemSidebar />
  }
  return <SkeletonSidebar />
}

function SkeletonSidebar() {
  const modelMode = useStore((s) => s.modelMode)
  const searchQuery = useStore((s) => s.searchQuery)
  const activeCategory = useStore((s) => s.activeCategory)
  const selectedBone = useStore((s) => s.selectedBone)
  const hiddenCategories = useStore((s) => s.hiddenCategories)
  const showCartilage = useStore((s) => s.showCartilage)
  const sidebarViewMode = useStore((s) => s.sidebarViewMode)
  const setSearch = useStore((s) => s.setSearch)
  const setCategory = useStore((s) => s.setCategory)
  const setSidebarViewMode = useStore((s) => s.setSidebarViewMode)
  const toggleCategoryVisibility = useStore((s) => s.toggleCategoryVisibility)
  const toggleShowCartilage = useStore((s) => s.toggleShowCartilage)
  const showAllCategories = useStore((s) => s.showAllCategories)
  const selectBone = useStore((s) => s.selectBoneAndFly)
  const sidebarOpen = useStore((s) => s.sidebarOpen)
  const closePanels = useStore((s) => s.closePanels)
  const itemRefs = useRef(new Map())
  const [collapsedGroups, setCollapsedGroups] = useState({})

  const filteredBones = useMemo(() => {
    const list = getBonesByCategory(activeCategory)
    if (!searchQuery.trim()) return list
    return list.filter((b) => matchesBoneQuery(b, searchQuery))
  }, [activeCategory, searchQuery])

  const anatomyTree = useMemo(
    () => buildAnatomyTree(filteredBones, boneCategories),
    [filteredBones]
  )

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
    const meta = getBoneMeta(bone.id)
    return (
      <div
        key={bone.id}
        ref={(node) => {
          if (node) itemRefs.current.set(bone.id, node)
          else itemRefs.current.delete(bone.id)
        }}
        className={`bone-list-item ${selectedBone === bone.id ? 'selected' : ''}`}
        onClick={() => { selectBone(bone.id); closePanels() }}
      >
        <div className="bone-list-row">
          <span className="bone-list-name-zh">{bone.nameZh}</span>
          {isEstimated && (
            <span className="bone-estimated-dot" title="当前模型无独立网格（估算定位）" />
          )}
        </div>
        <span className="bone-list-name-en">
          {bone.nameEn}
          {searchQuery.trim() && meta?.latinName ? ` · ${meta.latinName}` : ''}
        </span>
      </div>
    )
  }

  return (
    <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="sidebar-search">
        <input
          type="text"
          placeholder="搜索中/英/拉丁名/缩写..."
          value={searchQuery}
          onChange={(e) => setSearch(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            className="search-clear"
            onClick={() => setSearch('')}
            aria-label="清空搜索"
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
          全部 ({bones.length})
        </button>
        {modelMode === 'bp3d' && (
          <button
            type="button"
            className={`category-btn ${showCartilage ? 'active-cartilage' : ''}`}
            onClick={toggleShowCartilage}
            title="显示或隐藏 23 个椎间盘与 16 个肋软骨"
          >
            软骨/椎间盘 ({BP3D_CARTILAGE_COUNT})
          </button>
        )}
        {hiddenCategories.length > 0 && (
          <button
            type="button"
            className="category-btn category-show-all"
            onClick={showAllCategories}
            title="恢复显示所有隐藏的骨骼分类"
          >
            显示全部
          </button>
        )}
        {boneCategories.map((cat) => {
          const isHidden = hiddenCategories.includes(cat.id)
          return (
            <div key={cat.id} className={`category-chip ${isHidden ? 'is-hidden' : ''}`}>
              <button
                type="button"
                className={`category-btn ${activeCategory === cat.id ? 'active' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.name} ({cat.count})
              </button>
              <button
                type="button"
                className={`cat-eye-btn ${isHidden ? 'hidden' : ''}`}
                onClick={() => toggleCategoryVisibility(cat.id)}
                title={isHidden ? `显示${cat.name}` : `隐藏${cat.name}`}
                aria-label={isHidden ? `显示${cat.name}` : `隐藏${cat.name}`}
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
        <span className="bone-list-count">{filteredBones.length} 块骨骼</span>
        <div className="sidebar-view-toggle">
          <button
            type="button"
            className={sidebarViewMode === 'flat' ? 'active' : ''}
            onClick={() => setSidebarViewMode('flat')}
          >
            列表
          </button>
          <button
            type="button"
            className={sidebarViewMode === 'tree' ? 'active' : ''}
            onClick={() => setSidebarViewMode('tree')}
          >
            层级
          </button>
        </div>
      </div>

      <div className="sidebar-bone-list">
        {sidebarViewMode === 'flat' ? (
          filteredBones.map(renderBoneItem)
        ) : (
          anatomyTree.map((cat) => {
            const catCollapsed = !searchQuery.trim() && Boolean(collapsedGroups[`cat-${cat.id}`])
            return (
              <div key={cat.id} className="tree-cat">
                <button
                  type="button"
                  className="tree-cat-header"
                  onClick={() => toggleGroup(`cat-${cat.id}`)}
                >
                  <span>{catCollapsed ? '▸' : '▾'} {cat.name}</span>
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
                        <span>{sgCollapsed ? '▸' : '▾'} {sg.name}</span>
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
          <div className="bone-list-empty">未找到匹配的骨骼</div>
        )}
      </div>
    </div>
  )
}
