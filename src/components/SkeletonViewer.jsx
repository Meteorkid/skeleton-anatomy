import { Suspense, useRef, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows, useGLTF, useProgress } from '@react-three/drei'
import * as THREE from 'three'
import SkeletonModel from './SkeletonModel'
import MultiSystemModel from './MultiSystemModel'
import CameraController from './CameraController'
import ViewportToolbar from './ViewportToolbar'
import useStore from '../store/useStore'
import { getBoneById } from '../data/boneData'
import { getBoneMeta } from '../data/boneAnatomyMeta'
import { DEFAULT_CAMERA } from '../utils/meshBoneMap'

// 仅预加载默认 CT 模型（3.25 MiB），其余三套模型按需懒加载
useGLTF.preload('/models/ct_derived_human_skeleton.glb', false, true)

const DARK_BG = '#161829'
const LIGHT_BG = '#ebe4dc'

// 渲染在 Canvas 外部同级 DOM 中，避免 Drei <Html> 在 React 19 Suspense 卸载时触发 removeChild 竞态
function LoadingOverlay({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const theme = useStore((s) => s.theme)
  const { active, progress } = useProgress()
  if (!active) return null
  const textColor = theme === 'dark' ? '#e8dcc8' : '#2a2520'
  const trackBg = theme === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)'
  const pct = Math.min(100, Math.round(progress || 0))

  return (
    <div className="canvas-loader-overlay" role="status" aria-live="polite">
      <div className="canvas-loader" style={{ color: textColor }}>
        <div className="canvas-loader-title">
          {isZh ? `加载高精度 3D 模型... ${pct}%` : `Loading 3D model... ${pct}%`}
        </div>
        <div className="canvas-loader-track" style={{ background: trackBg }}>
          <div className="canvas-loader-bar" style={{ width: `${Math.max(8, pct)}%` }} />
        </div>
      </div>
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
  const selectBone = useStore((s) => s.selectBone)
  const selectExtra = useStore((s) => s.selectExtra)
  const selectMultiPart = useStore((s) => s.selectMultiPart)
  const theme = useStore((s) => s.theme)
  const quizMode = useStore((s) => s.quizMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizResult = useStore((s) => s.quizResult)
  const inventoryMode = useStore((s) => s.inventoryMode)
  const controlsRef = useRef()
  const wrapperRef = useRef()
  const tooltipRef = useRef()

  const isMultiSystem = modelMode === 'male' || modelMode === 'female'
  const hideTooltip = quizMode && (quizModeType === 'identify' || quizModeType === 'relation') && !quizResult

  const handleHoverPointer = useCallback((boneId, clientX, clientY, customLabel = null) => {
    const el = tooltipRef.current
    const wrap = wrapperRef.current
    if (!el || !wrap) return
    if (!boneId && !customLabel) {
      el.style.opacity = '0'
      return
    }
    const state = useStore.getState()
    if (state.quizMode && (state.quizModeType === 'identify' || state.quizModeType === 'relation') && !state.quizResult) {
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

  const handlePointerMissed = useCallback(() => {
    const state = useStore.getState()
    if (state.quizMode && !state.quizResult) return
    if (isMultiSystem) {
      selectMultiPart(null)
    } else {
      selectBone(null)
      selectExtra(null)
    }
    if (onBoneSelect) onBoneSelect(null)
  }, [isMultiSystem, selectBone, selectExtra, selectMultiPart, onBoneSelect])

  return (
    <div ref={wrapperRef} className={`canvas-wrapper ${className}`.trim()}>
      <Canvas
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
            />
          ) : (
            <SkeletonModel
              modelMode={modelMode}
              onHoverPointer={handleHoverPointer}
              onBoneSelect={onBoneSelect}
            />
          )}
          <CameraController controlsRef={controlsRef} />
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

      {showToolbar && <ViewportToolbar locale={locale} />}
    </div>
  )
}
