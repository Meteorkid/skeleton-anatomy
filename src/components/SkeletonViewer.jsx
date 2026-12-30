import { Suspense, useRef, useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import SkeletonModel from './SkeletonModel'
import MultiSystemModel from './MultiSystemModel'
import CameraController from './CameraController'
import ViewportToolbar from './ViewportToolbar'
import ContextMenu from './ContextMenu'
import CanvasErrorBoundary from './CanvasErrorBoundary'
import { MeasureHud, MeasureOverlay } from './MeasureOverlay'
import useStore from '../store/useStore'
import { getBoneById } from '../data/boneData'
import { getBoneMeta } from '../data/boneAnatomyMeta'
import { OSTEOLOGY_PINS } from '../data/osteologyPins'
import { DEFAULT_CAMERA } from '../utils/meshBoneMap'
import { decodeViewState } from '../utils/viewStateUrl'
import { MODEL_PATHS, clearModelGltf } from '../utils/gltfLoader'
import {
  MODEL_DISPLAY_LABELS,
  formatMegabytes,
  getModelLoadSnapshot,
  markModelLoading,
  subscribeModelLoad,
} from '../utils/modelLoadState'

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReduced(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])
  return reduced
}

const DARK_BG = '#161829'
const LIGHT_BG = '#ebe4dc'

// 渲染在 Canvas 外部同级 DOM 中，显示真实 HTTP 字节下载进度，避免 Drei <Html> 在 React 19 Suspense 卸载时触发 removeChild 竞态
function LoadingOverlay({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const theme = useStore((s) => s.theme)
  const loadState = useSyncExternalStore(subscribeModelLoad, getModelLoadSnapshot, getModelLoadSnapshot)
  const [slowHintPath, setSlowHintPath] = useState('')

  useEffect(() => {
    if (!loadState.active || !loadState.path) return undefined
    const targetPath = loadState.path
    const timer = setTimeout(() => setSlowHintPath(targetPath), 6000)
    return () => clearTimeout(timer)
  }, [loadState.active, loadState.path])

  if (!loadState.active) return null
  const slowHint = slowHintPath === loadState.path

  const textColor = theme === 'dark' ? '#e8dcc8' : '#2a2520'
  const trackBg = theme === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)'
  const labelMeta = MODEL_DISPLAY_LABELS[loadState.modelMode] || MODEL_DISPLAY_LABELS.ct
  const modelLabel = isZh ? labelMeta.zh : labelMeta.en
  const pct = Math.min(100, Math.max(0, loadState.percent || 0))
  const sizeText = loadState.total > 0
    ? `${formatMegabytes(loadState.loaded)} / ${formatMegabytes(loadState.total)}`
    : (loadState.loaded > 0 ? formatMegabytes(loadState.loaded) : '')

  return (
    <div className="canvas-loader-overlay" role="status" aria-live="polite">
      <div className="canvas-loader" style={{ color: textColor }}>
        <div className="canvas-loader-title">
          {loadState.indeterminate
            ? (isZh ? `正在加载${modelLabel}…` : `Loading ${modelLabel}…`)
            : (isZh ? `正在加载${modelLabel}… ${pct}%` : `Loading ${modelLabel}… ${pct}%`)}
        </div>
        <div className="canvas-loader-track" style={{ background: trackBg }}>
          <div
            className={`canvas-loader-bar ${loadState.indeterminate ? 'is-indeterminate' : ''}`}
            style={loadState.indeterminate ? undefined : { width: `${Math.max(4, pct)}%` }}
          />
        </div>
        {sizeText && <div className="canvas-loader-detail">{sizeText}</div>}
        {slowHint && (
          <div className="canvas-loader-hint">
            {isZh
              ? '模型体积较大，正在持续下载中，请稍候…'
              : 'Still downloading the 3D asset, please hold on…'}
          </div>
        )}
      </div>
    </div>
  )
}

// 挂载在 Canvas 内部以便在 Canvas 卸载前立即移除监听，避免 R3F teardown 的 forceContextLoss 误报
function ContextLossWatcher({ onContextLost, onContextRestored }) {
  const { gl } = useThree()
  useEffect(() => {
    const canvasEl = gl?.domElement
    if (!canvasEl) return undefined
    let active = true
    const onLost = (event) => {
      event.preventDefault()
      if (active) onContextLost()
    }
    const onRestored = () => {
      if (active) onContextRestored()
    }
    canvasEl.addEventListener('webglcontextlost', onLost, false)
    canvasEl.addEventListener('webglcontextrestored', onRestored, false)
    return () => {
      active = false
      canvasEl.removeEventListener('webglcontextlost', onLost, false)
      canvasEl.removeEventListener('webglcontextrestored', onRestored, false)
    }
  }, [gl, onContextLost, onContextRestored])
  return null
}

// Canvas 内部桥接：暴露当前相机位姿，并在用户点击导出时同帧渲染 PNG
function SceneBridge({ controlsRef, poseGetterRef }) {
  const { gl, scene, camera } = useThree()
  const captureRequestSeq = useStore((s) => s.captureRequestSeq)
  const lastSeqRef = useRef(captureRequestSeq)

  useEffect(() => {
    poseGetterRef.current = () => {
      const target = controlsRef.current?.target
      return {
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: target ? [target.x, target.y, target.z] : [...DEFAULT_CAMERA.target],
      }
    }
    return () => {
      poseGetterRef.current = null
    }
  }, [camera, controlsRef, poseGetterRef])

  useEffect(() => {
    if (captureRequestSeq === lastSeqRef.current) return
    lastSeqRef.current = captureRequestSeq
    try {
      gl.render(scene, camera)
      const dataUrl = gl.domElement.toDataURL('image/png')
      const a = document.createElement('a')
      const mode = useStore.getState().modelMode
      const bone = useStore.getState().selectedBone
      a.download = `skeleton-anatomy-${mode}${bone ? `-${bone}` : ''}.png`
      a.href = dataUrl
      a.click()
    } catch {
      // 忽略极端浏览器导出限制
    }
  }, [captureRequestSeq, gl, scene, camera])

  return null
}

const REGION_LEGEND = [
  { id: 'skull', zh: '颅骨', en: 'Skull', dark: '#f4a261', light: '#d97736' },
  { id: 'vertebrae', zh: '脊柱', en: 'Spine', dark: '#72b5e8', light: '#3b82b6' },
  { id: 'thorax', zh: '胸廓', en: 'Thorax', dark: '#8ac99c', light: '#4d9364' },
  { id: 'upper_limb', zh: '上肢', en: 'Upper', dark: '#e9c46a', light: '#c99a2e' },
  { id: 'lower_limb', zh: '下肢', en: 'Lower', dark: '#b497d6', light: '#7f5ea6' },
]

function getAxialLevelLabel(pos, isZh) {
  // 世界 Y ∈ [-1.92, 6.45]
  const y = -1.92 + (6.45 - (-1.92)) * pos
  if (y >= 5.35) return isZh ? '颅脑 / 面颅层' : 'Cranial Level'
  if (y >= 4.75) return isZh ? '颈椎 / 胸廓上口层' : 'Cervical / Thoracic Inlet'
  if (y >= 3.55) return isZh ? '胸廓 / 纵隔层' : 'Thoracic / Mediastinal'
  if (y >= 2.8) return isZh ? '腰腹层 (L1–L5)' : 'Lumbar / Abdominal'
  if (y >= 2.1) return isZh ? '骨盆 / 髋关节层' : 'Pelvis / Hip Level'
  if (y >= 0.75) return isZh ? '大腿 / 股骨干层' : 'Thigh / Femur Shaft'
  if (y >= 0.1) return isZh ? '膝关节层' : 'Knee Joint Level'
  if (y >= -1.2) return isZh ? '小腿 / 胫腓骨层' : 'Leg / Tibia-Fibula'
  return isZh ? '踝足层' : 'Ankle / Foot Level'
}

function ViewportBadges({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const modelMode = useStore((s) => s.modelMode)
  const viewMode = useStore((s) => s.viewMode)
  const clipPlane = useStore((s) => s.clipPlane)
  const theme = useStore((s) => s.theme)
  const isMulti = modelMode === 'male' || modelMode === 'female'

  const showLegend = !isMulti && viewMode === 'region'
  const showLevel = clipPlane?.axis === 'y'
  if (!showLegend && !showLevel) return null

  return (
    <div className="viewport-badges" aria-live="polite">
      {showLevel && (
        <div className="clip-level-badge">
          {isZh ? '横断面：' : 'Axial: '}<strong>{getAxialLevelLabel(clipPlane.position, isZh)}</strong>
        </div>
      )}
      {showLegend && (
        <div className="region-legend">
          {REGION_LEGEND.map((item) => (
            <span key={item.id} className="region-legend-item">
              <i style={{ background: theme === 'dark' ? item.dark : item.light }} />
              {isZh ? item.zh : item.en}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function PinDetailBanner({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const selectedPinId = useStore((s) => s.selectedPinId)
  const setSelectedPinId = useStore((s) => s.setSelectedPinId)
  const showPins = useStore((s) => s.showPins)
  if (!showPins || !selectedPinId) return null
  const pin = OSTEOLOGY_PINS.find((p) => p.id === selectedPinId)
  if (!pin) return null

  return (
    <div className="pin-detail-banner" role="status">
      <div className="pin-detail-head">
        <strong>📍 {isZh ? pin.nameZh : pin.nameEn}</strong>
        <span className="pin-detail-sub">{isZh ? pin.nameEn : pin.nameZh}</span>
        <button
          type="button"
          className="pin-detail-close"
          onClick={() => setSelectedPinId(null)}
          aria-label={isZh ? '关闭标志详情' : 'Close landmark note'}
        >
          ✕
        </button>
      </div>
      <p>{isZh ? pin.descZh : pin.descEn}</p>
    </div>
  )
}

/**
 * 可独立嵌入的 3D 人体解剖浏览组件（支持 CT 183 / 精细 BP3D 242 / 多系统男/女模型）
 */
export default function SkeletonViewer({
  className = '',
  showToolbar = true,
  onBoneSelect,
  locale = 'zh',
}) {
  const modelMode = useStore((s) => s.modelMode)
  const setModelMode = useStore((s) => s.setModelMode)
  const selectBone = useStore((s) => s.selectBone)
  const selectExtra = useStore((s) => s.selectExtra)
  const selectMultiPart = useStore((s) => s.selectMultiPart)
  const applyViewSnapshot = useStore((s) => s.applyViewSnapshot)
  const theme = useStore((s) => s.theme)
  const quizMode = useStore((s) => s.quizMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizResult = useStore((s) => s.quizResult)
  const multiQuizModeType = useStore((s) => s.multiQuizModeType)
  const multiQuizResult = useStore((s) => s.multiQuizResult)
  const inventoryMode = useStore((s) => s.inventoryMode)
  const presentMode = useStore((s) => s.presentMode)
  const presentAutoRotate = useStore((s) => s.presentAutoRotate)
  const openContextMenu = useStore((s) => s.openContextMenu)
  const closeContextMenu = useStore((s) => s.closeContextMenu)
  const reducedMotion = usePrefersReducedMotion()
  const controlsRef = useRef()
  const wrapperRef = useRef()
  const tooltipRef = useRef()
  const poseGetterRef = useRef(null)
  const hydratedUrlRef = useRef(false)
  const [canvasKey, setCanvasKey] = useState(0)
  const [contextLost, setContextLost] = useState(false)

  const activeModelPath = MODEL_PATHS[modelMode] || MODEL_PATHS.ct

  // 切换模型时立刻更新真实进度状态（已缓存模型不会闪烁进度条）
  useEffect(() => {
    markModelLoading(activeModelPath, modelMode)
  }, [activeModelPath, modelMode])

  const handleContextLost = useCallback(() => setContextLost(true), [])
  const handleContextRestored = useCallback(() => setContextLost(false), [])

  const handleModelError = useCallback(() => {
    clearModelGltf(activeModelPath)
    setContextLost(false)
  }, [activeModelPath])

  const handleModelRetry = useCallback((failedMode) => {
    const targetPath = MODEL_PATHS[failedMode] || activeModelPath
    clearModelGltf(targetPath)
    markModelLoading(targetPath, failedMode || modelMode)
    setContextLost(false)
    setCanvasKey((k) => k + 1)
  }, [activeModelPath, modelMode])

  const handleSwitchLightModel = useCallback(() => {
    clearModelGltf(activeModelPath)
    setContextLost(false)
    setModelMode('bp3d')
  }, [activeModelPath, setModelMode])

  // 挂载时从分享 URL 安全恢复视图快照（只执行一次）
  useEffect(() => {
    if (hydratedUrlRef.current || typeof window === 'undefined') return
    hydratedUrlRef.current = true
    const snapshot = decodeViewState(window.location.search)
    if (snapshot) {
      applyViewSnapshot(snapshot)
    }
  }, [applyViewSnapshot])

  const isMultiSystem = modelMode === 'male' || modelMode === 'female'
  const hideTooltip = quizMode && (
    isMultiSystem
      ? (multiQuizModeType === 'identify' && !multiQuizResult)
      : ((quizModeType === 'identify' || quizModeType === 'relation' || quizModeType === 'landmark') && !quizResult)
  )

  const handleHoverPointer = useCallback((boneId, clientX, clientY, customLabel = null) => {
    const el = tooltipRef.current
    const wrap = wrapperRef.current
    if (!el || !wrap) return
    if (!boneId && !customLabel) {
      el.style.opacity = '0'
      return
    }
    const state = useStore.getState()
    const multi = state.modelMode === 'male' || state.modelMode === 'female'
    const shouldHide = state.quizMode && (
      multi
        ? (state.multiQuizModeType === 'identify' && !state.multiQuizResult)
        : ((state.quizModeType === 'identify' || state.quizModeType === 'relation' || state.quizModeType === 'landmark') && !state.quizResult)
    )
    if (shouldHide) {
      el.style.opacity = '0'
      return
    }

    let nameZh
    let nameEn
    let latinName
    if (customLabel) {
      nameZh = customLabel.nameZh
      nameEn = customLabel.nameEn
      latinName = customLabel.latinName || ''
    } else {
      const bone = getBoneById(boneId)
      if (!bone) {
        el.style.opacity = '0'
        return
      }
      const meta = getBoneMeta(boneId)
      nameZh = bone.nameZh
      nameEn = bone.nameEn
      latinName = meta?.latinName || ''
    }

    const rect = wrap.getBoundingClientRect()
    const x = Math.min(rect.width - 210, Math.max(12, clientX - rect.left + 14))
    const y = Math.min(rect.height - 82, Math.max(12, clientY - rect.top - 12))
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`
    el.style.opacity = '1'
    el.children[0].textContent = nameZh
    el.children[1].textContent = nameEn
    el.children[2].textContent = latinName
  }, [])

  const handleOpenContextMenu = useCallback((payload, clientX, clientY) => {
    const wrap = wrapperRef.current
    if (!wrap) return
    const rect = wrap.getBoundingClientRect()
    const x = Math.min(rect.width - 190, Math.max(8, clientX - rect.left))
    const y = Math.min(rect.height - 340, Math.max(8, clientY - rect.top))
    openContextMenu({ ...payload, x, y })
  }, [openContextMenu])

  const handlePointerMissed = useCallback(() => {
    closeContextMenu()
    const state = useStore.getState()
    if (state.measureMode !== 'off') return
    if (state.quizMode && !state.quizResult) return
    if (isMultiSystem) {
      selectMultiPart(null)
    } else {
      selectBone(null)
      selectExtra(null)
    }
    if (onBoneSelect) onBoneSelect(null)
  }, [isMultiSystem, selectBone, selectExtra, selectMultiPart, onBoneSelect, closeContextMenu])

  return (
    <div ref={wrapperRef} className={`canvas-wrapper ${className}`.trim()}>
      <CanvasErrorBoundary
        modelMode={modelMode}
        locale={locale}
        onError={handleModelError}
        onRetry={handleModelRetry}
        onSwitchLightModel={handleSwitchLightModel}
      >
        <Canvas
          key={canvasKey}
          shadows
          dpr={[1, 2]}
          camera={{ position: DEFAULT_CAMERA.position, fov: 46 }}
          gl={{
            antialias: true,
            localClippingEnabled: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: theme === 'dark' ? 1.05 : 1.0,
          }}
          style={{ background: theme === 'dark' ? DARK_BG : LIGHT_BG }}
          onPointerMissed={handlePointerMissed}
        >
          <ContextLossWatcher
            onContextLost={handleContextLost}
            onContextRestored={handleContextRestored}
          />
          <hemisphereLight
            args={[
              theme === 'dark' ? '#fff4e0' : '#ffffff',
              theme === 'dark' ? '#252a45' : '#9c8f80',
              theme === 'dark' ? 0.55 : 0.72,
            ]}
          />
          <directionalLight
            position={[5, 9, 6]}
            intensity={theme === 'dark' ? 1.25 : 1.1}
            color="#fff4e3"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-6, 4, -5]} intensity={0.45} color="#c8dcff" />
          <pointLight position={[0, 8, -6]} intensity={0.35} color="#ffe8cc" />

          <Suspense fallback={null}>
            {isMultiSystem ? (
              <MultiSystemModel
                key={modelMode}
                sex={modelMode}
                onHoverPointer={handleHoverPointer}
                onOpenContextMenu={handleOpenContextMenu}
              />
            ) : (
              <SkeletonModel
                modelMode={modelMode}
                onHoverPointer={handleHoverPointer}
                onBoneSelect={onBoneSelect}
                onOpenContextMenu={handleOpenContextMenu}
              />
            )}
            <MeasureOverlay />
            <CameraController controlsRef={controlsRef} />
            <SceneBridge controlsRef={controlsRef} poseGetterRef={poseGetterRef} />
            {!inventoryMode && (
              <ContactShadows
                position={[0, -1.92, 0]}
                opacity={theme === 'dark' ? 0.45 : 0.32}
                scale={12}
                blur={2.2}
                far={4.5}
              />
            )}
          </Suspense>

          <OrbitControls
            ref={controlsRef}
            enableDamping
            enablePan
            enableZoom
            enableRotate
            autoRotate={presentMode && presentAutoRotate && !reducedMotion}
            autoRotateSpeed={1.2}
            minDistance={1.0}
            maxDistance={28}
            target={DEFAULT_CAMERA.target}
            rotateSpeed={1.1}
            zoomSpeed={1.15}
            panSpeed={0.85}
            dampingFactor={0.08}
            mouseButtons={{
              LEFT: THREE.MOUSE.ROTATE,
              MIDDLE: THREE.MOUSE.DOLLY,
              RIGHT: THREE.MOUSE.PAN,
            }}
            touches={{
              ONE: THREE.TOUCH.ROTATE,
              TWO: THREE.TOUCH.DOLLY_PAN,
            }}
          />
        </Canvas>
      </CanvasErrorBoundary>

      {contextLost && (
        <div className="canvas-error-overlay" role="alert">
          <div className="canvas-error-card">
            <div className="canvas-error-icon" aria-hidden="true">↻</div>
            <h3 className="canvas-error-title">
              {locale === 'en' ? 'Graphics context paused' : '3D 渲染上下文已暂停'}
            </h3>
            <p className="canvas-error-desc">
              {locale === 'en'
                ? 'Your browser reclaimed WebGL resources. Click below to restore the view.'
                : '浏览器临时回收了 WebGL 资源，点击下方按钮即可恢复 3D 视图。'}
            </p>
            <div className="canvas-error-actions">
              <button
                type="button"
                className="canvas-error-btn primary"
                onClick={() => handleModelRetry(modelMode)}
              >
                {locale === 'en' ? 'Restore 3D view' : '恢复 3D 视图'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        ref={tooltipRef}
        className="hover-tooltip"
        style={{ opacity: 0, display: hideTooltip ? 'none' : undefined }}
        aria-hidden="true"
      >
        <span className="hover-tooltip-zh" />
        <span className="hover-tooltip-en" />
        <span className="hover-tooltip-latin" />
      </div>

      <LoadingOverlay locale={locale} />
      <ViewportBadges locale={locale} />
      <PinDetailBanner locale={locale} />
      <MeasureHud locale={locale} />
      <ContextMenu locale={locale} />

      {showToolbar && !presentMode && <ViewportToolbar locale={locale} poseGetterRef={poseGetterRef} />}
    </div>
  )
}
