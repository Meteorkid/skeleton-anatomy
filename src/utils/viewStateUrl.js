// 视图状态 URL 序列化 / 反序列化（用于分享链接与本地书签导览）

const VALID_MODELS = new Set(['ct', 'bp3d', 'male', 'female'])
const VALID_VIEW_MODES = new Set(['normal', 'ghost', 'isolate', 'region'])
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

function sanitizeSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const snapshot = {}
  if (typeof raw.modelMode === 'string' && VALID_MODELS.has(raw.modelMode)) snapshot.modelMode = raw.modelMode
  if (raw.selectedBone === null || (typeof raw.selectedBone === 'string' && /^[a-z0-9_]+$/i.test(raw.selectedBone))) {
    snapshot.selectedBone = raw.selectedBone
  }
  if (typeof raw.viewMode === 'string' && VALID_VIEW_MODES.has(raw.viewMode)) snapshot.viewMode = raw.viewMode
  if (Array.isArray(raw.hiddenCategories)) {
    snapshot.hiddenCategories = raw.hiddenCategories.filter((c) => VALID_CATEGORIES.has(c)).slice(0, 10)
  }
  if (Array.isArray(raw.hiddenBoneIds)) {
    snapshot.hiddenBoneIds = raw.hiddenBoneIds.filter((id) => typeof id === 'string' && /^[a-z0-9_]+$/i.test(id)).slice(0, 210)
  }
  if (Array.isArray(raw.hiddenMultiKeys)) {
    snapshot.hiddenMultiKeys = raw.hiddenMultiKeys.filter((k) => typeof k === 'string').slice(0, 150)
  }
  if (raw.clipPlane && typeof raw.clipPlane === 'object' && VALID_AXES.has(raw.clipPlane.axis)) {
    snapshot.clipPlane = {
      axis: raw.clipPlane.axis,
      position: clamp(Number(raw.clipPlane.position), 0.02, 0.98),
      invert: Boolean(raw.clipPlane.invert),
    }
  }
  if (typeof raw.explodeFactor === 'number' && Number.isFinite(raw.explodeFactor)) {
    snapshot.explodeFactor = clamp(raw.explodeFactor, 0, 1)
  }
  if (typeof raw.inventoryMode === 'boolean') snapshot.inventoryMode = raw.inventoryMode
  if (typeof raw.showPins === 'boolean') snapshot.showPins = raw.showPins
  if (typeof raw.showCartilage === 'boolean') snapshot.showCartilage = raw.showCartilage
  if (
    raw.camera &&
    Array.isArray(raw.camera.position) && raw.camera.position.length === 3 &&
    Array.isArray(raw.camera.target) && raw.camera.target.length === 3 &&
    raw.camera.position.every((n) => typeof n === 'number' && Number.isFinite(n)) &&
    raw.camera.target.every((n) => typeof n === 'number' && Number.isFinite(n))
  ) {
    snapshot.camera = {
      position: raw.camera.position.map((v) => clamp(round2(v), -60, 60)),
      target: raw.camera.target.map((v) => clamp(round2(v), -60, 60)),
    }
  }
  return Object.keys(snapshot).length > 0 ? snapshot : null
}

// 校验导入的书签导览 JSON 数组
export function validateBookmarksPayload(raw) {
  if (!Array.isArray(raw)) return []
  const out = []
  for (const item of raw) {
    if (out.length >= 24) break
    if (!item || typeof item !== 'object') continue
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, 40) : ''
    const snapshot = sanitizeSnapshot(item.snapshot)
    if (!name || !snapshot) continue
    out.push({
      id: typeof item.id === 'string' && item.id.trim()
        ? item.id.trim().slice(0, 48)
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
      snapshot,
    })
  }
  return out
}

// 预置 5 站教学导览路线（点击“加载示范导览”后写入书签，用户可自由删改导出）
export function buildStarterTourViews(isZh = true) {
  const now = Date.now()
  return [
    {
      id: 'tour_overview',
      name: isZh ? '1. 全身概览' : '1. Full Overview',
      createdAt: now,
      snapshot: { modelMode: 'ct', selectedBone: null, viewMode: 'normal', showPins: false, camera: { position: [0, 2.5, 11.8], target: [0, 2.2, 0] } },
    },
    {
      id: 'tour_skull_pterion',
      name: isZh ? '2. 颅骨与翼点' : '2. Skull & Pterion',
      createdAt: now + 1,
      snapshot: { modelMode: 'bp3d', selectedBone: 'sphenoid', viewMode: 'ghost', showPins: true, camera: { position: [2.4, 5.9, 1.5], target: [0.05, 5.75, 0.25] } },
    },
    {
      id: 'tour_sternum_thorax',
      name: isZh ? '3. 胸骨角与胸廓' : '3. Sternal Angle & Thorax',
      createdAt: now + 2,
      snapshot: { modelMode: 'ct', selectedBone: 'sternum', viewMode: 'normal', showPins: true, camera: { position: [0.6, 4.9, 3.6], target: [0, 4.7, 0.35] } },
    },
    {
      id: 'tour_pelvis_femur',
      name: isZh ? '4. 髋臼与股骨颈' : '4. Hip & Femoral Neck',
      createdAt: now + 3,
      snapshot: { modelMode: 'ct', selectedBone: 'femur_l', viewMode: 'ghost', showPins: true, camera: { position: [1.8, 2.75, 3.1], target: [0.35, 2.45, 0] } },
    },
    {
      id: 'tour_knee_landmarks',
      name: isZh ? '5. 膝关节骨性标志' : '5. Knee Landmarks',
      createdAt: now + 4,
      snapshot: { modelMode: 'ct', selectedBone: 'tibia_l', viewMode: 'normal', showPins: true, camera: { position: [1.3, 0.55, 2.6], target: [0.35, 0.45, 0] } },
    },
  ]
}

// 4 条面向医学生与医师的专科临床导览路线
export const CLINICAL_TOUR_TRACKS = [
  { id: 'overview', labelZh: '概览', labelEn: 'General' },
  { id: 'ortho', labelZh: '骨科急诊', labelEn: 'Trauma' },
  { id: 'spine', labelZh: '脊柱神经', labelEn: 'Spine' },
  { id: 'skull_base', labelZh: '颅底孔裂', labelEn: 'Skull Base' },
]

export function buildTourTrackViews(trackId = 'overview', isZh = true) {
  if (trackId === 'overview') return buildStarterTourViews(isZh)
  const now = Date.now()
  if (trackId === 'ortho') {
    return [
      { id: 'ortho_humerus', name: isZh ? '1. 肱骨干与桡神经沟' : '1. Humerus & Radial Groove', createdAt: now, snapshot: { modelMode: 'ct', selectedBone: 'humerus_l', viewMode: 'ghost', showPins: true, camera: { position: [1.9, 4.4, 2.2], target: [0.85, 4.2, 0] } } },
      { id: 'ortho_scaphoid', name: isZh ? '2. 腕舟骨与月骨' : '2. Scaphoid & Lunate', createdAt: now + 1, snapshot: { modelMode: 'ct', selectedBone: 'scaphoid_l', viewMode: 'ghost', showPins: false, camera: { position: [2.2, 2.6, 1.5], target: [1.35, 2.55, 0.25] } } },
      { id: 'ortho_femur', name: isZh ? '3. 股骨颈 (Garden)' : '3. Femoral Neck (Garden)', createdAt: now + 2, snapshot: { modelMode: 'ct', selectedBone: 'femur_l', viewMode: 'ghost', showPins: true, camera: { position: [1.8, 2.75, 3.1], target: [0.35, 2.45, 0] } } },
      { id: 'ortho_fibula', name: isZh ? '4. 腓骨颈与踝' : '4. Fibular Neck & Ankle', createdAt: now + 3, snapshot: { modelMode: 'ct', selectedBone: 'fibula_l', viewMode: 'ghost', showPins: true, camera: { position: [2.0, -0.3, 2.8], target: [0.4, -0.5, 0] } } },
      { id: 'ortho_mt5', name: isZh ? '5. 跟骨与 Jones 骨折区' : '5. Calcaneus & Jones Zone', createdAt: now + 4, snapshot: { modelMode: 'ct', selectedBone: 'mt5_l', viewMode: 'ghost', showPins: false, camera: { position: [1.4, -1.5, 1.5], target: [0.35, -1.72, 0.15] } } },
    ]
  }
  if (trackId === 'spine') {
    return [
      { id: 'spine_c12', name: isZh ? '1. C1/C2 寰枢椎' : '1. C1/C2 Atlas-Axis', createdAt: now, snapshot: { modelMode: 'bp3d', selectedBone: 'c2_axis', viewMode: 'ghost', showPins: false, camera: { position: [1.4, 5.55, -1.8], target: [0, 5.4, 0] } } },
      { id: 'spine_c7', name: isZh ? '2. C7 隆椎标志' : '2. C7 Vertebra Prominens', createdAt: now + 1, snapshot: { modelMode: 'ct', selectedBone: 'c7', viewMode: 'ghost', showPins: false, camera: { position: [1.3, 5.2, -2.0], target: [0, 5.05, 0] } } },
      { id: 'spine_t12', name: isZh ? '3. T12 胸腰移行' : '3. T12 Junction', createdAt: now + 2, snapshot: { modelMode: 'ct', selectedBone: 't12', viewMode: 'ghost', showPins: false, camera: { position: [1.5, 3.85, -2.3], target: [0, 3.7, 0] } } },
      { id: 'spine_l4', name: isZh ? '4. L4 Tuffier 线/腰穿' : '4. L4 Tuffier Line / LP', createdAt: now + 3, snapshot: { modelMode: 'ct', selectedBone: 'l4', viewMode: 'ghost', showPins: false, camera: { position: [1.5, 3.15, -2.2], target: [0, 3.05, 0] } } },
      { id: 'spine_sacrum', name: isZh ? '5. 骶管裂孔' : '5. Sacral Hiatus', createdAt: now + 4, snapshot: { modelMode: 'ct', selectedBone: 'sacrum', viewMode: 'ghost', showPins: false, camera: { position: [1.2, 2.55, -2.5], target: [0, 2.45, 0] } } },
    ]
  }
  return [
    { id: 'sb_ethmoid', name: isZh ? '1. 筛板 (CN I)' : '1. Cribriform (CN I)', createdAt: now, snapshot: { modelMode: 'bp3d', selectedBone: 'ethmoid', viewMode: 'isolate', showPins: false, camera: { position: [0.9, 6.2, 1.3], target: [0, 5.8, 0.25] } } },
    { id: 'sb_sphenoid', name: isZh ? '2. 蝶骨 (CN II–VI)' : '2. Sphenoid (CN II–VI)', createdAt: now + 1, snapshot: { modelMode: 'bp3d', selectedBone: 'sphenoid', viewMode: 'ghost', showPins: true, camera: { position: [1.9, 5.95, 1.4], target: [0, 5.75, 0.2] } } },
    { id: 'sb_temporal', name: isZh ? '3. 颞骨岩部/翼点' : '3. Temporal / Pterion', createdAt: now + 2, snapshot: { modelMode: 'bp3d', selectedBone: 'temporal_l', viewMode: 'ghost', showPins: true, camera: { position: [2.2, 5.85, 0.4], target: [0.25, 5.75, 0.1] } } },
    { id: 'sb_occipital', name: isZh ? '4. 枕骨大孔' : '4. Foramen Magnum', createdAt: now + 3, snapshot: { modelMode: 'bp3d', selectedBone: 'occipital', viewMode: 'ghost', showPins: false, camera: { position: [0.9, 5.2, -2.0], target: [0, 5.6, -0.2] } } },
  ]
}
