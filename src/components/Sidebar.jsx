import { useMemo, useEffect, useRef } from 'react'
import useStore from '../store/useStore'
import { bones, boneCategories, getBonesByCategory } from '../data/boneData'
import { ESTIMATED_BONE_IDS } from '../utils/meshBoneMap'

export default function Sidebar() {
  const searchQuery = useStore((s) => s.searchQuery)
  const activeCategory = useStore((s) => s.activeCategory)
  const selectedBone = useStore((s) => s.selectedBone)
  const hiddenCategories = useStore((s) => s.hiddenCategories)
  const setSearch = useStore((s) => s.setSearch)
  const setCategory = useStore((s) => s.setCategory)
  const toggleCategoryVisibility = useStore((s) => s.toggleCategoryVisibility)
  const showAllCategories = useStore((s) => s.showAllCategories)
  const selectBone = useStore((s) => s.selectBoneAndFly)
  const sidebarOpen = useStore((s) => s.sidebarOpen)
  const closePanels = useStore((s) => s.closePanels)
  const itemRefs = useRef(new Map())

  // 先按分类筛选，再按搜索词筛选
  const filteredBones = useMemo(() => {
    let list = getBonesByCategory(activeCategory)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      list = list.filter(
        (b) =>
          b.nameZh.includes(q) ||
          b.nameEn.toLowerCase().includes(q) ||
          b.id.includes(q)
      )
    }
    return list
  }, [activeCategory, searchQuery])

  // 从 3D 模型点击骨骼时，自动将左侧列表对应项滚入视野
  useEffect(() => {
    if (!selectedBone) return
    const el = itemRefs.current.get(selectedBone)
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [selectedBone])

  return (
    <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
      {/* 搜索框 */}
      <div className="sidebar-search">
        <input
          type="text"
          placeholder="搜索骨骼名称（中/英/ID）..."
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

      {/* 分类筛选 + 显隐控制（参考 human-atlas / open-anatomy-atlas） */}
      <div className="sidebar-categories">
        <button
          type="button"
          className={`category-btn ${activeCategory === 'all' ? 'active' : ''}`}
          onClick={() => setCategory('all')}
        >
          全部 ({bones.length})
        </button>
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

      {/* 骨骼列表 */}
      <div className="sidebar-bone-list">
        <div className="bone-list-header">
          {filteredBones.length} 块骨骼
        </div>
        {filteredBones.map((bone) => {
          const isEstimated = ESTIMATED_BONE_IDS.has(bone.id)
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
                  <span className="bone-estimated-dot" title="颅骨细分或听小骨（估算定位）" />
                )}
              </div>
              <span className="bone-list-name-en">{bone.nameEn}</span>
            </div>
          )
        })}
        {filteredBones.length === 0 && (
          <div className="bone-list-empty">未找到匹配的骨骼</div>
        )}
      </div>
    </div>
  )
}
