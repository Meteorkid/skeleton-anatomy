import { create } from 'zustand'
import { bones, getBonesByCategory } from '../data/boneData'
import { DEFAULT_CAMERA, MESH_BACKED_BONE_IDS } from '../utils/meshBoneMap'

// 从 localStorage 恢复主题
const savedTheme = localStorage.getItem('theme') || 'dark'

// 从 localStorage 恢复测验分数
function loadSavedScore() {
  try {
    const parsed = JSON.parse(localStorage.getItem('quizScore') || '{}')
    return {
      correct: Number(parsed.correct) || 0,
      total: Number(parsed.total) || 0,
    }
  } catch {
    return { correct: 0, total: 0 }
  }
}

// 从 localStorage 恢复错题本队列
function loadWrongList() {
  try {
    const parsed = JSON.parse(localStorage.getItem('quizWrongList') || '[]')
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

const savedScore = loadSavedScore()
const savedWrongList = loadWrongList()

const DEFAULT_CLIP_PLANE = { axis: 'none', position: 0.5, invert: false }

// 根据测验范围筛选候选骨骼（支持错题复习队列）
export function getQuizPool(scope = 'mesh', wrongList = []) {
  if (scope === 'wrong') {
    const set = new Set(wrongList)
    return bones.filter((b) => set.has(b.id))
  }
  if (scope === 'all') return bones
  if (scope === 'mesh') return bones.filter((b) => MESH_BACKED_BONE_IDS.has(b.id))
  return getBonesByCategory(scope)
}

function pickQuizBoneId(scope = 'mesh', excludeId = null, wrongList = []) {
  let pool = getQuizPool(scope, wrongList)
  if (pool.length === 0) pool = getQuizPool('mesh')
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

// 生成四选一选项（尽量从同分类中抽干扰项，提升区分难度）
export function buildQuizOptions(targetId, scope = 'mesh', wrongList = []) {
  const target = bones.find((b) => b.id === targetId)
  if (!target) return []
  const basePool = scope === 'wrong' ? getQuizPool('mesh') : getQuizPool(scope, wrongList)
  const sameCategory = basePool.filter(
    (b) => b.id !== targetId && b.category === target.category
  )
  const fallbackPool = basePool.filter(
    (b) => b.id !== targetId && b.category !== target.category
  )
  const globalFallback = bones.filter(
    (b) => b.id !== targetId && !basePool.some((p) => p.id === b.id)
  )
  const distractors = []
  const takeRandom = (arr) => {
    const copy = [...arr]
    while (distractors.length < 3 && copy.length > 0) {
      const idx = Math.floor(Math.random() * copy.length)
      distractors.push(copy.splice(idx, 1)[0].id)
    }
  }
  takeRandom(sameCategory)
  takeRandom(fallbackPool)
  takeRandom(globalFallback)

  const options = [targetId, ...distractors]
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return options
}

let presetCounter = 0

const useStore = create((set, get) => ({
  // 骨骼选择
  selectedBone: null,
  hoveredBone: null,
  searchQuery: '',
  activeCategory: 'all',

  // 视图控制（参考 organui/skeleton-3d & ashemag/human-atlas & open-anatomy-atlas）
  viewMode: 'normal', // 'normal' | 'ghost' | 'isolate'
  explodeFactor: 0, // 0 ~ 1
  clipPlane: DEFAULT_CLIP_PLANE, // { axis: 'none'|'x'|'y'|'z', position: 0~1, invert: bool }
  hiddenCategories: [],

  // 相机飞行动画
  flyToTarget: null,
  cameraPreset: null,

  // 主题
  theme: savedTheme,
  toggleTheme: () => set((state) => {
    const next = state.theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', next)
    document.documentElement.setAttribute('data-theme', next)
    return { theme: next }
  }),

  // 移动端面板
  sidebarOpen: false,
  infoPanelOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen, infoPanelOpen: false })),
  toggleInfoPanel: () => set((s) => ({ infoPanelOpen: !s.infoPanelOpen, sidebarOpen: false })),
  closePanels: () => set({ sidebarOpen: false, infoPanelOpen: false }),

  // 测验模式（看骨识名 / 听名寻骨）
  quizMode: false,
  quizModeType: 'identify', // 'identify' | 'find'
  quizInputMode: 'choice', // 'choice' | 'text'
  quizScope: 'mesh', // 'mesh' | 'all' | categoryId
  quizBone: null,
  quizOptions: [],
  quizAnswer: '',
  quizResult: null, // 'correct' | 'wrong' | null
  quizWrongBone: null,
  quizWrongList: savedWrongList,
  quizStreak: 0,
  quizScore: savedScore,

  selectBone: (id) => set((state) => {
    const nextId = state.selectedBone === id ? null : id
    return {
      selectedBone: nextId,
      viewMode: nextId === null && state.viewMode === 'isolate' ? 'normal' : state.viewMode,
    }
  }),

  // 从列表/3D 点击选择骨骼，同时触发相机飞行；已选中时取消选中
  selectBoneAndFly: (id) => set((state) => {
    if (state.selectedBone === id) {
      return {
        selectedBone: null,
        viewMode: state.viewMode === 'isolate' ? 'normal' : state.viewMode,
      }
    }
    return { selectedBone: id, flyToTarget: id, cameraPreset: null }
  }),

  // 强制聚焦到指定骨骼（不切换取消选中）
  focusBone: (id) => set({ selectedBone: id, flyToTarget: id, cameraPreset: null }),

  clearFlyTarget: () => set({ flyToTarget: null }),
  flyToPreset: (preset) => set({
    flyToTarget: null,
    cameraPreset: { ...preset, key: ++presetCounter },
  }),
  resetView: () => set({
    flyToTarget: null,
    explodeFactor: 0,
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
  setExplodeFactor: (value) => set({ explodeFactor: Math.max(0, Math.min(1, value)) }),
  setClipPlane: (partial) => set((state) => ({
    clipPlane: { ...state.clipPlane, ...partial },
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

  // 测验模式控制
  startQuiz: (initialBoneId = null) => {
    const { quizScope, quizModeType, quizWrongList } = get()
    const effectiveScope = quizScope === 'wrong' && quizWrongList.length === 0 ? 'mesh' : quizScope
    const boneId = initialBoneId || pickQuizBoneId(effectiveScope, null, quizWrongList)
    set({
      quizMode: true,
      quizScope: effectiveScope,
      quizBone: boneId,
      quizOptions: buildQuizOptions(boneId, effectiveScope, quizWrongList),
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
      selectedBone: null,
      viewMode: 'normal',
      flyToTarget: quizModeType === 'identify' ? boneId : null,
      cameraPreset: quizModeType === 'find'
        ? { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter }
        : null,
    })
  },
  stopQuiz: () => set({
    quizMode: false,
    quizBone: null,
    quizOptions: [],
    quizAnswer: '',
    quizResult: null,
    quizWrongBone: null,
  }),
  setQuizModeType: (modeType) => {
    const { quizScope, quizBone, quizWrongList } = get()
    const boneId = pickQuizBoneId(quizScope, quizBone, quizWrongList)
    set({
      quizModeType: modeType,
      quizBone: boneId,
      quizOptions: buildQuizOptions(boneId, quizScope, quizWrongList),
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
      selectedBone: null,
      flyToTarget: modeType === 'identify' ? boneId : null,
      cameraPreset: modeType === 'find'
        ? { ...DEFAULT_CAMERA, id: 'anterior', key: ++presetCounter }
        : null,
    })
  },
  setQuizInputMode: (inputMode) => set({ quizInputMode: inputMode }),
  setQuizScope: (scope) => {
    const { quizModeType, quizWrongList } = get()
    const effectiveScope = scope === 'wrong' && quizWrongList.length === 0 ? 'mesh' : scope
    const boneId = pickQuizBoneId(effectiveScope, null, quizWrongList)
    set({
      quizScope: effectiveScope,
      quizBone: boneId,
      quizOptions: buildQuizOptions(boneId, effectiveScope, quizWrongList),
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
      selectedBone: null,
      flyToTarget: quizModeType === 'identify' ? boneId : null,
    })
  },
  nextQuizBone: () => {
    const { quizScope, quizBone, quizModeType, quizWrongList } = get()
    const effectiveScope = quizScope === 'wrong' && quizWrongList.length === 0 ? 'mesh' : quizScope
    const boneId = pickQuizBoneId(effectiveScope, quizBone, quizWrongList)
    set({
      quizScope: effectiveScope,
      quizBone: boneId,
      quizOptions: buildQuizOptions(boneId, effectiveScope, quizWrongList),
      quizAnswer: '',
      quizResult: null,
      quizWrongBone: null,
      selectedBone: null,
      flyToTarget: quizModeType === 'identify' ? boneId : null,
    })
  },
  setQuizBone: (id) => set((state) => ({
    quizBone: id,
    quizOptions: id ? buildQuizOptions(id, state.quizScope, state.quizWrongList) : [],
    quizAnswer: '',
    quizResult: null,
    quizWrongBone: null,
  })),
  setQuizAnswer: (ans) => set({ quizAnswer: ans }),
  setQuizResult: (r) => set({ quizResult: r }),
  submitQuizAttempt: (isCorrect, clickedBoneId = null) => set((state) => {
    const newScore = {
      correct: state.quizScore.correct + (isCorrect ? 1 : 0),
      total: state.quizScore.total + 1,
    }
    localStorage.setItem('quizScore', JSON.stringify(newScore))

    let nextWrongList = state.quizWrongList
    if (state.quizBone) {
      if (isCorrect) {
        nextWrongList = state.quizWrongList.filter((id) => id !== state.quizBone)
      } else if (!state.quizWrongList.includes(state.quizBone)) {
        nextWrongList = [...state.quizWrongList, state.quizBone]
      }
      localStorage.setItem('quizWrongList', JSON.stringify(nextWrongList))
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
    localStorage.setItem('quizWrongList', '[]')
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
    localStorage.setItem('quizScore', JSON.stringify(newScore))
    return {
      quizScore: newScore,
      quizStreak: correct ? state.quizStreak + 1 : 0,
    }
  }),
  resetQuizScore: () => {
    localStorage.setItem('quizScore', JSON.stringify({ correct: 0, total: 0 }))
    set({ quizScore: { correct: 0, total: 0 }, quizStreak: 0 })
  },
}))

// 初始化 data-theme 属性
document.documentElement.setAttribute('data-theme', savedTheme)

export default useStore
