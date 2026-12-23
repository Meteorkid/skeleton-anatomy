// GLB 独立骨骼 mesh 名称映射（单一数据源，供 SkeletonModel 与 test-bone.cjs 共用）
// 基于 ct_derived_human_skeleton.glb 的 183 个 mesh（180 独立骨骼 + Xiphoid process 归入 sternum + 2 块籽骨）

export const MESH_NAME_TO_BONE = {
  // 颅骨与舌骨
  Cranium: 'frontal',
  Mandible: 'mandible',
  hyoid: 'hyoid',

  // 脊柱
  c1: 'c1_atlas', c2: 'c2_axis', c3: 'c3', c4: 'c4', c5: 'c5', c6: 'c6', c7: 'c7',
  t1: 't1', t2: 't2', t3: 't3', t4: 't4', t5: 't5', t6: 't6',
  t7: 't7', t8: 't8', t9: 't9', t10: 't10', t11: 't11', t12: 't12',
  l1: 'l1', l2: 'l2', l3: 'l3', l4: 'l4', l5: 'l5',
  Sacrum: 'sacrum',
  Coccyx: 'coccyx',

  // 胸廓（剑突归入胸骨）
  Sternum: 'sternum',
  'Xiphoid process': 'sternum',
  l_rib1: 'rib_l1', l_rib2: 'rib_l2', l_rib3: 'rib_l3', l_rib4: 'rib_l4',
  l_rib5: 'rib_l5', l_rib6: 'rib_l6', l_rib7: 'rib_l7', l_rib8: 'rib_l8',
  l_rib9: 'rib_l9', l_rib10: 'rib_l10', l_rib11: 'rib_l11', l_rib12: 'rib_l12',
  r_rib1: 'rib_r1', r_rib2: 'rib_r2', r_rib3: 'rib_r3', r_rib4: 'rib_r4',
  r_rib5: 'rib_r5', r_rib6: 'rib_r6', r_rib7: 'rib_r7', r_rib8: 'rib_r8',
  r_rib9: 'rib_r9', r_rib10: 'rib_r10', r_rib11: 'rib_r11', r_rib12: 'rib_r12',

  // 上肢
  l_clavicle: 'clavicle_l', r_clavicle: 'clavicle_r',
  l_scapula: 'scapula_l', r_scapula: 'scapula_r',
  l_humerus: 'humerus_l', r_humerus: 'humerus_r',
  l_radius: 'radius_l', r_radius: 'radius_r',
  l_ulna: 'ulna_l', r_ulna: 'ulna_r',

  // 腕骨
  l_scaphoid: 'scaphoid_l', l_lunate: 'lunate_l', l_triquetral: 'triquetrum_l',
  l_pisiform: 'pisiform_l', l_trapezium: 'trapezium_l', l_trapezoid: 'trapezoid_l',
  l_capitate: 'capitate_l', l_hamate: 'hamate_l',
  r_scaphoid: 'scaphoid_r', r_lunate: 'lunate_r', r_triquetral: 'triquetrum_r',
  r_pisiform: 'pisiform_r', r_trapezium: 'trapezium_r', r_trapezoid: 'trapezoid_r',
  r_capitate: 'capitate_r', r_hamate: 'hamate_r',

  // 掌骨
  l_metacarpal1: 'mc1_l', l_metacarpal2: 'mc2_l', l_metacarpal3: 'mc3_l',
  l_metacarpal4: 'mc4_l', l_metacarpal5: 'mc5_l',
  r_metacarpal1: 'mc1_r', r_metacarpal2: 'mc2_r', r_metacarpal3: 'mc3_r',
  r_metacarpal4: 'mc4_r', r_metacarpal5: 'mc5_r',

  // 手指骨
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

  // 下肢
  l_oscoxa: 'hip_l', r_oscoxa: 'hip_r',
  l_femur: 'femur_l', r_femur: 'femur_r',
  l_patella: 'patella_l', r_patella: 'patella_r',
  l_tibia: 'tibia_l', r_tibia: 'tibia_r',
  l_fibula: 'fibula_l', r_fibula: 'fibula_r',

  // 左足（保留原 GLB 中 "l interemediate phalange 5" 拼写）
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

  // 右足
  r_talus: 'talus_r', r_calcaneus: 'calcaneus_r', r_navicular: 'navicular_r',
  r_cuboid: 'cuboid_r', 'r_medial cuneiform': 'cuneiform_med_r',
  'r_intermediate cuneiform': 'cuneiform_mid_r', 'r_lateral cuneiform': 'cuneiform_lat_r',
  'r_metatarsal 1': 'mt1_r', 'r_metatarsal 2': 'mt2_r', 'r_metatarsal 3': 'mt3_r',
  'r_metatarsal 4': 'mt4_r', 'r_metatarsal 5': 'mt5_r',
  'r_proximal phalange 1': 'pp_bigtoe_r', 'r_distal phalange 1': 'dp_bigtoe_r',
  'r_proximal phalange 2': 'pp_toe2_r', 'r_intermediate phalange 2': 'mp_toe2_r', 'r_distal phalange 2': 'dp_toe2_r',
  'r_proximal phalange 3': 'pp_toe3_r', 'r_intermediate phalange 3': 'mp_toe3_r', 'r_distal phalange 3': 'dp_toe3_r',
  'r_proximal phalange 4': 'pp_toe4_r', 'r_intermediate phalange 4': 'mp_toe4_r', 'r_distal phalange 4': 'dp_toe4_r',
  'r_proximal phalange 5': 'pp_toe5_r', 'r_intermediate phalange 5': 'mp_toe5_r', 'r_distal phalange 5': 'dp_toe5_r',
}

// 20 块颅骨细分（GLB 中合并在 Cranium mesh 内）+ 6 块听小骨（无独立 mesh）
export const CRANIUM_SUBDIVISION_IDS = [
  'parietal_l', 'parietal_r',
  'temporal_l', 'temporal_r',
  'occipital', 'sphenoid', 'ethmoid',
  'nasal_l', 'nasal_r',
  'lacrimal_l', 'lacrimal_r',
  'zygomatic_l', 'zygomatic_r',
  'maxilla_l', 'maxilla_r',
  'palatine_l', 'palatine_r',
  'vomer',
  'inferior_nasal_concha_l', 'inferior_nasal_concha_r',
]

export const CRANIUM_BONE_IDS = ['frontal', ...CRANIUM_SUBDIVISION_IDS]

export const EAR_OSSICLE_IDS = [
  'malleus_l', 'malleus_r',
  'incus_l', 'incus_r',
  'stapes_l', 'stapes_r',
]

export const ESTIMATED_BONE_IDS = new Set([
  ...CRANIUM_SUBDIVISION_IDS,
  ...EAR_OSSICLE_IDS,
])

// 180 块具备直接 3D 网格对应的骨骼 ID 集合（含 frontal 对应 Cranium）
export const MESH_BACKED_BONE_IDS = new Set(Object.values(MESH_NAME_TO_BONE))

// 附属籽骨（不计入 206 块骨骼）
export const ACCESSORY_MESH_NAMES = new Set(['sesamoids', 'sesamoids001'])

// 从后侧（-Z）观察更清晰的骨骼，相机飞行自动从背面切入
const POSTERIOR_BONE_PREFIXES = ['c1_', 'c2_', 'c3', 'c4', 'c5', 'c6', 'c7', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 't10', 't11', 't12', 'l1', 'l2', 'l3', 'l4', 'l5', 'sacrum', 'coccyx', 'scapula_', 'occipital', 'calcaneus_']

export function isPosteriorBone(boneId) {
  if (!boneId) return false
  return POSTERIOR_BONE_PREFIXES.some((prefix) =>
    prefix.endsWith('_') ? boneId.startsWith(prefix) : boneId === prefix
  )
}

// 去除 GLB 材质后缀并兼容 Three.js GLTFLoader 的节点名归一化（空格→下划线、去除点号）
export function stripMeshSuffix(rawName) {
  return (rawName || '')
    .replace(/_beige_0$/, '')
    .replace(/\./g, '')
    .replace(/\s+/g, '_')
    .trim()
}

// 归一化查表（同时兼容原始 GLB 名称与 GLTFLoader sanitize 后的运行时名称）
const NORMALIZED_MESH_MAP = Object.fromEntries(
  Object.entries(MESH_NAME_TO_BONE).map(([k, v]) => [stripMeshSuffix(k), v])
)

export function resolveBoneIdFromMeshName(rawName) {
  const key = stripMeshSuffix(rawName)
  return NORMALIZED_MESH_MAP[key] || null
}

// 点击 Cranium 表面时，在 21 块颅骨细分中按最近 3D 距离消歧
export function resolveCraniumSubBone(worldPoint, bonePositions) {
  let bestId = 'frontal'
  let bestDistSq = Infinity

  for (const id of CRANIUM_BONE_IDS) {
    const entry = bonePositions[id]
    if (!entry) continue
    const dx = worldPoint.x - entry.p[0]
    const dy = worldPoint.y - entry.p[1]
    const dz = worldPoint.z - entry.p[2]
    const distSq = dx * dx + dy * dy + dz * dz
    if (distSq < bestDistSq) {
      bestDistSq = distSq
      bestId = id
    }
  }

  return bestId
}

// 获取对侧配对骨骼 ID（无配对则返回 null）
export function getPairedBoneId(boneId, validIds) {
  if (!boneId) return null
  let candidate = null
  if (boneId.endsWith('_l')) candidate = `${boneId.slice(0, -2)}_r`
  else if (boneId.endsWith('_r')) candidate = `${boneId.slice(0, -2)}_l`
  else if (boneId.startsWith('rib_l')) candidate = `rib_r${boneId.slice(5)}`
  else if (boneId.startsWith('rib_r')) candidate = `rib_l${boneId.slice(5)}`

  if (!candidate) return null
  if (validIds && !validIds.has(candidate)) return null
  return candidate
}

// 命名相机视角预设（参考 organui/skeleton-3d）
export const DEFAULT_CAMERA = {
  position: [0, 2.0, 12.6],
  target: [0, 1.85, 0],
}

export const CAMERA_PRESETS = [
  { id: 'anterior', label: '前视', position: [0, 2.0, 12.6], target: [0, 1.85, 0] },
  { id: 'posterior', label: '后视', position: [0, 2.0, -12.6], target: [0, 1.85, 0] },
  { id: 'lateral', label: '侧视', position: [11.6, 2.0, 0.2], target: [0, 1.85, 0.1] },
  { id: 'skull', label: '颅骨', position: [0.6, 5.95, 2.6], target: [0.05, 5.82, 0.18] },
  { id: 'thorax', label: '胸廓', position: [0.1, 4.7, 3.6], target: [0.02, 4.55, 0.08] },
  { id: 'spine', label: '脊柱', position: [0.3, 4.1, -4.6], target: [0.03, 4.1, -0.1] },
  { id: 'hand', label: '手部', position: [1.55, 2.22, 1.95], target: [1.42, 2.15, 0.18] },
  { id: 'foot', label: '足部', position: [0.45, -0.95, 2.3], target: [0.22, -1.62, 0.25] },
]
