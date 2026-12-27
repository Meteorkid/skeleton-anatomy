// 3D 空间测量（近似成人参考身高换算）与个人学习笔记导入校验工具（Node 可直测）

export const REFERENCE_ADULT_HEIGHT_CM = 170
export const NORMALIZED_MODEL_HEIGHT_UNITS = 8.2
export const SCENE_UNITS_TO_CM = REFERENCE_ADULT_HEIGHT_CM / NORMALIZED_MODEL_HEIGHT_UNITS

export function computeDistanceUnits(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== 3 || b.length !== 3) return null
  const dx = a[0] - b[0]
  const dy = a[1] - b[1]
  const dz = a[2] - b[2]
  const dist = Math.hypot(dx, dy, dz)
  return Number.isFinite(dist) ? dist : null
}

export function computeDistanceCm(a, b, unitsToCm = SCENE_UNITS_TO_CM) {
  const units = computeDistanceUnits(a, b)
  if (units === null) return null
  return units * unitsToCm
}

// 计算 ∠ABC（b 为顶点）夹角，返回 [0, 180] 度
export function computeAngleDeg(a, b, c) {
  if (
    !Array.isArray(a) || !Array.isArray(b) || !Array.isArray(c) ||
    a.length !== 3 || b.length !== 3 || c.length !== 3
  ) {
    return null
  }
  const v1x = a[0] - b[0]
  const v1y = a[1] - b[1]
  const v1z = a[2] - b[2]
  const v2x = c[0] - b[0]
  const v2y = c[1] - b[1]
  const v2z = c[2] - b[2]
  const len1 = Math.hypot(v1x, v1y, v1z)
  const len2 = Math.hypot(v2x, v2y, v2z)
  if (len1 < 1e-6 || len2 < 1e-6) return null
  const cosTheta = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y + v1z * v2z) / (len1 * len2)))
  const deg = (Math.acos(cosTheta) * 180) / Math.PI
  return Number.isFinite(deg) ? deg : null
}

const SAFE_BONE_KEY = /^[a-z0-9_]+$/i
const MAX_NOTE_LENGTH = 2000
const MAX_NOTES_COUNT = 300

export function validateBoneNotesPayload(raw, validBoneIds = null) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const result = {}
  let count = 0
  for (const [key, value] of Object.entries(raw)) {
    if (count >= MAX_NOTES_COUNT) break
    if (!SAFE_BONE_KEY.test(key)) continue
    if (validBoneIds && !validBoneIds.has(key)) continue
    if (typeof value !== 'string') continue
    const trimmed = value.trim().slice(0, MAX_NOTE_LENGTH)
    if (!trimmed) continue
    result[key] = trimmed
    count++
  }
  return result
}
