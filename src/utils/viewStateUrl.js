// 视图状态 URL 序列化 / 反序列化（用于分享链接与本地书签导览）

const VALID_MODELS = new Set(['ct', 'bp3d', 'male', 'female'])
const VALID_VIEW_MODES = new Set(['normal', 'ghost', 'isolate'])
const VALID_AXES = new Set(['none', 'x', 'y', 'z'])
const VALID_CATEGORIES = new Set(['skull', 'vertebrae', 'thorax', 'upper_limb', 'lower_limb', 'ear_ossicles'])

function round2(n) {
  return Math.round(n * 100) / 100
}

function clamp(n, min, max) {
  if (!Number.isFinite(n)) return min
  return Math.max(min, Math.min(max, n))
}

function parseList(raw, maxLen = 250) {
  if (!raw || typeof raw !== 'string') return []
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, maxLen)
}

function parseVec3(raw) {
  if (!raw || typeof raw !== 'string') return null
  const parts = raw.split(',').map(Number)
  if (parts.length !== 3 || parts.some((v) => !Number.isFinite(v))) return null
  return parts.map((v) => clamp(round2(v), -60, 60))
}

export function encodeViewState(state, cameraPose = null) {
  const params = new URLSearchParams()
  if (VALID_MODELS.has(state.modelMode) && state.modelMode !== 'ct') {
    params.set('m', state.modelMode)
  }
  if (state.selectedBone && typeof state.selectedBone === 'string') {
    params.set('b', state.selectedBone)
  }
  if (VALID_VIEW_MODES.has(state.viewMode) && state.viewMode !== 'normal') {
    params.set('vm', state.viewMode)
  }
  if (Array.isArray(state.hiddenCategories) && state.hiddenCategories.length > 0) {
    params.set('hc', state.hiddenCategories.filter((c) => VALID_CATEGORIES.has(c)).join(','))
  }
  if (Array.isArray(state.hiddenBoneIds) && state.hiddenBoneIds.length > 0) {
    params.set('hb', state.hiddenBoneIds.slice(0, 210).join(','))
  }
  if (Array.isArray(state.hiddenMultiKeys) && state.hiddenMultiKeys.length > 0) {
    params.set('hm', state.hiddenMultiKeys.slice(0, 150).join(','))
  }
  if (state.clipPlane && VALID_AXES.has(state.clipPlane.axis) && state.clipPlane.axis !== 'none') {
    const pos = clamp(round2(state.clipPlane.position), 0.02, 0.98)
    params.set('cp', `${state.clipPlane.axis}:${pos}:${state.clipPlane.invert ? 1 : 0}`)
  }
  if (Number.isFinite(state.explodeFactor) && state.explodeFactor > 0.005) {
    params.set('ex', String(clamp(round2(state.explodeFactor), 0, 1)))
  }
  if (state.inventoryMode) {
    params.set('inv', '1')
  }
  if (state.showPins) {
    params.set('pin', '1')
  }
  if (state.showCartilage === false) {
    params.set('cart', '0')
  }
  if (cameraPose?.position?.length === 3 && cameraPose?.target?.length === 3) {
    params.set('cam', `${cameraPose.position.map(round2).join(',')}|${cameraPose.target.map(round2).join(',')}`)
  }
  return params.toString()
}

export function decodeViewState(searchString) {
  const raw = typeof searchString === 'string'
    ? searchString.replace(/^\?/, '')
    : ''
  if (!raw) return null
  const params = new URLSearchParams(raw)
  const snapshot = {}

  const m = params.get('m')
  if (m && VALID_MODELS.has(m)) snapshot.modelMode = m

  const b = params.get('b')
  if (b && /^[a-z0-9_]+$/i.test(b)) snapshot.selectedBone = b

  const vm = params.get('vm')
  if (vm && VALID_VIEW_MODES.has(vm)) snapshot.viewMode = vm

  const hc = parseList(params.get('hc'), 10).filter((c) => VALID_CATEGORIES.has(c))
  if (hc.length > 0) snapshot.hiddenCategories = hc

  const hb = parseList(params.get('hb'), 210).filter((id) => /^[a-z0-9_]+$/i.test(id))
  if (hb.length > 0) snapshot.hiddenBoneIds = hb

  const hm = parseList(params.get('hm'), 150)
  if (hm.length > 0) snapshot.hiddenMultiKeys = hm

  const cp = params.get('cp')
  if (cp) {
    const [axis, posStr, invStr] = cp.split(':')
    if (VALID_AXES.has(axis) && axis !== 'none') {
      snapshot.clipPlane = {
        axis,
        position: clamp(Number(posStr), 0.02, 0.98),
        invert: invStr === '1',
      }
    }
  }

  const ex = params.get('ex')
  if (ex !== null) {
    const val = Number(ex)
    if (Number.isFinite(val)) snapshot.explodeFactor = clamp(val, 0, 1)
  }

  if (params.get('inv') === '1') snapshot.inventoryMode = true
  if (params.get('pin') === '1') snapshot.showPins = true
  if (params.get('cart') === '0') snapshot.showCartilage = false

  const cam = params.get('cam')
  if (cam && cam.includes('|')) {
    const [posRaw, tgtRaw] = cam.split('|')
    const position = parseVec3(posRaw)
    const target = parseVec3(tgtRaw)
    if (position && target) snapshot.camera = { position, target }
  }

  return Object.keys(snapshot).length > 0 ? snapshot : null
}

export function buildShareUrl(baseHref, state, cameraPose = null) {
  const qs = encodeViewState(state, cameraPose)
  try {
    const url = new URL(baseHref)
    url.search = qs
    return url.toString()
  } catch {
    return qs ? `?${qs}` : ''
  }
}
