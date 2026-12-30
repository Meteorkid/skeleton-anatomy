// 模型下载字节进度、重试策略与加载状态 store（纯 JS，可在 Node 中单测）

export const AUTO_RETRY_MAX = 2

export const MODEL_EXPECTED_BYTES = {
  ct: 3403972,
  bp3d: 1697420,
  male: 7614076,
  female: 8134732,
}

export const MODEL_DISPLAY_LABELS = {
  ct: { zh: 'CT 骨骼模型', en: 'CT Skeleton' },
  bp3d: { zh: '精细 242 模型', en: 'BP3D 242' },
  male: { zh: '男多系统模型', en: 'Male Multi-System' },
  female: { zh: '女多系统模型', en: 'Female Multi-System' },
}

export function inferModelModeFromPath(path) {
  const lower = String(path || '').toLowerCase()
  if (lower.includes('bp3d_skeleton_242')) return 'bp3d'
  if (lower.includes('anatomy-female')) return 'female'
  if (lower.includes('anatomy-male')) return 'male'
  return 'ct'
}

export function formatMegabytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0 MB'
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function computeDownloadProgress(loaded, total, fallbackTotal = 0) {
  const safeLoaded = Number.isFinite(loaded) && loaded > 0 ? loaded : 0
  const effectiveTotal = Number.isFinite(total) && total > 0
    ? total
    : (Number.isFinite(fallbackTotal) && fallbackTotal > 0 ? fallbackTotal : 0)

  if (effectiveTotal <= 0) {
    return {
      loaded: safeLoaded,
      total: 0,
      percent: 0,
      indeterminate: true,
    }
  }

  const ratio = Math.min(1, safeLoaded / effectiveTotal)
  return {
    loaded: safeLoaded,
    total: effectiveTotal,
    percent: Math.round(ratio * 100),
    indeterminate: false,
  }
}

export function getRetryDelayMs(attempt) {
  const idx = Math.max(0, Number(attempt) || 0)
  return Math.min(6000, 1500 * (2 ** idx))
}

export function isRetriableModelError(error) {
  const msg = String(error?.message || error || '').toLowerCase()
  if (!msg) return true
  if (
    msg.includes('error creating webgl context')
    || msg.includes('webgl not supported')
    || msg.includes('webgl context could not be created')
  ) {
    return false
  }
  return true
}

const INITIAL_SNAPSHOT = Object.freeze({
  active: false,
  path: '',
  modelMode: 'ct',
  loaded: 0,
  total: 0,
  percent: 0,
  indeterminate: false,
  startedAt: 0,
})

let currentSnapshot = INITIAL_SNAPSHOT
const loadedPaths = new Set()
const listeners = new Set()

function emit(next) {
  currentSnapshot = Object.freeze(next)
  for (const listener of listeners) {
    listener()
  }
}

export function getModelLoadSnapshot() {
  return currentSnapshot
}

export function subscribeModelLoad(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function markModelLoading(path, modelMode = inferModelModeFromPath(path)) {
  if (!path || loadedPaths.has(path)) {
    if (currentSnapshot.active) emit(INITIAL_SNAPSHOT)
    return
  }
  if (currentSnapshot.active && currentSnapshot.path === path) return
  const expectedTotal = MODEL_EXPECTED_BYTES[modelMode] || 0
  emit({
    active: true,
    path,
    modelMode,
    loaded: 0,
    total: expectedTotal,
    percent: 0,
    indeterminate: expectedTotal <= 0,
    startedAt: Date.now(),
  })
}

export function updateModelLoadProgress(path, modelMode, loaded, total) {
  if (!path || loadedPaths.has(path)) return
  // 忽略已被用户切走的旧模型进度事件，防止进度条跳回
  if (currentSnapshot.active && currentSnapshot.path && currentSnapshot.path !== path) return
  const mode = modelMode || inferModelModeFromPath(path)
  const prog = computeDownloadProgress(loaded, total, MODEL_EXPECTED_BYTES[mode] || 0)
  const startedAt = currentSnapshot.path === path && currentSnapshot.startedAt
    ? currentSnapshot.startedAt
    : Date.now()
  emit({
    active: true,
    path,
    modelMode: mode,
    loaded: prog.loaded,
    total: prog.total,
    percent: prog.percent,
    indeterminate: prog.indeterminate,
    startedAt,
  })
}

export function finishModelLoad(path) {
  if (!path) return
  loadedPaths.add(path)
  if (currentSnapshot.active && currentSnapshot.path === path) {
    emit(INITIAL_SNAPSHOT)
  }
}

export function clearModelLoad(path) {
  if (path) {
    loadedPaths.delete(path)
    if (currentSnapshot.active && currentSnapshot.path === path) {
      emit(INITIAL_SNAPSHOT)
    }
    return
  }
  loadedPaths.clear()
  if (currentSnapshot.active) emit(INITIAL_SNAPSHOT)
}

export function isModelLoaded(path) {
  return Boolean(path && loadedPaths.has(path))
}
