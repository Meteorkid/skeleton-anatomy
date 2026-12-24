// GPU 状态纹理合批工具（借鉴 ashemag/human-atlas）
// 当解剖模型扩展到 500–3,000+ 合并子结构时，用单张 RGBA Float/Uint8 DataTexture 统一传递每个结构的
// 可见性、不透明度与高亮态，配合自定义 attribute aPartId 将数千 draw call 合批为少量合批调用。
// 注：当前 4 套模型各自仅 128–242 个独立 mesh，默认保持直出渲染；超过阈值时再启用合批管线。

import * as THREE from 'three'

export const DEFAULT_GPU_BATCH_THRESHOLD = 500

export function shouldUseGpuBatching(meshCount, threshold = DEFAULT_GPU_BATCH_THRESHOLD) {
  return Number(meshCount) >= threshold
}

/**
 * 创建每结构 1 像素（RGBA8）的 GPU 状态纹理
 * R: 高亮权重 (0..255), G: 颜色混合权重 (0..255), B: 保留, A: 可见度*透明度 (0..255)
 */
export function createGpuStateTexture(partCount) {
  const count = Math.max(1, partCount)
  const width = Math.min(2048, Math.ceil(Math.sqrt(count)))
  const height = Math.max(1, Math.ceil(count / width))
  const data = new Uint8Array(width * height * 4)

  for (let i = 0; i < count; i++) {
    const o = i * 4
    data[o] = 0
    data[o + 1] = 0
    data[o + 2] = 0
    data[o + 3] = 255
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType)
  texture.minFilter = THREE.NearestFilter
  texture.magFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true

  return { texture, data, width, height, count }
}

/**
 * 原地更新指定 partIndex 的 GPU 状态像素
 */
export function setBatchPartState(stateTex, partIndex, { visible = true, opacity = 1, highlight = 0, tint = 0 } = {}) {
  if (partIndex < 0 || partIndex >= stateTex.count) return
  const o = partIndex * 4
  const clampedAlpha = visible ? Math.max(0, Math.min(255, Math.round(opacity * 255))) : 0
  stateTex.data[o] = Math.max(0, Math.min(255, Math.round(highlight * 255)))
  stateTex.data[o + 1] = Math.max(0, Math.min(255, Math.round(tint * 255)))
  stateTex.data[o + 2] = 0
  stateTex.data[o + 3] = clampedAlpha
  stateTex.texture.needsUpdate = true
}

/**
 * 为合批材质注入按 aPartId 采样 stateTexture 的 GLSL 片段
 */
export function applyGpuStateShader(material, stateTex, highlightColor = new THREE.Color('#ff7a3d')) {
  material.customProgramCacheKey = () => `gpu-state-batch-${stateTex.width}x${stateTex.height}`
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uStateTex = { value: stateTex.texture }
    shader.uniforms.uStateTexSize = { value: new THREE.Vector2(stateTex.width, stateTex.height) }
    shader.uniforms.uHighlightColor = { value: highlightColor }

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         attribute float aPartId;
         varying float vPartId;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vPartId = aPartId;`
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform sampler2D uStateTex;
         uniform vec2 uStateTexSize;
         uniform vec3 uHighlightColor;
         varying float vPartId;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float pid = floor(vPartId + 0.5);
         float px = mod(pid, uStateTexSize.x);
         float py = floor(pid / uStateTexSize.x);
         vec2 sUv = (vec2(px, py) + 0.5) / uStateTexSize;
         vec4 pState = texture2D(uStateTex, sUv);
         if (pState.a < 0.02) discard;
         diffuseColor.rgb = mix(diffuseColor.rgb, uHighlightColor, pState.r);
         diffuseColor.a *= pState.a;`
      )
  }
  material.needsUpdate = true
}
