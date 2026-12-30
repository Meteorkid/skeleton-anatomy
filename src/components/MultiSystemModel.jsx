import { useMemo, useRef, useEffect, useCallback } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../store/useStore'
import { ANATOMY_SYSTEMS, getMultiSystemLabel } from '../data/multiSystemCatalog'
import { splitGeometryByYGap } from '../utils/splitMergedMeshes'

const SYSTEM_IDS = new Set(ANATOMY_SYSTEMS.map((s) => s.id))
const COLOR_BLACK = new THREE.Color('#000000')
const COLOR_EMISSIVE_SELECT = new THREE.Color('#ff6b35')
const COLOR_EMISSIVE_HOVER = new THREE.Color('#ffa866')
const COLOR_EMISSIVE_QUIZ = new THREE.Color('#06b6d4')
const COLOR_EMISSIVE_CORRECT = new THREE.Color('#22c55e')
const COLOR_EMISSIVE_WRONG = new THREE.Color('#ef4444')

const CLIP_BOUNDS = {
  x: { min: -1.9, max: 1.9 },
  y: { min: -1.95, max: 6.5 },
  z: { min: -0.9, max: 0.9 },
}
const clipPlaneObj = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)
const ACTIVE_CLIP_PLANES = [clipPlaneObj]

function detectSystemFromAncestors(node) {
  if (node?.userData?.__forcedSystem && SYSTEM_IDS.has(node.userData.__forcedSystem)) {
    return node.userData.__forcedSystem
  }
  let cur = node
  while (cur) {
    const clean = (cur.name || '').toLowerCase()
    if (SYSTEM_IDS.has(clean)) return clean
    cur = cur.parent
  }
  return 'organs'
}

function buildBufferGeometryFromPart(part) {
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.BufferAttribute(part.positions, 3))
  if (part.normals) geom.setAttribute('normal', new THREE.BufferAttribute(part.normals, 3))
  geom.setIndex(new THREE.BufferAttribute(part.indices, 1))
  if (!part.normals) geom.computeVertexNormals()
  geom.computeBoundingBox()
  geom.computeBoundingSphere()
  return geom
}

// 上游 anatomy-male/female.glb 将喉软骨与胸前肋软骨合并在同一 larynx 网格中，运行时按显著 Y 空隙无损拆离
function splitMergedLarynxMeshes(cloned) {
  const targets = []
  cloned.traverse((child) => {
    if (!child.isMesh || child.userData.__larynxSplitDone) return
    const key = (child.name || child.parent?.name || '').trim().toLowerCase()
    if (key === 'larynx') targets.push(child)
  })

  const splitRecords = []
  for (const mesh of targets) {
    const origGeom = mesh.geometry
    const posAttr = origGeom?.attributes?.position
    if (!posAttr) continue
    const positions = new Float32Array(posAttr.count * 3)
    for (let i = 0; i < posAttr.count; i++) {
      positions[i * 3] = posAttr.getX(i)
      positions[i * 3 + 1] = posAttr.getY(i)
      positions[i * 3 + 2] = posAttr.getZ(i)
    }
    const normAttr = origGeom.attributes.normal
    let normals = null
    if (normAttr && normAttr.count === posAttr.count) {
      normals = new Float32Array(normAttr.count * 3)
      for (let i = 0; i < normAttr.count; i++) {
        normals[i * 3] = normAttr.getX(i)
        normals[i * 3 + 1] = normAttr.getY(i)
        normals[i * 3 + 2] = normAttr.getZ(i)
      }
    }
    const indices = origGeom.index ? origGeom.index.array : null
    const split = splitGeometryByYGap(positions, normals, indices)
    if (!split || !mesh.parent) continue

    const upperGeom = buildBufferGeometryFromPart(split.upper)
    const lowerGeom = buildBufferGeometryFromPart(split.lower)

    mesh.geometry = upperGeom
    mesh.userData.__larynxSplitDone = true

    const costalMesh = new THREE.Mesh(lowerGeom)
    costalMesh.name = 'costal_cartilages'
    costalMesh.position.copy(mesh.position)
    costalMesh.quaternion.copy(mesh.quaternion)
    costalMesh.scale.copy(mesh.scale)
    costalMesh.userData.__larynxSplitDone = true
    costalMesh.userData.__forcedSystem = 'skeleton'
    mesh.parent.add(costalMesh)

    splitRecords.push({ mesh, origGeom, upperGeom, lowerGeom, costalMesh })
  }
  return splitRecords
}

// 规范化加载后的男/女多系统模型至与 CT/BP3D 骨骼相同的世界坐标框架（身高约 8.2，脚底贴近 -1.9）
function normalizeMultiModel(cloned) {
  cloned.scale.set(1, 1, 1)
  cloned.position.set(0, 0, 0)
  cloned.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(cloned)
  const size = new THREE.Vector3()
  const center = new THREE.Vector3()
  box.getSize(size)
  box.getCenter(center)

  const targetHeight = 8.25
  const scale = size.y > 0 ? targetHeight / size.y : 1
  cloned.scale.setScalar(scale)
  cloned.position.set(-center.x * scale, -box.min.y * scale - 1.9, -center.z * scale)
  cloned.updateMatrixWorld(true)
}

function initMultiRecords(cloned) {
  const splitRecords = splitMergedLarynxMeshes(cloned)
  normalizeMultiModel(cloned)
  const records = []
  const catalogParts = []
  const meshBox = new THREE.Box3()
  const meshCenter = new THREE.Vector3()
  const meshSize = new THREE.Vector3()

  cloned.traverse((child) => {
    if (!child.isMesh) return
    const key = (child.name || child.parent?.name || 'structure').trim()
    const system = detectSystemFromAncestors(child)
    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox()
    meshBox.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld)
    meshBox.getCenter(meshCenter)
    meshBox.getSize(meshSize)
    const bounds = {
      p: [Number(meshCenter.x.toFixed(4)), Number(meshCenter.y.toFixed(4)), Number(meshCenter.z.toFixed(4))],
      s: [Number(meshSize.x.toFixed(4)), Number(meshSize.y.toFixed(4)), Number(meshSize.z.toFixed(4))],
    }
    const info = { ...getMultiSystemLabel(key, system), bounds }

    if (!child.userData.__clonedMultiMat) {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(info.defaultColor),
        roughness: info.system === 'skin' ? 0.68 : info.system === 'skeleton' ? 0.56 : 0.48,
        metalness: info.system === 'vessels' ? 0.08 : 0.04,
      })
      mat.emissive.copy(COLOR_BLACK)
      mat.emissiveIntensity = 0
      mat.customProgramCacheKey = () => 'multi-cutaway-tint-v1'
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           if (!gl_FrontFacing) {
             diffuseColor.rgb *= vec3(0.55, 0.48, 0.44);
           }`
        )
      }
      child.material = mat
      child.userData.__clonedMultiMat = true
    }
    child.userData.__multiInfo = info
    child.castShadow = system !== 'skin'
    child.receiveShadow = system !== 'skin'

    records.push({
      mesh: child,
      material: child.material,
      info: child.userData.__multiInfo,
    })
    catalogParts.push(child.userData.__multiInfo)
  })

  return { records, catalogParts, splitRecords }
}

function applyMultiMaterials(records, state) {
  const {
    systemStates,
    selectedKey,
    hoveredKey,
    viewMode = 'normal',
    clipPlane,
    hiddenMultiKeys = [],
    quizMode = false,
    multiQuizModeType = 'identify',
    multiQuizTargetKey = null,
    multiQuizResult = null,
    multiQuizWrongKey = null,
  } = state
  const hiddenKeySet = new Set(hiddenMultiKeys)
  const clipActive = clipPlane && clipPlane.axis !== 'none'
  if (clipActive) {
    const range = CLIP_BOUNDS[clipPlane.axis]
    const coord = range.min + (range.max - range.min) * clipPlane.position
    const sign = clipPlane.invert ? 1 : -1
    if (clipPlane.axis === 'x') clipPlaneObj.normal.set(sign, 0, 0)
    else if (clipPlane.axis === 'y') clipPlaneObj.normal.set(0, sign, 0)
    else clipPlaneObj.normal.set(0, 0, sign)
    clipPlaneObj.constant = -sign * coord
  }

  const isQuizIdentifyPending = quizMode && multiQuizModeType === 'identify' && !multiQuizResult
  const isQuizFindPending = quizMode && multiQuizModeType === 'find' && !multiQuizResult
  const isIsolateActive = !quizMode && viewMode === 'isolate' && Boolean(selectedKey)
  const isGhostActive = !quizMode && viewMode === 'ghost' && Boolean(selectedKey)

  for (const rec of records) {
    const { mesh, material, info } = rec
    const sysCfg = systemStates[info.system] || { visible: true, opacity: 1 }
    const isQuizTarget = quizMode && multiQuizTargetKey === info.key
    const isQuizWrong = quizMode && multiQuizResult === 'wrong' && multiQuizWrongKey === info.key
    const isSelected = !quizMode && selectedKey === info.key
    const isHovered = !isQuizIdentifyPending && hoveredKey === info.key && !isSelected

    if (isIsolateActive && !isSelected) {
      mesh.visible = false
      continue
    }

    const forceVisibleForQuiz = isQuizTarget && (isQuizIdentifyPending || Boolean(multiQuizResult))
    mesh.visible = !hiddenKeySet.has(info.key) && Boolean(sysCfg.visible || isSelected || forceVisibleForQuiz)
    if (!mesh.visible) continue

    let opacity = isSelected || forceVisibleForQuiz ? 1 : sysCfg.opacity
    if (isGhostActive && !isSelected) {
      opacity = Math.min(opacity, info.system === 'skin' ? 0.05 : 0.14)
    }
    if (quizMode && !forceVisibleForQuiz && !isQuizWrong && info.system !== 'skin') {
      if (isQuizIdentifyPending) opacity = Math.min(opacity, 0.2)
    }
    const isTransparent = opacity < 0.99
    const targetPlanes = clipActive ? ACTIVE_CLIP_PLANES : null
    const targetSide = clipActive ? THREE.DoubleSide : THREE.FrontSide

    let needsUpdate = false
    if (material.transparent !== isTransparent) {
      material.transparent = isTransparent
      needsUpdate = true
    }
    material.opacity = opacity
    material.depthWrite = !isTransparent || info.system !== 'skin'

    if (material.clippingPlanes !== targetPlanes) {
      material.clippingPlanes = targetPlanes
      material.clipShadows = Boolean(clipActive)
      needsUpdate = true
    }
    if (material.side !== targetSide) {
      material.side = targetSide
      needsUpdate = true
    }

    if (multiQuizResult && isQuizTarget) {
      material.emissive.copy(COLOR_EMISSIVE_CORRECT)
      material.emissiveIntensity = 0.65
    } else if (isQuizWrong) {
      material.emissive.copy(COLOR_EMISSIVE_WRONG)
      material.emissiveIntensity = 0.65
    } else if (isQuizIdentifyPending && isQuizTarget) {
      material.emissive.copy(COLOR_EMISSIVE_QUIZ)
      material.emissiveIntensity = 0.85
    } else if (isSelected) {
      material.emissive.copy(COLOR_EMISSIVE_SELECT)
      material.emissiveIntensity = 0.42
    } else if (isHovered) {
      material.emissive.copy(COLOR_EMISSIVE_HOVER)
      material.emissiveIntensity = isQuizFindPending ? 0.2 : 0.25
    } else {
      material.emissive.copy(COLOR_BLACK)
      material.emissiveIntensity = 0
    }

    if (needsUpdate) material.needsUpdate = true
  }
}

export default function MultiSystemModel({ sex = 'male', onHoverPointer, onOpenContextMenu }) {
  const path = sex === 'female' ? '/models/anatomy-female.glb' : '/models/anatomy-male.glb'
  const { scene } = useGLTF(path, false, true)
  const systemStates = useStore((s) => s.systemStates)
  const selectedMultiPart = useStore((s) => s.selectedMultiPart)
  const selectMultiPart = useStore((s) => s.selectMultiPart)
  const focusMultiPart = useStore((s) => s.focusMultiPart)
  const hydrateMultiPart = useStore((s) => s.hydrateMultiPart)
  const setMultiParts = useStore((s) => s.setMultiParts)
  const viewMode = useStore((s) => s.viewMode)
  const clipPlane = useStore((s) => s.clipPlane)
  const hiddenMultiKeys = useStore((s) => s.hiddenMultiKeys)
  const quizMode = useStore((s) => s.quizMode)
  const multiQuizModeType = useStore((s) => s.multiQuizModeType)
  const multiQuizTargetKey = useStore((s) => s.multiQuizTargetKey)
  const multiQuizResult = useStore((s) => s.multiQuizResult)
  const multiQuizWrongKey = useStore((s) => s.multiQuizWrongKey)
  const submitMultiQuizAttempt = useStore((s) => s.submitMultiQuizAttempt)
  const addMeasurePoint = useStore((s) => s.addMeasurePoint)
  const closeContextMenu = useStore((s) => s.closeContextMenu)

  const recordsRef = useRef([])
  const hoveredKeyRef = useRef(null)
  const groupRef = useRef()
  const longPressRef = useRef({ timer: null, x: 0, y: 0 })

  const cloned = useMemo(() => scene.clone(true), [scene])

  useEffect(() => {
    const { records, catalogParts, splitRecords } = initMultiRecords(cloned)
    recordsRef.current = records
    setMultiParts(catalogParts)

    window.__multiSystemReport = {
      sex,
      meshCount: records.length,
      systems: catalogParts.reduce((acc, p) => {
        acc[p.system] = (acc[p.system] || 0) + 1
        return acc
      }, {}),
    }
    const pendingSel = useStore.getState().selectedMultiPart
    if (pendingSel?.key) {
      const matched = catalogParts.find((p) => p.key === pendingSel.key)
      if (matched) hydrateMultiPart(matched, !pendingSel.bounds)
    }
    return () => {
      document.body.style.cursor = 'default'
      for (const s of splitRecords) {
        s.mesh.geometry = s.origGeom
        delete s.mesh.userData.__larynxSplitDone
        if (s.costalMesh.parent) s.costalMesh.parent.remove(s.costalMesh)
        s.upperGeom.dispose()
        s.lowerGeom.dispose()
      }
    }
  }, [cloned, sex, setMultiParts, hydrateMultiPart])

  useEffect(() => {
    applyMultiMaterials(recordsRef.current, {
      systemStates,
      selectedKey: selectedMultiPart?.key || null,
      hoveredKey: hoveredKeyRef.current,
      viewMode,
      clipPlane,
      hiddenMultiKeys,
      quizMode,
      multiQuizModeType,
      multiQuizTargetKey,
      multiQuizResult,
      multiQuizWrongKey,
    })
  }, [cloned, systemStates, selectedMultiPart, viewMode, clipPlane, hiddenMultiKeys, quizMode, multiQuizModeType, multiQuizTargetKey, multiQuizResult, multiQuizWrongKey])

  // 半透明皮肤（opacity < 0.5）下点击自动穿透至深层可见肌肉/器官/血管
  const pickDeepTarget = (e) => {
    const skinCfg = useStore.getState().systemStates.skin
    const skipSkin = Boolean(skinCfg && skinCfg.opacity < 0.5)
    if (Array.isArray(e.intersections) && e.intersections.length > 0) {
      for (const hit of e.intersections) {
        const obj = hit.object
        const info = obj?.userData?.__multiInfo
        if (!obj?.visible || !info) continue
        if (skipSkin && info.system === 'skin') continue
        return { info, point: hit.point }
      }
    }
    const fallback = e.object?.userData?.__multiInfo
    return e.object?.visible && fallback ? { info: fallback, point: e.point } : null
  }

  const handleClick = useCallback(
    (e) => {
      const picked = pickDeepTarget(e)
      if (!picked) return
      const { info, point } = picked
      e.stopPropagation()
      closeContextMenu()
      if (useStore.getState().measureMode !== 'off') {
        addMeasurePoint({ p: [point.x, point.y, point.z], label: info.nameZh })
        return
      }
      const st = useStore.getState()
      if (st.quizMode && st.multiQuizModeType === 'find' && !st.multiQuizResult) {
        submitMultiQuizAttempt(info.key)
        return
      }
      if (st.quizMode && !st.multiQuizResult) return
      selectMultiPart(info)
    },
    [selectMultiPart, addMeasurePoint, closeContextMenu, submitMultiQuizAttempt]
  )

  const handleDoubleClick = useCallback(
    (e) => {
      const picked = pickDeepTarget(e)
      if (!picked) return
      e.stopPropagation()
      const st = useStore.getState()
      if (st.measureMode !== 'off' || st.quizMode) return
      focusMultiPart(picked.info)
    },
    [focusMultiPart]
  )

  const handleContextMenu = useCallback(
    (e) => {
      const picked = pickDeepTarget(e)
      if (!picked || !onOpenContextMenu) return
      const { info } = picked
      e.nativeEvent?.preventDefault?.()
      e.stopPropagation()
      onOpenContextMenu(
        {
          kind: 'multi',
          id: info.key,
          labelZh: info.nameZh,
          labelEn: info.nameEn,
        },
        e.clientX,
        e.clientY
      )
    },
    [onOpenContextMenu]
  )

  const cancelLongPress = useCallback(() => {
    if (longPressRef.current.timer) {
      clearTimeout(longPressRef.current.timer)
      longPressRef.current.timer = null
    }
  }, [])

  const handlePointerDown = useCallback(
    (e) => {
      if (e.pointerType !== 'touch' || !onOpenContextMenu) return
      const picked = pickDeepTarget(e)
      if (!picked) return
      const { info } = picked
      cancelLongPress()
      longPressRef.current.x = e.clientX
      longPressRef.current.y = e.clientY
      longPressRef.current.timer = setTimeout(() => {
        longPressRef.current.timer = null
        onOpenContextMenu(
          { kind: 'multi', id: info.key, labelZh: info.nameZh, labelEn: info.nameEn },
          longPressRef.current.x,
          longPressRef.current.y
        )
      }, 550)
    },
    [onOpenContextMenu, cancelLongPress]
  )

  const handlePointerMove = useCallback(
    (e) => {
      if (longPressRef.current.timer && Math.hypot(e.clientX - longPressRef.current.x, e.clientY - longPressRef.current.y) > 10) {
        cancelLongPress()
      }
      const picked = pickDeepTarget(e)
      if (!picked) return
      const { info } = picked
      e.stopPropagation()
      if (hoveredKeyRef.current !== info.key) {
        hoveredKeyRef.current = info.key
        document.body.style.cursor = 'pointer'
        const st = useStore.getState()
        applyMultiMaterials(recordsRef.current, {
          systemStates: st.systemStates,
          selectedKey: st.selectedMultiPart?.key || null,
          hoveredKey: info.key,
          viewMode: st.viewMode,
          clipPlane: st.clipPlane,
          hiddenMultiKeys: st.hiddenMultiKeys,
          quizMode: st.quizMode,
          multiQuizModeType: st.multiQuizModeType,
          multiQuizTargetKey: st.multiQuizTargetKey,
          multiQuizResult: st.multiQuizResult,
          multiQuizWrongKey: st.multiQuizWrongKey,
        })
      }
      if (onHoverPointer) {
        onHoverPointer(null, e.clientX, e.clientY, {
          nameZh: info.nameZh,
          nameEn: info.nameEn,
          latinName: info.systemName,
        })
      }
    },
    [onHoverPointer, cancelLongPress]
  )

  const handlePointerOut = useCallback(() => {
    cancelLongPress()
    hoveredKeyRef.current = null
    document.body.style.cursor = 'default'
    const st = useStore.getState()
    applyMultiMaterials(recordsRef.current, {
      systemStates: st.systemStates,
      selectedKey: st.selectedMultiPart?.key || null,
      hoveredKey: null,
      viewMode: st.viewMode,
      clipPlane: st.clipPlane,
      hiddenMultiKeys: st.hiddenMultiKeys,
      quizMode: st.quizMode,
      multiQuizModeType: st.multiQuizModeType,
      multiQuizTargetKey: st.multiQuizTargetKey,
      multiQuizResult: st.multiQuizResult,
      multiQuizWrongKey: st.multiQuizWrongKey,
    })
    if (onHoverPointer) onHoverPointer(null, 0, 0, null)
  }, [onHoverPointer, cancelLongPress])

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
