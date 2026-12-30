import { useEffect } from 'react'
import { useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {
  clearModelLoad,
  finishModelLoad,
  inferModelModeFromPath,
  updateModelLoadProgress,
} from './modelLoadState'

// 单一路径配置，便于在嵌入站点同步时统一改写静态资源前缀
export const MODEL_PATHS = {
  ct: '/models/ct_derived_human_skeleton.glb',
  bp3d: '/models/bp3d_skeleton_242.glb',
  male: '/models/anatomy-male.glb',
  female: '/models/anatomy-female.glb',
}

function configureMeshopt(loader) {
  loader.setMeshoptDecoder(MeshoptDecoder)
}

export function clearModelGltf(path) {
  if (!path) return
  clearModelLoad(path)
  try {
    useLoader.clear(GLTFLoader, path)
  } catch {
    // 忽略尚未写入缓存的键清理
  }
}

export function useModelGltf(path) {
  const modelMode = inferModelModeFromPath(path)
  const gltf = useLoader(
    GLTFLoader,
    path,
    configureMeshopt,
    (event) => {
      updateModelLoadProgress(path, modelMode, event?.loaded || 0, event?.total || 0)
    },
  )

  useEffect(() => {
    finishModelLoad(path)
  }, [path, gltf])

  return gltf
}
