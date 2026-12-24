// 无重叠陈列视图布局计算（参考 ashemag/human-atlas Spaced Inventory Layout）
// 将独立骨骼 mesh 按分类排列为互不重叠的展示墙网格，便于逐块盘点观察。

const CATEGORY_ORDER = ['skull', 'vertebrae', 'thorax', 'upper_limb', 'lower_limb', 'ear_ossicles']

/**
 * 为一组骨骼项计算无重叠网格的世界坐标目标点
 * @param {Array<{ id: string, category: string, maxDim: number }>} items
 * @param {{ cols?: number, cellX?: number, cellY?: number, originY?: number }} [opts]
 * @returns {Map<string, { x: number, y: number, z: number, row: number, col: number }>}
 */
export function computeInventoryGrid(items, opts = {}) {
  const cols = opts.cols ?? 16
  const cellX = opts.cellX ?? 0.92
  const cellY = opts.cellY ?? 0.92
  const originY = opts.originY ?? 2.2

  const orderIndex = new Map(CATEGORY_ORDER.map((c, idx) => [c, idx]))
  const sorted = [...items].sort((a, b) => {
    const ca = orderIndex.get(a.category) ?? 99
    const cb = orderIndex.get(b.category) ?? 99
    if (ca !== cb) return ca - cb
    return a.id.localeCompare(b.id)
  })

  const totalRows = Math.max(1, Math.ceil(sorted.length / cols))
  const startX = -((Math.min(cols, sorted.length) - 1) * cellX) / 2
  const startY = originY + ((totalRows - 1) * cellY) / 2

  const positions = new Map()
  for (let i = 0; i < sorted.length; i++) {
    const row = Math.floor(i / cols)
    const col = i % cols
    positions.set(sorted[i].id, {
      x: startX + col * cellX,
      y: startY - row * cellY,
      z: 0,
      row,
      col,
    })
  }
  return positions
}

export const INVENTORY_CAMERA = {
  id: 'inventory',
  label: '陈列',
  position: [0, 2.2, 22.8],
  target: [0, 2.0, 0],
}
