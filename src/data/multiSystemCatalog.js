// 多系统男女双模型目录（来源：MervinR07/open-anatomy-3d，CC BY 4.0）
// 对应 public/models/anatomy-male.glb (原始 128 网格；运行时拆分 larynx/肋软骨后为 129)
// 与 public/models/anatomy-female.glb (原始 133 网格；运行时拆分后为 134)

export const ANATOMY_SYSTEMS = [
  { id: 'skin', name: '皮肤体表', nameEn: 'Skin', color: '#e3bfa3', defaultOpacity: 0.16, defaultVisible: true },
  { id: 'skeleton', name: '骨骼系统', nameEn: 'Skeleton', color: '#e6d9c3', defaultOpacity: 1, defaultVisible: true },
  { id: 'muscles', name: '肌肉系统', nameEn: 'Muscles', color: '#c45b52', defaultOpacity: 0.72, defaultVisible: false },
  { id: 'organs', name: '内脏器官', nameEn: 'Organs', color: '#d98a73', defaultOpacity: 0.95, defaultVisible: true },
  { id: 'vessels', name: '血管系统', nameEn: 'Vessels', color: '#b93844', defaultOpacity: 0.9, defaultVisible: true },
  { id: 'nerves', name: '神经系统', nameEn: 'Nerves', color: '#eab308', defaultOpacity: 0.95, defaultVisible: true },
]

export const ANATOMY_SYSTEM_BY_ID = new Map(ANATOMY_SYSTEMS.map((s) => [s.id, s]))

// 多系统一键图谱预设（对标 Visible Body / BioDigital 主题视图）
export const SYSTEM_PRESETS = [
  {
    id: 'all',
    labelZh: '全系统',
    labelEn: 'All',
    states: {
      skin: { visible: true, opacity: 0.16 },
      skeleton: { visible: true, opacity: 1 },
      muscles: { visible: false, opacity: 0.72 },
      organs: { visible: true, opacity: 0.95 },
      vessels: { visible: true, opacity: 0.9 },
      nerves: { visible: true, opacity: 0.95 },
    },
  },
  {
    id: 'vascular',
    labelZh: '血管',
    labelEn: 'Vascular',
    states: {
      skin: { visible: false, opacity: 0.12 },
      skeleton: { visible: true, opacity: 0.3 },
      muscles: { visible: false, opacity: 0.72 },
      organs: { visible: false, opacity: 0.3 },
      vessels: { visible: true, opacity: 1 },
      nerves: { visible: false, opacity: 0.95 },
    },
  },
  {
    id: 'viscera',
    labelZh: '内脏',
    labelEn: 'Viscera',
    states: {
      skin: { visible: true, opacity: 0.1 },
      skeleton: { visible: true, opacity: 0.28 },
      muscles: { visible: false, opacity: 0.72 },
      organs: { visible: true, opacity: 1 },
      vessels: { visible: true, opacity: 0.35 },
      nerves: { visible: false, opacity: 0.95 },
    },
  },
  {
    id: 'muscle',
    labelZh: '肌骨',
    labelEn: 'Muscle',
    states: {
      skin: { visible: false, opacity: 0.12 },
      skeleton: { visible: true, opacity: 0.95 },
      muscles: { visible: true, opacity: 0.92 },
      organs: { visible: false, opacity: 0.95 },
      vessels: { visible: false, opacity: 0.9 },
      nerves: { visible: false, opacity: 0.95 },
    },
  },
  {
    id: 'nerves',
    labelZh: '神经',
    labelEn: 'Nerves',
    states: {
      skin: { visible: false, opacity: 0.12 },
      skeleton: { visible: true, opacity: 0.32 },
      muscles: { visible: false, opacity: 0.72 },
      organs: { visible: false, opacity: 0.25 },
      vessels: { visible: false, opacity: 0.3 },
      nerves: { visible: true, opacity: 1 },
    },
  },
]

// 结构键名 -> 中文名（覆盖男/女模型全部 135 个非关节结构）
const LABELS_ZH = {
  // skin
  skin: '体表皮肤',
  // skeleton
  skull: '颅骨整体', mandible: '下颌骨', teeth: '牙齿',
  spine_cervical: '颈椎 (C1–C7)', spine_thoracic: '胸椎 (T1–T12)', spine_lumbar: '腰椎 (L1–L5)',
  sternum: '胸骨', costal_cartilages: '肋软骨', ribs_l: '左肋骨', ribs_r: '右肋骨',
  clavicle_l: '左锁骨', clavicle_r: '右锁骨', scapula_l: '左肩胛骨', scapula_r: '右肩胛骨',
  humerus_l: '左肱骨', humerus_r: '右肱骨', forearm_l: '左前臂骨', forearm_r: '右前臂骨',
  hand_l: '左手骨', hand_r: '右手骨', pelvis: '骨盆',
  femur_l: '左股骨', femur_r: '右股骨', patella_l: '左髌骨', patella_r: '右髌骨',
  lower_leg_l: '左小腿骨', lower_leg_r: '右小腿骨', foot_l: '左足骨', foot_r: '右足骨',
  // muscles
  abdominal_muscles: '腹肌群', back_muscles_l: '左背部肌群', back_muscles_r: '右背部肌群',
  calf_l: '左小腿三头肌', calf_r: '右小腿三头肌',
  chest_muscles_l: '左胸肌群', chest_muscles_r: '右胸肌群',
  deltoid_l: '左三角肌', deltoid_r: '右三角肌', diaphragm: '膈肌',
  foot_muscles_l: '左足肌群', foot_muscles_r: '右足肌群',
  forearm_muscles_l: '左前臂肌群', forearm_muscles_r: '右前臂肌群',
  gluteal_l: '左臀肌群', gluteal_r: '右臀肌群',
  hamstrings_l: '左腘绳肌', hamstrings_r: '右腘绳肌',
  hand_muscles_l: '左手肌群', hand_muscles_r: '右手肌群',
  iliopsoas_l: '左髂腰肌', iliopsoas_r: '右髂腰肌',
  adductors_l: '左内收肌群', adductors_r: '右内收肌群',
  intercostals_l: '左肋间肌', intercostals_r: '右肋间肌',
  neck_muscles_l: '左颈部肌群', neck_muscles_r: '右颈部肌群',
  pelvic_floor: '盆底肌',
  quadriceps_l: '左股四头肌', quadriceps_r: '右股四头肌',
  rotator_cuff_l: '左肩袖肌群', rotator_cuff_r: '右肩袖肌群',
  shin_muscles_l: '左胫前肌群', shin_muscles_r: '右胫前肌群',
  shoulder_muscles_l: '左肩部肌群', shoulder_muscles_r: '右肩部肌群',
  trapezius_l: '左斜方肌', trapezius_r: '右斜方肌',
  upper_arm_muscles_l: '左上臂肌群', upper_arm_muscles_r: '右上臂肌群',
  // organs
  adrenal_l: '左肾上腺', adrenal_r: '右肾上腺', appendix: '阑尾',
  brain: '大脑', brainstem: '脑干', cerebellum: '小脑', pituitary: '垂体',
  eye_l: '左眼球', eye_r: '右眼球', salivary_glands: '唾液腺', tongue: '舌',
  pharynx: '咽', larynx: '喉', trachea: '气管', bronchi: '支气管',
  lung_l: '左肺', lung_r: '右肺', heart: '心脏', thymus: '胸腺',
  esophagus: '食管', stomach: '胃', liver: '肝脏', gallbladder: '胆囊',
  pancreas: '胰腺', spleen: '脾脏', small_intestine: '小肠', colon: '结肠/大肠',
  kidney_l: '左肾', kidney_r: '右肾', ureter_l: '左输尿管', ureter_r: '右输尿管',
  bladder: '膀胱', prostate: '前列腺', reproductive: '男性生殖器官',
  breast_l: '左乳腺组织', breast_r: '右乳腺组织',
  uterus: '子宫', ovary_l: '左卵巢', ovary_r: '右卵巢',
  fallopian_tubes: '输卵管', vagina: '阴道',
  // vessels
  aorta: '主动脉', carotid_l: '左颈动脉', carotid_r: '右颈动脉',
  coronary_arteries: '冠状动脉', pulmonary_vessels: '肺血管',
  arteries_head: '头颈动脉', arteries_thorax: '胸部动脉', arteries_abdomen: '腹部动脉',
  arteries_pelvis: '盆部动脉', arteries_arm_l: '左上肢动脉', arteries_arm_r: '右上肢动脉',
  arteries_leg_l: '左下肢动脉', arteries_leg_r: '右下肢动脉',
  vena_cava_superior: '上腔静脉', vena_cava_inferior: '下腔静脉',
  veins_thorax: '胸部静脉', veins_abdomen: '腹部静脉', veins_pelvis: '盆部静脉',
  veins_arm_l: '左上肢静脉', veins_arm_r: '右上肢静脉',
  veins_leg_l: '左下肢静脉', veins_leg_r: '右下肢静脉',
  // nerves
  cranial_nerves: '脑神经', spinal_cord: '脊髓',
}

function humanizeKey(key) {
  return key
    .replace(/_l$/, ' (L)')
    .replace(/_r$/, ' (R)')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

// 针对关键器官/动静脉给出更贴近医学图谱的默认着色（覆盖无内嵌材质的 open-anatomy-3d GLB）
function resolveStructureColor(key, system) {
  if (key.includes('vein') || key.includes('vena_cava')) return '#4a8fe7'
  if (key.includes('aorta') || key.includes('arter') || key.includes('carotid') || key.includes('coronary')) return '#d1495b'
  if (key.includes('pulmonary')) return '#7c6fb0'
  if (key === 'heart') return '#c83e4d'
  if (key === 'liver') return '#9e4f3f'
  if (key.startsWith('lung')) return '#dfa199'
  if (key === 'brain' || key === 'cerebellum' || key === 'brainstem' || key === 'pituitary') return '#e3bfa1'
  if (key.startsWith('kidney') || key === 'spleen') return '#964b4b'
  if (key === 'gallbladder') return '#6b9c64'
  if (key === 'stomach' || key === 'esophagus') return '#cf836f'
  if (key === 'small_intestine' || key === 'colon' || key === 'appendix') return '#d49a7c'
  if (key === 'pancreas' || key.startsWith('adrenal')) return '#dfb56b'
  if (key === 'bladder' || key.startsWith('ureter')) return '#d8b46c'
  if (key === 'trachea' || key === 'bronchi' || key === 'larynx') return '#8ab3cc'
  if (key === 'costal_cartilages') return '#98b9cb'
  if (key.startsWith('eye')) return '#e8ecf0'
  if (key.startsWith('breast')) return '#e4a7a1'
  if (key === 'uterus' || key.startsWith('ovary') || key === 'fallopian_tubes' || key === 'vagina') return '#d4747e'
  if (key === 'teeth') return '#f2eee4'
  return ANATOMY_SYSTEM_BY_ID.get(system)?.color || '#d98a73'
}

export function getMultiSystemLabel(rawKey, system = 'organs') {
  const sysMeta = ANATOMY_SYSTEM_BY_ID.get(system) || ANATOMY_SYSTEM_BY_ID.get('organs')
  const normalized = (rawKey || '').trim().toLowerCase().replace(/\s+/g, '_')
  const stripped = LABELS_ZH[normalized] ? normalized : normalized.replace(/_?\d+$/, '')
  const key = LABELS_ZH[stripped] ? stripped : normalized
  return {
    key: rawKey,
    system,
    systemName: sysMeta.name,
    nameZh: LABELS_ZH[key] || humanizeKey(key),
    nameEn: humanizeKey(key),
    defaultColor: resolveStructureColor(key, system),
  }
}

export const MULTI_SYSTEM_LABELS_COUNT = Object.keys(LABELS_ZH).length
export const MULTI_SYSTEM_KEYS = new Set(Object.keys(LABELS_ZH))

const POSTERIOR_MULTI_PATTERNS = [
  /^back_muscles/,
  /^trapezius/,
  /^gluteal/,
  /^hamstrings/,
  /^calf/,
  /^rotator_cuff/,
  /^scapula/,
  /^spine_/,
  /^spinal_cord$/,
  /^cerebellum$/,
  /^kidney/,
  /^adrenal/,
]

export function isPosteriorMultiPart(rawKey) {
  const norm = (rawKey || '').trim().toLowerCase().replace(/\s+/g, '_')
  return POSTERIOR_MULTI_PATTERNS.some((re) => re.test(norm))
}

// 根据多系统结构世界包围盒计算最佳相机飞行姿态（后侧结构自动从 -Z 背侧切入）
export function computeMultiPartCameraPose(rawKey, bounds) {
  if (!bounds || !Array.isArray(bounds.p) || bounds.p.length !== 3) return null
  const [cx, cy, cz] = bounds.p
  const sizeArr = Array.isArray(bounds.s) && bounds.s.length === 3 ? bounds.s : [0.5, 0.5, 0.5]
  const maxDim = Math.max(sizeArr[0], sizeArr[1], sizeArr[2], 0.18)
  const distance = Math.max(1.55, Math.min(7.2, maxDim * 3.2))
  const dirZ = isPosteriorMultiPart(rawKey) ? -1 : 1
  return {
    id: `multi:${rawKey || 'part'}`,
    position: [
      Number((cx + cx * 0.22).toFixed(3)),
      Number((cy + distance * 0.15).toFixed(3)),
      Number((cz + distance * dirZ).toFixed(3)),
    ],
    target: [Number(cx.toFixed(3)), Number(cy.toFixed(3)), Number(cz.toFixed(3))],
  }
}
