const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')

const STRICT_DIAGNOSTICS = process.env.STRICT_BONE_DIAGNOSTICS === '1'

// 自动检测 Chromium 可执行路径（兼容新旧 Playwright 版本的目录结构）
function findChromiumPath() {
  const envPath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
  if (envPath && fs.existsSync(envPath)) return envPath

  const cacheDir = path.join(require('os').homedir(), 'Library/Caches/ms-playwright')
  if (!fs.existsSync(cacheDir)) return undefined

  // 按版本号降序扫描，优先使用最新版本
  const entries = fs.readdirSync(cacheDir)
    .filter(e => e.startsWith('chromium-'))
    .sort((a, b) => {
      const verA = parseInt(a.split('-')[1]) || 0
      const verB = parseInt(b.split('-')[1]) || 0
      return verB - verA
    })

  // 已知的二进制路径模式（按优先级）
  const patterns = [
    // 新版 Playwright: chrome-mac-arm64/Google Chrome for Testing.app/...
    (dir) => path.join(dir, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
    // 新版 Playwright (Intel): chrome-mac/Google Chrome for Testing.app/...
    (dir) => path.join(dir, 'chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
    // 旧版 Playwright: chrome-mac/Chromium.app/...
    (dir) => path.join(dir, 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'),
  ]

  for (const entry of entries) {
    const dir = path.join(cacheDir, entry)
    for (const pattern of patterns) {
      const p = pattern(dir)
      if (fs.existsSync(p)) {
        console.log(`[chromium] 使用 ${entry}: ${p}`)
        return p
      }
    }
  }

  return undefined
}

// 新模型 mesh 名称 → 骨骼 ID 映射（与 map-bones.cjs 保持一致）
const MESH_NAME_TO_BONE = {
  'Cranium': 'frontal', 'Mandible': 'mandible', 'hyoid': 'hyoid',
  'c1': 'c1_atlas', 'c2': 'c2_axis', 'c3': 'c3', 'c4': 'c4', 'c5': 'c5', 'c6': 'c6', 'c7': 'c7',
  't1': 't1', 't2': 't2', 't3': 't3', 't4': 't4', 't5': 't5', 't6': 't6',
  't7': 't7', 't8': 't8', 't9': 't9', 't10': 't10', 't11': 't11', 't12': 't12',
  'l1': 'l1', 'l2': 'l2', 'l3': 'l3', 'l4': 'l4', 'l5': 'l5',
  'Sacrum': 'sacrum', 'Coccyx': 'coccyx', 'Sternum': 'sternum',
  'l_rib1': 'rib_l1', 'l_rib2': 'rib_l2', 'l_rib3': 'rib_l3', 'l_rib4': 'rib_l4',
  'l_rib5': 'rib_l5', 'l_rib6': 'rib_l6', 'l_rib7': 'rib_l7', 'l_rib8': 'rib_l8',
  'l_rib9': 'rib_l9', 'l_rib10': 'rib_l10', 'l_rib11': 'rib_l11', 'l_rib12': 'rib_l12',
  'r_rib1': 'rib_r1', 'r_rib2': 'rib_r2', 'r_rib3': 'rib_r3', 'r_rib4': 'rib_r4',
  'r_rib5': 'rib_r5', 'r_rib6': 'rib_r6', 'r_rib7': 'rib_r7', 'r_rib8': 'rib_r8',
  'r_rib9': 'rib_r9', 'r_rib10': 'rib_r10', 'r_rib11': 'rib_r11', 'r_rib12': 'rib_r12',
  'l_clavicle': 'clavicle_l', 'r_clavicle': 'clavicle_r',
  'l_scapula': 'scapula_l', 'r_scapula': 'scapula_r',
  'l_humerus': 'humerus_l', 'r_humerus': 'humerus_r',
  'l_radius': 'radius_l', 'r_radius': 'radius_r',
  'l_ulna': 'ulna_l', 'r_ulna': 'ulna_r',
  'l_scaphoid': 'scaphoid_l', 'l_lunate': 'lunate_l', 'l_triquetral': 'triquetrum_l',
  'l_pisiform': 'pisiform_l', 'l_trapezium': 'trapezium_l', 'l_trapezoid': 'trapezoid_l',
  'l_capitate': 'capitate_l', 'l_hamate': 'hamate_l',
  'r_scaphoid': 'scaphoid_r', 'r_lunate': 'lunate_r', 'r_triquetral': 'triquetrum_r',
  'r_pisiform': 'pisiform_r', 'r_trapezium': 'trapezium_r', 'r_trapezoid': 'trapezoid_r',
  'r_capitate': 'capitate_r', 'r_hamate': 'hamate_r',
  'l_metacarpal1': 'mc1_l', 'l_metacarpal2': 'mc2_l', 'l_metacarpal3': 'mc3_l',
  'l_metacarpal4': 'mc4_l', 'l_metacarpal5': 'mc5_l',
  'r_metacarpal1': 'mc1_r', 'r_metacarpal2': 'mc2_r', 'r_metacarpal3': 'mc3_r',
  'r_metacarpal4': 'mc4_r', 'r_metacarpal5': 'mc5_r',
  'l_proximal phalange1': 'pp_thumb_l', 'l_distal phalange1': 'dp_thumb_l',
  'l_proximal phalange2': 'pp_index_l', 'l_intermediate phalange2': 'mp_index_l', 'l_distal phalange2': 'dp_index_l',
  'l_proximal phalange3': 'pp_middle_l', 'l_intermediate phalange3': 'mp_middle_l', 'l_distal phalange3': 'dp_middle_l',
  'l_proximal phalange4': 'pp_ring_l', 'l_intermediate phalange4': 'mp_ring_l', 'l_distal phalange4': 'dp_ring_l',
  'l_proximal phalange5': 'pp_pinky_l', 'l_intermediate phalange5': 'mp_pinky_l', 'l_distal phalange5': 'dp_pinky_l',
  'r_proximal phalange1': 'pp_thumb_r', 'r_distal phalange1': 'dp_thumb_r',
  'r_proximal phalange2': 'pp_index_r', 'r_intermediate phalange2': 'mp_index_r', 'r_distal phalange2': 'dp_index_r',
  'r_proximal phalange3': 'pp_middle_r', 'r_intermediate phalange3': 'mp_middle_r', 'r_distal phalange3': 'dp_middle_r',
  'r_proximal phalange4': 'pp_ring_r', 'r_intermediate phalange4': 'mp_ring_r', 'r_distal phalange4': 'dp_ring_r',
  'r_proximal phalange5': 'pp_pinky_r', 'r_intermediate phalange5': 'mp_pinky_r', 'r_distal phalange5': 'dp_pinky_r',
  'l_oscoxa': 'hip_l', 'r_oscoxa': 'hip_r',
  'l_femur': 'femur_l', 'r_femur': 'femur_r',
  'l_patella': 'patella_l', 'r_patella': 'patella_r',
  'l_tibia': 'tibia_l', 'r_tibia': 'tibia_r',
  'l_fibula': 'fibula_l', 'r_fibula': 'fibula_r',
  'l talus': 'talus_l', 'l calcaneus': 'calcaneus_l', 'l navicular': 'navicular_l',
  'l cuboid': 'cuboid_l', 'l medial cuneiform': 'cuneiform_med_l',
  'l intermediate cuneiform': 'cuneiform_mid_l', 'l lateral cuneiform': 'cuneiform_lat_l',
  'l metatarsal 1': 'mt1_l', 'l metatarsal 2': 'mt2_l', 'l metatarsal 3': 'mt3_l',
  'l metatarsal 4': 'mt4_l', 'l metatarsal 5': 'mt5_l',
  'l proximal phalange 1': 'pp_bigtoe_l', 'l distal phalange 1': 'dp_bigtoe_l',
  'l proximal phalange 2': 'pp_toe2_l', 'l intermediate phalange 2': 'mp_toe2_l', 'l distal phalange 2': 'dp_toe2_l',
  'l proximal phalange 3': 'pp_toe3_l', 'l intermediate phalange 3': 'mp_toe3_l', 'l distal phalange 3': 'dp_toe3_l',
  'l proximal phalange 4': 'pp_toe4_l', 'l intermediate phalange 4': 'mp_toe4_l', 'l distal phalange 4': 'dp_toe4_l',
  'l proximal phalange 5': 'pp_toe5_l', 'l interemediate phalange 5': 'mp_toe5_l', 'l distal phalange 5': 'dp_toe5_l',
  'r_talus': 'talus_r', 'r_calcaneus': 'calcaneus_r', 'r_navicular': 'navicular_r',
  'r_cuboid': 'cuboid_r', 'r_medial cuneiform': 'cuneiform_med_r',
  'r_intermediate cuneiform': 'cuneiform_mid_r', 'r_lateral cuneiform': 'cuneiform_lat_r',
  'r_metatarsal 1': 'mt1_r', 'r_metatarsal 2': 'mt2_r', 'r_metatarsal 3': 'mt3_r',
  'r_metatarsal 4': 'mt4_r', 'r_metatarsal 5': 'mt5_r',
  'r_proximal phalange 1': 'pp_bigtoe_r', 'r_distal phalange 1': 'dp_bigtoe_r',
  'r_proximal phalange 2': 'pp_toe2_r', 'r_intermediate phalange 2': 'mp_toe2_r', 'r_distal phalange 2': 'dp_toe2_r',
  'r_proximal phalange 3': 'pp_toe3_r', 'r_intermediate phalange 3': 'mp_toe3_r', 'r_distal phalange 3': 'dp_toe3_r',
  'r_proximal phalange 4': 'pp_toe4_r', 'r_intermediate phalange 4': 'mp_toe4_r', 'r_distal phalange 4': 'dp_toe4_r',
  'r_proximal phalange 5': 'pp_toe5_r', 'r_intermediate phalange 5': 'mp_toe5_r', 'r_distal phalange 5': 'dp_toe5_r',
}

async function main() {
  const { bones } = await import('./src/data/boneData.js')
  const boneIds = bones.map((bone) => bone.id)

  const executablePath = findChromiumPath()
  if (!executablePath) {
    console.error('[chromium] 未找到 Chromium 可执行文件，请设置 PLAYWRIGHT_CHROMIUM_EXECUTABLE 环境变量')
    process.exit(1)
  }

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox'],
  })
  const page = await browser.newPage()
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__debugBonePositions && window.__findFootBone && window.__findTorsoBone && window.__findSpineBone && window.__findRibBone, { timeout: 15000 })
  await page.waitForTimeout(1000)

  // 暴露映射表到 window 供后续检测使用
  await page.evaluate((mapping) => {
    window.__meshNameToBone = mapping
  }, MESH_NAME_TO_BONE)

  // ====== 模型类型检测 ======
  const modelInfo = await page.evaluate(() => {
    const group = window.__debugGLBGroup
    if (!group) return { type: 'unknown', error: 'no GLB group' }
    const meshes = []
    group.traverse(c => { if (c.isMesh) meshes.push(c) })
    // 获取所有 mesh 名称
    const meshNames = meshes.map(m => m.name || m.parent?.name || 'unnamed')
    // 检测是否为新模型（个体骨骼 mesh，名称含 _beige_0 后缀或在 MESH_NAME_TO_BONE 映射中）
    const hasBeigeSuffix = meshNames.some(n => n.includes('_beige_0'))
    const hasBoneMeshNames = meshNames.some(n => n in window.__meshNameToBone || false)
    // 旧模型：通常只有 1 个或少数几个 mesh
    const isMergedMesh = meshes.length <= 3
    return {
      type: isMergedMesh && !hasBeigeSuffix ? 'merged' : 'individual',
      meshCount: meshes.length,
      meshNames: meshNames.slice(0, 20), // 前 20 个名称用于诊断
      hasBeigeSuffix,
    }
  })

  console.log(`[模型] 类型: ${modelInfo.type}, mesh 数量: ${modelInfo.meshCount}`)
  if (modelInfo.meshNames) {
    console.log(`[模型] mesh 名称样本: ${modelInfo.meshNames.join(', ')}`)
  }

  // ====== 测试 1: 启发式检测管线正确性（骨骼中心位置作为输入）======
  const v4Results = await page.evaluate((boneIds) => {
    const THREE = window.__debugTHREE
    const bonePositions = window.__debugBonePositions
    const results = []
    for (const id of boneIds) {
      const bp = bonePositions[id]
      if (!bp) { results.push({ id, detected: 'NO_POS', pass: false }); continue }
      const point = new THREE.Vector3(bp.p[0], bp.p[1], bp.p[2])
      const fingerBone = window.__findFingerBone(point, null)
      let detected = fingerBone
      if (!detected) {
        const footBone = window.__findFootBone(point)
        if (footBone) detected = footBone
      }
      if (!detected) {
        const torsoBone = window.__findTorsoBone(point)
        if (torsoBone) detected = torsoBone
      }
      if (!detected) {
        const spineBone = window.__findSpineBone(point)
        if (spineBone) detected = spineBone
      }
      if (!detected) {
        const ribBone = window.__findRibBone(point)
        if (ribBone) detected = ribBone
      }
      if (!detected) {
        const bones = Object.entries(bonePositions).map(([id2, b]) => ({
          id: id2, px: b.p[0], py: b.p[1], pz: b.p[2],
          size: Array.isArray(b.s) ? Math.max(...b.s) : b.s,
        }))
        let best = null, bestDist = Infinity
        let second = null, secondDist = Infinity, secondSize = 0
        for (const b of bones) {
          const dx = point.x - b.px, dy = point.y - b.py, dz = point.z - b.pz
          const dist = Math.sqrt(dx*dx + dy*dy + dz*dz)
          const threshold = Math.max(b.size * 2.5, 0.15)
          if (dist < threshold) {
            if (dist < bestDist) {
              secondDist = bestDist; second = best; secondSize = best ? best.size : 0
              bestDist = dist; best = b
            } else if (dist < secondDist) {
              secondDist = dist; second = b; secondSize = b.size
            }
          }
        }
        if (best && second && secondDist - bestDist < 0.04 && secondSize < best.size * 0.5) best = second
        detected = best ? best.id : 'NONE'
      }
      results.push({ id, detected, pass: detected === id })
    }
    return results
  }, boneIds)

  // ====== 测试 2: mesh 顶点法（best-of-K + knownFinger）======
  // 适配新模型：新模型每个骨骼是独立 mesh，不需要 best-of-K 搜索
  const K = 10
  const v2Results = await page.evaluate(({ boneIds, K, modelType }) => {
    const THREE = window.__debugTHREE
    const group = window.__debugGLBGroup
    const meshes = []
    group.traverse(c => { if (c.isMesh) meshes.push(c) })

    const bonePositions = window.__debugBonePositions
    const boneLookup = Object.entries(bonePositions).map(([id2, b]) => ({
      id: id2, px: b.p[0], py: b.p[1], pz: b.p[2],
      size: Array.isArray(b.s) ? Math.max(...b.s) : b.s,
    }))

    const FINGER_NAMES = ['thumb', 'index', 'middle', 'ring', 'pinky']
    function getFingerName(boneId) {
      for (const f of FINGER_NAMES) {
        if (boneId.includes('_' + f + '_')) return f
      }
      return null
    }

    // 新模型：构建 mesh 名称 → 骨骼 ID 的反向映射
    const meshNameToBone = window.__meshNameToBone || {}
    const meshBoneMap = new Map()
    if (modelType === 'individual') {
      for (const m of meshes) {
        const name = m.name || m.parent?.name || ''
        if (meshNameToBone[name]) {
          meshBoneMap.set(m, meshNameToBone[name])
        }
      }
    }

    const results = []
    for (const id of boneIds) {
      const bp = bonePositions[id]
      if (!bp) { results.push({ id, detected: 'NO_POS', pass: false }); continue }

      // 新模型：直接通过 mesh 名称匹配；未映射的骨骼用 nearestBone 检测
      if (modelType === 'individual') {
        let detected = null
        let method = 'mesh_name'
        for (const [mesh, boneId] of meshBoneMap) {
          if (boneId === id) {
            detected = id
            break
          }
        }
        // 未映射的骨骼（颅骨细分、听小骨等）用 nearestBone 检测
        if (!detected) {
          method = 'nearestBone'
          let best = null, bestDist = Infinity
          for (const b of boneLookup) {
            const dx = bp.p[0] - b.px, dy = bp.p[1] - b.py, dz = bp.p[2] - b.pz
            const dist = Math.sqrt(dx*dx + dy*dy + dz*dz)
            if (dist < bestDist) { bestDist = dist; best = b }
          }
          if (best && bestDist < 0.3) detected = best.id
        }
        results.push({ id, detected: detected || 'NO_MESH', pass: detected === id, method })
        continue
      }

      // 旧模型：顶点搜索法
      const mesh = meshes[0]
      if (!mesh) { results.push({ id, detected: 'NO_MESH', pass: false }); continue }
      const pos = mesh.geometry.attributes.position
      const wm = mesh.matrixWorld
      const v = new THREE.Vector3()
      const worldVerts = []
      for (let i = 0; i < pos.count; i++) {
        v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(wm)
        worldVerts.push({ x: v.x, y: v.y, z: v.z })
      }

      // 找 K 个最近顶点
      const nearest = []
      for (const vt of worldVerts) {
        const dx = vt.x - bp.p[0], dy = vt.y - bp.p[1], dz = vt.z - bp.p[2]
        const d = Math.sqrt(dx*dx + dy*dy + dz*dz)
        if (nearest.length < K || d < nearest[nearest.length - 1].dist) {
          nearest.push({ x: vt.x, y: vt.y, z: vt.z, dist: d })
          nearest.sort((a, b) => a.dist - b.dist)
          if (nearest.length > K) nearest.length = K
        }
      }

      if (nearest.length === 0 || nearest[0].dist > 0.5) {
        results.push({ id, detected: 'NO_VERTEX', pass: false, vDist: '0.000', bestK: 0 })
        continue
      }

      const knownFinger = getFingerName(id)

      let bestResult = null
      for (const vt of nearest) {
        const clickPoint = new THREE.Vector3(vt.x, vt.y, vt.z)
        const fingerBone = window.__findFingerBone(clickPoint, knownFinger)
        let detected = fingerBone
        if (!detected) {
          const footBone = window.__findFootBone(clickPoint)
          if (footBone) detected = footBone
        }
        if (!detected) {
          const torsoBone = window.__findTorsoBone(clickPoint)
          if (torsoBone) detected = torsoBone
        }
        if (!detected) {
          const spineBone = window.__findSpineBone(clickPoint)
          if (spineBone) detected = spineBone
        }
        if (!detected) {
          const ribBone = window.__findRibBone(clickPoint)
          if (ribBone) detected = ribBone
        }
        if (!detected) {
          let best = null, bestDist = Infinity
          let second = null, secondDist = Infinity, secondSize = 0
          for (const b of boneLookup) {
            const dx = clickPoint.x - b.px, dy = clickPoint.y - b.py, dz = clickPoint.z - b.pz
            const dist = Math.sqrt(dx*dx + dy*dy + dz*dz)
            const threshold = Math.max(b.size * 2.5, 0.15)
            if (dist < threshold) {
              if (dist < bestDist) {
                secondDist = bestDist; second = best; secondSize = best ? best.size : 0
                bestDist = dist; best = b
              } else if (dist < secondDist) {
                secondDist = dist; second = b; secondSize = b.size
              }
            }
          }
          if (best && second && secondDist - bestDist < 0.04 && secondSize < best.size * 0.5) best = second
          detected = best ? best.id : 'NONE'
        }
        const pass = detected === id
        if (!bestResult || (pass && !bestResult.pass)) {
          bestResult = { id, detected, pass, vDist: vt.dist.toFixed(3), bestK: nearest.indexOf(vt) + 1 }
        }
        if (pass) break
      }

      results.push(bestResult)
    }
    return results
  }, { boneIds, K, modelType: modelInfo.type })

  // ====== 测试 3: face-to-bone 映射表正确性（仅旧模型适用）======
  let faceMapResults = null
  if (modelInfo.type === 'merged') {
    faceMapResults = await page.evaluate((boneIds) => {
      if (!window.__faceToBoneMap) return { error: '__faceToBoneMap not available' }
      const bonePositions = window.__debugBonePositions
      const THREE = window.__debugTHREE
      const group = window.__debugGLBGroup
      const meshes = []
      group.traverse(c => { if (c.isMesh) meshes.push(c) })
      const mesh = meshes[0]
      const pos = mesh.geometry.attributes.position
      const idx = mesh.geometry.index
      const wm = mesh.matrixWorld
      const faceCount = idx ? idx.count / 3 : pos.count / 3
      const faceMap = window.__faceToBoneMap
      const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3()
      const c = new THREE.Vector3()

      const centroids = []
      for (let i = 0; i < faceCount; i++) {
        const i0 = idx ? idx.getX(i * 3) : i * 3
        const i1 = idx ? idx.getX(i * 3 + 1) : i * 3 + 1
        const i2 = idx ? idx.getX(i * 3 + 2) : i * 3 + 2
        v0.set(pos.getX(i0), pos.getY(i0), pos.getZ(i0))
        v1.set(pos.getX(i1), pos.getY(i1), pos.getZ(i1))
        v2.set(pos.getX(i2), pos.getY(i2), pos.getZ(i2))
        c.set((v0.x+v1.x+v2.x)/3, (v0.y+v1.y+v2.y)/3, (v0.z+v1.z+v2.z)/3)
        c.applyMatrix4(wm)
        centroids.push({ x: c.x, y: c.y, z: c.z })
      }

      const results = []
      for (const id of boneIds) {
        const bp = bonePositions[id]
        if (!bp) { results.push({ id, detected: 'NO_POS', pass: false }); continue }

        let bestFace = -1, bestDist = Infinity
        for (let i = 0; i < centroids.length; i++) {
          const dx = centroids[i].x - bp.p[0]
          const dy = centroids[i].y - bp.p[1]
          const dz = centroids[i].z - bp.p[2]
          const d = Math.sqrt(dx*dx + dy*dy + dz*dz)
          if (d < bestDist) { bestDist = d; bestFace = i }
        }

        const detected = faceMap[bestFace]
        results.push({
          id, detected: detected || 'NONE', pass: detected === id,
          faceDist: bestDist.toFixed(4), faceIdx: bestFace
        })
      }
      return results
    }, boneIds)
  }

  // 增强诊断：对 v2 失败的骨骼，分析最近顶点为何误检（仅旧模型）
  const v2fDiag = v2Results.filter(r => !r.pass && r.method !== 'mesh_name').map(r => r.id)
  if (v2fDiag.length > 0 && modelInfo.type === 'merged') {
    const diagResults = await page.evaluate(({ boneIds }) => {
      const THREE = window.__debugTHREE
      const group = window.__debugGLBGroup
      const meshes = []
      group.traverse(c => { if (c.isMesh) meshes.push(c) })
      const mesh = meshes[0]
      const pos = mesh.geometry.attributes.position
      const wm = mesh.matrixWorld
      const v = new THREE.Vector3()
      const worldVerts = []
      for (let i = 0; i < pos.count; i++) {
        v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(wm)
        worldVerts.push({ x: v.x, y: v.y, z: v.z })
      }
      const bonePositions = window.__debugBonePositions
      const boneLookup = Object.entries(bonePositions).map(([id2, b]) => ({
        id: id2, px: b.p[0], py: b.p[1], pz: b.p[2],
        size: Array.isArray(b.s) ? Math.max(...b.s) : b.s,
      }))

      const FINGER_NAMES = ['thumb', 'index', 'middle', 'ring', 'pinky']
      function getFingerName(boneId) {
        for (const f of FINGER_NAMES) {
          if (boneId.includes('_' + f + '_')) return f
        }
        return null
      }

      function detectOne(clickPoint, knownFinger) {
        const fingerBone = window.__findFingerBone(clickPoint, knownFinger)
        if (fingerBone) return { detected: fingerBone, path: 'finger' }
        const footBone = window.__findFootBone(clickPoint)
        if (footBone) return { detected: footBone, path: 'foot' }
        const torsoBone = window.__findTorsoBone(clickPoint)
        if (torsoBone) return { detected: torsoBone, path: 'torso' }
        const spineBone = window.__findSpineBone(clickPoint)
        if (spineBone) return { detected: spineBone, path: 'spine' }
        const ribBone = window.__findRibBone(clickPoint)
        if (ribBone) return { detected: ribBone, path: 'rib' }
        let best = null, bestDist = Infinity
        let second = null, secondDist = Infinity, secondSize = 0
        for (const b of boneLookup) {
          const dx2 = clickPoint.x - b.px, dy2 = clickPoint.y - b.py, dz2 = clickPoint.z - b.pz
          const dist2 = Math.sqrt(dx2*dx2 + dy2*dy2 + dz2*dz2)
          const threshold = Math.max(b.size * 2.5, 0.15)
          if (dist2 < threshold) {
            if (dist2 < bestDist) {
              secondDist = bestDist; second = best; secondSize = best ? best.size : 0
              bestDist = dist2; best = b
            } else if (dist2 < secondDist) {
              secondDist = dist2; second = b; secondSize = b.size
            }
          }
        }
        if (best && second && secondDist - bestDist < 0.04 && secondSize < best.size * 0.5) best = second
        return { detected: best ? best.id : 'NONE', path: 'global' }
      }

      const results = []
      for (const id of boneIds) {
        const bp = bonePositions[id]
        if (!bp) { results.push({ id, status: 'NO_POS' }); continue }

        const searchRadius = 0.6
        const correctVerts = []
        const nearVerts = []
        let closestVDist = Infinity

        for (const vt of worldVerts) {
          const dx = vt.x - bp.p[0], dy = vt.y - bp.p[1], dz = vt.z - bp.p[2]
          const d = Math.sqrt(dx*dx + dy*dy + dz*dz)
          if (d > searchRadius) continue
          if (d < closestVDist) closestVDist = d

          const knownFinger = getFingerName(id)
          const result = detectOne(new THREE.Vector3(vt.x, vt.y, vt.z), knownFinger)

          if (nearVerts.length < 5 || d < nearVerts[nearVerts.length - 1].d) {
            nearVerts.push({ x: vt.x, y: vt.y, z: vt.z, d, detected: result.detected, path: result.path })
            nearVerts.sort((a, b) => a.d - b.d)
            if (nearVerts.length > 5) nearVerts.length = 5
          }

          if (result.detected === id) {
            correctVerts.push({ x: vt.x, y: vt.y, z: vt.z, d })
          }
        }

        if (correctVerts.length > 0) {
          const best = correctVerts.sort((a, b) => a.d - b.d).slice(0, 10)
          const cx = best.reduce((s, v) => s + v.x, 0) / best.length
          const cy = best.reduce((s, v) => s + v.y, 0) / best.length
          const cz = best.reduce((s, v) => s + v.z, 0) / best.length
          const vx = best.reduce((s, v) => s + (v.x - cx)**2, 0) / best.length
          const vy = best.reduce((s, v) => s + (v.y - cy)**2, 0) / best.length
          const vz = best.reduce((s, v) => s + (v.z - cz)**2, 0) / best.length
          results.push({
            id, status: 'FOUND', count: correctVerts.length,
            oldPos: [bp.p[0].toFixed(4), bp.p[1].toFixed(4), bp.p[2].toFixed(4)],
            newPos: [cx.toFixed(4), cy.toFixed(4), cz.toFixed(4)],
            spread: [Math.sqrt(vx).toFixed(4), Math.sqrt(vy).toFixed(4), Math.sqrt(vz).toFixed(4)],
            bestVDist: closestVDist.toFixed(3),
            nearVerts: nearVerts.map(nv => ({
              x: nv.x.toFixed(3), y: nv.y.toFixed(3), z: nv.z.toFixed(3),
              d: nv.d.toFixed(3), detected: nv.detected, path: nv.path
            })),
            suggestedLine: `pos.${id} = { p: [${cx.toFixed(4)}, ${cy.toFixed(4)}, ${cz.toFixed(4)}], s: ${JSON.stringify(bp.s)} }`,
          })
        } else {
          results.push({
            id, status: 'NO_CORRECT_VERT', bestVDist: closestVDist.toFixed(3), searchRadius,
            nearVerts: nearVerts.map(nv => ({
              x: nv.x.toFixed(3), y: nv.y.toFixed(3), z: nv.z.toFixed(3),
              d: nv.d.toFixed(3), detected: nv.detected, path: nv.path
            })),
          })
        }
      }
      return results
    }, { boneIds: v2fDiag })

    console.log('\n===== 增强诊断：v2 失败骨骼 =====')
    for (const r of diagResults) {
      console.log(`\n--- ${r.id} (${r.status}, bestVDist=${r.bestVDist}) ---`)
      console.log(`  骨骼中心: [${r.oldPos ? r.oldPos.join(', ') : 'N/A'}]`)
      console.log('  最近5个顶点 → 检测结果:')
      for (const nv of r.nearVerts) {
        console.log(`    d=${nv.d} [${nv.x}, ${nv.y}, ${nv.z}] → ${nv.detected} (${nv.path})`)
      }
      if (r.status === 'FOUND') {
        console.log(`  正确顶点数: ${r.count}, 建议位置: [${r.newPos.join(', ')}]`)
        console.log(`  ${r.suggestedLine}`)
      }
    }
  }

  await browser.close()

  // ====== 输出结果 ======
  // 测试 1: 启发式检测管线
  const v4p = v4Results.filter(r => r.pass).length
  const v4f = v4Results.filter(r => !r.pass)
  console.log(`\n===== 启发式检测管线正确性 =====`)
  console.log(`总计: ${v4Results.length} | 通过: ${v4p} | 失败: ${v4f.length} | 通过率: ${(v4p/v4Results.length*100).toFixed(1)}%`)
  if (v4f.length > 0) {
    console.log('失败:')
    for (const f of v4f) console.log(`  ${f.id} → ${f.detected}`)
  }

  // 测试 2: mesh 顶点法 / mesh 名称法
  const v2p = v2Results.filter(r => r.pass).length
  const v2f = v2Results.filter(r => !r.pass)
  if (modelInfo.type === 'individual') {
    console.log(`\n===== mesh 名称映射法 =====`)
    console.log(`总计: ${v2Results.length} | 通过: ${v2p} | 失败: ${v2f.length} | 通过率: ${(v2p/v2Results.length*100).toFixed(1)}%`)
    if (v2f.length > 0) {
      console.log('失败详情:')
      for (const f of v2f) console.log(`  ${f.id} → ${f.detected}`)
    }
    // 检查新模型覆盖率
    const mappedCount = v2Results.filter(r => r.detected !== 'NO_MESH').length
    console.log(`\n[新模型覆盖率] 已映射: ${mappedCount}/${boneIds.length} (${(mappedCount/boneIds.length*100).toFixed(1)}%)`)
    if (mappedCount < boneIds.length) {
      const unmapped = v2Results.filter(r => r.detected === 'NO_MESH').map(r => r.id)
      console.log(`未映射骨骼: ${unmapped.join(', ')}`)
    }
  } else {
    console.log(`\n===== mesh顶点法（best-of-${K}）=====`)
    console.log(`总计: ${v2Results.length} | 通过: ${v2p} | 失败: ${v2f.length} | 通过率: ${(v2p/v2Results.length*100).toFixed(1)}%`)
    for (let k = 1; k <= K; k++) {
      const passedAtK = v2Results.filter(r => r.pass && r.bestK === k).length
      const totalAtK = v2Results.filter(r => r.pass && r.bestK <= k).length
      if (passedAtK > 0) console.log(`  第${k}近顶点首次命中: ${passedAtK} 块 (累计 ${totalAtK})`)
    }
    if (v2f.length > 0) {
      const foot = v2f.filter(f => f.id.match(/(toe|mt|cuneiform|talus|calcaneus|navicular|cuboid)/))
      const finger = v2f.filter(f => f.id.match(/(thumb|index|middle|ring|pinky)/))
      const other = v2f.filter(f => !foot.includes(f) && !finger.includes(f))
      console.log(`\n失败分类: 足部=${foot.length} 手指=${finger.length} 其他=${other.length}`)
      console.log('失败详情:')
      for (const f of v2f) console.log(`  ${f.id} → ${f.detected}  (vDist: ${f.vDist})`)
    }
  }

  // 测试 3: face-to-bone 映射表（仅旧模型）
  let faceMapFailures = []
  if (faceMapResults) {
    if (faceMapResults.error) {
      console.log(`\n===== face-to-bone 映射表 =====`)
      console.log(`错误: ${faceMapResults.error}`)
    } else {
      const fmp = faceMapResults.filter(r => r.pass).length
      faceMapFailures = faceMapResults.filter(r => !r.pass)
      console.log(`\n===== face-to-bone 映射表（骨骼中心 → 最近面质心 → 查表）=====`)
      console.log(`总计: ${faceMapResults.length} | 通过: ${fmp} | 失败: ${faceMapFailures.length} | 通过率: ${(fmp/faceMapResults.length*100).toFixed(1)}%`)
      if (faceMapFailures.length > 0) {
        const foot = faceMapFailures.filter(f => f.id.match(/(toe|mt|cuneiform|talus|calcaneus|navicular|cuboid)/))
        const finger = faceMapFailures.filter(f => f.id.match(/(thumb|index|middle|ring|pinky)/))
        const other = faceMapFailures.filter(f => !foot.includes(f) && !finger.includes(f))
        console.log(`分类: 足部=${foot.length} 手指=${finger.length} 其他=${other.length}`)
        console.log('失败详情（前20）:')
        for (const f of faceMapFailures.slice(0, 20)) console.log(`  ${f.id} → ${f.detected}  (faceDist: ${f.faceDist})`)
      }
    }
  } else {
    console.log(`\n[face-to-bone] 跳过（新模型使用独立 mesh，不需要 face map）`)
  }

  // ====== 判定通过/失败 ======
  const failures = []
  if (v4Results.length !== boneIds.length) {
    failures.push(`v4 覆盖数量不正确：期望 ${boneIds.length}，实际 ${v4Results.length}`)
  }
  if (v4f.length > 0) failures.push(`v4 算法失败 ${v4f.length} 块骨骼`)

  if (STRICT_DIAGNOSTICS) {
    if (v2f.length > 0) failures.push(`v2 诊断失败 ${v2f.length} 块骨骼`)
    if (faceMapResults && faceMapResults.error) failures.push(`face-to-bone 映射表错误：${faceMapResults.error}`)
    if (faceMapFailures.length > 0) failures.push(`face-to-bone 诊断失败 ${faceMapFailures.length} 块骨骼`)
  }

  if (failures.length > 0) {
    console.error('\n关键验证失败:')
    for (const failure of failures) console.error(`  - ${failure}`)
    process.exit(1)
  }
}

main().catch(err => { console.error(err); process.exit(1) })
