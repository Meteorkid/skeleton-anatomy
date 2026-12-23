import { useMemo, useRef, useCallback, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../store/useStore'
import { bones } from '../data/boneData'
import { getBonePositions } from '../utils/bonePositions'
import {
  ACCESSORY_MESH_NAMES,
  CRANIUM_BONE_IDS,
  EAR_OSSICLE_IDS,
  ESTIMATED_BONE_IDS,
  resolveBoneIdFromMeshName,
  resolveCraniumSubBone,
  stripMeshSuffix,
} from '../utils/meshBoneMap'

const MODEL_PATH = '/models/ct_derived_human_skeleton.glb'
const MODEL_SCALE = [4.7202, 4.8167, 4.6351]
const MODEL_POS = [0.0452, 2.655, 0.1345]

const bonePositions = getBonePositions()
const boneCategoryMap = new Map(bones.map((b) => [b.id, b.category]))
const CRANIUM_INTERNAL_SET = new Set([...CRANIUM_BONE_IDS.filter((id) => id !== 'frontal'), ...EAR_OSSICLE_IDS])

// 颜色常量（暗/亮色主题与交互态）
const COLOR_DARK_BASE = new THREE.Color('#e6d9c3')
const COLOR_LIGHT_BASE = new THREE.Color('#d6cab3')
const COLOR_SELECTED = new THREE.Color('#ff9a62')
const COLOR_EMISSIVE_SELECTED = new THREE.Color('#ff551a')
const COLOR_HOVERED = new THREE.Color('#ffd0a6')
const COLOR_EMISSIVE_HOVERED = new THREE.Color('#ff8c42')
const COLOR_QUIZ_TARGET = new THREE.Color('#67e8f9')
const COLOR_EMISSIVE_QUIZ = new THREE.Color('#0891b2')
const COLOR_CORRECT = new THREE.Color('#4ade80')
const COLOR_EMISSIVE_CORRECT = new THREE.Color('#16a34a')
const COLOR_WRONG = new THREE.Color('#f87171')
const COLOR_EMISSIVE_WRONG = new THREE.Color('#dc2626')
const COLOR_BLACK = new THREE.Color('#000000')

// 解析点击/悬停命中的真实骨骼 ID
function resolveHitBoneId(mesh, worldPoint) {
  const rawName = mesh?.name || mesh?.parent?.name || ''
  const stripped = stripMeshSuffix(rawName)
  if (!stripped || ACCESSORY_MESH_NAMES.has(stripped)) return null
  if (stripped === 'Cranium') {
    return resolveCraniumSubBone(worldPoint, bonePositions)
  }
  return resolveBoneIdFromMeshName(stripped)
}

// 预计算骨骼中心与爆炸位移（复用模块级临时向量，无 GC）
const _bbox = new THREE.Box3()
const _meshCenterWorld = new THREE.Vector3()
const _skelCenterWorld = new THREE.Vector3()
const _offsetWorld = new THREE.Vector3()
const _baseLocal = new THREE.Vector3()
const _targetLocal = new THREE.Vector3()
const _targetWorld = new THREE.Vector3()

// 从克隆的 GLB 场景中提取骨骼 mesh 记录并预计算爆炸位移
function initMeshRecords(cloned) {
  cloned.updateMatrixWorld(true)
  const records = []
  cloned.traverse((child) => {
    if (!child.isMesh) return
    if (!child.userData.__clonedMaterial) {
      const mat = child.material.clone()
      mat.roughness = 0.58
      mat.metalness = 0.04
      mat.color.copy(COLOR_DARK_BASE)
      mat.emissive.copy(COLOR_BLACK)
      mat.emissiveIntensity = 0
      child.material = mat
      child.userData.__clonedMaterial = true
      child.userData.__basePos = child.position.clone()
    }
    child.castShadow = true
    child.receiveShadow = true

    const rawName = child.name || child.parent?.name || ''
    const stripped = stripMeshSuffix(rawName)
    const isAccessory = ACCESSORY_MESH_NAMES.has(stripped)
    const boneId = isAccessory ? null : resolveBoneIdFromMeshName(stripped)
    const isCranium = stripped === 'Cranium'
    const category = boneId ? boneCategoryMap.get(boneId) : (isAccessory ? 'upper_limb' : null)

    records.push({
      mesh: child,
      material: child.material,
      stripped,
      boneId,
      isCranium,
      isAccessory,
      category,
      basePos: child.userData.__basePos,
      explodeOffsetLocal: new THREE.Vector3(),
    })
  })

  _bbox.setFromObject(cloned)
  _bbox.getCenter(_skelCenterWorld)

  for (const rec of records) {
    _bbox.setFromObject(rec.mesh)
    _bbox.getCenter(_meshCenterWorld)

    const dx = _meshCenterWorld.x - _skelCenterWorld.x
    const dy = _meshCenterWorld.y - _skelCenterWorld.y
    const dz = _meshCenterWorld.z - _skelCenterWorld.z

    _offsetWorld.set(dx * 0.95, dy * 0.42, dz * 1.35)
    if (_offsetWorld.lengthSq() < 0.01) {
      _offsetWorld.set(0, 0.25, 0)
    }

    if (rec.mesh.parent) {
      _baseLocal.copy(_meshCenterWorld)
      rec.mesh.parent.worldToLocal(_baseLocal)
      _targetWorld.copy(_meshCenterWorld).add(_offsetWorld)
      _targetLocal.copy(_targetWorld)
      rec.mesh.parent.worldToLocal(_targetLocal)
      rec.explodeOffsetLocal.copy(_targetLocal).sub(_baseLocal)
    }
  }
  return records
}

// 批量同步骨骼 mesh 的可见性、透明度、剖面裁剪、主题色与高亮态
function applyMeshMaterials(meshRecords, state) {
  if (!meshRecords.length) return
  const {
    theme,
    selectedBone,
    hoveredBone,
    viewMode,
    clipPlane,
    hiddenCategories,
    quizMode,
    quizModeType,
    quizBone,
    quizResult,
    quizWrongBone,
  } = state

  const clipActive = clipPlane && clipPlane.axis !== 'none'
  if (clipActive) {
    updateClipPlaneGeometry(clipPlane)
  }

  const hiddenSet = new Set(hiddenCategories)
  const baseColor = theme === 'dark' ? COLOR_DARK_BASE : COLOR_LIGHT_BASE
  const isQuizIdentifyPending = quizMode && quizModeType === 'identify' && !quizResult
  const isQuizFindPending = quizMode && quizModeType === 'find' && !quizResult

  const activeFocusId = isQuizIdentifyPending
    ? quizBone
    : isQuizFindPending
      ? null
      : selectedBone

  const focusIsCraniumInternal = Boolean(activeFocusId && CRANIUM_INTERNAL_SET.has(activeFocusId))
  const hoveredIsCraniumSub = Boolean(
    !isQuizIdentifyPending &&
    hoveredBone &&
    hoveredBone !== activeFocusId &&
    CRANIUM_BONE_IDS.includes(hoveredBone) &&
    hoveredBone !== 'frontal'
  )

  for (const rec of meshRecords) {
    const { mesh, material, boneId, isCranium, category } = rec
    const categoryHidden = category ? hiddenSet.has(category) : false

    const isCraniumTargetForSub = isCranium && focusIsCraniumInternal
    const isExactSelected = activeFocusId && boneId === activeFocusId
    const isCorrectReveal = quizMode && quizResult === 'correct' && boneId === quizBone
    const isWrongTargetReveal = quizMode && quizResult === 'wrong' && boneId === quizBone
    const isWrongClicked = quizMode && quizResult === 'wrong' && quizWrongBone && boneId === quizWrongBone
    const isHovered =
      !isQuizIdentifyPending &&
      hoveredBone &&
      hoveredBone !== activeFocusId &&
      (boneId === hoveredBone || (isCranium && hoveredIsCraniumSub && hoveredBone !== 'frontal'))

    if (categoryHidden && !isExactSelected && !isCraniumTargetForSub) {
      mesh.visible = false
      continue
    }

    if (viewMode === 'isolate' && activeFocusId) {
      const keepVisible = isExactSelected || isCraniumTargetForSub
      mesh.visible = keepVisible
      if (!keepVisible) continue
    } else {
      mesh.visible = true
    }

    const shouldGhost =
      (viewMode === 'ghost' && activeFocusId && !isExactSelected && !isCraniumTargetForSub) ||
      isCraniumTargetForSub

    const targetTransparent = Boolean(shouldGhost)
    const targetOpacity = shouldGhost ? (isCraniumTargetForSub ? 0.22 : 0.16) : 1
    const targetDepthWrite = !shouldGhost
    const targetPlanes = clipActive ? ACTIVE_CLIP_PLANES : null
    const targetSide = clipActive ? THREE.DoubleSide : THREE.FrontSide

    let needsShaderUpdate = false
    if (material.transparent !== targetTransparent) {
      material.transparent = targetTransparent
      needsShaderUpdate = true
    }
    material.opacity = targetOpacity
    material.depthWrite = targetDepthWrite

    // 三轴剖面裁剪：复用常量数组，避免滑块拖动时重编 shader
    if (material.clippingPlanes !== targetPlanes) {
      material.clippingPlanes = targetPlanes
      material.clipShadows = Boolean(clipActive)
      needsShaderUpdate = true
    }
    if (material.side !== targetSide) {
      material.side = targetSide
      needsShaderUpdate = true
    }

    if (isCorrectReveal) {
      material.color.copy(COLOR_CORRECT)
      material.emissive.copy(COLOR_EMISSIVE_CORRECT)
      material.emissiveIntensity = 0.42
    } else if (isWrongClicked) {
      material.color.copy(COLOR_WRONG)
      material.emissive.copy(COLOR_EMISSIVE_WRONG)
      material.emissiveIntensity = 0.45
    } else if (isWrongTargetReveal) {
      material.color.copy(COLOR_CORRECT)
      material.emissive.copy(COLOR_EMISSIVE_CORRECT)
      material.emissiveIntensity = 0.4
    } else if (isQuizIdentifyPending && isExactSelected) {
      material.color.copy(COLOR_QUIZ_TARGET)
      material.emissive.copy(COLOR_EMISSIVE_QUIZ)
      material.emissiveIntensity = 0.45
    } else if (isExactSelected) {
      material.color.copy(COLOR_SELECTED)
      material.emissive.copy(COLOR_EMISSIVE_SELECTED)
      material.emissiveIntensity = 0.36
    } else if (isHovered && !isCraniumTargetForSub) {
      material.color.copy(COLOR_HOVERED)
      material.emissive.copy(COLOR_EMISSIVE_HOVERED)
      material.emissiveIntensity = isQuizFindPending ? 0.18 : 0.24
    } else {
      material.color.copy(baseColor)
      material.emissive.copy(COLOR_BLACK)
      material.emissiveIntensity = 0
    }
    if (needsShaderUpdate) {
      material.needsUpdate = true
    }
  }
}

function stepExplode(meshRecords, t) {
  for (const rec of meshRecords) {
    rec.mesh.position.copy(rec.basePos).addScaledVector(rec.explodeOffsetLocal, t)
  }
}

function stepQuizPulse(meshRecords, quizBone, intensity) {
  for (const rec of meshRecords) {
    if (rec.boneId === quizBone) {
      rec.material.emissiveIntensity = intensity
    }
  }
}

// 预计算世界坐标包围盒边界，用于三轴剖面裁剪与参考平面
const CLIP_BOUNDS = {
  x: { min: -1.75, max: 1.75 },
  y: { min: -1.92, max: 6.45 },
  z: { min: -0.5, max: 0.85 },
}

const clipPlaneObj = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)
const ACTIVE_CLIP_PLANES = [clipPlaneObj]

function updateClipPlaneGeometry(clipPlane) {
  const { axis, position, invert } = clipPlane
  if (axis === 'none') return null
  const range = CLIP_BOUNDS[axis]
  const coord = range.min + (range.max - range.min) * position
  const sign = invert ? 1 : -1
  if (axis === 'x') {
    clipPlaneObj.normal.set(sign, 0, 0)
  } else if (axis === 'y') {
    clipPlaneObj.normal.set(0, sign, 0)
  } else {
    clipPlaneObj.normal.set(0, 0, sign)
  }
  clipPlaneObj.constant = -sign * coord
  return coord
}

function GLBSkeleton({ onHoverPointer }) {
  const { scene } = useGLTF(MODEL_PATH, false, true)
  const theme = useStore((s) => s.theme)
  const selectedBone = useStore((s) => s.selectedBone)
  const hoveredBone = useStore((s) => s.hoveredBone)
  const viewMode = useStore((s) => s.viewMode)
  const explodeFactor = useStore((s) => s.explodeFactor)
  const clipPlane = useStore((s) => s.clipPlane)
  const hiddenCategories = useStore((s) => s.hiddenCategories)
  const quizMode = useStore((s) => s.quizMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizBone = useStore((s) => s.quizBone)
  const quizResult = useStore((s) => s.quizResult)
  const quizWrongBone = useStore((s) => s.quizWrongBone)

  const selectBoneAndFly = useStore((s) => s.selectBoneAndFly)
  const submitQuizAttempt = useStore((s) => s.submitQuizAttempt)
  const setHovered = useStore((s) => s.setHovered)

  const groupRef = useRef()
  const meshRecordsRef = useRef([])
  const hoveredIdRef = useRef(null)
  const explodeCurrentRef = useRef(0)
  const quizPulseRef = useRef(0)
  const { camera } = useThree()

  // 仅克隆一次场景，避免切换主题时重复克隆 28.4 万顶点
  const cloned = useMemo(() => {
    const clone = scene.clone(true)
    clone.scale.set(...MODEL_SCALE)
    clone.position.set(...MODEL_POS)
    return clone
  }, [scene])

  // 初始化材质、爆炸向量与最小调试引用（通过模块函数操作 Three.js 对象）
  useEffect(() => {
    const records = initMeshRecords(cloned)
    meshRecordsRef.current = records

    window.__debugGLBGroup = groupRef.current
    window.__debugCamera = camera
    window.__debugBonePositions = bonePositions
    window.__debugTHREE = THREE
    window.__resolveBoneFromMesh = (name) => resolveBoneIdFromMeshName(name)
    window.__resolveCraniumSubBone = (point) => resolveCraniumSubBone(point, bonePositions)
    window.__meshRecordsCount = records.length
    return () => {
      document.body.style.cursor = 'default'
    }
  }, [cloned, camera])

  // 根据交互状态、视图模式、剖面裁剪、测验状态与主题批量更新所有材质
  useEffect(() => {
    applyMeshMaterials(meshRecordsRef.current, {
      theme,
      selectedBone,
      hoveredBone,
      viewMode,
      clipPlane,
      hiddenCategories,
      quizMode,
      quizModeType,
      quizBone,
      quizResult,
      quizWrongBone,
    })
  }, [
    cloned,
    theme,
    selectedBone,
    hoveredBone,
    viewMode,
    clipPlane,
    hiddenCategories,
    quizMode,
    quizModeType,
    quizBone,
    quizResult,
    quizWrongBone,
  ])

  // 每帧平滑插值爆炸视图 + 测验未知骨骼呼吸脉动
  useFrame((_, delta) => {
    const meshRecords = meshRecordsRef.current
    if (!meshRecords.length) return
    const dt = Math.min(delta, 0.05)

    if (Math.abs(explodeCurrentRef.current - explodeFactor) > 0.0005) {
      explodeCurrentRef.current = THREE.MathUtils.lerp(
        explodeCurrentRef.current,
        explodeFactor,
        1 - Math.exp(-dt * 9)
      )
      stepExplode(meshRecords, explodeCurrentRef.current)
    }

    if (quizMode && quizModeType === 'identify' && !quizResult && quizBone) {
      quizPulseRef.current += dt * 3.2
      const intensity = 0.36 + Math.sin(quizPulseRef.current) * 0.18
      stepQuizPulse(meshRecords, quizBone, intensity)
    }
  })

  // 3D 点击：直接 O(1) 读取 mesh 名称映射（Cranium 内细分按 3D 距离消歧）
  const handleClick = useCallback(
    (e) => {
      if (!e.object?.visible) return
      e.stopPropagation()
      const boneId = resolveHitBoneId(e.object, e.point)
      if (!boneId) return

      if (quizMode && quizModeType === 'find' && !quizResult) {
        const isCorrect = boneId === quizBone
        submitQuizAttempt(isCorrect, boneId)
        return
      }
      if (quizMode && quizModeType === 'identify' && !quizResult) {
        return
      }

      selectBoneAndFly(boneId)
    },
    [quizMode, quizModeType, quizResult, quizBone, submitQuizAttempt, selectBoneAndFly]
  )

  const handlePointerMove = useCallback(
    (e) => {
      if (!e.object?.visible) return
      e.stopPropagation()
      const boneId = resolveHitBoneId(e.object, e.point)
      if (boneId !== hoveredIdRef.current) {
        hoveredIdRef.current = boneId
        setHovered(boneId)
        document.body.style.cursor = boneId ? 'pointer' : 'default'
      }
      if (onHoverPointer) {
        onHoverPointer(boneId, e.clientX, e.clientY)
      }
    },
    [setHovered, onHoverPointer]
  )

  const handlePointerOut = useCallback(() => {
    hoveredIdRef.current = null
    setHovered(null)
    document.body.style.cursor = 'default'
    if (onHoverPointer) onHoverPointer(null, 0, 0)
  }, [setHovered, onHoverPointer])

  return (
    <primitive
      ref={groupRef}
      object={cloned}
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
    />
  )
}

// 精确定位指示器：仅用于 26 块无独立 GLB 网格的估算位置骨骼（20 颅骨细分 + 6 听小骨）
const markerGeo = new THREE.SphereGeometry(1, 16, 12)

function EstimatedMarker({ boneId, variant }) {
  const ref = useRef()
  const pos = bonePositions[boneId]
  const baseSize = pos
    ? Math.max(0.032, (Array.isArray(pos.s) ? Math.max(...pos.s) : pos.s) * 0.45)
    : 0.04

  useFrame((_, delta) => {
    if (!ref.current) return
    if (variant === 'hover') {
      ref.current.scale.setScalar(baseSize * 0.85)
      return
    }
    ref.current.userData.phase = (ref.current.userData.phase || 0) + delta * 3.0
    const pulse = 1 + Math.sin(ref.current.userData.phase) * 0.18
    ref.current.scale.setScalar(baseSize * pulse)
  })

  if (!pos) return null
  const color = variant === 'quiz'
    ? '#22d3ee'
    : variant === 'hover'
      ? '#ffaa66'
      : variant === 'correct'
        ? '#4ade80'
        : '#ff551a'

  return (
    <mesh ref={ref} position={pos.p} renderOrder={2}>
      <primitive object={markerGeo} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={variant === 'hover' ? 0.45 : 0.9}
        roughness={0.25}
        transparent
        opacity={variant === 'hover' ? 0.45 : 0.78}
        depthWrite={false}
      />
    </mesh>
  )
}

function SelectionIndicators() {
  const selectedBone = useStore((s) => s.selectedBone)
  const hoveredBone = useStore((s) => s.hoveredBone)
  const quizMode = useStore((s) => s.quizMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizBone = useStore((s) => s.quizBone)
  const quizResult = useStore((s) => s.quizResult)

  const isQuizIdentifyPending = quizMode && quizModeType === 'identify' && !quizResult
  const markers = []

  if (isQuizIdentifyPending && quizBone && ESTIMATED_BONE_IDS.has(quizBone)) {
    markers.push(<EstimatedMarker key={`quiz-${quizBone}`} boneId={quizBone} variant="quiz" />)
  } else if (quizMode && quizResult && quizBone && ESTIMATED_BONE_IDS.has(quizBone)) {
    markers.push(<EstimatedMarker key={`res-${quizBone}`} boneId={quizBone} variant="correct" />)
  } else {
    if (hoveredBone && hoveredBone !== selectedBone && ESTIMATED_BONE_IDS.has(hoveredBone)) {
      markers.push(<EstimatedMarker key={`hover-${hoveredBone}`} boneId={hoveredBone} variant="hover" />)
    }
    if (selectedBone && ESTIMATED_BONE_IDS.has(selectedBone)) {
      markers.push(<EstimatedMarker key={`sel-${selectedBone}`} boneId={selectedBone} variant="selected" />)
    }
  }

  return <group>{markers}</group>
}

// 三轴剖面参考半透明平面（矢状/冠状/横断）
function ClippingGuide() {
  const clipPlane = useStore((s) => s.clipPlane)
  const theme = useStore((s) => s.theme)
  if (!clipPlane || clipPlane.axis === 'none') return null

  const range = CLIP_BOUNDS[clipPlane.axis]
  const coord = range.min + (range.max - range.min) * clipPlane.position
  let position
  let rotation
  let args

  if (clipPlane.axis === 'x') {
    position = [coord, 2.25, 0.18]
    rotation = [0, Math.PI / 2, 0]
    args = [2.2, 9.0]
  } else if (clipPlane.axis === 'y') {
    position = [0, coord, 0.18]
    rotation = [-Math.PI / 2, 0, 0]
    args = [4.2, 2.2]
  } else {
    position = [0, 2.25, coord]
    rotation = [0, 0, 0]
    args = [4.2, 9.0]
  }

  return (
    <mesh position={position} rotation={rotation} renderOrder={1}>
      <planeGeometry args={args} />
      <meshBasicMaterial
        color={theme === 'dark' ? '#38bdf8' : '#0284c7'}
        transparent
        opacity={0.09}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  )
}

export default function SkeletonModel({ onHoverPointer }) {
  return (
    <group>
      <GLBSkeleton onHoverPointer={onHoverPointer} />
      <SelectionIndicators />
      <ClippingGuide />
    </group>
  )
}
