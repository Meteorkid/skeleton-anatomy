import { useMemo, useRef, useCallback, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../store/useStore'
import { bones, getBoneById } from '../data/boneData'
import { getArticulatingBoneIds } from '../data/boneAnatomyMeta'
import { getBp3dExtraInfo, resolveBp3dBoneId } from '../data/bp3dManifest'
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
import { computeInventoryGrid } from '../utils/inventoryLayout'
import { getPinsForModel } from '../data/osteologyPins'

const CT_MODEL_PATH = '/models/ct_derived_human_skeleton.glb'
const BP3D_MODEL_PATH = '/models/bp3d_skeleton_242.glb'
const CT_SCALE = [4.7202, 4.8167, 4.6351]
const CT_POS = [0.0452, 2.655, 0.1345]

const bonePositions = getBonePositions()
const boneCategoryMap = new Map(bones.map((b) => [b.id, b.category]))
const CRANIUM_INTERNAL_SET = new Set([...CRANIUM_BONE_IDS.filter((id) => id !== 'frontal'), ...EAR_OSSICLE_IDS])

// 颜色常量
const COLOR_DARK_BASE = new THREE.Color('#e6d9c3')
const COLOR_LIGHT_BASE = new THREE.Color('#d6cab3')
const COLOR_CARTILAGE_DARK = new THREE.Color('#7eb8da')
const COLOR_CARTILAGE_LIGHT = new THREE.Color('#5a9bc4')

// Visible Body / Complete Anatomy 风格解剖分区教学着色
const REGION_COLORS_DARK = {
  skull: new THREE.Color('#f4a261'),
  ear_ossicles: new THREE.Color('#e76f51'),
  vertebrae: new THREE.Color('#72b5e8'),
  thorax: new THREE.Color('#8ac99c'),
  upper_limb: new THREE.Color('#e9c46a'),
  lower_limb: new THREE.Color('#b497d6'),
}
const REGION_COLORS_LIGHT = {
  skull: new THREE.Color('#d97736'),
  ear_ossicles: new THREE.Color('#c84d31'),
  vertebrae: new THREE.Color('#3b82b6'),
  thorax: new THREE.Color('#4d9364'),
  upper_limb: new THREE.Color('#c99a2e'),
  lower_limb: new THREE.Color('#7f5ea6'),
}
const COLOR_SELECTED = new THREE.Color('#ff9a62')
const COLOR_EMISSIVE_SELECTED = new THREE.Color('#ff551a')
const COLOR_NEIGHBOR = new THREE.Color('#f7d58b')
const COLOR_EMISSIVE_NEIGHBOR = new THREE.Color('#c28714')
const COLOR_HOVERED = new THREE.Color('#ffd0a6')
const COLOR_EMISSIVE_HOVERED = new THREE.Color('#ff8c42')
const COLOR_QUIZ_TARGET = new THREE.Color('#67e8f9')
const COLOR_EMISSIVE_QUIZ = new THREE.Color('#0891b2')
const COLOR_CORRECT = new THREE.Color('#4ade80')
const COLOR_EMISSIVE_CORRECT = new THREE.Color('#16a34a')
const COLOR_WRONG = new THREE.Color('#f87171')
const COLOR_EMISSIVE_WRONG = new THREE.Color('#dc2626')
const COLOR_BLACK = new THREE.Color('#000000')

// 世界空间剖面裁剪边界与复用 Plane 数组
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
  if (axis === 'x') clipPlaneObj.normal.set(sign, 0, 0)
  else if (axis === 'y') clipPlaneObj.normal.set(0, sign, 0)
  else clipPlaneObj.normal.set(0, 0, sign)
  clipPlaneObj.constant = -sign * coord
  return coord
}

function resolveHitTarget(mesh, worldPoint, isBp3d) {
  const rawName = mesh?.name || mesh?.parent?.name || ''
  if (isBp3d) {
    const boneId = resolveBp3dBoneId(rawName)
    if (boneId) return { kind: 'bone', boneId }
    const extra = getBp3dExtraInfo(rawName)
    if (extra) return { kind: 'extra', extra }
    return null
  }
  const stripped = stripMeshSuffix(rawName)
  if (!stripped || ACCESSORY_MESH_NAMES.has(stripped)) return null
  if (stripped === 'Cranium') {
    return { kind: 'bone', boneId: resolveCraniumSubBone(worldPoint, bonePositions) }
  }
  const boneId = resolveBoneIdFromMeshName(stripped)
  return boneId ? { kind: 'bone', boneId } : null
}

// 复用模块级临时向量，避免初始化与每帧产生 GC
const _bbox = new THREE.Box3()
const _size = new THREE.Vector3()
const _center = new THREE.Vector3()
const _meshCenterWorld = new THREE.Vector3()
const _skelCenterWorld = new THREE.Vector3()
const _offsetWorld = new THREE.Vector3()
const _baseLocal = new THREE.Vector3()
const _targetLocal = new THREE.Vector3()
const _targetWorld = new THREE.Vector3()
const _curTargetPos = new THREE.Vector3()
const _curTargetScale = new THREE.Vector3()

function normalizeBp3dToFrame(cloned) {
  cloned.scale.set(1, 1, 1)
  cloned.position.set(0, 0, 0)
  cloned.updateMatrixWorld(true)
  _bbox.setFromObject(cloned)
  _bbox.getSize(_size)
  _bbox.getCenter(_center)
  const targetHeight = 8.15
  const scale = _size.y > 0 ? targetHeight / _size.y : 1
  cloned.scale.setScalar(scale)
  cloned.position.set(-_center.x * scale, -_bbox.min.y * scale - 1.85, -_center.z * scale + 0.08)
  cloned.updateMatrixWorld(true)
}

function initMeshRecords(cloned, isBp3d) {
  if (isBp3d) {
    normalizeBp3dToFrame(cloned)
  } else {
    cloned.updateMatrixWorld(true)
  }

  const records = []
  cloned.traverse((child) => {
    if (!child.isMesh) return
    if (!child.userData.__clonedMaterial) {
      const mat = child.material
        ? child.material.clone()
        : new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0.04 })
      mat.roughness = 0.58
      mat.metalness = 0.04
      mat.color.copy(COLOR_DARK_BASE)
      mat.emissive.copy(COLOR_BLACK)
      mat.emissiveIntensity = 0
      mat.customProgramCacheKey = () => 'skeleton-cutaway-tint-v1'
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           if (!gl_FrontFacing) {
             diffuseColor.rgb *= vec3(0.42, 0.36, 0.30);
           }`
        )
      }
      child.material = mat
      child.userData.__clonedMaterial = true
      child.userData.__basePos = child.position.clone()
      child.userData.__baseScale = child.scale.clone()
    }
    child.castShadow = true
    child.receiveShadow = true

    const rawName = child.name || child.parent?.name || ''
    let stripped
    let isAccessory = false
    let isCranium = false
    let isCartilage = false
    let extraInfo = null
    let boneId
    let category = 'upper_limb'

    if (isBp3d) {
      stripped = rawName.trim()
      boneId = resolveBp3dBoneId(rawName)
      if (!boneId) {
        extraInfo = getBp3dExtraInfo(rawName)
        if (extraInfo) {
          isCartilage = extraInfo.kind === 'disc' || extraInfo.kind === 'cartilage'
          isAccessory = extraInfo.kind === 'sesamoid'
          category = extraInfo.category
        }
      } else {
        category = boneCategoryMap.get(boneId) || 'upper_limb'
      }
    } else {
      stripped = stripMeshSuffix(rawName)
      isAccessory = ACCESSORY_MESH_NAMES.has(stripped)
      boneId = isAccessory ? null : resolveBoneIdFromMeshName(stripped)
      isCranium = stripped === 'Cranium'
      category = boneId ? (boneCategoryMap.get(boneId) || 'upper_limb') : 'upper_limb'
    }

    _bbox.setFromObject(child)
    _bbox.getSize(_size)
    const maxDim = Math.max(_size.x, _size.y, _size.z, 0.05)

    records.push({
      mesh: child,
      material: child.material,
      stripped,
      boneId,
      extraInfo,
      isCranium,
      isCartilage,
      isAccessory,
      category,
      maxDim,
      basePos: child.userData.__basePos,
      baseScale: child.userData.__baseScale,
      explodeOffsetLocal: new THREE.Vector3(),
      inventoryPosLocal: child.userData.__basePos.clone(),
      inventoryScaleFactor: 1,
    })
  })

  _bbox.setFromObject(cloned)
  _bbox.getCenter(_skelCenterWorld)

  const cols = isBp3d ? 18 : 16
  const inventoryItems = records.map((rec, idx) => ({
    id: `${rec.stripped}__${idx}`,
    category: rec.category,
    maxDim: rec.maxDim,
  }))
  const gridMap = computeInventoryGrid(inventoryItems, {
    cols,
    cellX: isBp3d ? 0.78 : 0.84,
    cellY: isBp3d ? 0.74 : 0.78,
    originY: 2.2,
  })

  for (let i = 0; i < records.length; i++) {
    const rec = records[i]
    _bbox.setFromObject(rec.mesh)
    _bbox.getCenter(_meshCenterWorld)

    const dx = _meshCenterWorld.x - _skelCenterWorld.x
    const dy = _meshCenterWorld.y - _skelCenterWorld.y
    const dz = _meshCenterWorld.z - _skelCenterWorld.z
    _offsetWorld.set(dx * 0.95, dy * 0.42, dz * 1.35)
    if (_offsetWorld.lengthSq() < 0.01) {
      _offsetWorld.set(0, 0.25, 0)
    }

    const cell = gridMap.get(inventoryItems[i].id)
    rec.inventoryScaleFactor = THREE.MathUtils.clamp((isBp3d ? 0.62 : 0.68) / rec.maxDim, 0.28, 3.2)

    if (rec.mesh.parent) {
      _baseLocal.copy(_meshCenterWorld)
      rec.mesh.parent.worldToLocal(_baseLocal)

      _targetWorld.copy(_meshCenterWorld).add(_offsetWorld)
      _targetLocal.copy(_targetWorld)
      rec.mesh.parent.worldToLocal(_targetLocal)
      rec.explodeOffsetLocal.copy(_targetLocal).sub(_baseLocal)

      if (cell) {
        _targetWorld.set(cell.x, cell.y, cell.z)
        _targetLocal.copy(_targetWorld)
        rec.mesh.parent.worldToLocal(_targetLocal)
        rec.inventoryPosLocal.copy(rec.basePos).add(_targetLocal).sub(_baseLocal)
      }
    }
  }

  return records
}

function isExactOrQuizTarget(boneId, activeFocusId, quizMode, quizResult, quizBone) {
  if (!boneId) return false
  if (activeFocusId && boneId === activeFocusId) return true
  if (quizMode && !quizResult && boneId === quizBone) return true
  return false
}

function applyMeshMaterials(meshRecords, state) {
  if (!meshRecords.length) return
  const {
    isBp3d,
    theme,
    selectedBone,
    selectedExtraId,
    hoveredBone,
    hoveredExtraId,
    showCartilage,
    viewMode,
    showArticulations,
    clipPlane,
    hiddenCategories,
    hiddenBoneIds,
    quizMode,
    quizModeType,
    quizBone,
    quizCorrectOptionId,
    quizResult,
    quizWrongBone,
  } = state

  const clipActive = clipPlane && clipPlane.axis !== 'none'
  if (clipActive) {
    updateClipPlaneGeometry(clipPlane)
  }

  const hiddenSet = new Set(hiddenCategories)
  const hiddenBoneSet = new Set(hiddenBoneIds)
  const baseColor = theme === 'dark' ? COLOR_DARK_BASE : COLOR_LIGHT_BASE
  const cartilageBase = theme === 'dark' ? COLOR_CARTILAGE_DARK : COLOR_CARTILAGE_LIGHT
  const isQuizIdentifyPending = quizMode && quizModeType === 'identify' && !quizResult
  const isQuizRelationPending = quizMode && quizModeType === 'relation' && !quizResult
  const isQuizFindPending = quizMode && quizModeType === 'find' && !quizResult
  const isQuizClinicalPending = quizMode && quizModeType === 'clinical' && !quizResult

  const activeFocusId = (isQuizIdentifyPending || isQuizRelationPending)
    ? quizBone
    : (isQuizFindPending || isQuizClinicalPending)
      ? null
      : selectedBone

  const neighborSet = new Set(
    showArticulations && !quizMode && activeFocusId
      ? getArticulatingBoneIds(activeFocusId)
      : []
  )

  // BP3D 模式全部 23 块颅骨独立成网格，无需半透明化 Cranium
  const focusIsCraniumInternal = !isBp3d && Boolean(activeFocusId && CRANIUM_INTERNAL_SET.has(activeFocusId))
  const hoveredIsCraniumSub = !isBp3d && Boolean(
    !isQuizIdentifyPending &&
    !isQuizRelationPending &&
    hoveredBone &&
    hoveredBone !== activeFocusId &&
    CRANIUM_BONE_IDS.includes(hoveredBone) &&
    hoveredBone !== 'frontal'
  )

  for (const rec of meshRecords) {
    const { mesh, material, boneId, extraInfo, isCranium, isCartilage, category } = rec
    const categoryHidden = category ? hiddenSet.has(category) : false
    const boneHidden = boneId ? hiddenBoneSet.has(boneId) : false
    const isExtraSelected = Boolean(selectedExtraId && extraInfo?.id === selectedExtraId)
    const isExtraHovered = Boolean(hoveredExtraId && extraInfo?.id === hoveredExtraId && !isExtraSelected)

    if ((isCartilage && !showCartilage && !isExtraSelected) || (boneHidden && !isExactOrQuizTarget(boneId, activeFocusId, quizMode, quizResult, quizBone))) {
      mesh.visible = false
      continue
    }

    const isCraniumTargetForSub = isCranium && focusIsCraniumInternal
    const isExactSelected = Boolean((activeFocusId && boneId === activeFocusId) || isExtraSelected)
    const isArticulatingNeighbor = Boolean(boneId && neighborSet.has(boneId) && !isExactSelected)
    const isCorrectReveal = quizMode && quizResult === 'correct' && (
      quizModeType === 'relation' ? boneId === quizCorrectOptionId : boneId === quizBone
    )
    const isWrongTargetReveal = quizMode && quizResult === 'wrong' && (
      quizModeType === 'relation' ? boneId === quizCorrectOptionId : boneId === quizBone
    )
    const isRelationPromptReveal = quizMode && quizModeType === 'relation' && quizResult && boneId === quizBone
    const isWrongClicked = quizMode && quizResult === 'wrong' && quizWrongBone && boneId === quizWrongBone
    const isHovered = isExtraHovered || (
      !isQuizIdentifyPending &&
      !isQuizRelationPending &&
      hoveredBone &&
      hoveredBone !== activeFocusId &&
      (boneId === hoveredBone || (isCranium && hoveredIsCraniumSub && hoveredBone !== 'frontal'))
    )

    if (categoryHidden && !isExactSelected && !isCraniumTargetForSub) {
      mesh.visible = false
      continue
    }

    if (viewMode === 'isolate' && (activeFocusId || selectedExtraId)) {
      const keepVisible = isExactSelected || isCraniumTargetForSub
      mesh.visible = keepVisible
      if (!keepVisible) continue
    } else {
      mesh.visible = true
    }

    const shouldGhost =
      (viewMode === 'ghost' && (activeFocusId || selectedExtraId) && !isExactSelected && !isCraniumTargetForSub && !isArticulatingNeighbor) ||
      isCraniumTargetForSub ||
      (isCartilage && !isExactSelected && !isHovered && viewMode === 'normal')

    const targetTransparent = Boolean(shouldGhost)
    const targetOpacity = isCraniumTargetForSub
      ? 0.22
      : (isCartilage && !isExactSelected && !isHovered && viewMode === 'normal')
        ? 0.85
        : shouldGhost
          ? 0.16
          : 1
    const targetDepthWrite = !shouldGhost || (isCartilage && viewMode === 'normal')
    const targetPlanes = clipActive ? ACTIVE_CLIP_PLANES : null
    const targetSide = clipActive ? THREE.DoubleSide : THREE.FrontSide

    let needsShaderUpdate = false
    if (material.transparent !== targetTransparent) {
      material.transparent = targetTransparent
      needsShaderUpdate = true
    }
    material.opacity = targetOpacity
    material.depthWrite = targetDepthWrite

    if (material.clippingPlanes !== targetPlanes) {
      material.clippingPlanes = targetPlanes
      material.clipShadows = Boolean(clipActive)
      needsShaderUpdate = true
    }
    if (material.side !== targetSide) {
      material.side = targetSide
      needsShaderUpdate = true
    }

    if (isCorrectReveal || isWrongTargetReveal) {
      material.color.copy(COLOR_CORRECT)
      material.emissive.copy(COLOR_EMISSIVE_CORRECT)
      material.emissiveIntensity = 0.42
    } else if (isWrongClicked) {
      material.color.copy(COLOR_WRONG)
      material.emissive.copy(COLOR_EMISSIVE_WRONG)
      material.emissiveIntensity = 0.45
    } else if (isRelationPromptReveal || ((isQuizIdentifyPending || isQuizRelationPending) && isExactSelected)) {
      material.color.copy(COLOR_QUIZ_TARGET)
      material.emissive.copy(COLOR_EMISSIVE_QUIZ)
      material.emissiveIntensity = 0.45
    } else if (isExactSelected) {
      material.color.copy(COLOR_SELECTED)
      material.emissive.copy(COLOR_EMISSIVE_SELECTED)
      material.emissiveIntensity = 0.36
    } else if (isArticulatingNeighbor && !isCraniumTargetForSub) {
      material.color.copy(COLOR_NEIGHBOR)
      material.emissive.copy(COLOR_EMISSIVE_NEIGHBOR)
      material.emissiveIntensity = 0.22
    } else if (isHovered && !isCraniumTargetForSub) {
      material.color.copy(COLOR_HOVERED)
      material.emissive.copy(COLOR_EMISSIVE_HOVERED)
      material.emissiveIntensity = isQuizFindPending ? 0.18 : 0.24
    } else {
      if (isCartilage) {
        material.color.copy(cartilageBase)
      } else if (viewMode === 'region') {
        const palette = theme === 'dark' ? REGION_COLORS_DARK : REGION_COLORS_LIGHT
        material.color.copy(palette[category] || baseColor)
      } else {
        material.color.copy(baseColor)
      }
      material.emissive.copy(COLOR_BLACK)
      material.emissiveIntensity = 0
    }

    if (needsShaderUpdate) {
      material.needsUpdate = true
    }
  }
}

function stepTransforms(meshRecords, explodeT, inventoryT) {
  for (const rec of meshRecords) {
    if (inventoryT > 0.001) {
      _curTargetPos.copy(rec.basePos).lerp(rec.inventoryPosLocal, inventoryT)
      const s = THREE.MathUtils.lerp(1, rec.inventoryScaleFactor, inventoryT)
      _curTargetScale.copy(rec.baseScale).multiplyScalar(s)
      rec.mesh.position.copy(_curTargetPos)
      rec.mesh.scale.copy(_curTargetScale)
    } else {
      rec.mesh.position.copy(rec.basePos).addScaledVector(rec.explodeOffsetLocal, explodeT)
      rec.mesh.scale.copy(rec.baseScale)
    }
  }
}

function stepQuizPulse(meshRecords, quizBone, intensity) {
  for (const rec of meshRecords) {
    if (rec.boneId === quizBone) {
      rec.material.emissiveIntensity = intensity
    }
  }
}

function GLBSkeleton({ modelMode, onHoverPointer, onBoneSelect, onOpenContextMenu }) {
  const isBp3d = modelMode === 'bp3d'
  const path = isBp3d ? BP3D_MODEL_PATH : CT_MODEL_PATH
  const { scene } = useGLTF(path, false, true)
  const theme = useStore((s) => s.theme)
  const selectedBone = useStore((s) => s.selectedBone)
  const selectedExtra = useStore((s) => s.selectedExtra)
  const hoveredBone = useStore((s) => s.hoveredBone)
  const showCartilage = useStore((s) => s.showCartilage)
  const viewMode = useStore((s) => s.viewMode)
  const explodeFactor = useStore((s) => s.explodeFactor)
  const inventoryMode = useStore((s) => s.inventoryMode)
  const showArticulations = useStore((s) => s.showArticulations)
  const clipPlane = useStore((s) => s.clipPlane)
  const hiddenCategories = useStore((s) => s.hiddenCategories)
  const hiddenBoneIds = useStore((s) => s.hiddenBoneIds)
  const quizMode = useStore((s) => s.quizMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizBone = useStore((s) => s.quizBone)
  const quizCorrectOptionId = useStore((s) => s.quizCorrectOptionId)
  const quizResult = useStore((s) => s.quizResult)
  const quizWrongBone = useStore((s) => s.quizWrongBone)

  const selectBoneAndFly = useStore((s) => s.selectBoneAndFly)
  const focusBone = useStore((s) => s.focusBone)
  const selectExtra = useStore((s) => s.selectExtra)
  const submitQuizAttempt = useStore((s) => s.submitQuizAttempt)
  const setHovered = useStore((s) => s.setHovered)
  const addMeasurePoint = useStore((s) => s.addMeasurePoint)
  const closeContextMenu = useStore((s) => s.closeContextMenu)

  const groupRef = useRef()
  const meshRecordsRef = useRef([])
  const hoveredKeyRef = useRef(null)
  const explodeCurrentRef = useRef(0)
  const inventoryCurrentRef = useRef(0)
  const quizPulseRef = useRef(0)
  const longPressRef = useRef({ timer: null, x: 0, y: 0 })
  const { camera } = useThree()

  const cloned = useMemo(() => {
    const clone = scene.clone(true)
    if (!isBp3d) {
      clone.scale.set(...CT_SCALE)
      clone.position.set(...CT_POS)
    }
    return clone
  }, [scene, isBp3d])

  useEffect(() => {
    const records = initMeshRecords(cloned, isBp3d)
    meshRecordsRef.current = records

    window.__debugGLBGroup = groupRef.current
    window.__debugCamera = camera
    window.__debugBonePositions = bonePositions
    window.__debugTHREE = THREE
    window.__resolveBoneFromMesh = (name) => (
      isBp3d ? resolveBp3dBoneId(name) : resolveBoneIdFromMeshName(name)
    )
    window.__resolveCraniumSubBone = (point) => resolveCraniumSubBone(point, bonePositions)
    window.__meshRecordsCount = records.length
    if (isBp3d) {
      window.__bp3dReport = {
        total: records.length,
        bones: records.filter((r) => Boolean(r.boneId)).length,
        cartilage: records.filter((r) => r.isCartilage).length,
        sesamoids: records.filter((r) => r.isAccessory).length,
        unmapped: records.filter((r) => !r.boneId && !r.extraInfo).map((r) => r.stripped),
      }
    }
    return () => {
      document.body.style.cursor = 'default'
    }
  }, [cloned, isBp3d, camera])

  useEffect(() => {
    applyMeshMaterials(meshRecordsRef.current, {
      isBp3d,
      theme,
      selectedBone,
      selectedExtraId: selectedExtra?.id || null,
      hoveredBone,
      hoveredExtraId: hoveredKeyRef.current?.startsWith('extra:') ? hoveredKeyRef.current : null,
      showCartilage,
      viewMode,
      showArticulations,
      clipPlane,
      hiddenCategories,
      hiddenBoneIds,
      quizMode,
      quizModeType,
      quizBone,
      quizCorrectOptionId,
      quizResult,
      quizWrongBone,
    })
  }, [
    cloned,
    isBp3d,
    theme,
    selectedBone,
    selectedExtra,
    hoveredBone,
    showCartilage,
    viewMode,
    showArticulations,
    clipPlane,
    hiddenCategories,
    hiddenBoneIds,
    quizMode,
    quizModeType,
    quizBone,
    quizCorrectOptionId,
    quizResult,
    quizWrongBone,
  ])

  useFrame((_, delta) => {
    const meshRecords = meshRecordsRef.current
    if (!meshRecords.length) return
    const dt = Math.min(delta, 0.05)

    const targetInventory = inventoryMode ? 1 : 0
    const explodeMoving = Math.abs(explodeCurrentRef.current - explodeFactor) > 0.0005
    const inventoryMoving = Math.abs(inventoryCurrentRef.current - targetInventory) > 0.0005

    if (explodeMoving || inventoryMoving) {
      const k = 1 - Math.exp(-dt * 9)
      if (explodeMoving) {
        explodeCurrentRef.current = THREE.MathUtils.lerp(explodeCurrentRef.current, explodeFactor, k)
      }
      if (inventoryMoving) {
        inventoryCurrentRef.current = THREE.MathUtils.lerp(inventoryCurrentRef.current, targetInventory, k)
      }
      stepTransforms(meshRecords, explodeCurrentRef.current, inventoryCurrentRef.current)
    }

    if (quizMode && (quizModeType === 'identify' || quizModeType === 'relation') && !quizResult && quizBone) {
      quizPulseRef.current += dt * 3.2
      const intensity = 0.36 + Math.sin(quizPulseRef.current) * 0.18
      stepQuizPulse(meshRecords, quizBone, intensity)
    }
  })

  const handleClick = useCallback(
    (e) => {
      if (!e.object?.visible) return
      e.stopPropagation()
      closeContextMenu()
      const hit = resolveHitTarget(e.object, e.point, isBp3d)
      if (useStore.getState().measureMode !== 'off') {
        const label = hit?.kind === 'bone'
          ? (getBoneById(hit.boneId)?.nameZh || '')
          : (hit?.extra?.nameZh || '')
        addMeasurePoint({ p: [e.point.x, e.point.y, e.point.z], label })
        return
      }
      if (!hit) return

      if (hit.kind === 'extra') {
        if (quizMode && !quizResult) return
        selectExtra(hit.extra)
        return
      }

      if (quizMode && quizModeType === 'find' && !quizResult) {
        submitQuizAttempt(hit.boneId === quizBone, hit.boneId)
        return
      }
      if (quizMode && (quizModeType === 'identify' || quizModeType === 'relation' || quizModeType === 'clinical' || quizModeType === 'landmark') && !quizResult) {
        return
      }

      selectBoneAndFly(hit.boneId)
      if (onBoneSelect) onBoneSelect(hit.boneId)
    },
    [isBp3d, quizMode, quizModeType, quizResult, quizBone, submitQuizAttempt, selectBoneAndFly, selectExtra, onBoneSelect, addMeasurePoint, closeContextMenu]
  )

  const handleDoubleClick = useCallback(
    (e) => {
      if (!e.object?.visible) return
      if (useStore.getState().measureMode !== 'off') return
      if (useStore.getState().quizMode && !useStore.getState().quizResult) return
      e.stopPropagation()
      const hit = resolveHitTarget(e.object, e.point, isBp3d)
      if (hit?.kind === 'bone') {
        focusBone(hit.boneId)
        if (onBoneSelect) onBoneSelect(hit.boneId)
      }
    },
    [isBp3d, focusBone, onBoneSelect]
  )

  const handleContextMenu = useCallback(
    (e) => {
      if (!e.object?.visible) return
      e.nativeEvent?.preventDefault?.()
      e.stopPropagation()
      const hit = resolveHitTarget(e.object, e.point, isBp3d)
      if (hit?.kind !== 'bone' || !onOpenContextMenu) return
      const bone = getBoneById(hit.boneId)
      if (!bone) return
      onOpenContextMenu(
        {
          kind: 'bone',
          id: bone.id,
          labelZh: bone.nameZh,
          labelEn: bone.nameEn,
        },
        e.clientX,
        e.clientY
      )
    },
    [isBp3d, onOpenContextMenu]
  )

  const cancelLongPress = useCallback(() => {
    if (longPressRef.current.timer) {
      clearTimeout(longPressRef.current.timer)
      longPressRef.current.timer = null
    }
  }, [])

  const handlePointerDown = useCallback(
    (e) => {
      if (e.pointerType !== 'touch' || !onOpenContextMenu || !e.object?.visible) return
      const hit = resolveHitTarget(e.object, e.point, isBp3d)
      if (hit?.kind !== 'bone') return
      const bone = getBoneById(hit.boneId)
      if (!bone) return
      cancelLongPress()
      longPressRef.current.x = e.clientX
      longPressRef.current.y = e.clientY
      longPressRef.current.timer = setTimeout(() => {
        longPressRef.current.timer = null
        onOpenContextMenu(
          { kind: 'bone', id: bone.id, labelZh: bone.nameZh, labelEn: bone.nameEn },
          longPressRef.current.x,
          longPressRef.current.y
        )
      }, 550)
    },
    [isBp3d, onOpenContextMenu, cancelLongPress]
  )

  const handlePointerMove = useCallback(
    (e) => {
      if (longPressRef.current.timer && Math.hypot(e.clientX - longPressRef.current.x, e.clientY - longPressRef.current.y) > 10) {
        cancelLongPress()
      }
      if (!e.object?.visible) return
      e.stopPropagation()
      const hit = resolveHitTarget(e.object, e.point, isBp3d)
      const nextKey = hit ? (hit.kind === 'bone' ? hit.boneId : hit.extra.id) : null
      if (nextKey !== hoveredKeyRef.current) {
        hoveredKeyRef.current = nextKey
        if (hit?.kind === 'bone') {
          setHovered(hit.boneId)
        } else {
          setHovered(null)
          applyMeshMaterials(meshRecordsRef.current, {
            isBp3d,
            theme: useStore.getState().theme,
            selectedBone: useStore.getState().selectedBone,
            selectedExtraId: useStore.getState().selectedExtra?.id || null,
            hoveredBone: null,
            hoveredExtraId: hit?.kind === 'extra' ? hit.extra.id : null,
            showCartilage: useStore.getState().showCartilage,
            viewMode: useStore.getState().viewMode,
            showArticulations: useStore.getState().showArticulations,
            clipPlane: useStore.getState().clipPlane,
            hiddenCategories: useStore.getState().hiddenCategories,
            hiddenBoneIds: useStore.getState().hiddenBoneIds,
            quizMode: useStore.getState().quizMode,
            quizModeType: useStore.getState().quizModeType,
            quizBone: useStore.getState().quizBone,
            quizCorrectOptionId: useStore.getState().quizCorrectOptionId,
            quizResult: useStore.getState().quizResult,
            quizWrongBone: useStore.getState().quizWrongBone,
          })
        }
        document.body.style.cursor = hit ? 'pointer' : 'default'
      }
      if (onHoverPointer) {
        if (hit?.kind === 'extra') {
          onHoverPointer(null, e.clientX, e.clientY, {
            nameZh: hit.extra.nameZh,
            nameEn: hit.extra.nameEn,
            latinName: hit.extra.fma || '',
          })
        } else {
          onHoverPointer(hit?.boneId || null, e.clientX, e.clientY, null)
        }
      }
    },
    [isBp3d, setHovered, onHoverPointer, cancelLongPress]
  )

  const handlePointerOut = useCallback(() => {
    cancelLongPress()
    hoveredKeyRef.current = null
    setHovered(null)
    document.body.style.cursor = 'default'
    if (onHoverPointer) onHoverPointer(null, 0, 0, null)
  }, [setHovered, onHoverPointer, cancelLongPress])

  return (
    <primitive
      ref={groupRef}
      object={cloned}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      onPointerDown={handlePointerDown}
      onPointerUp={cancelLongPress}
      onPointerCancel={cancelLongPress}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
    />
  )
}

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

function SelectionIndicators({ modelMode }) {
  const selectedBone = useStore((s) => s.selectedBone)
  const hoveredBone = useStore((s) => s.hoveredBone)
  const inventoryMode = useStore((s) => s.inventoryMode)
  const quizMode = useStore((s) => s.quizMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizBone = useStore((s) => s.quizBone)
  const quizResult = useStore((s) => s.quizResult)

  if (inventoryMode) return null
  // BP3D 仅在 6 块听小骨上需要估算指示球（20 块颅骨细分已是真实独立网格）
  const estimatedSet = modelMode === 'bp3d' ? new Set(EAR_OSSICLE_IDS) : ESTIMATED_BONE_IDS
  const isQuizPromptPending = quizMode && (quizModeType === 'identify' || quizModeType === 'relation') && !quizResult
  const markers = []

  if (isQuizPromptPending && quizBone && estimatedSet.has(quizBone)) {
    markers.push(<EstimatedMarker key={`quiz-${quizBone}`} boneId={quizBone} variant="quiz" />)
  } else if (quizMode && quizResult && quizBone && estimatedSet.has(quizBone)) {
    markers.push(<EstimatedMarker key={`res-${quizBone}`} boneId={quizBone} variant="correct" />)
  } else {
    if (hoveredBone && hoveredBone !== selectedBone && estimatedSet.has(hoveredBone)) {
      markers.push(<EstimatedMarker key={`hover-${hoveredBone}`} boneId={hoveredBone} variant="hover" />)
    }
    if (selectedBone && estimatedSet.has(selectedBone)) {
      markers.push(<EstimatedMarker key={`sel-${selectedBone}`} boneId={selectedBone} variant="selected" />)
    }
  }

  return <group>{markers}</group>
}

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
    <group position={position} rotation={rotation} renderOrder={1}>
      <mesh>
        <planeGeometry args={args} />
        <meshBasicMaterial
          color={theme === 'dark' ? '#38bdf8' : '#0284c7'}
          transparent
          opacity={0.09}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

// 3D 骨性标志大头针（CT 183 与 BP3D 242 均使用各自真实 GLB 骨面采样坐标）
function LandmarkPins({ modelMode, onHoverPointer }) {
  const showPins = useStore((s) => s.showPins)
  const measureMode = useStore((s) => s.measureMode)
  const selectedPinId = useStore((s) => s.selectedPinId)
  const selectedBone = useStore((s) => s.selectedBone)
  const inventoryMode = useStore((s) => s.inventoryMode)
  const explodeFactor = useStore((s) => s.explodeFactor)
  const hiddenBoneIds = useStore((s) => s.hiddenBoneIds)
  const quizMode = useStore((s) => s.quizMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizPinId = useStore((s) => s.quizPinId)
  const quizWrongPinId = useStore((s) => s.quizWrongPinId)
  const quizResult = useStore((s) => s.quizResult)
  const setSelectedPinId = useStore((s) => s.setSelectedPinId)
  const submitLandmarkAttempt = useStore((s) => s.submitLandmarkAttempt)
  const focusBone = useStore((s) => s.focusBone)

  const pins = useMemo(() => getPinsForModel(modelMode), [modelMode])
  const isLandmarkQuiz = quizMode && quizModeType === 'landmark'
  if ((!showPins && !isLandmarkQuiz) || inventoryMode || explodeFactor > 0.01) return null
  const hiddenSet = new Set(hiddenBoneIds)
  const measuring = measureMode !== 'off'

  return (
    <group>
      {pins.map((pin) => {
        if (!isLandmarkQuiz && hiddenSet.has(pin.boneId)) return null
        const isCorrectTarget = isLandmarkQuiz && quizResult && pin.id === quizPinId
        const isWrongPick = isLandmarkQuiz && quizResult && pin.id === quizWrongPinId
        const isActive = !isLandmarkQuiz && selectedPinId === pin.id
        const onSelectedBone = !isLandmarkQuiz && selectedBone === pin.boneId
        const radius = isCorrectTarget || isWrongPick ? 0.058 : isActive ? 0.052 : onSelectedBone ? 0.044 : isLandmarkQuiz ? 0.04 : 0.034
        const color = isCorrectTarget
          ? '#4ade80'
          : isWrongPick
            ? '#f87171'
            : isActive
              ? '#38bdf8'
              : onSelectedBone
                ? '#ff6b35'
                : '#f59e0b'
        return (
          <mesh
            key={pin.id}
            position={pin.pos}
            renderOrder={3}
            onClick={measuring ? undefined : (e) => {
              e.stopPropagation()
              if (isLandmarkQuiz && !quizResult) {
                submitLandmarkAttempt(pin.id)
                return
              }
              focusBone(pin.boneId)
              setSelectedPinId(pin.id)
            }}
            onPointerMove={measuring || (isLandmarkQuiz && !quizResult) ? undefined : (e) => {
              e.stopPropagation()
              document.body.style.cursor = 'pointer'
              if (onHoverPointer) {
                onHoverPointer(null, e.clientX, e.clientY, {
                  nameZh: `📍 ${pin.nameZh}`,
                  nameEn: pin.nameEn,
                  latinName: pin.boneId,
                })
              }
            }}
            onPointerOut={measuring ? undefined : () => {
              document.body.style.cursor = 'default'
              if (onHoverPointer) onHoverPointer(null, 0, 0, null)
            }}
          >
            <sphereGeometry args={[radius, 14, 14]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={isActive ? 0.9 : 0.45}
              roughness={0.25}
              metalness={0.1}
              depthTest={false}
              transparent
              opacity={isActive ? 0.98 : 0.9}
            />
          </mesh>
        )
      })}
    </group>
  )
}

export default function SkeletonModel({ modelMode = 'ct', onHoverPointer, onBoneSelect, onOpenContextMenu }) {
  return (
    <group>
      <GLBSkeleton
        key={modelMode}
        modelMode={modelMode}
        onHoverPointer={onHoverPointer}
        onBoneSelect={onBoneSelect}
        onOpenContextMenu={onOpenContextMenu}
      />
      <SelectionIndicators modelMode={modelMode} />
      <LandmarkPins modelMode={modelMode} onHoverPointer={onHoverPointer} />
      <ClippingGuide />
    </group>
  )
}
