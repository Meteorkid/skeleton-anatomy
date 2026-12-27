// 核心骨骼肌起止点（Origin / Insertion）映射：对齐 Complete Anatomy / Visible Body 附着点教学视图
// 说明：右侧骨骼自动复用左侧条目并将 muscleKey 镜像为 _r；所有 muscleKey 均严格对应 multiSystemCatalog.js 真实结构键名。

const CORE_MUSCLE_ATTACHMENTS = {
  occipital: {
    origins: [
      { nameZh: '斜方肌（上项线）', nameEn: 'Trapezius (superior nuchal line)', muscleKey: 'trapezius_l' },
    ],
    insertions: [
      { nameZh: '胸锁乳突肌（上项线外侧）', nameEn: 'Sternocleidomastoid (lateral superior nuchal line)', muscleKey: 'neck_muscles_l' },
    ],
  },
  clavicle_l: {
    origins: [
      { nameZh: '三角肌前部（外侧 1/3）', nameEn: 'Deltoid (anterior, lateral third)', muscleKey: 'deltoid_l' },
      { nameZh: '胸大肌锁骨部（内侧半）', nameEn: 'Pectoralis major (clavicular head)', muscleKey: 'chest_muscles_l' },
      { nameZh: '胸锁乳突肌锁骨头', nameEn: 'Sternocleidomastoid (clavicular head)', muscleKey: 'neck_muscles_l' },
    ],
    insertions: [
      { nameZh: '斜方肌上部（外侧 1/3）', nameEn: 'Trapezius (upper fibers, lateral third)', muscleKey: 'trapezius_l' },
    ],
  },
  scapula_l: {
    origins: [
      { nameZh: '三角肌中/后部（肩峰、肩胛冈）', nameEn: 'Deltoid (acromion & spine)', muscleKey: 'deltoid_l' },
      { nameZh: '肩袖肌群（冈上/冈下/肩胛下窝）', nameEn: 'Rotator cuff (supraspinous, infraspinous & subscapular fossae)', muscleKey: 'rotator_cuff_l' },
      { nameZh: '肱二头肌长/短头（盂上结节、喙突）', nameEn: 'Biceps brachii (supraglenoid tubercle & coracoid)', muscleKey: 'upper_arm_muscles_l' },
      { nameZh: '肱三头肌长头（盂下结节）', nameEn: 'Triceps brachii long head (infraglenoid tubercle)', muscleKey: 'upper_arm_muscles_l' },
    ],
    insertions: [
      { nameZh: '斜方肌（肩胛冈、肩峰）', nameEn: 'Trapezius (spine & acromion)', muscleKey: 'trapezius_l' },
      { nameZh: '胸小肌（喙突）', nameEn: 'Pectoralis minor (coracoid process)', muscleKey: 'chest_muscles_l' },
    ],
  },
  humerus_l: {
    origins: [
      { nameZh: '肱肌、肱三头肌内/外侧头', nameEn: 'Brachialis; triceps medial/lateral heads', muscleKey: 'upper_arm_muscles_l' },
      { nameZh: '前臂屈/伸肌总腱（内/外上髁）', nameEn: 'Common flexor/extensor origins (epicondyles)', muscleKey: 'forearm_muscles_l' },
    ],
    insertions: [
      { nameZh: '三角肌（三角肌粗隆）', nameEn: 'Deltoid (deltoid tuberosity)', muscleKey: 'deltoid_l' },
      { nameZh: '肩袖肌群（大/小结节）', nameEn: 'Rotator cuff (greater & lesser tubercles)', muscleKey: 'rotator_cuff_l' },
      { nameZh: '胸大肌（结节间沟外侧唇）', nameEn: 'Pectoralis major (lateral lip of bicipital groove)', muscleKey: 'chest_muscles_l' },
    ],
  },
  radius_l: {
    origins: [
      { nameZh: '前臂深层屈/伸肌群', nameEn: 'Deep forearm flexors & extensors', muscleKey: 'forearm_muscles_l' },
    ],
    insertions: [
      { nameZh: '肱二头肌（桡骨粗隆）', nameEn: 'Biceps brachii (radial tuberosity)', muscleKey: 'upper_arm_muscles_l' },
      { nameZh: '旋前圆肌、肱桡肌', nameEn: 'Pronator teres & brachioradialis', muscleKey: 'forearm_muscles_l' },
    ],
  },
  ulna_l: {
    origins: [
      { nameZh: '前臂屈/伸肌群及旋前圆肌尺骨头', nameEn: 'Forearm flexors/extensors & ulnar head of pronator teres', muscleKey: 'forearm_muscles_l' },
    ],
    insertions: [
      { nameZh: '肱三头肌（尺骨鹰嘴）', nameEn: 'Triceps brachii (olecranon)', muscleKey: 'upper_arm_muscles_l' },
      { nameZh: '肱肌（尺骨冠突、粗隆）', nameEn: 'Brachialis (coronoid process & ulnar tuberosity)', muscleKey: 'upper_arm_muscles_l' },
    ],
  },
  sternum: {
    origins: [
      { nameZh: '胸大肌胸骨肋部', nameEn: 'Pectoralis major (sternocostal head)', muscleKey: 'chest_muscles_l' },
      { nameZh: '膈肌胸骨部（剑突后面）', nameEn: 'Diaphragm (xiphoid process)', muscleKey: 'diaphragm' },
      { nameZh: '胸锁乳突肌胸骨头（胸骨柄）', nameEn: 'Sternocleidomastoid (manubrium)', muscleKey: 'neck_muscles_l' },
    ],
    insertions: [
      { nameZh: '腹直肌（剑突及第5–7肋软骨）', nameEn: 'Rectus abdominis (xiphoid & costal cartilages 5–7)', muscleKey: 'abdominal_muscles' },
    ],
  },
  rib_l1: {
    origins: [
      { nameZh: '肋间肌（第1肋间隙）', nameEn: 'Intercostal muscles (1st intercostal space)', muscleKey: 'intercostals_l' },
    ],
    insertions: [
      { nameZh: '前/中斜角肌（前斜角肌结节）', nameEn: 'Anterior & middle scalenes (scalene tubercle)', muscleKey: 'neck_muscles_l' },
    ],
  },
  hip_l: {
    origins: [
      { nameZh: '臀肌群（髂骨翼臀面）', nameEn: 'Gluteals (gluteal surface of ilium)', muscleKey: 'gluteal_l' },
      { nameZh: '髂肌（髂窝）', nameEn: 'Iliacus (iliac fossa)', muscleKey: 'iliopsoas_l' },
      { nameZh: '股直肌（髂前下棘）', nameEn: 'Rectus femoris (AIIS)', muscleKey: 'quadriceps_l' },
      { nameZh: '腘绳肌（坐骨结节）', nameEn: 'Hamstrings (ischial tuberosity)', muscleKey: 'hamstrings_l' },
      { nameZh: '大腿内收肌群（耻骨体/支）', nameEn: 'Adductors (pubic body & rami)', muscleKey: 'adductors_l' },
    ],
    insertions: [
      { nameZh: '腹直肌与腹外/内斜肌（耻骨嵴、髂嵴）', nameEn: 'Abdominal wall muscles (pubic crest & iliac crest)', muscleKey: 'abdominal_muscles' },
    ],
  },
  femur_l: {
    origins: [
      { nameZh: '股内/外/中间肌（股骨干）', nameEn: 'Vasti muscles (femoral shaft)', muscleKey: 'quadriceps_l' },
      { nameZh: '腓肠肌内/外侧头（股骨髁上）', nameEn: 'Gastrocnemius (supracondylar femur)', muscleKey: 'calf_l' },
      { nameZh: '股二头肌短头（粗线外侧唇）', nameEn: 'Biceps femoris short head (linea aspera)', muscleKey: 'hamstrings_l' },
    ],
    insertions: [
      { nameZh: '臀中/小肌（大转子）与臀大肌（臀肌粗隆）', nameEn: 'Gluteus medius/minimus (greater trochanter) & maximus (gluteal tuberosity)', muscleKey: 'gluteal_l' },
      { nameZh: '髂腰肌（小转子）', nameEn: 'Iliopsoas (lesser trochanter)', muscleKey: 'iliopsoas_l' },
      { nameZh: '内收肌群（股骨粗线、内收肌结节）', nameEn: 'Adductors (linea aspera & adductor tubercle)', muscleKey: 'adductors_l' },
    ],
  },
  patella_l: {
    origins: [
      { nameZh: '髌韧带（髌骨尖连至胫骨粗隆）', nameEn: 'Patellar ligament (apex to tibial tuberosity)', muscleKey: 'quadriceps_l' },
    ],
    insertions: [
      { nameZh: '股四头肌腱（髌骨底与两侧）', nameEn: 'Quadriceps tendon (base of patella)', muscleKey: 'quadriceps_l' },
    ],
  },
  tibia_l: {
    origins: [
      { nameZh: '胫骨前肌（外侧面）', nameEn: 'Tibialis anterior (lateral surface)', muscleKey: 'shin_muscles_l' },
      { nameZh: '比目鱼肌（比目鱼肌线）', nameEn: 'Soleus (soleal line)', muscleKey: 'calf_l' },
    ],
    insertions: [
      { nameZh: '股四头肌经髌韧带（胫骨粗隆）', nameEn: 'Quadriceps via patellar ligament (tibial tuberosity)', muscleKey: 'quadriceps_l' },
      { nameZh: '半腱/半膜肌（鹅足、内侧髁后缘）', nameEn: 'Hamstrings (pes anserinus & medial condyle)', muscleKey: 'hamstrings_l' },
    ],
  },
  fibula_l: {
    origins: [
      { nameZh: '比目鱼肌与腓骨长/短肌', nameEn: 'Soleus & fibularis longus/brevis', muscleKey: 'calf_l' },
      { nameZh: '趾长伸肌、拇长伸肌', nameEn: 'Extensor digitorum & hallucis longus', muscleKey: 'shin_muscles_l' },
    ],
    insertions: [
      { nameZh: '股二头肌（腓骨头）', nameEn: 'Biceps femoris (fibular head)', muscleKey: 'hamstrings_l' },
    ],
  },
  calcaneus_l: {
    origins: [
      { nameZh: '足底固有肌群（跟骨内/外侧突）', nameEn: 'Intrinsic plantar muscles (calcaneal processes)', muscleKey: 'foot_muscles_l' },
    ],
    insertions: [
      { nameZh: '小腿三头肌经跟腱（跟骨结节）', nameEn: 'Triceps surae via Achilles tendon (calcaneal tuberosity)', muscleKey: 'calf_l' },
    ],
  },
  mt5_l: {
    origins: [
      { nameZh: '小趾展/短屈肌', nameEn: 'Abductor & flexor digiti minimi brevis', muscleKey: 'foot_muscles_l' },
    ],
    insertions: [
      { nameZh: '腓骨短肌（第5跖骨粗隆）', nameEn: 'Fibularis brevis (tuberosity of 5th metatarsal)', muscleKey: 'shin_muscles_l' },
    ],
  },
  sacrum: {
    origins: [
      { nameZh: '臀大肌（骶骨背面下部）', nameEn: 'Gluteus maximus (lower dorsal sacrum)', muscleKey: 'gluteal_l' },
      { nameZh: '竖脊肌（骶骨正中嵴/外侧嵴）', nameEn: 'Erector spinae (dorsal crests)', muscleKey: 'back_muscles_l' },
    ],
    insertions: [],
  },
  l4: {
    origins: [
      { nameZh: '腰大肌（L1–L5 椎体及横突）', nameEn: 'Psoas major (L1–L5 bodies & transverse processes)', muscleKey: 'iliopsoas_l' },
      { nameZh: '竖脊肌与腰背部深肌', nameEn: 'Erector spinae & deep back muscles', muscleKey: 'back_muscles_l' },
    ],
    insertions: [],
  },
  l5: {
    origins: [
      { nameZh: '腰大肌（L1–L5 椎体及横突）', nameEn: 'Psoas major (L1–L5 bodies & transverse processes)', muscleKey: 'iliopsoas_l' },
      { nameZh: '竖脊肌与腰背部深肌', nameEn: 'Erector spinae & deep back muscles', muscleKey: 'back_muscles_l' },
    ],
    insertions: [],
  },
}

// 肌肉键名前缀 -> 关联的 CT 骨骼 ID（实现 多系统肌肉 -> CT骨骼 反向直达）
const MUSCLE_TO_BONES_BASE = {
  deltoid: ['clavicle', 'scapula', 'humerus'],
  rotator_cuff: ['scapula', 'humerus'],
  trapezius: ['occipital', 'clavicle', 'scapula'],
  upper_arm_muscles: ['scapula', 'humerus', 'radius', 'ulna'],
  forearm_muscles: ['humerus', 'radius', 'ulna'],
  chest_muscles: ['clavicle', 'sternum', 'humerus'],
  diaphragm: ['sternum'],
  abdominal_muscles: ['sternum', 'hip'],
  gluteal: ['hip', 'sacrum', 'femur'],
  iliopsoas: ['l4', 'l5', 'hip', 'femur'],
  quadriceps: ['hip', 'femur', 'patella', 'tibia'],
  hamstrings: ['hip', 'femur', 'tibia', 'fibula'],
  adductors: ['hip', 'femur'],
  calf: ['femur', 'tibia', 'fibula', 'calcaneus'],
  shin_muscles: ['tibia', 'fibula', 'mt5'],
  back_muscles: ['sacrum', 'l4', 'l5'],
  intercostals: ['rib_1'],
  foot_muscles: ['calcaneus', 'mt5'],
}

function mirrorMuscleKey(key, side) {
  if (!key || side !== 'r') return key
  return key.endsWith('_l') ? `${key.slice(0, -2)}_r` : key
}

export function getMuscleAttachments(boneId) {
  if (!boneId) return null
  if (CORE_MUSCLE_ATTACHMENTS[boneId]) return CORE_MUSCLE_ATTACHMENTS[boneId]
  let mirrorKey = null
  if (boneId.endsWith('_r')) mirrorKey = `${boneId.slice(0, -2)}_l`
  else if (boneId.startsWith('rib_r')) mirrorKey = `rib_l${boneId.slice(5)}`
  if (!mirrorKey || !CORE_MUSCLE_ATTACHMENTS[mirrorKey]) return null
  const src = CORE_MUSCLE_ATTACHMENTS[mirrorKey]
  return {
    origins: src.origins.map((m) => ({ ...m, muscleKey: mirrorMuscleKey(m.muscleKey, 'r') })),
    insertions: src.insertions.map((m) => ({ ...m, muscleKey: mirrorMuscleKey(m.muscleKey, 'r') })),
  }
}

export function getAttachedBoneIdsForMuscle(rawMuscleKey) {
  if (!rawMuscleKey) return []
  const norm = rawMuscleKey.trim().toLowerCase().replace(/\s+/g, '_')
  const sideMatch = norm.match(/_(l|r)$/)
  const side = sideMatch ? sideMatch[1] : 'l'
  const base = sideMatch ? norm.slice(0, -2) : norm
  const list = MUSCLE_TO_BONES_BASE[base]
  if (!list) return []
  return list.map((b) => {
    if (['occipital', 'sternum', 'sacrum', 'l4', 'l5'].includes(b)) return b
    if (b === 'rib_1') return `rib_${side}1`
    return `${b}_${side}`
  })
}
