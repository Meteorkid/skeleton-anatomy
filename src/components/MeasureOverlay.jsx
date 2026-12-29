import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import useStore from '../store/useStore'
import { computeAngleDeg, computeDistanceCm, REFERENCE_ADULT_HEIGHT_CM } from '../utils/geometryMeasure'
import { ORTHO_REFERENCE_ANGLES } from '../data/clinicalAtlasData'

const POINT_COLORS = ['#38bdf8', '#f59e0b', '#4ade80']

// 模块级辅助函数，遵循 react-hooks/immutability，避免直接修改 Hook 内部对象
function buildLineGeometry(points) {
  const geo = new THREE.BufferGeometry()
  const positions = new Float32Array(points.length * 3)
  for (let i = 0; i < points.length; i++) {
    positions[i * 3] = points[i].p[0]
    positions[i * 3 + 1] = points[i].p[1]
    positions[i * 3 + 2] = points[i].p[2]
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return geo
}

// 3D 场景内的测距/测角点与连线（纯 Three.js 几何体，避免 Drei <Html> 在 React 19 中的卸载竞态）
export function MeasureOverlay() {
  const measureMode = useStore((s) => s.measureMode)
  const measurePoints = useStore((s) => s.measurePoints)

  const lineObj = useMemo(() => {
    if (measurePoints.length < 2) return null
    const geometry = buildLineGeometry(measurePoints)
    const material = new THREE.LineBasicMaterial({
      color: measureMode === 'angle' ? '#4ade80' : '#38bdf8',
      depthTest: false,
      transparent: true,
      opacity: 0.95,
    })
    const line = new THREE.Line(geometry, material)
    line.renderOrder = 4
    line.frustumCulled = false
    return line
  }, [measurePoints, measureMode])

  useEffect(() => {
    return () => {
      if (lineObj) {
        lineObj.geometry.dispose()
        lineObj.material.dispose()
      }
    }
  }, [lineObj])

  if (measureMode === 'off' || measurePoints.length === 0) return null

  return (
    <group>
      {measurePoints.map((pt, idx) => (
        <mesh key={`${idx}-${pt.p[0].toFixed(3)}`} position={pt.p} renderOrder={5}>
          <sphereGeometry args={[0.042, 14, 14]} />
          <meshStandardMaterial
            color={POINT_COLORS[idx] || '#38bdf8'}
            emissive={POINT_COLORS[idx] || '#38bdf8'}
            emissiveIntensity={0.85}
            roughness={0.2}
            depthTest={false}
            transparent
            opacity={0.96}
          />
        </mesh>
      ))}
      {lineObj && <primitive object={lineObj} />}
    </group>
  )
}

// Canvas 外部同级 HUD，显示测距/测角实时提示与结果
export function MeasureHud({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const measureMode = useStore((s) => s.measureMode)
  const measurePoints = useStore((s) => s.measurePoints)
  const clearMeasurePoints = useStore((s) => s.clearMeasurePoints)
  const setMeasureMode = useStore((s) => s.setMeasureMode)
  const [showRef, setShowRef] = useState(false)

  if (measureMode === 'off') return null

  const needed = measureMode === 'angle' ? 3 : 2
  const count = measurePoints.length
  const distanceCm = measureMode === 'distance' && count >= 2
    ? computeDistanceCm(measurePoints[0].p, measurePoints[1].p)
    : null
  const angleDeg = measureMode === 'angle' && count >= 3
    ? computeAngleDeg(measurePoints[0].p, measurePoints[1].p, measurePoints[2].p)
    : null

  return (
    <div className="measure-hud" role="status" aria-live="polite">
      <div className="measure-hud-head">
        <strong>
          {measureMode === 'distance'
            ? (isZh ? '📏 空间测距' : '📏 Distance')
            : (isZh ? '📐 角度测量' : '📐 Angle')}
        </strong>
        <span className="measure-hud-step">
          {count}/{needed}
        </span>
        <button
          type="button"
          className={`measure-hud-btn ${showRef ? 'active' : ''}`}
          aria-pressed={showRef}
          onClick={() => setShowRef((v) => !v)}
          title={isZh ? '查看骨科/放射学正常角度参考值' : 'Orthopedic reference angles'}
        >
          {isZh ? '参考值' : 'Ref'}
        </button>
        {count > 0 && (
          <button type="button" className="measure-hud-btn" onClick={clearMeasurePoints}>
            {isZh ? '清除' : 'Clear'}
          </button>
        )}
        <button
          type="button"
          className="pin-detail-close"
          onClick={() => setMeasureMode('off')}
          aria-label={isZh ? '退出测量模式' : 'Exit measurement mode'}
        >
          ✕
        </button>
      </div>

      {distanceCm !== null ? (
        <div className="measure-hud-result">
          <span className="measure-hud-value">
            ≈ {distanceCm.toFixed(1)} cm
            <small> ({Math.round(distanceCm * 10)} mm)</small>
          </span>
          <span className="measure-hud-note">
            {isZh
              ? `按成人参考身高 ${REFERENCE_ADULT_HEIGHT_CM} cm 估算；再点一次重新测量`
              : `Est. at ${REFERENCE_ADULT_HEIGHT_CM} cm stature; click to restart`}
          </span>
        </div>
      ) : angleDeg !== null ? (
        <div className="measure-hud-result">
          <span className="measure-hud-value">∠ABC ≈ {angleDeg.toFixed(1)}°</span>
          <span className="measure-hud-note">
            {isZh ? 'B 点为顶点；再点一次重新测量' : 'Vertex at B; click to restart'}
          </span>
        </div>
      ) : (
        <div className="measure-hud-hint">
          {measureMode === 'distance'
            ? (isZh ? `请在 3D 模型表面点击第 ${count + 1} 个测量点` : `Click point ${count + 1} on the 3D model`)
            : (isZh
              ? (count === 1 ? '请点击第 2 个点（角的顶点 B）' : `请在 3D 模型表面点击第 ${count + 1} 个点`)
              : (count === 1 ? 'Click point 2 (angle vertex B)' : `Click point ${count + 1} on the 3D model`))}
        </div>
      )}

      {measurePoints.length > 0 && (
        <div className="measure-hud-tags">
          {measurePoints.map((pt, idx) => (
            <span key={idx} className="measure-point-tag">
              <i style={{ background: POINT_COLORS[idx] }} />
              {String.fromCharCode(65 + idx)}{pt.label ? ` · ${pt.label}` : ''}
            </span>
          ))}
        </div>
      )}

      {showRef && (
        <div className="measure-ref-list" aria-label={isZh ? '骨科正常角度参考' : 'Orthopedic reference angles'}>
          {ORTHO_REFERENCE_ANGLES.map((item) => (
            <div key={item.id} className="measure-ref-row">
              <span className="measure-ref-name">{isZh ? item.labelZh : item.labelEn}</span>
              <strong className="measure-ref-val">{item.range}</strong>
              <span className="measure-ref-note">{isZh ? item.noteZh : item.noteEn}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
