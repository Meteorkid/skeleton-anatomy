import { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../store/useStore'
import { getBonePositions } from '../utils/bonePositions'
import { isPosteriorBone } from '../utils/meshBoneMap'

const bonePositions = getBonePositions()
const _lookAt = new THREE.Vector3()

function easeInOutCubic(t) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2
}

// 相机飞行动画控制器（支持单骨聚焦与命名视角预设，拖拽立即打断动画）
export default function CameraController({ controlsRef }) {
  const { camera } = useThree()
  const flyToTarget = useStore((s) => s.flyToTarget)
  const cameraPreset = useStore((s) => s.cameraPreset)
  const clearFlyTarget = useStore((s) => s.clearFlyTarget)
  const clearCameraPreset = useStore((s) => s.clearCameraPreset)

  const animRef = useRef({
    active: false,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startLookAt: new THREE.Vector3(),
    endLookAt: new THREE.Vector3(),
    progress: 0,
  })

  // 用户手动拖拽/滚轮时立刻停止飞行动画，避免相机抢控制权
  useEffect(() => {
    const controls = controlsRef?.current
    if (!controls) return
    const handleStart = () => {
      if (animRef.current.active) {
        animRef.current.active = false
        clearFlyTarget()
        clearCameraPreset()
      }
    }
    controls.addEventListener('start', handleStart)
    return () => {
      controls.removeEventListener('start', handleStart)
    }
  }, [controlsRef, clearFlyTarget, clearCameraPreset])

  // 飞向指定骨骼（后侧骨骼自动从 -Z 切入，避免隔着胸廓看脊柱）
  useEffect(() => {
    if (!flyToTarget) return
    const posData = bonePositions[flyToTarget]
    if (!posData) {
      clearFlyTarget()
      return
    }

    const controls = controlsRef?.current
    const [bx, by, bz] = posData.p
    const targetPos = new THREE.Vector3(bx, by, bz)

    const boneSize = Array.isArray(posData.s) ? Math.max(...posData.s) : posData.s
    const distance = Math.max(1.85, Math.min(6.5, boneSize * 4.8))
    const dirZ = isPosteriorBone(flyToTarget) ? -1 : 1
    const offset = new THREE.Vector3(bx * 0.25, distance * 0.2, distance * dirZ)
    const endPos = targetPos.clone().add(offset)

    const currentTarget = controls?.target
      ? controls.target.clone()
      : new THREE.Vector3(0, 2.2, 0)

    animRef.current = {
      active: true,
      startPos: camera.position.clone(),
      endPos,
      startLookAt: currentTarget,
      endLookAt: targetPos,
      progress: 0,
    }
  }, [flyToTarget, camera, clearFlyTarget, controlsRef])

  // 飞向命名视角预设 / 重置视图
  useEffect(() => {
    if (!cameraPreset) return
    const controls = controlsRef?.current
    const currentTarget = controls?.target
      ? controls.target.clone()
      : new THREE.Vector3(0, 2.2, 0)

    animRef.current = {
      active: true,
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...cameraPreset.position),
      startLookAt: currentTarget,
      endLookAt: new THREE.Vector3(...cameraPreset.target),
      progress: 0,
    }
  }, [cameraPreset, camera, controlsRef])

  useFrame((_, delta) => {
    const anim = animRef.current
    if (!anim.active) return

    anim.progress += Math.min(delta, 0.05) * 1.8
    if (anim.progress >= 1) {
      anim.progress = 1
      anim.active = false
      clearFlyTarget()
      clearCameraPreset()
    }

    const t = easeInOutCubic(anim.progress)
    camera.position.lerpVectors(anim.startPos, anim.endPos, t)
    _lookAt.lerpVectors(anim.startLookAt, anim.endLookAt, t)
    camera.lookAt(_lookAt)

    if (controlsRef?.current) {
      controlsRef.current.target.copy(_lookAt)
      controlsRef.current.update()
    }
  })

  return null
}
