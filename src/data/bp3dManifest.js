// BodyParts3D 242 结构精细骨骼映射与真实 FMA ID（来源：organui/skeleton-3d manifest.json）
import fmaData from './bp3dFma.json' with { type: 'json' }

export const BP3D_FMA_BY_BONE_ID = fmaData.fmaByBone
export const BP3D_EXTRA_FMA = fmaData.extraFma

const NUM_WORDS = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6,
  seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12,
}
const FINGER_MAP = {
  thumb: 'thumb',
  'index-finger': 'index',
  'middle-finger': 'middle',
  'ring-finger': 'ring',
  'little-finger': 'pinky',
}
const TOE_MAP = {
  'big-toe': 'bigtoe',
  'second-toe': 'toe2',
  'third-toe': 'toe3',
  'fourth-toe': 'toe4',
  'little-toe': 'toe5',
}
const SKULL_AND_AXIAL_EXACT = {
  'frontal-bone': 'frontal',
  'occipital-bone': 'occipital',
  'sphenoid-bone': 'sphenoid',
  'ethmoid-bone': 'ethmoid',
  vomer: 'vomer',
  mandible: 'mandible',
  'hyoid-bone': 'hyoid',
  'atlas-c1': 'c1_atlas',
  'axis-c2': 'c2_axis',
  sacrum: 'sacrum',
  'manubrium-of-sternum': 'sternum',
  'body-of-sternum': 'sternum',
  'xiphoid-process': 'sternum',
}
const PAIRED_BASE = {
  'parietal-bone': 'parietal',
  'temporal-bone': 'temporal',
  'nasal-bone': 'nasal',
  'lacrimal-bone': 'lacrimal',
  'zygomatic-bone': 'zygomatic',
  maxilla: 'maxilla',
  'palatine-bone': 'palatine',
  'inferior-nasal-concha': 'inferior_nasal_concha',
  clavicle: 'clavicle',
  scapula: 'scapula',
  humerus: 'humerus',
  radius: 'radius',
  ulna: 'ulna',
  scaphoid: 'scaphoid',
  lunate: 'lunate',
  triquetral: 'triquetrum',
  pisiform: 'pisiform',
  trapezium: 'trapezium',
  trapezoid: 'trapezoid',
  capitate: 'capitate',
  hamate: 'hamate',
  'hip-bone': 'hip',
  femur: 'femur',
  patella: 'patella',
  tibia: 'tibia',
  fibula: 'fibula',
  talus: 'talus',
  calcaneus: 'calcaneus',
  navicular: 'navicular',
  cuboid: 'cuboid',
  'medial-cuneiform': 'cuneiform_med',
  'intermediate-cuneiform': 'cuneiform_mid',
  'lateral-cuneiform': 'cuneiform_lat',
}

// 兼容 Three.js GLTFLoader 可能做的节点名清洗
export function normalizeBp3dName(rawName) {
  return (rawName || '').trim().toLowerCase().replace(/\s+/g, '-')
}

export function resolveBp3dBoneId(rawName) {
  const name = normalizeBp3dName(rawName)
  if (SKULL_AND_AXIAL_EXACT[name]) return SKULL_AND_AXIAL_EXACT[name]
  let m
  if ((m = name.match(/^[a-z]+-(cervical|thoracic|lumbar)-vertebra-([ctl]\d+)$/))) {
    return m[2]
  }
  if ((m = name.match(/^(left|right)-(.+)$/))) {
    const s = m[1] === 'left' ? 'l' : 'r'
    const rest = m[2]
    if (PAIRED_BASE[rest]) return `${PAIRED_BASE[rest]}_${s}`
    let rm
    if ((rm = rest.match(/^([a-z]+)-rib$/)) && NUM_WORDS[rm[1]]) return `rib_${s}${NUM_WORDS[rm[1]]}`
    if ((rm = rest.match(/^([a-z]+)-metacarpal-bone$/)) && NUM_WORDS[rm[1]]) return `mc${NUM_WORDS[rm[1]]}_${s}`
    if ((rm = rest.match(/^([a-z]+)-metatarsal-bone$/)) && NUM_WORDS[rm[1]]) return `mt${NUM_WORDS[rm[1]]}_${s}`
    if ((rm = rest.match(/^(thumb|index-finger|middle-finger|ring-finger|little-finger)-(proximal|middle|distal)-phalanx$/))) {
      const seg = { proximal: 'pp', middle: 'mp', distal: 'dp' }[rm[2]]
      return `${seg}_${FINGER_MAP[rm[1]]}_${s}`
    }
    if ((rm = rest.match(/^(big-toe|second-toe|third-toe|fourth-toe|little-toe)-(proximal|middle|distal)-phalanx$/))) {
      const seg = { proximal: 'pp', middle: 'mp', distal: 'dp' }[rm[2]]
      return `${seg}_${TOE_MAP[rm[1]]}_${s}`
    }
  }
  return null
}

// 解析软骨/椎间盘/足籽骨等非 206 骨骼的真实附属结构
export function getBp3dExtraInfo(rawName) {
  const name = normalizeBp3dName(rawName)
  const fma = BP3D_EXTRA_FMA[name] || null

  const disc = name.match(/^intervertebral-disc-([ctl]\d+)-([ctls]\d+)$/)
  if (disc) {
    const a = disc[1].toUpperCase()
    const b = disc[2].toUpperCase()
    return {
      kind: 'disc',
      id: `extra:${name}`,
      nameZh: `椎间盘 (${a}–${b})`,
      nameEn: `Intervertebral Disc ${a}-${b}`,
      category: 'vertebrae',
      fma,
      descriptionZh: `位于 ${a} 与 ${b} 椎体之间的纤维软骨盘，由外周纤维环与中央髓核构成，起到缓冲震荡、承受轴向负荷并允许脊柱活动的作用。`,
      descriptionEn: `Fibrocartilage pad between ${a} and ${b} vertebrae absorbing axial load and enabling spinal motion.`,
    }
  }

  const costal = name.match(/^(left|right)-([a-z]+)-costal-cartilage$/)
  if (costal && NUM_WORDS[costal[2]]) {
    const sideZh = costal[1] === 'left' ? '左' : '右'
    const sideEn = costal[1] === 'left' ? 'Left' : 'Right'
    const n = NUM_WORDS[costal[2]]
    return {
      kind: 'cartilage',
      id: `extra:${name}`,
      nameZh: `${sideZh}第${n}肋软骨`,
      nameEn: `${sideEn} Costal Cartilage ${n}`,
      category: 'thorax',
      fma,
      descriptionZh: '透明软骨条，将真肋前端弹性连接至胸骨，协助呼吸运动时胸廓扩张并减少外力冲击。',
      descriptionEn: `Hyaline cartilage bar connecting rib ${n} to the sternum, providing thoracic elasticity during respiration.`,
    }
  }

  const lowerCostal = name.match(/^(left|right)-lower-costal-cartilages$/)
  if (lowerCostal) {
    const sideZh = lowerCostal[1] === 'left' ? '左' : '右'
    const sideEn = lowerCostal[1] === 'left' ? 'Left' : 'Right'
    return {
      kind: 'cartilage',
      id: `extra:${name}`,
      nameZh: `${sideZh}肋弓软骨 (第8–10肋)`,
      nameEn: `${sideEn} Lower Costal Cartilages (8-10)`,
      category: 'thorax',
      fma,
      descriptionZh: '第 8–10 对假肋的肋软骨依次融合于上一肋软骨下缘，共同构成胸廓下口的肋弓。',
      descriptionEn: 'Fused hyaline cartilages of false ribs 8-10 forming the costal arch (margin).',
    }
  }

  const ses = name.match(/^(left|right)-sesamoid-bones-of-the-foot$/)
  if (ses) {
    const sideZh = ses[1] === 'left' ? '左' : '右'
    const sideEn = ses[1] === 'left' ? 'Left' : 'Right'
    return {
      kind: 'sesamoid',
      id: `extra:${name}`,
      nameZh: `${sideZh}足底籽骨`,
      nameEn: `${sideEn} Foot Sesamoid Bones`,
      category: 'lower_limb',
      fma,
      descriptionZh: '多位于第 1 跖趾关节跖侧屈拇短肌腱内，减少肌腱摩擦并分散前足承重压力。',
      descriptionEn: 'Small accessory bones embedded in tendons beneath the first metatarsal head to reduce friction and absorb weight.',
    }
  }

  return null
}

export function getVerifiedFmaId(boneId) {
  return BP3D_FMA_BY_BONE_ID[boneId] || null
}

export const BP3D_CARTILAGE_COUNT = 39
