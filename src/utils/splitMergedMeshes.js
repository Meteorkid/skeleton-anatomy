// 纯数组几何拆分工具：在零改动第三方 GLB 的前提下，按明显 Y 轴空隙将合并网格（如 larynx 与肋软骨）拆为独立上下两部分
// 仅在检测到显著空隙且无三角形跨隙时返回拆分结果，否则返回 null（安全回退）。

function buildCompactPart(positions, normals, indices, triIndices) {
  const vertexCount = positions.length / 3
  const remap = new Int32Array(vertexCount)
  remap.fill(-1)

  const outPos = []
  const outNorm = normals ? [] : null
  const outIdx = []

  for (const t of triIndices) {
    const base = t * 3
    for (let k = 0; k < 3; k++) {
      const oldIdx = indices ? indices[base + k] : base + k
      let newIdx = remap[oldIdx]
      if (newIdx === -1) {
        newIdx = outPos.length / 3
        remap[oldIdx] = newIdx
        const pBase = oldIdx * 3
        outPos.push(positions[pBase], positions[pBase + 1], positions[pBase + 2])
        if (outNorm) outNorm.push(normals[pBase], normals[pBase + 1], normals[pBase + 2])
      }
      outIdx.push(newIdx)
    }
  }

  return {
    positions: new Float32Array(outPos),
    normals: outNorm ? new Float32Array(outNorm) : null,
    indices: outPos.length / 3 > 65535 ? new Uint32Array(outIdx) : new Uint16Array(outIdx),
    triangleCount: triIndices.length,
  }
}

export function splitGeometryByYGap(positions, normals = null, indices = null, minGapRatio = 0.12) {
  if (!positions || positions.length < 9) return null
  const vertexCount = positions.length / 3
  const triCount = indices ? Math.floor(indices.length / 3) : Math.floor(vertexCount / 3)
  if (triCount < 2) return null

  const ys = new Float32Array(vertexCount)
  for (let i = 0; i < vertexCount; i++) ys[i] = positions[i * 3 + 1]
  ys.sort()

  const minY = ys[0]
  const maxY = ys[ys.length - 1]
  const spanY = maxY - minY
  if (spanY <= 0) return null

  let maxGap = 0
  let gapLo = minY
  let gapHi = minY
  for (let i = 1; i < vertexCount; i++) {
    const gap = ys[i] - ys[i - 1]
    if (gap > maxGap) {
      maxGap = gap
      gapLo = ys[i - 1]
      gapHi = ys[i]
    }
  }

  if (maxGap < spanY * minGapRatio) return null
  const splitY = (gapLo + gapHi) / 2

  const upperTris = []
  const lowerTris = []
  for (let t = 0; t < triCount; t++) {
    const base = t * 3
    const ia = indices ? indices[base] : base
    const ib = indices ? indices[base + 1] : base + 1
    const ic = indices ? indices[base + 2] : base + 2
    const above =
      (positions[ia * 3 + 1] > splitY ? 1 : 0) +
      (positions[ib * 3 + 1] > splitY ? 1 : 0) +
      (positions[ic * 3 + 1] > splitY ? 1 : 0)
    if (above === 3) upperTris.push(t)
    else if (above === 0) lowerTris.push(t)
    else return null // 有三角形跨越空隙，拒绝强行撕裂网格
  }

  if (upperTris.length === 0 || lowerTris.length === 0) return null

  return {
    splitY,
    gapRatio: maxGap / spanY,
    upper: buildCompactPart(positions, normals, indices, upperTris),
    lower: buildCompactPart(positions, normals, indices, lowerTris),
  }
}
