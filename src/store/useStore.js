import { create } from 'zustand'
import { bones, getBonesByCategory } from '../data/boneData.js'
import {
  CLINICAL_QUIZ_BONE_IDS,
  RELATION_QUIZ_BONE_IDS,
  getArticulatingBoneIds,
} from '../data/boneAnatomyMeta.js'
import { DEFAULT_CAMERA, MESH_BACKED_BONE_IDS } from '../utils/meshBoneMap.js'
import { INVENTORY_CAMERA } from '../utils/inventoryLayout.js'
import { getDueBoneIds, gradeSrsCard, migrateWrongListToSrs, validateStudyProgressPayload } from '../utils/srsEngine.js'
import { SYSTEM_PRESETS, computeMultiPartCameraPose } from '../data/multiSystemCatalog.js'
import { getMultiClinicalQuestion } from '../data/clinicalAtlasData.js'
import { validateBoneNotesPayload } from '../utils/geometryMeasure.js'
import { OSTEOLOGY_PINS } from '../data/osteologyPins.js'
import { buildStarterTourViews, buildTourTrackViews, validateBookmarksPayload } from '../utils/viewStateUrl.js'

const VALID_BONE_ID_SET = new Set(bones.map((b) => b.id))

const hasStorage = typeof localStorage !== 'undefined'

function readStorage(key, fallback) {
  if (!hasStorage) return fallback
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  if (!hasStorage) return
  try {
    localStorage.setItem(key, value)
  } catch {
    // 忽略无痕模式或配额限制
  }
}

const savedTheme = readStorage('theme', 'dark')

function loadSavedScore() {
  try {
    const parsed = JSON.parse(readStorage('quizScore', '{}'))
    return {
      correct: Number(parsed.correct) || 0,
      total: Number(parsed.total) || 0,
    }
  } catch {
    return { correct: 0, total: 0 }
  }
}

function loadWrongList() {
  try {
    const parsed = JSON.parse(readStorage('quizWrongList', '[]'))
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

function loadMultiWrongList() {
  try {
    const parsed = JSON.parse(readStorage('multiQuizWrongList', '[]'))
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string' && /^[a-z0-9_]+$/i.test(id)) : []
  } catch {
    return []
  }
}

function loadSrsMap(wrongList) {
  try {
    const parsed = JSON.parse(readStorage('quizSrsMap', '{}'))
    const safe = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
    return migrateWrongListToSrs(safe, wrongList)
  } catch {
    return migrateWrongListToSrs({}, wrongList)
  }
}

function loadSavedViews() {
  try {
    const parsed = JSON.parse(readStorage('savedViews', '[]'))
    return Array.isArray(parsed)
      ? parsed.filter((v) => v && typeof v.id === 'string' && typeof v.name === 'string' && v.snapshot)
      : []
  } catch {
    return []
  }
}

function loadBoneNotes() {
  try {
    const parsed = JSON.parse(readStorage('boneNotes', '{}'))
    return validateBoneNotesPayload(parsed, VALID_BONE_ID_SET)
  } catch {
    return {}
  }
}

const savedScore = loadSavedScore()
const savedWrongList = loadWrongList()
const savedMultiWrongList = loadMultiWrongList()
const savedSrsMap = loadSrsMap(savedWrongList)
const savedViewsList = loadSavedViews()
const savedBoneNotes = loadBoneNotes()

const DEFAULT_CLIP_PLANE = { axis: 'none', position: 0.5, invert: false }
const MAX_HISTORY = 40

const DEFAULT_SYSTEM_STATES = {
  skin: { visible: true, opacity: 0.16 },
  skeleton: { visible: true, opacity: 1 },
  muscles: { visible: false, opacity: 0.72 },
  organs: { visible: true, opacity: 0.95 },
  vessels: { visible: true, opacity: 0.9 },
  nerves: { visible: true, opacity: 0.95 },
}

function captureHistoryEntry(state) {
  return {
    viewMode: state.viewMode,
    explodeFactor: state.explodeFactor,
    clipPlane: { ...state.clipPlane },
    hiddenCategories: [...state.hiddenCategories],
    hiddenBoneIds: [...state.hiddenBoneIds],
    hiddenMultiKeys: [...state.hiddenMultiKeys],
    showCartilage: state.showCartilage,
  }
}

function pushHistory(state) {
  const past = [...state.historyPast, captureHistoryEntry(state)]
  if (past.length > MAX_HISTORY) past.splice(0, past.length - MAX_HISTORY)
  return { historyPast: past, historyFuture: [] }
}

function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// 根据测验模式与范围筛选候选骨骼（支持 due 间隔重复待复习队列）
export function getQuizPool(scope = 'mesh', wrongList = [], modeType = 'identify', srsMap = {}) {
  if (modeType === 'clinical') {
    const clinicalSet = new Set(CLINICAL_QUIZ_BONE_IDS)
    const base = scope === 'wrong'
      ? bones.filter((b) => wrongList.includes(b.id) && clinicalSet.has(b.id))
      : scope === 'due'
        ? bones.filter((b) => getDueBoneIds(srsMap).includes(b.id) && clinicalSet.has(b.id))
        : bones.filter((b) => clinicalSet.has(b.id))
    return base.length ? base : bones.filter((b) => clinicalSet.has(b.id))
  }
  if (modeType === 'relation') {
    const relSet = new Set(RELATION_QUIZ_BONE_IDS)
    const dueSet = new Set(getDueBoneIds(srsMap))
    const scoped = scope === 'wrong'
      ? bones.filter((b) => wrongList.includes(b.id) && relSet.has(b.id))
      : scope === 'due'
        ? bones.filter((b) => dueSet.has(b.id) && relSet.has(b.id))
        : scope === 'all'
          ? bones.filter((b) => relSet.has(b.id))
          : scope === 'mesh'
            ? bones.filter((b) => MESH_BACKED_BONE_IDS.has(b.id) && relSet.has(b.id))
            : getBonesByCategory(scope).filter((b) => relSet.has(b.id))
    return scoped.length ? scoped : bones.filter((b) => relSet.has(b.id))
  }
  if (scope === 'due') {
    const dueSet = new Set(getDueBoneIds(srsMap))
    return bones.filter((b) => dueSet.has(b.id))
  }
  if (scope === 'wrong') {
    const set = new Set(wrongList)
    return bones.filter((b) => set.has(b.id))
  }
  if (scope === 'all') return bones
  if (scope === 'mesh') return bones.filter((b) => MESH_BACKED_BONE_IDS.has(b.id))
  return getBonesByCategory(scope)
}

function pickQuizBoneId(scope = 'mesh', excludeId = null, wrongList = [], modeType = 'identify', srsMap = {}) {
  let pool = getQuizPool(scope, wrongList, modeType, srsMap)
  if (pool.length === 0) pool = getQuizPool('mesh', [], modeType, srsMap)
  if (pool.length === 0) return bones[0].id
  if (pool.length === 1) return pool[0].id
  let picked = pool[Math.floor(Math.random() * pool.length)].id
  let tries = 0
  while (picked === excludeId && tries < 6) {
    picked = pool[Math.floor(Math.random() * pool.length)].id
    tries++
  }
  return picked
}

function pickQuizPinId(excludeId = null) {
  if (OSTEOLOGY_PINS.length === 0) return null
  if (OSTEOLOGY_PINS.length === 1) return OSTEOLOGY_PINS[0].id
  let picked = OSTEOLOGY_PINS[Math.floor(Math.random() * OSTEOLOGY_PINS.length)].id
  let tries = 0
  while (picked === excludeId && tries < 6) {
    picked = OSTEOLOGY_PINS[Math.floor(Math.random() * OSTEOLOGY_PINS.length)].id
    tries++
  }
  return picked
}

function pickMultiQuizRound(parts, systemFilter = 'all', excludeKey = null, modeType = 'identify', wrongList = [], forcedKey = null) {
  const usable = (Array.isArray(parts) ? parts : []).filter((p) => p && p.system !== 'skin')
  if (usable.length === 0) return { targetKey: null, options: [] }
  const modeBase = modeType === 'clinical'
    ? usable.filter((p) => Boolean(getMultiClinicalQuestion(p.key)))
    : usable
  const basePool = modeBase.length > 0 ? modeBase : usable
  let scoped = basePool
  if (systemFilter === 'wrong') {
    const wrongSet = new Set(wrongList)
    const matchedWrong = basePool.filter((p) => wrongSet.has(p.key))
    if (matchedWrong.length > 0) scoped = matchedWrong
  } else if (systemFilter && systemFilter !== 'all') {
    const matchedSys = basePool.filter((p) => p.system === systemFilter)
    if (matchedSys.length > 0) scoped = matchedSys
  }
  let target = forcedKey ? usable.find((p) => p.key === forcedKey) : null
  if (!target) {
    target = scoped[Math.floor(Math.random() * scoped.length)]
    let tries = 0
    while (scoped.length > 1 && target.key === excludeKey && tries < 6) {
      target = scoped[Math.floor(Math.random() * scoped.length)]
      tries++
    }
  }
  const sameSys = shuffle(usable.filter((p) => p.key !== target.key && p.system === target.system))
  const otherSys = shuffle(usable.filter((p) => p.key !== target.key && p.system !== target.system))
  const distractors = [...sameSys, ...otherSys].slice(0, 3).map((p) => p.key)
  return {
    targetKey: target.key,
    options: shuffle([target.key, ...distractors]),
    targetSystem: target.system,
    targetBounds: target.bounds || null,
  }
}

function buildMultiQuizCamera(modeType, targetKey, targetBounds) {
  if (modeType === 'identify' && targetBounds) {
    const pose = computeMultiPartCameraPose(targetKey, targetBounds)
    if (pose) return { ...pose, key: ++presetCounter }
  }
  return { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter }
}

export function buildQuizRound(targetId, scope = 'mesh', wrongList = [], modeType = 'identify', srsMap = {}) {
  if (modeType === 'relation') {
    const neighbors = getArticulatingBoneIds(targetId)
    if (neighbors.length === 0) {
      return { correctOptionId: targetId, options: buildQuizOptions(targetId, scope, wrongList, srsMap) }
    }
    const answerId = neighbors[Math.floor(Math.random() * neighbors.length)]
    const neighborSet = new Set([targetId, ...neighbors])
    const nonNeighbors = shuffle(
      bones.filter((b) => !neighborSet.has(b.id) && MESH_BACKED_BONE_IDS.has(b.id))
    )
    const options = shuffle([answerId, ...nonNeighbors.slice(0, 3).map((b) => b.id)])
    return { correctOptionId: answerId, options }
  }
  if (modeType === 'clinical') {
    const target = bones.find((b) => b.id === targetId)
    const clinicalPool = CLINICAL_QUIZ_BONE_IDS.filter((id) => id !== targetId)
    const sameCat = shuffle(
      clinicalPool.filter((id) => bones.find((b) => b.id === id)?.category === target?.category)
    )
    const otherCat = shuffle(clinicalPool.filter((id) => !sameCat.includes(id)))
    const distractors = [...sameCat, ...otherCat].slice(0, 3)
    return { correctOptionId: targetId, options: shuffle([targetId, ...distractors]) }
  }
  return { correctOptionId: targetId, options: buildQuizOptions(targetId, scope, wrongList, srsMap) }
}

export function buildQuizOptions(targetId, scope = 'mesh', wrongList = [], srsMap = {}) {
  const target = bones.find((b) => b.id === targetId)
  if (!target) return []
  const basePool = scope === 'wrong' || scope === 'due'
    ? getQuizPool('mesh')
    : getQuizPool(scope, wrongList, 'identify', srsMap)
  const sameCategory = basePool.filter((b) => b.id !== targetId && b.category === target.category)
  const fallbackPool = basePool.filter((b) => b.id !== targetId && b.category !== target.category)
  const globalFallback = bones.filter((b) => b.id !== targetId && !basePool.some((p) => p.id === b.id))

  const distractors = []
  const takeRandom = (arr) => {
    const copy = shuffle(arr)
    while (distractors.length < 3 && copy.length > 0) {
      distractors.push(copy.shift().id)
    }
  }
  takeRandom(sameCategory)
  takeRandom(fallbackPool)
  takeRandom(globalFallback)
  return shuffle([targetId, ...distractors])
}

let presetCounter = 0

const useStore = create((set, get) => ({
  // 模型模式：'ct' (183 CT) | 'bp3d' (242 精细骨骼+软骨/椎间盘) | 'male' | 'female'
  modelMode: 'ct',
  showCartilage: true,
  selectedExtra: null,
  systemStates: DEFAULT_SYSTEM_STATES,
  multiParts: [],
  selectedMultiPart: null,

  // 骨骼选择与侧栏视图
  selectedBone: null,
  hoveredBone: null,
  hoveredLabel: null,
  searchQuery: '',
  activeCategory: 'all',
  sidebarViewMode: 'flat', // 'flat' | 'tree'

  // 3D 骨性标志大头针（Landmark Pins）
  showPins: false,
  selectedPinId: null,

  // 视图控制与虚拟解剖逐层隐藏
  viewMode: 'normal', // 'normal' | 'ghost' | 'isolate'
  explodeFactor: 0, // 0 ~ 1
  inventoryMode: false, // 无重叠陈列视图
  showArticulations: true, // 选中骨骼时联动高亮相邻关节骨
  clipPlane: DEFAULT_CLIP_PLANE,
  hiddenCategories: [],
  hiddenBoneIds: [],
  hiddenMultiKeys: [],

  // 撤销/重做栈
  historyPast: [],
  historyFuture: [],

  // 本地收藏视图（书签/导览）与截图触发器
  savedViews: savedViewsList,
  captureRequestSeq: 0,

  // 3D 测量（测距/测角）、演示转盘、右键菜单与个人学习笔记
  measureMode: 'off', // 'off' | 'distance' | 'angle'
  measurePoints: [], // [{ p: [x, y, z], label: '' }]
  presentMode: false,
  presentAutoRotate: true,
  contextMenu: null,
  boneNotes: savedBoneNotes,
  noteFocusSeq: 0,

  // 相机飞行动画
  flyToTarget: null,
  cameraPreset: null,

  // 主题
  theme: savedTheme,
  toggleTheme: () => set((state) => {
    const next = state.theme === 'dark' ? 'light' : 'dark'
    writeStorage('theme', next)
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', next)
    }
    return { theme: next }
  }),

  // 移动端面板
  sidebarOpen: false,
  infoPanelOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen, infoPanelOpen: false })),
  toggleInfoPanel: () => set((s) => ({ infoPanelOpen: !s.infoPanelOpen, sidebarOpen: false })),
  closePanels: () => set({ sidebarOpen: false, infoPanelOpen: false }),

  // 五模式测验 + SRS 间隔重复
  quizMode: false,
  quizModeType: 'identify',
  quizInputMode: 'choice', // 'choice' | 'text'
  quizScope: 'mesh', // 'mesh' | 'all' | 'wrong' | 'due' | categoryId
  quizBone: null,
  quizPinId: null,
  quizWrongPinId: null,
  quizCorrectOptionId: null,
  quizOptions: [],
  quizAnswer: '',
  quizResult: null, // 'correct' | 'wrong' | null
  quizWrongBone: null,
  quizWrongList: savedWrongList,
  quizSrsMap: savedSrsMap,
  quizStreak: 0,
  quizScore: savedScore,

  // 多系统互动测验（男/女模型：肌肉/器官/血管/神经/骨骼三模式 + 错题本）
  multiQuizModeType: 'identify', // 'identify' | 'find' | 'clinical'
  multiQuizSystem: 'all', // 'all' | 'wrong' | 'skeleton' | 'muscles' | 'organs' | 'vessels' | 'nerves'
  multiQuizTargetKey: null,
  multiQuizOptions: [],
  multiQuizResult: null, // 'correct' | 'wrong' | null
  multiQuizWrongKey: null,
  multiQuizWrongList: savedMultiWrongList,
  multiQuizScore: { correct: 0, total: 0 },
  multiQuizStreak: 0,

  setModelMode: (mode) => set((state) => {
    if (state.modelMode === mode) return state
    const isMulti = mode === 'male' || mode === 'female'
    return {
      modelMode: mode,
      selectedBone: null,
      selectedExtra: null,
      selectedMultiPart: null,
      selectedPinId: null,
      hoveredBone: null,
      hoveredLabel: null,
      multiParts: isMulti ? state.multiParts : [],
      searchQuery: '',
      viewMode: 'normal',
      explodeFactor: 0,
      inventoryMode: false,
      clipPlane: DEFAULT_CLIP_PLANE,
      hiddenBoneIds: [],
      hiddenMultiKeys: [],
      historyPast: [],
      historyFuture: [],
      measureMode: 'off',
      measurePoints: [],
      contextMenu: null,
      quizMode: false,
      quizModeType: state.quizModeType,
      quizBone: null,
      quizPinId: null,
      quizWrongPinId: null,
      quizResult: null,
      multiQuizTargetKey: null,
      multiQuizOptions: [],
      multiQuizResult: null,
      multiQuizWrongKey: null,
      flyToTarget: null,
      cameraPreset: { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter },
    }
  }),
  toggleShowCartilage: () => set((s) => ({ ...pushHistory(s), showCartilage: !s.showCartilage })),
  toggleShowPins: () => set((s) => ({ showPins: !s.showPins, selectedPinId: s.showPins ? null : s.selectedPinId })),
  setSelectedPinId: (id) => set((s) => ({ selectedPinId: s.selectedPinId === id ? null : id })),
  selectExtra: (extra) => set((state) => ({
    selectedExtra: state.selectedExtra?.id === extra?.id ? null : extra,
    selectedBone: null,
    selectedPinId: null,
  })),
  toggleSystemVisibility: (sysId) => set((state) => ({
    systemStates: {
      ...state.systemStates,
      [sysId]: {
        ...state.systemStates[sysId],
        visible: !state.systemStates[sysId]?.visible,
      },
    },
  })),
  setSystemOpacity: (sysId, opacity) => set((state) => ({
    systemStates: {
      ...state.systemStates,
      [sysId]: {
        ...state.systemStates[sysId],
        opacity: Math.max(0.05, Math.min(1, opacity)),
      },
    },
  })),
  applySystemPreset: (presetId) => {
    const preset = SYSTEM_PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    set({
      systemStates: Object.fromEntries(
        Object.entries(preset.states).map(([k, v]) => [k, { ...v }])
      ),
    })
  },
  setMultiParts: (parts) => set({ multiParts: parts }),
  selectMultiPart: (part) => set((state) => {
    const next = state.selectedMultiPart?.key === part?.key ? null : part
    return {
      selectedMultiPart: next,
      viewMode: next === null && state.viewMode === 'isolate' ? 'normal' : state.viewMode,
    }
  }),
  hydrateMultiPart: (part, shouldFly = false) => set((state) => {
    if (!part) return { selectedMultiPart: null }
    const pose = shouldFly && part.bounds ? computeMultiPartCameraPose(part.key, part.bounds) : null
    const sysCfg = state.systemStates[part.system]
    return {
      selectedMultiPart: part,
      systemStates: sysCfg && !sysCfg.visible
        ? { ...state.systemStates, [part.system]: { ...sysCfg, visible: true } }
        : state.systemStates,
      ...(pose ? { flyToTarget: null, cameraPreset: { ...pose, key: ++presetCounter } } : {}),
    }
  }),
  focusMultiPart: (keyOrPart) => set((state) => {
    const rawKey = typeof keyOrPart === 'string' ? keyOrPart : keyOrPart?.key
    if (!rawKey) return state
    const matched = state.multiParts.find((p) => p.key === rawKey) || (typeof keyOrPart === 'object' ? keyOrPart : null)
    if (!matched) return state
    const sysCfg = state.systemStates[matched.system]
    const pose = computeMultiPartCameraPose(matched.key, matched.bounds)
    return {
      selectedMultiPart: matched,
      systemStates: sysCfg && !sysCfg.visible
        ? { ...state.systemStates, [matched.system]: { ...sysCfg, visible: true } }
        : state.systemStates,
      flyToTarget: null,
      cameraPreset: pose
        ? { ...pose, key: ++presetCounter }
        : { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter },
    }
  }),
  setHoveredLabel: (info) => set({ hoveredLabel: info }),

  selectBone: (id) => set((state) => {
    const nextId = state.selectedBone === id ? null : id
    return {
      selectedBone: nextId,
      selectedExtra: nextId ? null : state.selectedExtra,
      selectedPinId: null,
      viewMode: nextId === null && state.viewMode === 'isolate' ? 'normal' : state.viewMode,
    }
  }),

  selectBoneAndFly: (id) => set((state) => {
    if (state.selectedBone === id) {
      return {
        selectedBone: null,
        selectedExtra: null,
        selectedPinId: null,
        viewMode: state.viewMode === 'isolate' ? 'normal' : state.viewMode,
      }
    }
    return {
      selectedBone: id,
      selectedExtra: null,
      selectedPinId: null,
      flyToTarget: state.inventoryMode ? null : id,
      cameraPreset: null,
    }
  }),

  focusBone: (id) => set({
    selectedBone: id,
    selectedExtra: null,
    selectedPinId: null,
    inventoryMode: false,
    flyToTarget: id,
    cameraPreset: null,
  }),

  // 跨模型双向联动：从 CT 骨骼直达多系统肌肉（开启肌肉图层），或从多系统肌肉返回 CT 骨骼
  jumpToMultiMuscle: (muscleKey, partsMeta = null) => set((state) => {
    if (!muscleKey) return state
    const targetMode = state.modelMode === 'female' ? 'female' : 'male'
    return {
      modelMode: targetMode,
      selectedBone: null,
      selectedExtra: null,
      selectedPinId: null,
      selectedMultiPart: partsMeta || { key: muscleKey, system: 'muscles', systemName: '肌肉系统', nameZh: muscleKey, nameEn: muscleKey },
      systemStates: {
        ...state.systemStates,
        muscles: { ...state.systemStates.muscles, visible: true, opacity: Math.max(state.systemStates.muscles?.opacity || 0.72, 0.8) },
      },
      viewMode: 'normal',
      explodeFactor: 0,
      inventoryMode: false,
      measureMode: 'off',
      measurePoints: [],
      contextMenu: null,
      quizMode: false,
      flyToTarget: null,
      cameraPreset: { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter },
    }
  }),
  jumpToSkeletonBone: (boneId) => set((state) => {
    if (!boneId) return state
    return {
      modelMode: state.modelMode === 'bp3d' ? 'bp3d' : 'ct',
      selectedBone: boneId,
      selectedExtra: null,
      selectedMultiPart: null,
      selectedPinId: null,
      inventoryMode: false,
      measureMode: 'off',
      measurePoints: [],
      contextMenu: null,
      flyToTarget: boneId,
      cameraPreset: null,
    }
  }),

  // 逐层剥离：隐藏当前选中的骨骼或多系统结构（支持撤销/重做）
  hideBone: (boneId) => set((state) => {
    if (!boneId || state.hiddenBoneIds.includes(boneId)) return state
    return {
      ...pushHistory(state),
      hiddenBoneIds: [...state.hiddenBoneIds, boneId],
      selectedBone: state.selectedBone === boneId ? null : state.selectedBone,
      selectedPinId: null,
      viewMode: state.selectedBone === boneId && state.viewMode === 'isolate' ? 'normal' : state.viewMode,
    }
  }),
  hideMultiPart: (key) => set((state) => {
    if (!key || state.hiddenMultiKeys.includes(key)) return state
    const wasSelected = state.selectedMultiPart?.key === key
    return {
      ...pushHistory(state),
      hiddenMultiKeys: [...state.hiddenMultiKeys, key],
      selectedMultiPart: wasSelected ? null : state.selectedMultiPart,
      viewMode: wasSelected && state.viewMode === 'isolate' ? 'normal' : state.viewMode,
    }
  }),
  unhideAll: () => set((state) => {
    if (state.hiddenBoneIds.length === 0 && state.hiddenMultiKeys.length === 0 && state.hiddenCategories.length === 0) {
      return state
    }
    return {
      ...pushHistory(state),
      hiddenBoneIds: [],
      hiddenMultiKeys: [],
      hiddenCategories: [],
    }
  }),
  undoViewAction: () => set((state) => {
    if (state.historyPast.length === 0) return state
    const previous = state.historyPast[state.historyPast.length - 1]
    const current = captureHistoryEntry(state)
    return {
      ...previous,
      historyPast: state.historyPast.slice(0, -1),
      historyFuture: [current, ...state.historyFuture].slice(0, MAX_HISTORY),
    }
  }),
  redoViewAction: () => set((state) => {
    if (state.historyFuture.length === 0) return state
    const next = state.historyFuture[0]
    const current = captureHistoryEntry(state)
    return {
      ...next,
      historyPast: [...state.historyPast, current].slice(-MAX_HISTORY),
      historyFuture: state.historyFuture.slice(1),
    }
  }),

  // 本地书签/导览
  saveViewBookmark: (name, snapshot) => set((state) => {
    const trimmed = (name || '').trim()
    if (!trimmed || !snapshot) return state
    const entry = {
      id: `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed.slice(0, 40),
      createdAt: Date.now(),
      snapshot,
    }
    const next = [entry, ...state.savedViews].slice(0, 24)
    writeStorage('savedViews', JSON.stringify(next))
    return { savedViews: next }
  }),
  deleteViewBookmark: (id) => set((state) => {
    const next = state.savedViews.filter((v) => v.id !== id)
    writeStorage('savedViews', JSON.stringify(next))
    return { savedViews: next }
  }),
  importViewBookmarks: (rawArray, mode = 'merge') => {
    const validated = validateBookmarksPayload(rawArray)
    if (validated.length === 0) return 0
    set((state) => {
      const merged = mode === 'replace'
        ? validated
        : [...validated, ...state.savedViews.filter((v) => !validated.some((n) => n.id === v.id))]
      const next = merged.slice(0, 24)
      writeStorage('savedViews', JSON.stringify(next))
      return { savedViews: next }
    })
    return validated.length
  },
  loadStarterTour: (isZh = true) => set(() => {
    const next = buildStarterTourViews(isZh)
    writeStorage('savedViews', JSON.stringify(next))
    return { savedViews: next }
  }),
  loadTourTrack: (trackId = 'overview', isZh = true) => set(() => {
    const next = buildTourTrackViews(trackId, isZh)
    writeStorage('savedViews', JSON.stringify(next))
    return { savedViews: next }
  }),
  applyViewSnapshot: (snapshot) => set((state) => {
    if (!snapshot || typeof snapshot !== 'object') return state
    const nextMode = snapshot.modelMode || state.modelMode
    const patch = {
      modelMode: nextMode,
      selectedBone: snapshot.selectedBone ?? null,
      selectedExtra: null,
      selectedMultiPart: null,
      selectedPinId: null,
      viewMode: snapshot.viewMode || 'normal',
      hiddenCategories: Array.isArray(snapshot.hiddenCategories) ? snapshot.hiddenCategories : [],
      hiddenBoneIds: Array.isArray(snapshot.hiddenBoneIds) ? snapshot.hiddenBoneIds : [],
      hiddenMultiKeys: Array.isArray(snapshot.hiddenMultiKeys) ? snapshot.hiddenMultiKeys : [],
      clipPlane: snapshot.clipPlane ? { ...DEFAULT_CLIP_PLANE, ...snapshot.clipPlane } : DEFAULT_CLIP_PLANE,
      explodeFactor: typeof snapshot.explodeFactor === 'number' ? Math.max(0, Math.min(1, snapshot.explodeFactor)) : 0,
      inventoryMode: Boolean(snapshot.inventoryMode),
      showPins: typeof snapshot.showPins === 'boolean' ? snapshot.showPins : state.showPins,
      showCartilage: typeof snapshot.showCartilage === 'boolean' ? snapshot.showCartilage : state.showCartilage,
      flyToTarget: null,
    }
    if (snapshot.camera?.position && snapshot.camera?.target) {
      patch.cameraPreset = {
        id: 'snapshot',
        position: snapshot.camera.position,
        target: snapshot.camera.target,
        key: ++presetCounter,
      }
    }
    return patch
  }),
  requestCapture: () => set((s) => ({ captureRequestSeq: s.captureRequestSeq + 1 })),

  // 3D 空间测量工具（测距 2 点 / 测角 3 点）
  setMeasureMode: (mode) => set((state) => {
    const next = state.measureMode === mode ? 'off' : mode
    return {
      measureMode: next,
      measurePoints: [],
      contextMenu: null,
      inventoryMode: next !== 'off' ? false : state.inventoryMode,
    }
  }),
  addMeasurePoint: (point) => set((state) => {
    if (state.measureMode === 'off' || !point?.p) return state
    const maxPts = state.measureMode === 'angle' ? 3 : 2
    const nextPoints = state.measurePoints.length >= maxPts
      ? [point]
      : [...state.measurePoints, point]
    return { measurePoints: nextPoints }
  }),
  clearMeasurePoints: () => set({ measurePoints: [] }),

  // 课堂演示 / 自动转盘模式
  togglePresentMode: () => set((state) => {
    const next = !state.presentMode
    return {
      presentMode: next,
      presentAutoRotate: next ? true : state.presentAutoRotate,
      sidebarOpen: false,
      infoPanelOpen: false,
      contextMenu: null,
    }
  }),
  setPresentAutoRotate: (value) => set({ presentAutoRotate: Boolean(value) }),

  // 右键上下文菜单
  openContextMenu: (menu) => set({ contextMenu: menu }),
  closeContextMenu: () => set({ contextMenu: null }),

  // 每骨个人学习笔记（本地持久化 + JSON 导入校验）
  setBoneNote: (boneId, text) => set((state) => {
    if (!boneId || !VALID_BONE_ID_SET.has(boneId)) return state
    const next = { ...state.boneNotes }
    const trimmed = typeof text === 'string' ? text.trim().slice(0, 2000) : ''
    if (!trimmed) {
      delete next[boneId]
    } else {
      next[boneId] = typeof text === 'string' ? text.slice(0, 2000) : ''
    }
    writeStorage('boneNotes', JSON.stringify(next))
    return { boneNotes: next }
  }),
  importBoneNotes: (rawObj, mode = 'merge') => {
    const validated = validateBoneNotesPayload(rawObj, VALID_BONE_ID_SET)
    const count = Object.keys(validated).length
    if (count === 0) return 0
    set((state) => {
      const next = mode === 'replace' ? validated : { ...state.boneNotes, ...validated }
      writeStorage('boneNotes', JSON.stringify(next))
      return { boneNotes: next }
    })
    return count
  },
  requestFocusNote: () => set((s) => ({ noteFocusSeq: s.noteFocusSeq + 1, infoPanelOpen: true, sidebarOpen: false })),

  clearFlyTarget: () => set({ flyToTarget: null }),
  flyToPreset: (preset) => set({
    flyToTarget: null,
    cameraPreset: { ...preset, key: ++presetCounter },
  }),
  resetView: () => set((state) => ({
    ...pushHistory(state),
    flyToTarget: null,
    explodeFactor: 0,
    inventoryMode: false,
    clipPlane: DEFAULT_CLIP_PLANE,
    viewMode: 'normal',
    hiddenCategories: [],
    hiddenBoneIds: [],
    hiddenMultiKeys: [],
    selectedPinId: null,
    measureMode: 'off',
    measurePoints: [],
    contextMenu: null,
    cameraPreset: { ...DEFAULT_CAMERA, id: 'reset', key: ++presetCounter },
  })),
  clearCameraPreset: () => set({ cameraPreset: null }),

  setViewMode: (mode) => set((state) => {
    const isMulti = state.modelMode === 'male' || state.modelMode === 'female'
    const hasSelection = isMulti ? Boolean(state.selectedMultiPart) : Boolean(state.selectedBone)
    if (mode === 'isolate' && !hasSelection) return state
    if (mode === state.viewMode) return state
    return { ...pushHistory(state), viewMode: mode }
  }),
  setExplodeFactor: (value) => set({
    explodeFactor: Math.max(0, Math.min(1, value)),
    inventoryMode: false,
  }),
  toggleInventoryMode: () => set((state) => {
    const next = !state.inventoryMode
    return {
      inventoryMode: next,
      explodeFactor: next ? 0 : state.explodeFactor,
      clipPlane: next ? DEFAULT_CLIP_PLANE : state.clipPlane,
      measureMode: next ? 'off' : state.measureMode,
      measurePoints: next ? [] : state.measurePoints,
      flyToTarget: null,
      cameraPreset: next
        ? { ...INVENTORY_CAMERA, key: ++presetCounter }
        : { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter },
    }
  }),
  toggleShowArticulations: () => set((state) => ({ showArticulations: !state.showArticulations })),
  setClipPlane: (partial) => set((state) => ({
    clipPlane: { ...state.clipPlane, ...partial },
    inventoryMode: partial.axis && partial.axis !== 'none' ? false : state.inventoryMode,
  })),
  toggleCategoryVisibility: (catId) => set((state) => {
    const exists = state.hiddenCategories.includes(catId)
    return {
      ...pushHistory(state),
      hiddenCategories: exists
        ? state.hiddenCategories.filter((c) => c !== catId)
        : [...state.hiddenCategories, catId],
    }
  }),
  showAllCategories: () => set((state) => ({ ...pushHistory(state), hiddenCategories: [] })),

  setHovered: (id) => set((state) => (state.hoveredBone === id ? state : { hoveredBone: id })),
  setSearch: (q) => set({ searchQuery: q }),
  setCategory: (c) => set({ activeCategory: c }),
  setSidebarViewMode: (mode) => set({ sidebarViewMode: mode }),

  // 测验控制（支持 CT/BP3D 五模式骨骼测验 + 男/女多系统三模式测验）
  startQuiz: (initialBoneId = null) => {
    const st = get()
    if (st.modelMode === 'male' || st.modelMode === 'female') {
      const nextMode = initialBoneId ? 'identify' : st.multiQuizModeType
      const effectiveSys = st.multiQuizSystem === 'wrong' && st.multiQuizWrongList.length === 0 ? 'all' : st.multiQuizSystem
      const round = pickMultiQuizRound(st.multiParts, effectiveSys, null, nextMode, st.multiQuizWrongList, initialBoneId)
      const nextSystems = { ...st.systemStates }
      if (nextSystems.skin) nextSystems.skin = { ...nextSystems.skin, opacity: Math.min(nextSystems.skin.opacity, 0.12) }
      if (round.targetSystem && nextSystems[round.targetSystem]) {
        nextSystems[round.targetSystem] = { ...nextSystems[round.targetSystem], visible: true }
      }
      set({
        quizMode: true,
        multiQuizModeType: nextMode,
        multiQuizSystem: effectiveSys,
        multiQuizTargetKey: round.targetKey,
        multiQuizOptions: round.options,
        multiQuizResult: null,
        multiQuizWrongKey: null,
        selectedMultiPart: null,
        viewMode: 'normal',
        systemStates: nextSystems,
        measureMode: 'off',
        measurePoints: [],
        contextMenu: null,
        flyToTarget: null,
        cameraPreset: buildMultiQuizCamera(nextMode, round.targetKey, round.targetBounds),
      })
      return
    }
    const { quizScope, quizModeType, quizWrongList, quizSrsMap } = st
    const dueCount = getDueBoneIds(quizSrsMap).length
    const effectiveScope = (quizScope === 'wrong' && quizWrongList.length === 0) || (quizScope === 'due' && dueCount === 0)
      ? 'mesh'
      : quizScope
    if (quizModeType === 'landmark' && !initialBoneId) {
      const pinId = pickQuizPinId(null)
      const pin = OSTEOLOGY_PINS.find((p) => p.id === pinId)
      set({
        quizMode: true,
        quizScope: effectiveScope,
        quizPinId: pinId,
        quizWrongPinId: null,
        quizBone: pin?.boneId || null,
        quizCorrectOptionId: null,
        quizOptions: [],
        quizAnswer: '',
        quizResult: null,
        quizWrongBone: null,
        selectedBone: null,
        selectedPinId: null,
        showPins: true,
        inventoryMode: false,
        measureMode: 'off',
        measurePoints: [],
        contextMenu: null,
        viewMode: 'normal',
        explodeFactor: 0,
        flyToTarget: null,
        cameraPreset: { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter },
      })
      return
    }
    const nextModeType = initialBoneId && quizModeType === 'landmark' ? 'identify' : quizModeType
    const boneId = initialBoneId || pickQuizBoneId(effectiveScope, null, quizWrongList, nextModeType, quizSrsMap)
    const round = buildQuizRound(boneId, effectiveScope, quizWrongList, nextModeType, quizSrsMap)
    set({
      quizMode: true,
      quizModeType: nextModeType,
      quizScope: effectiveScope,
      quizBone: boneId,
      quizPinId: null,
      quizWrongPinId: null,
      quizCorrectOptionId: round.correctOptionId,
      quizOptions: round.options,
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
      selectedBone: null,
      inventoryMode: false,
      measureMode: 'off',
      measurePoints: [],
      contextMenu: null,
      viewMode: 'normal',
      flyToTarget: nextModeType === 'identify' || nextModeType === 'relation' ? boneId : null,
      cameraPreset: nextModeType === 'find' || nextModeType === 'clinical'
        ? { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter }
        : null,
    })
  },
  stopQuiz: () => set({
    quizMode: false,
    quizBone: null,
    quizPinId: null,
    quizWrongPinId: null,
    quizCorrectOptionId: null,
    quizOptions: [],
    quizAnswer: '',
    quizResult: null,
    quizWrongBone: null,
    multiQuizTargetKey: null,
    multiQuizOptions: [],
    multiQuizResult: null,
    multiQuizWrongKey: null,
  }),
  setMultiQuizModeType: (modeType) => {
    const st = get()
    const round = pickMultiQuizRound(st.multiParts, st.multiQuizSystem, st.multiQuizTargetKey, modeType, st.multiQuizWrongList)
    const nextSystems = { ...st.systemStates }
    if (round.targetSystem && nextSystems[round.targetSystem]) {
      nextSystems[round.targetSystem] = { ...nextSystems[round.targetSystem], visible: true }
    }
    set({
      multiQuizModeType: modeType,
      multiQuizTargetKey: round.targetKey,
      multiQuizOptions: round.options,
      multiQuizResult: null,
      multiQuizWrongKey: null,
      selectedMultiPart: null,
      systemStates: nextSystems,
      flyToTarget: null,
      cameraPreset: buildMultiQuizCamera(modeType, round.targetKey, round.targetBounds),
    })
  },
  setMultiQuizSystem: (sys) => {
    const st = get()
    const effectiveSys = sys === 'wrong' && st.multiQuizWrongList.length === 0 ? 'all' : sys
    const round = pickMultiQuizRound(st.multiParts, effectiveSys, null, st.multiQuizModeType, st.multiQuizWrongList)
    const nextSystems = { ...st.systemStates }
    if (round.targetSystem && nextSystems[round.targetSystem]) {
      nextSystems[round.targetSystem] = { ...nextSystems[round.targetSystem], visible: true }
    }
    set({
      multiQuizSystem: effectiveSys,
      multiQuizTargetKey: round.targetKey,
      multiQuizOptions: round.options,
      multiQuizResult: null,
      multiQuizWrongKey: null,
      selectedMultiPart: null,
      systemStates: nextSystems,
      flyToTarget: null,
      cameraPreset: buildMultiQuizCamera(st.multiQuizModeType, round.targetKey, round.targetBounds),
    })
  },
  nextMultiQuizPart: () => {
    const st = get()
    const effectiveSys = st.multiQuizSystem === 'wrong' && st.multiQuizWrongList.length === 0 ? 'all' : st.multiQuizSystem
    const round = pickMultiQuizRound(st.multiParts, effectiveSys, st.multiQuizTargetKey, st.multiQuizModeType, st.multiQuizWrongList)
    const nextSystems = { ...st.systemStates }
    if (round.targetSystem && nextSystems[round.targetSystem]) {
      nextSystems[round.targetSystem] = { ...nextSystems[round.targetSystem], visible: true }
    }
    set({
      multiQuizSystem: effectiveSys,
      multiQuizTargetKey: round.targetKey,
      multiQuizOptions: round.options,
      multiQuizResult: null,
      multiQuizWrongKey: null,
      selectedMultiPart: null,
      systemStates: nextSystems,
      flyToTarget: null,
      cameraPreset: buildMultiQuizCamera(st.multiQuizModeType, round.targetKey, round.targetBounds),
    })
  },
  submitMultiQuizAttempt: (pickedKey) => set((state) => {
    if (!state.multiQuizTargetKey || state.multiQuizResult) return state
    const isCorrect = pickedKey === state.multiQuizTargetKey
    const targetKey = state.multiQuizTargetKey
    const targetPart = state.multiParts.find((p) => p.key === targetKey) || null
    let nextWrongList = state.multiQuizWrongList
    if (isCorrect) {
      if (nextWrongList.includes(targetKey)) {
        nextWrongList = nextWrongList.filter((k) => k !== targetKey)
        writeStorage('multiQuizWrongList', JSON.stringify(nextWrongList))
      }
    } else if (!nextWrongList.includes(targetKey)) {
      nextWrongList = [...nextWrongList, targetKey]
      writeStorage('multiQuizWrongList', JSON.stringify(nextWrongList))
    }
    return {
      multiQuizResult: isCorrect ? 'correct' : 'wrong',
      multiQuizWrongKey: isCorrect ? null : pickedKey,
      multiQuizWrongList: nextWrongList,
      multiQuizScore: {
        correct: state.multiQuizScore.correct + (isCorrect ? 1 : 0),
        total: state.multiQuizScore.total + 1,
      },
      multiQuizStreak: isCorrect ? state.multiQuizStreak + 1 : 0,
      selectedMultiPart: targetPart,
    }
  }),
  clearMultiQuizWrongList: () => {
    writeStorage('multiQuizWrongList', '[]')
    set((state) => ({
      multiQuizWrongList: [],
      multiQuizSystem: state.multiQuizSystem === 'wrong' ? 'all' : state.multiQuizSystem,
    }))
  },
  resetMultiQuizScore: () => set({ multiQuizScore: { correct: 0, total: 0 }, multiQuizStreak: 0 }),
  setQuizModeType: (modeType) => {
    const { quizScope, quizBone, quizPinId, quizWrongList, quizSrsMap } = get()
    if (modeType === 'landmark') {
      const nextPinId = pickQuizPinId(quizPinId)
      const pin = OSTEOLOGY_PINS.find((p) => p.id === nextPinId)
      set({
        quizModeType: modeType,
        quizPinId: nextPinId,
        quizWrongPinId: null,
        quizBone: pin?.boneId || null,
        quizCorrectOptionId: null,
        quizOptions: [],
        quizAnswer: '',
        quizResult: null,
        quizWrongBone: null,
        selectedBone: null,
        selectedPinId: null,
        showPins: true,
        inventoryMode: false,
        explodeFactor: 0,
        flyToTarget: null,
        cameraPreset: { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter },
      })
      return
    }
    const boneId = pickQuizBoneId(quizScope, quizBone, quizWrongList, modeType, quizSrsMap)
    const round = buildQuizRound(boneId, quizScope, quizWrongList, modeType, quizSrsMap)
    set({
      quizModeType: modeType,
      quizBone: boneId,
      quizPinId: null,
      quizWrongPinId: null,
      quizCorrectOptionId: round.correctOptionId,
      quizOptions: round.options,
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
      selectedBone: null,
      inventoryMode: false,
      flyToTarget: modeType === 'identify' || modeType === 'relation' ? boneId : null,
      cameraPreset: modeType === 'find' || modeType === 'clinical'
        ? { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter }
        : null,
    })
  },
  setQuizInputMode: (inputMode) => set({ quizInputMode: inputMode }),
  setQuizScope: (scope) => {
    const { quizModeType, quizWrongList, quizSrsMap } = get()
    const dueCount = getDueBoneIds(quizSrsMap).length
    const effectiveScope = (scope === 'wrong' && quizWrongList.length === 0) || (scope === 'due' && dueCount === 0)
      ? 'mesh'
      : scope
    const boneId = pickQuizBoneId(effectiveScope, null, quizWrongList, quizModeType, quizSrsMap)
    const round = buildQuizRound(boneId, effectiveScope, quizWrongList, quizModeType, quizSrsMap)
    set({
      quizScope: effectiveScope,
      quizBone: boneId,
      quizCorrectOptionId: round.correctOptionId,
      quizOptions: round.options,
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
      selectedBone: null,
      flyToTarget: quizModeType === 'identify' || quizModeType === 'relation' ? boneId : null,
    })
  },
  nextQuizBone: () => {
    const { quizScope, quizBone, quizPinId, quizModeType, quizWrongList, quizSrsMap } = get()
    if (quizModeType === 'landmark') {
      const nextPinId = pickQuizPinId(quizPinId)
      const pin = OSTEOLOGY_PINS.find((p) => p.id === nextPinId)
      set({
        quizPinId: nextPinId,
        quizWrongPinId: null,
        quizBone: pin?.boneId || null,
        quizCorrectOptionId: null,
        quizOptions: [],
        quizAnswer: '',
        quizResult: null,
        quizWrongBone: null,
        selectedBone: null,
        selectedPinId: null,
        showPins: true,
        flyToTarget: null,
        cameraPreset: { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter },
      })
      return
    }
    const dueCount = getDueBoneIds(quizSrsMap).length
    const effectiveScope = (quizScope === 'wrong' && quizWrongList.length === 0) || (quizScope === 'due' && dueCount === 0)
      ? 'mesh'
      : quizScope
    const boneId = pickQuizBoneId(effectiveScope, quizBone, quizWrongList, quizModeType, quizSrsMap)
    const round = buildQuizRound(boneId, effectiveScope, quizWrongList, quizModeType, quizSrsMap)
    set({
      quizScope: effectiveScope,
      quizBone: boneId,
      quizPinId: null,
      quizWrongPinId: null,
      quizCorrectOptionId: round.correctOptionId,
      quizOptions: round.options,
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
      selectedBone: null,
      flyToTarget: quizModeType === 'identify' || quizModeType === 'relation' ? boneId : null,
    })
  },
  submitLandmarkAttempt: (clickedPinId) => set((state) => {
    if (!state.quizPinId || state.quizResult) return state
    const targetPin = OSTEOLOGY_PINS.find((p) => p.id === state.quizPinId)
    const isCorrect = clickedPinId === state.quizPinId
    const newScore = {
      correct: state.quizScore.correct + (isCorrect ? 1 : 0),
      total: state.quizScore.total + 1,
    }
    writeStorage('quizScore', JSON.stringify(newScore))

    const trackedBone = targetPin?.boneId || state.quizBone
    let nextWrongList = state.quizWrongList
    let nextSrsMap = state.quizSrsMap
    if (trackedBone) {
      if (isCorrect) {
        nextWrongList = state.quizWrongList.filter((id) => id !== trackedBone)
      } else if (!state.quizWrongList.includes(trackedBone)) {
        nextWrongList = [...state.quizWrongList, trackedBone]
      }
      writeStorage('quizWrongList', JSON.stringify(nextWrongList))
      nextSrsMap = {
        ...state.quizSrsMap,
        [trackedBone]: gradeSrsCard(state.quizSrsMap[trackedBone], isCorrect ? 'good' : 'again'),
      }
      writeStorage('quizSrsMap', JSON.stringify(nextSrsMap))
    }

    return {
      quizResult: isCorrect ? 'correct' : 'wrong',
      quizWrongPinId: isCorrect ? null : clickedPinId,
      quizWrongList: nextWrongList,
      quizSrsMap: nextSrsMap,
      quizStreak: isCorrect ? state.quizStreak + 1 : 0,
      quizScore: newScore,
      selectedBone: trackedBone || null,
      selectedPinId: state.quizPinId,
      flyToTarget: trackedBone || null,
    }
  }),
  setQuizBone: (id) => set((state) => {
    const round = id
      ? buildQuizRound(id, state.quizScope, state.quizWrongList, state.quizModeType, state.quizSrsMap)
      : { correctOptionId: null, options: [] }
    return {
      quizBone: id,
      quizCorrectOptionId: round.correctOptionId,
      quizOptions: round.options,
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
    }
  }),
  setQuizAnswer: (ans) => set({ quizAnswer: ans }),
  setQuizResult: (r) => set({ quizResult: r }),
  submitQuizAttempt: (isCorrect, clickedBoneId = null) => set((state) => {
    const newScore = {
      correct: state.quizScore.correct + (isCorrect ? 1 : 0),
      total: state.quizScore.total + 1,
    }
    writeStorage('quizScore', JSON.stringify(newScore))

    const trackedBone = state.quizBone
    let nextWrongList = state.quizWrongList
    let nextSrsMap = state.quizSrsMap
    if (trackedBone) {
      if (isCorrect) {
        nextWrongList = state.quizWrongList.filter((id) => id !== trackedBone)
      } else if (!state.quizWrongList.includes(trackedBone)) {
        nextWrongList = [...state.quizWrongList, trackedBone]
      }
      writeStorage('quizWrongList', JSON.stringify(nextWrongList))

      nextSrsMap = {
        ...state.quizSrsMap,
        [trackedBone]: gradeSrsCard(state.quizSrsMap[trackedBone], isCorrect ? 'good' : 'again'),
      }
      writeStorage('quizSrsMap', JSON.stringify(nextSrsMap))
    }

    return {
      quizResult: isCorrect ? 'correct' : 'wrong',
      quizWrongBone: !isCorrect ? clickedBoneId : null,
      quizWrongList: nextWrongList,
      quizSrsMap: nextSrsMap,
      quizStreak: isCorrect ? state.quizStreak + 1 : 0,
      quizScore: newScore,
      selectedBone: state.quizBone,
      flyToTarget: state.quizBone,
    }
  }),
  gradeQuizCard: (boneId, grade) => set((state) => {
    if (!boneId) return state
    const nextSrsMap = {
      ...state.quizSrsMap,
      [boneId]: gradeSrsCard(state.quizSrsMap[boneId], grade),
    }
    writeStorage('quizSrsMap', JSON.stringify(nextSrsMap))
    let nextWrongList = state.quizWrongList
    if (grade === 'again' && !nextWrongList.includes(boneId)) {
      nextWrongList = [...nextWrongList, boneId]
      writeStorage('quizWrongList', JSON.stringify(nextWrongList))
    } else if (grade !== 'again' && nextWrongList.includes(boneId)) {
      nextWrongList = nextWrongList.filter((id) => id !== boneId)
      writeStorage('quizWrongList', JSON.stringify(nextWrongList))
    }
    return { quizSrsMap: nextSrsMap, quizWrongList: nextWrongList }
  }),
  clearQuizWrongList: () => {
    writeStorage('quizWrongList', '[]')
    set((state) => ({
      quizWrongList: [],
      quizScope: state.quizScope === 'wrong' ? 'mesh' : state.quizScope,
    }))
  },
  importStudyProgress: (rawPayload, mode = 'merge') => {
    const validated = validateStudyProgressPayload(rawPayload, VALID_BONE_ID_SET)
    if (!validated) return null
    if (validated.cardCount === 0 && validated.wrongCount === 0 && validated.multiWrongCount === 0 && !validated.quizScore) return null
    set((state) => {
      const nextSrs = mode === 'replace'
        ? validated.quizSrsMap
        : { ...state.quizSrsMap, ...validated.quizSrsMap }
      const nextWrong = mode === 'replace'
        ? validated.quizWrongList
        : [...new Set([...state.quizWrongList, ...validated.quizWrongList])]
      const nextMultiWrong = mode === 'replace'
        ? validated.multiQuizWrongList
        : [...new Set([...state.multiQuizWrongList, ...validated.multiQuizWrongList])]
      const nextScore = validated.quizScore
        ? (mode === 'replace'
          ? validated.quizScore
          : {
            correct: Math.max(state.quizScore.correct, validated.quizScore.correct),
            total: Math.max(state.quizScore.total, validated.quizScore.total),
          })
        : state.quizScore
      writeStorage('quizSrsMap', JSON.stringify(nextSrs))
      writeStorage('quizWrongList', JSON.stringify(nextWrong))
      writeStorage('multiQuizWrongList', JSON.stringify(nextMultiWrong))
      if (nextScore) writeStorage('quizScore', JSON.stringify(nextScore))
      return {
        quizSrsMap: nextSrs,
        quizWrongList: nextWrong,
        multiQuizWrongList: nextMultiWrong,
        quizScore: nextScore,
      }
    })
    return validated
  },
  updateQuizScore: (correct) => set((state) => {
    const newScore = {
      correct: state.quizScore.correct + (correct ? 1 : 0),
      total: state.quizScore.total + 1,
    }
    writeStorage('quizScore', JSON.stringify(newScore))
    return {
      quizScore: newScore,
      quizStreak: correct ? state.quizStreak + 1 : 0,
    }
  }),
  resetQuizScore: () => {
    writeStorage('quizScore', JSON.stringify({ correct: 0, total: 0 }))
    set({ quizScore: { correct: 0, total: 0 }, quizStreak: 0 })
  },
}))

if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('data-theme', savedTheme)
}

export default useStore
