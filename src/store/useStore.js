import { create } from 'zustand'
import { bones, getBonesByCategory } from '../data/boneData.js'
import {
  CLINICAL_QUIZ_BONE_IDS,
  RELATION_QUIZ_BONE_IDS,
  getArticulatingBoneIds,
} from '../data/boneAnatomyMeta.js'
import { DEFAULT_CAMERA, MESH_BACKED_BONE_IDS } from '../utils/meshBoneMap.js'
import { INVENTORY_CAMERA } from '../utils/inventoryLayout.js'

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

const savedScore = loadSavedScore()
const savedWrongList = loadWrongList()
const DEFAULT_CLIP_PLANE = { axis: 'none', position: 0.5, invert: false }

const DEFAULT_SYSTEM_STATES = {
  skin: { visible: true, opacity: 0.16 },
  skeleton: { visible: true, opacity: 1 },
  muscles: { visible: false, opacity: 0.72 },
  organs: { visible: true, opacity: 0.95 },
  vessels: { visible: true, opacity: 0.9 },
  nerves: { visible: true, opacity: 0.95 },
}

function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// 根据测验模式与范围筛选候选骨骼
export function getQuizPool(scope = 'mesh', wrongList = [], modeType = 'identify') {
  if (modeType === 'clinical') {
    const clinicalSet = new Set(CLINICAL_QUIZ_BONE_IDS)
    const base = scope === 'wrong'
      ? bones.filter((b) => wrongList.includes(b.id) && clinicalSet.has(b.id))
      : bones.filter((b) => clinicalSet.has(b.id))
    return base.length ? base : bones.filter((b) => clinicalSet.has(b.id))
  }
  if (modeType === 'relation') {
    const relSet = new Set(RELATION_QUIZ_BONE_IDS)
    const scoped = scope === 'wrong'
      ? bones.filter((b) => wrongList.includes(b.id) && relSet.has(b.id))
      : scope === 'all'
        ? bones.filter((b) => relSet.has(b.id))
        : scope === 'mesh'
          ? bones.filter((b) => MESH_BACKED_BONE_IDS.has(b.id) && relSet.has(b.id))
          : getBonesByCategory(scope).filter((b) => relSet.has(b.id))
    return scoped.length ? scoped : bones.filter((b) => relSet.has(b.id))
  }
  if (scope === 'wrong') {
    const set = new Set(wrongList)
    return bones.filter((b) => set.has(b.id))
  }
  if (scope === 'all') return bones
  if (scope === 'mesh') return bones.filter((b) => MESH_BACKED_BONE_IDS.has(b.id))
  return getBonesByCategory(scope)
}

function pickQuizBoneId(scope = 'mesh', excludeId = null, wrongList = [], modeType = 'identify') {
  let pool = getQuizPool(scope, wrongList, modeType)
  if (pool.length === 0) pool = getQuizPool('mesh', [], modeType)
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

// 为四模式测验构建选项与标准答案 ID
export function buildQuizRound(targetId, scope = 'mesh', wrongList = [], modeType = 'identify') {
  if (modeType === 'relation') {
    const neighbors = getArticulatingBoneIds(targetId)
    if (neighbors.length === 0) {
      return { correctOptionId: targetId, options: buildQuizOptions(targetId, scope, wrongList) }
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
  return { correctOptionId: targetId, options: buildQuizOptions(targetId, scope, wrongList) }
}

// 生成四选一选项（尽量从同分类抽干扰项）
export function buildQuizOptions(targetId, scope = 'mesh', wrongList = []) {
  const target = bones.find((b) => b.id === targetId)
  if (!target) return []
  const basePool = scope === 'wrong' ? getQuizPool('mesh') : getQuizPool(scope, wrongList, 'identify')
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

  // 视图控制（参考 organui/skeleton-3d、ashemag/human-atlas、open-anatomy-atlas）
  viewMode: 'normal', // 'normal' | 'ghost' | 'isolate'
  explodeFactor: 0, // 0 ~ 1
  inventoryMode: false, // 无重叠陈列视图
  showArticulations: true, // 选中骨骼时联动高亮相邻关节骨
  clipPlane: DEFAULT_CLIP_PLANE,
  hiddenCategories: [],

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

  // 四模式测验（identify / find / relation / clinical）
  quizMode: false,
  quizModeType: 'identify',
  quizInputMode: 'choice', // 'choice' | 'text'
  quizScope: 'mesh', // 'mesh' | 'all' | 'wrong' | categoryId
  quizBone: null,
  quizCorrectOptionId: null,
  quizOptions: [],
  quizAnswer: '',
  quizResult: null, // 'correct' | 'wrong' | null
  quizWrongBone: null,
  quizWrongList: savedWrongList,
  quizStreak: 0,
  quizScore: savedScore,

  setModelMode: (mode) => set((state) => {
    if (state.modelMode === mode) return state
    const isMulti = mode === 'male' || mode === 'female'
    return {
      modelMode: mode,
      selectedBone: null,
      selectedExtra: null,
      selectedMultiPart: null,
      hoveredBone: null,
      hoveredLabel: null,
      multiParts: isMulti ? state.multiParts : [],
      searchQuery: '',
      viewMode: 'normal',
      explodeFactor: 0,
      inventoryMode: false,
      clipPlane: DEFAULT_CLIP_PLANE,
      quizMode: isMulti ? false : state.quizMode,
      quizBone: isMulti ? null : state.quizBone,
      quizResult: isMulti ? null : state.quizResult,
      flyToTarget: null,
      cameraPreset: { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter },
    }
  }),
  toggleShowCartilage: () => set((s) => ({ showCartilage: !s.showCartilage })),
  selectExtra: (extra) => set((state) => ({
    selectedExtra: state.selectedExtra?.id === extra?.id ? null : extra,
    selectedBone: null,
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
  setMultiParts: (parts) => set({ multiParts: parts }),
  selectMultiPart: (part) => set((state) => ({
    selectedMultiPart: state.selectedMultiPart?.key === part?.key ? null : part,
  })),
  setHoveredLabel: (info) => set({ hoveredLabel: info }),

  selectBone: (id) => set((state) => {
    const nextId = state.selectedBone === id ? null : id
    return {
      selectedBone: nextId,
      selectedExtra: nextId ? null : state.selectedExtra,
      viewMode: nextId === null && state.viewMode === 'isolate' ? 'normal' : state.viewMode,
    }
  }),

  selectBoneAndFly: (id) => set((state) => {
    if (state.selectedBone === id) {
      return {
        selectedBone: null,
        selectedExtra: null,
        viewMode: state.viewMode === 'isolate' ? 'normal' : state.viewMode,
      }
    }
    return {
      selectedBone: id,
      selectedExtra: null,
      flyToTarget: state.inventoryMode ? null : id,
      cameraPreset: null,
    }
  }),

  focusBone: (id) => set({
    selectedBone: id,
    selectedExtra: null,
    inventoryMode: false,
    flyToTarget: id,
    cameraPreset: null,
  }),

  clearFlyTarget: () => set({ flyToTarget: null }),
  flyToPreset: (preset) => set({
    flyToTarget: null,
    cameraPreset: { ...preset, key: ++presetCounter },
  }),
  resetView: () => set({
    flyToTarget: null,
    explodeFactor: 0,
    inventoryMode: false,
    clipPlane: DEFAULT_CLIP_PLANE,
    viewMode: 'normal',
    hiddenCategories: [],
    cameraPreset: { ...DEFAULT_CAMERA, id: 'reset', key: ++presetCounter },
  }),
  clearCameraPreset: () => set({ cameraPreset: null }),

  setViewMode: (mode) => set((state) => {
    if (mode === 'isolate' && !state.selectedBone) return state
    return { viewMode: mode }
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
      hiddenCategories: exists
        ? state.hiddenCategories.filter((c) => c !== catId)
        : [...state.hiddenCategories, catId],
    }
  }),
  showAllCategories: () => set({ hiddenCategories: [] }),

  setHovered: (id) => set((state) => (state.hoveredBone === id ? state : { hoveredBone: id })),
  setSearch: (q) => set({ searchQuery: q }),
  setCategory: (c) => set({ activeCategory: c }),
  setSidebarViewMode: (mode) => set({ sidebarViewMode: mode }),

  // 测验控制
  startQuiz: (initialBoneId = null) => {
    const { quizScope, quizModeType, quizWrongList } = get()
    const effectiveScope = quizScope === 'wrong' && quizWrongList.length === 0 ? 'mesh' : quizScope
    const boneId = initialBoneId || pickQuizBoneId(effectiveScope, null, quizWrongList, quizModeType)
    const round = buildQuizRound(boneId, effectiveScope, quizWrongList, quizModeType)
    set({
      quizMode: true,
      quizScope: effectiveScope,
      quizBone: boneId,
      quizCorrectOptionId: round.correctOptionId,
      quizOptions: round.options,
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
      selectedBone: null,
      inventoryMode: false,
      viewMode: 'normal',
      flyToTarget: quizModeType === 'identify' || quizModeType === 'relation' ? boneId : null,
      cameraPreset: quizModeType === 'find' || quizModeType === 'clinical'
        ? { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter }
        : null,
    })
  },
  stopQuiz: () => set({
    quizMode: false,
    quizBone: null,
    quizCorrectOptionId: null,
    quizOptions: [],
    quizAnswer: '',
    quizResult: null,
    quizWrongBone: null,
  }),
  setQuizModeType: (modeType) => {
    const { quizScope, quizBone, quizWrongList } = get()
    const boneId = pickQuizBoneId(quizScope, quizBone, quizWrongList, modeType)
    const round = buildQuizRound(boneId, quizScope, quizWrongList, modeType)
    set({
      quizModeType: modeType,
      quizBone: boneId,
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
    const { quizModeType, quizWrongList } = get()
    const effectiveScope = scope === 'wrong' && quizWrongList.length === 0 ? 'mesh' : scope
    const boneId = pickQuizBoneId(effectiveScope, null, quizWrongList, quizModeType)
    const round = buildQuizRound(boneId, effectiveScope, quizWrongList, quizModeType)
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
    const { quizScope, quizBone, quizModeType, quizWrongList } = get()
    const effectiveScope = quizScope === 'wrong' && quizWrongList.length === 0 ? 'mesh' : quizScope
    const boneId = pickQuizBoneId(effectiveScope, quizBone, quizWrongList, quizModeType)
    const round = buildQuizRound(boneId, effectiveScope, quizWrongList, quizModeType)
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
  setQuizBone: (id) => set((state) => {
    const round = id
      ? buildQuizRound(id, state.quizScope, state.quizWrongList, state.quizModeType)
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
    if (trackedBone) {
      if (isCorrect) {
        nextWrongList = state.quizWrongList.filter((id) => id !== trackedBone)
      } else if (!state.quizWrongList.includes(trackedBone)) {
        nextWrongList = [...state.quizWrongList, trackedBone]
      }
      writeStorage('quizWrongList', JSON.stringify(nextWrongList))
    }

    return {
      quizResult: isCorrect ? 'correct' : 'wrong',
      quizWrongBone: !isCorrect ? clickedBoneId : null,
      quizWrongList: nextWrongList,
      quizStreak: isCorrect ? state.quizStreak + 1 : 0,
      quizScore: newScore,
      selectedBone: state.quizBone,
      flyToTarget: state.quizBone,
    }
  }),
  clearQuizWrongList: () => {
    writeStorage('quizWrongList', '[]')
    set((state) => ({
      quizWrongList: [],
      quizScope: state.quizScope === 'wrong' ? 'mesh' : state.quizScope,
    }))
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
