// 骨骼扩展解剖元数据：TA2 拉丁学名、别名缩写、2–3 级层级分组、双向关节毗邻、骨性标志与临床题库
// 说明：不伪造未经核验的外部本体数字编号（如 FMA ID），全部术语与连接关系基于标准解剖学教科书。

import { bones } from './boneData.js'
import { matchesClinicalBoneQuery } from './clinicalAtlasData.js'

// 3 级解剖层级定义（分类 -> 子分组）
export const ANATOMY_SUBGROUPS = [
  // 颅骨 (23)
  { id: 'neurocranium', category: 'skull', name: '脑颅骨', nameEn: 'Neurocranium' },
  { id: 'viscerocranium', category: 'skull', name: '面颅骨', nameEn: 'Viscerocranium' },
  { id: 'hyoid_group', category: 'skull', name: '舌骨', nameEn: 'Hyoid' },
  // 听小骨 (6)
  { id: 'ossicles', category: 'ear_ossicles', name: '中耳听小骨', nameEn: 'Auditory Ossicles' },
  // 脊柱 (26)
  { id: 'cervical', category: 'vertebrae', name: '颈椎 (C1–C7)', nameEn: 'Cervical Vertebrae' },
  { id: 'thoracic', category: 'vertebrae', name: '胸椎 (T1–T12)', nameEn: 'Thoracic Vertebrae' },
  { id: 'lumbar', category: 'vertebrae', name: '腰椎 (L1–L5)', nameEn: 'Lumbar Vertebrae' },
  { id: 'sacrococcygeal', category: 'vertebrae', name: '骶尾骨', nameEn: 'Sacrum & Coccyx' },
  // 胸廓 (25)
  { id: 'sternum_group', category: 'thorax', name: '胸骨', nameEn: 'Sternum' },
  { id: 'true_ribs', category: 'thorax', name: '真肋 (第1–7对)', nameEn: 'True Ribs' },
  { id: 'false_ribs', category: 'thorax', name: '假肋 (第8–10对)', nameEn: 'False Ribs' },
  { id: 'floating_ribs', category: 'thorax', name: '浮肋 (第11–12对)', nameEn: 'Floating Ribs' },
  // 上肢 (64)
  { id: 'pectoral_girdle', category: 'upper_limb', name: '上肢带骨', nameEn: 'Pectoral Girdle' },
  { id: 'arm_forearm', category: 'upper_limb', name: '臂骨与前臂骨', nameEn: 'Arm & Forearm' },
  { id: 'carpals', category: 'upper_limb', name: '腕骨', nameEn: 'Carpals' },
  { id: 'metacarpals', category: 'upper_limb', name: '掌骨', nameEn: 'Metacarpals' },
  { id: 'hand_phalanges', category: 'upper_limb', name: '指骨', nameEn: 'Hand Phalanges' },
  // 下肢 (62)
  { id: 'pelvic_girdle', category: 'lower_limb', name: '下肢带骨', nameEn: 'Pelvic Girdle' },
  { id: 'thigh_leg', category: 'lower_limb', name: '股骨/髌骨/小腿骨', nameEn: 'Thigh & Leg' },
  { id: 'tarsals', category: 'lower_limb', name: '跗骨', nameEn: 'Tarsals' },
  { id: 'metatarsals', category: 'lower_limb', name: '跖骨', nameEn: 'Metatarsals' },
  { id: 'foot_phalanges', category: 'lower_limb', name: '趾骨', nameEn: 'Foot Phalanges' },
]

const SUBGROUP_BY_ID = new Map(ANATOMY_SUBGROUPS.map((g) => [g.id, g]))

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
const FINGER_DIGIT = { thumb: 1, index: 2, middle: 3, ring: 4, pinky: 5 }
const TOE_DIGIT = { bigtoe: 1, toe2: 2, toe3: 3, toe4: 4, toe5: 5 }

function sideLatin(side) {
  return side === 'l' ? 'sinister' : 'dexter'
}

// 解析单块骨骼的基础 TA2 拉丁名、子分组与常用别名
function deriveBaseMeta(bone) {
  const { id, category } = bone

  // 颅骨与舌骨
  const skullMap = {
    frontal: { latinName: 'Os frontale', subGroup: 'neurocranium', aliases: ['前额骨', 'Forehead'] },
    parietal: { latinName: 'Os parietale', subGroup: 'neurocranium', aliases: ['顶盖骨'] },
    temporal: { latinName: 'Os temporale', subGroup: 'neurocranium', aliases: ['太阳穴骨', '翼点'] },
    occipital: { latinName: 'Os occipitale', subGroup: 'neurocranium', aliases: ['后脑勺骨', '枕骨大孔'] },
    sphenoid: { latinName: 'Os sphenoidale', subGroup: 'neurocranium', aliases: ['蝶鞍', 'Sella turcica'] },
    ethmoid: { latinName: 'Os ethmoidale', subGroup: 'neurocranium', aliases: ['筛板', '鸡冠'] },
    nasal: { latinName: 'Os nasale', subGroup: 'viscerocranium', aliases: ['鼻梁骨'] },
    lacrimal: { latinName: 'Os lacrimale', subGroup: 'viscerocranium', aliases: ['泪囊窝'] },
    zygomatic: { latinName: 'Os zygomaticum', subGroup: 'viscerocranium', aliases: ['颊骨', 'Cheekbone'] },
    maxilla: { latinName: 'Maxilla', subGroup: 'viscerocranium', aliases: ['上颚骨', 'Upper jaw'] },
    mandible: { latinName: 'Mandibula', subGroup: 'viscerocranium', aliases: ['下巴骨', '下颚骨', 'TMJ', 'Lower jaw'] },
    palatine: { latinName: 'Os palatinum', subGroup: 'viscerocranium', aliases: ['硬腭'] },
    vomer: { latinName: 'Vomer', subGroup: 'viscerocranium', aliases: ['鼻中隔'] },
    inferior_nasal_concha: { latinName: 'Concha nasalis inferior', subGroup: 'viscerocranium', aliases: ['下鼻甲骨'] },
    hyoid: { latinName: 'Os hyoideum', subGroup: 'hyoid_group', aliases: ['U形骨', '悬浮骨'] },
  }
  if (category === 'skull') {
    const m = id.match(/^(.+)_([lr])$/)
    const key = m ? m[1] : id
    const base = skullMap[key]
    return {
      latinName: m ? `${base.latinName} (${sideLatin(m[2])})` : base.latinName,
      subGroup: base.subGroup,
      aliases: base.aliases,
    }
  }

  // 听小骨
  if (category === 'ear_ossicles') {
    const [name, side] = id.split('_')
    const latin = { malleus: 'Malleus', incus: 'Incus', stapes: 'Stapes' }[name]
    const aliases = { malleus: ['锤骨', 'Hammer'], incus: ['砧骨', 'Anvil'], stapes: ['镫骨', 'Stirrup', '最小骨骼'] }[name]
    return { latinName: `${latin} (${sideLatin(side)})`, subGroup: 'ossicles', aliases }
  }

  // 脊柱
  if (category === 'vertebrae') {
    if (id === 'c1_atlas') return { latinName: 'Atlas (CI)', subGroup: 'cervical', aliases: ['C1', '寰椎', '第一颈椎'] }
    if (id === 'c2_axis') return { latinName: 'Axis (CII)', subGroup: 'cervical', aliases: ['C2', '枢椎', '齿突', '第二颈椎'] }
    if (id === 'c7') return { latinName: 'Vertebra prominens (CVII)', subGroup: 'cervical', aliases: ['C7', '隆椎', '第七颈椎'] }
    if (id === 'sacrum') return { latinName: 'Os sacrum', subGroup: 'sacrococcygeal', aliases: ['S1–S5', '骶椎'] }
    if (id === 'coccyx') return { latinName: 'Os coccygis', subGroup: 'sacrococcygeal', aliases: ['Co', '尾巴骨', 'Tailbone'] }
    const vm = id.match(/^([ctl])(\d+)$/)
    if (vm) {
      const n = Number(vm[2])
      if (vm[1] === 'c') return { latinName: `Vertebra cervicalis ${ROMAN[n]}`, subGroup: 'cervical', aliases: [`C${n}`] }
      if (vm[1] === 't') return { latinName: `Vertebra thoracica ${ROMAN[n]}`, subGroup: 'thoracic', aliases: [`T${n}`, `Th${n}`] }
      return { latinName: `Vertebra lumbalis ${ROMAN[n]}`, subGroup: 'lumbar', aliases: [`L${n}`] }
    }
  }

  // 胸廓
  if (category === 'thorax') {
    if (id === 'sternum') return { latinName: 'Sternum', subGroup: 'sternum_group', aliases: ['胸骨柄', '胸骨体', '剑突', 'Xiphoid', '胸骨角'] }
    const rm = id.match(/^rib_([lr])(\d+)$/)
    if (rm) {
      const n = Number(rm[2])
      const subGroup = n <= 7 ? 'true_ribs' : n <= 10 ? 'false_ribs' : 'floating_ribs'
      return {
        latinName: `Costa ${ROMAN[n]} (${sideLatin(rm[1])})`,
        subGroup,
        aliases: [`Rib ${n}`, `第${n}肋`],
      }
    }
  }

  // 上肢
  if (category === 'upper_limb') {
    const m = id.match(/^(.+)_([lr])$/)
    const key = m[1]
    const side = m[2]
    const upperMap = {
      clavicle: ['Clavicula', 'pectoral_girdle', ['锁骨', 'Collarbone']],
      scapula: ['Scapula', 'pectoral_girdle', ['肩胛', '肩峰', 'Shoulder blade']],
      humerus: ['Humerus', 'arm_forearm', ['上臂骨', '肱骨']],
      radius: ['Radius', 'arm_forearm', ['前臂外侧骨', '拇指侧']],
      ulna: ['Ulna', 'arm_forearm', ['前臂内侧骨', '鹰嘴', '小指侧']],
      scaphoid: ['Os scaphoideum', 'carpals', ['手舟骨', '鼻烟窝']],
      lunate: ['Os lunatum', 'carpals', ['月骨', '月牙骨']],
      triquetrum: ['Os triquetrum', 'carpals', ['三角骨']],
      pisiform: ['Os pisiforme', 'carpals', ['豌豆骨']],
      trapezium: ['Os trapezium', 'carpals', ['大多角骨']],
      trapezoid: ['Os trapezoideum', 'carpals', ['小多角骨']],
      capitate: ['Os capitatum', 'carpals', ['头状骨', '最大腕骨']],
      hamate: ['Os hamatum', 'carpals', ['钩骨', '钩突']],
    }
    if (upperMap[key]) {
      const [lat, subGroup, aliases] = upperMap[key]
      return { latinName: `${lat} (${sideLatin(side)})`, subGroup, aliases }
    }
    const mcm = key.match(/^mc([1-5])$/)
    if (mcm) {
      const n = Number(mcm[1])
      return { latinName: `Os metacarpi ${ROMAN[n]} (${sideLatin(side)})`, subGroup: 'metacarpals', aliases: [`MC${n}`, `第${n}掌骨`] }
    }
    const phm = key.match(/^(pp|mp|dp)_([a-z]+)$/)
    if (phm) {
      const segLat = { pp: 'Phalanx proximalis', mp: 'Phalanx media', dp: 'Phalanx distalis' }[phm[1]]
      const digit = FINGER_DIGIT[phm[2]]
      return { latinName: `${segLat} ${ROMAN[digit]} manus (${sideLatin(side)})`, subGroup: 'hand_phalanges', aliases: [`${phm[1].toUpperCase()}${digit}`] }
    }
  }

  // 下肢
  const lm = id.match(/^(.+)_([lr])$/)
  const lKey = lm[1]
  const lSide = lm[2]
  const lowerMap = {
    hip: ['Os coxae', 'pelvic_girdle', ['髋骨', '髂骨', '坐骨', '耻骨', '骨盆', 'Pelvis']],
    femur: ['Femur', 'thigh_leg', ['大腿骨', '最长骨骼']],
    patella: ['Patella', 'thigh_leg', ['膝盖骨', 'Kneecap', '最大籽骨']],
    tibia: ['Tibia', 'thigh_leg', ['小腿内侧骨', 'Shinbone']],
    fibula: ['Fibula', 'thigh_leg', ['小腿外侧骨', 'Calf bone']],
    talus: ['Talus', 'tarsals', ['距骨', '踝骨']],
    calcaneus: ['Calcaneus', 'tarsals', ['脚后跟骨', 'Heel bone', '最大跗骨']],
    navicular: ['Os naviculare', 'tarsals', ['足舟骨']],
    cuboid: ['Os cuboideum', 'tarsals', ['骰骨']],
    cuneiform_med: ['Os cuneiforme mediale', 'tarsals', ['内侧楔骨', '第1楔骨']],
    cuneiform_mid: ['Os cuneiforme intermedium', 'tarsals', ['中间楔骨', '第2楔骨']],
    cuneiform_lat: ['Os cuneiforme laterale', 'tarsals', ['外侧楔骨', '第3楔骨']],
  }
  if (lowerMap[lKey]) {
    const [lat, subGroup, aliases] = lowerMap[lKey]
    return { latinName: `${lat} (${sideLatin(lSide)})`, subGroup, aliases }
  }
  const mtm = lKey.match(/^mt([1-5])$/)
  if (mtm) {
    const n = Number(mtm[1])
    return { latinName: `Os metatarsi ${ROMAN[n]} (${sideLatin(lSide)})`, subGroup: 'metatarsals', aliases: [`MT${n}`, `第${n}跖骨`] }
  }
  const tpm = lKey.match(/^(pp|mp|dp)_([a-z0-9]+)$/)
  if (tpm) {
    const segLat = { pp: 'Phalanx proximalis', mp: 'Phalanx media', dp: 'Phalanx distalis' }[tpm[1]]
    const digit = TOE_DIGIT[tpm[2]]
    return { latinName: `${segLat} ${ROMAN[digit]} pedis (${sideLatin(lSide)})`, subGroup: 'foot_phalanges', aliases: [`${tpm[1].toUpperCase()}${digit}`] }
  }

  return { latinName: bone.nameEn, subGroup: category, aliases: [] }
}

// 主要骨骼标志与临床要点（clinicalQuestion / clinicalQuestionEn 隐藏骨名，直接驱动双语临床病例测验）
const CLINICAL_AND_LANDMARKS = {
  frontal: {
    landmarks: ['额结节', '眉弓', '眶上切迹', '额窦'],
    landmarksEn: ['Frontal tuberosity', 'Superciliary arch', 'Supraorbital notch', 'Frontal sinus'],
    clinicalNote: '眶上切迹/孔有眶上神经与血管通过；额窦炎常表现为前额痛。',
    clinicalNoteEn: 'The supraorbital notch/foramen transmits the supraorbital neurovascular bundle; frontal sinusitis typically presents with forehead pain.',
    clinicalQuestion: '内部含有与鼻腔相通的副鼻窦，且眉弓上方有神经血管穿行切迹的单块颅前骨是？',
    clinicalQuestionEn: 'Which unpaired anterior cranial bone houses a paranasal sinus communicating with the nasal cavity and features a neurovascular notch above the superciliary arch?',
  },
  parietal_l: {
    landmarks: ['顶结节', '矢状缝', '冠状缝', '人字缝'],
    landmarksEn: ['Parietal eminence', 'Sagittal suture', 'Coronal suture', 'Lambdoid suture'],
    clinicalNote: '两顶骨间借矢状缝连接，内面有脑膜中动脉沟。',
    clinicalNoteEn: 'The paired parietal bones meet at the sagittal suture; the internal surface carries grooves for the middle meningeal artery.',
    clinicalQuestion: '左右成对构成颅盖顶壁，内面刻有脑膜中动脉沟且在中线汇成矢状缝的是？',
    clinicalQuestionEn: 'Which paired bone forms the superior-lateral cranial vault, bears internal grooves for the middle meningeal artery, and unites at the sagittal suture?',
  },
  temporal_l: {
    landmarks: ['外耳门', '乳突', '茎突', '颧弓', '岩部'],
    landmarksEn: ['External acoustic meatus', 'Mastoid process', 'Styloid process', 'Zygomatic arch', 'Petrous part'],
    clinicalNote: '翼点处骨质最薄，内邻脑膜中动脉前支，外伤易致硬膜外血肿。',
    clinicalNoteEn: 'The pterion is the thinnest region of the lateral skull, directly overlying the anterior branch of the middle meningeal artery (risk of epidural hematoma).',
    clinicalQuestion: '翼点所在侧颅骨内面贴邻脑膜中动脉前支，外伤骨折易引起硬膜外血肿，该骨是？',
    clinicalQuestionEn: 'Which lateral cranial bone overlies the anterior branch of the middle meningeal artery near the pterion, placing patients at risk for epidural hematoma after trauma?',
  },
  occipital: {
    landmarks: ['枕外隆凸', '枕骨大孔', '枕髁', '舌下神经管'],
    landmarksEn: ['External occipital protuberance', 'Foramen magnum', 'Occipital condyle', 'Hypoglossal canal'],
    clinicalNote: '枕骨大孔连接颅腔与椎管，颅内压增高可致小脑扁桃体疝。',
    clinicalNoteEn: 'The foramen magnum links the cranial cavity and vertebral canal; raised intracranial pressure can cause cerebellar tonsillar herniation.',
    clinicalQuestion: '构成颅后窝底部、中央有大孔允许延髓与脊髓相延续的颅骨是？',
    clinicalQuestionEn: 'Which cranial bone forms the floor of the posterior cranial fossa and contains a large central opening continuous between the medulla and spinal cord?',
  },
  sphenoid: {
    landmarks: ['蝶鞍/垂体窝', '视神经管', '眶上裂', '圆孔/卵圆孔/棘孔'],
    landmarksEn: ['Sella turcica / hypophyseal fossa', 'Optic canal', 'Superior orbital fissure', 'Foramina rotundum, ovale & spinosum'],
    clinicalNote: '蝶鞍容纳垂体，垂体瘤向上压迫视交叉可引起双颞侧偏盲。',
    clinicalNoteEn: 'The sella turcica houses the pituitary gland; upward expansion of a pituitary adenoma compresses the optic chiasm, causing bitemporal hemianopia.',
    clinicalQuestion: '位于颅底中央形似蝴蝶，其鞍状凹陷容纳垂体的骨头是？',
    clinicalQuestionEn: 'Which butterfly-shaped central skull base bone features a saddle-shaped depression that houses the pituitary gland?',
  },
  ethmoid: {
    landmarks: ['筛板', '鸡冠', '垂直板', '筛窦'],
    landmarksEn: ['Cribriform plate', 'Crista galli', 'Perpendicular plate', 'Ethmoidal air cells'],
    clinicalNote: '前颅窝骨折伤及筛板可导致脑脊液鼻漏与嗅觉减退。',
    clinicalNoteEn: 'Anterior cranial fossa fractures involving the cribriform plate can cause CSF rhinorrhea and anosmia.',
    clinicalQuestion: '前颅窝骨折后若出现脑脊液鼻漏与嗅觉丧失，最常受损的颅骨结构所属骨是？',
    clinicalQuestionEn: 'Which cranial bone contains the structure most commonly injured in anterior cranial fossa fractures presenting with CSF rhinorrhea and anosmia?',
  },
  mandible: {
    landmarks: ['下颌角', '颏孔', '冠突', '下颌髁突'],
    landmarksEn: ['Mandibular angle', 'Mental foramen', 'Coronoid process', 'Mandibular condyle'],
    clinicalNote: '颞下颌关节脱位常见于大张口或打哈欠时下颌髁突向前滑出关节窝。',
    clinicalNoteEn: 'Temporomandibular joint (TMJ) dislocation typically occurs anteriorly when the mandibular condyle glides beyond the articular tubercle during wide opening.',
    clinicalQuestion: '颅骨中唯一能做开闭、前伸和侧方运动的骨头，过度张口易发生向前脱位，该骨是？',
    clinicalQuestionEn: 'Which is the only movable skull bone capable of elevation, depression, protraction, and lateral excursion, prone to anterior dislocation on wide opening?',
  },
  hyoid: {
    landmarks: ['舌骨体', '大角', '小角'],
    landmarksEn: ['Body of hyoid', 'Greater horn', 'Lesser horn'],
    clinicalNote: '位于颈前部 C3 水平，不与任何其他骨直接成关节，为多种吞咽肌附着点。',
    clinicalNoteEn: 'Suspended at the C3 level in the anterior neck, it does not articulate with any other bone and anchors suprahyoid and infrahyoid swallowing muscles.',
    clinicalQuestion: '人体中唯一不与其他骨骼形成关节、悬浮于颈部前上方的 U 形骨是？',
    clinicalQuestionEn: 'Which U-shaped bone in the anterior upper neck is the only human bone that does not articulate with any other bone?',
  },
  stapes_l: {
    landmarks: ['镫骨头', '前脚/后脚', '底板'],
    landmarksEn: ['Head of stapes', 'Anterior & posterior crura', 'Footplate (base)'],
    clinicalNote: '耳硬化症可使底板固定于前庭窗，导致传导性耳聋。',
    clinicalNoteEn: 'Otosclerosis can fix the footplate in the oval (vestibular) window, producing conductive hearing loss.',
    clinicalQuestion: '人体体积最小、呈马镫状并将声波振动传入前庭窗的听小骨是？',
    clinicalQuestionEn: 'Which smallest, stirrup-shaped auditory ossicle transmits acoustic vibrations into the oval window?',
  },
  c1_atlas: {
    landmarks: ['前弓/后弓', '侧块', '横突孔', '椎动脉沟'],
    landmarksEn: ['Anterior & posterior arches', 'Lateral mass', 'Transverse foramen', 'Groove for vertebral artery'],
    clinicalNote: '无椎体和棘突，受垂直暴力易发生 Jefferson 爆裂骨折。',
    clinicalNoteEn: 'Lacks a vertebral body and spinous process; axial loading can produce a Jefferson burst fracture.',
    clinicalQuestion: '没有椎体和棘突、呈环形支撑颅骨并允许点头运动的颈椎是？',
    clinicalQuestionEn: 'Which ring-shaped cervical vertebra lacks a body and spinous process, supporting the skull and enabling nodding ("yes") motion?',
  },
  c2_axis: {
    landmarks: ['齿突（Dens）', '上关节面', '粗大棘突'],
    landmarksEn: ['Dens (odontoid process)', 'Superior articular facet', 'Broad spinous process'],
    clinicalNote: '齿突骨折可导致寰枢关节不稳并危及上位颈髓。',
    clinicalNoteEn: 'Fractures of the dens destabilize the atlantoaxial joint and threaten the upper cervical spinal cord.',
    clinicalQuestion: '椎体上方伸出齿突、与上一节椎骨构成枢轴以实现转头运动的是？',
    clinicalQuestionEn: 'Which cervical vertebra projects the odontoid process (dens) upward to form the pivot for head rotation?',
  },
  c7: {
    landmarks: ['最长棘突（不分叉）', '横突孔'],
    landmarksEn: ['Long non-bifid spinous process', 'Transverse foramen'],
    clinicalNote: '棘突在体表最易触及，临床常用作计数椎骨节段的骨性标志。',
    clinicalNoteEn: 'Its prominent non-bifid spinous process is readily palpable at the base of the neck and serves as a key vertebral counting landmark.',
    clinicalQuestion: '棘突最长且在低头时颈根部最易摸到、常作椎骨计数标志的颈椎是？',
    clinicalQuestionEn: 'Which cervical vertebra has the longest, most easily palpable spinous process during neck flexion and is used to count vertebral levels?',
  },
  c6: {
    landmarks: ['前结节（颈动脉结节 / Chassaignac 结节）'],
    landmarksEn: ['Anterior tubercle (carotid / Chassaignac tubercle)'],
    clinicalNote: '颈动脉结节可压迫颈总动脉临时止血，也是星状神经节阻滞的经典骨性定位标志。',
    clinicalNoteEn: 'The carotid (Chassaignac) tubercle allows compression of the common carotid artery and serves as the landmark for stellate ganglion block.',
    clinicalQuestion: '其横突前结节又称颈动脉结节（Chassaignac 结节），常作星状神经节阻滞定位标志的颈椎是？',
    clinicalQuestionEn: 'Which cervical vertebra bears the carotid (Chassaignac) tubercle used for stellate ganglion block localization?',
  },
  t4: {
    landmarks: ['平对胸骨角（Louis 角）', '气管分叉水平'],
    landmarksEn: ['Level of sternal angle (of Louis)', 'Tracheal bifurcation'],
    clinicalNote: 'T4–T5 平面是上/下纵隔分界线，主动脉弓起止、气管分叉及奇静脉弓汇入均在此水平。',
    clinicalNoteEn: 'The T4–T5 plane divides superior and inferior mediastina and marks the aortic arch, carina, and azygos arch.',
    clinicalQuestion: '与前方胸骨角构成纵隔上/下分界平面，平对气管隆嵴与主动脉弓的胸椎是？',
    clinicalQuestionEn: 'Which thoracic vertebra aligns with the sternal angle to mark the mediastinal division, tracheal carina, and aortic arch?',
  },
  t12: {
    landmarks: ['胸腰交界移行椎', '膈肌主动脉裂孔'],
    landmarksEn: ['Thoracolumbar junction', 'Aortic hiatus of diaphragm'],
    clinicalNote: '胸腰交界处（T12–L1）由较刚性胸椎过渡为活动腰椎，高处坠落爆裂骨折好发；主动脉裂孔平对 T12。',
    clinicalNoteEn: 'The rigid-to-mobile T12–L1 transition is a frequent site of burst fractures; the aorta passes through the diaphragm at T12.',
    clinicalQuestion: '降主动脉穿膈进入腹腔（主动脉裂孔）所平对的胸腰移行节段胸椎是？',
    clinicalQuestionEn: 'At which transitional thoracic vertebral level does the descending aorta traverse the diaphragmatic aortic hiatus?',
  },
  l1: {
    landmarks: ['成人脊髓圆锥下界'],
    landmarksEn: ['Termination of adult conus medullaris'],
    clinicalNote: '成人脊髓圆锥止于 L1–L2，经幽门平面（平第 9 肋软骨、胆囊底、肾门与胰头）。',
    clinicalNoteEn: 'The adult conus medullaris ends at L1–L2; the transpyloric plane passes through L1 (gallbladder fundus, renal hila, pancreas).',
    clinicalQuestion: '成人脊髓圆锥大致终止、且与幽门平面（肾门/胰颈）平齐的首节腰椎是？',
    clinicalQuestionEn: 'Which first lumbar vertebra aligns with the transpyloric plane and the approximate termination of the adult conus medullaris?',
  },
  coccyx: {
    landmarks: ['尾骨尖', '肛提肌附着'],
    landmarksEn: ['Apex of coccyx', 'Levator ani attachment'],
    clinicalNote: '坐姿摔倒臀部着地易致尾骨痛或前脱位，直肠指诊可触诊其活动度与压痛。',
    clinicalNoteEn: 'Falling onto the buttocks can cause coccydynia or anterior displacement, assessed by tenderness/mobility on DRE.',
    clinicalQuestion: '位于脊柱最末端、跌倒坐地易引起顽固尾痛症且参与盆底肌附着的三角形退化骨是？',
    clinicalQuestionEn: 'Which terminal spinal remnant attaches the pelvic floor muscles and is prone to coccydynia after a fall onto the buttocks?',
  },
  pisiform_l: {
    landmarks: ['豌豆骨掌侧隆起', 'Guyon 管内侧壁'],
    landmarksEn: ['Palmar prominence', 'Medial border of Guyon canal'],
    clinicalNote: '包埋于尺侧腕屈肌腱内，与钩骨钩共同围成尺神经穿行的 Guyon 管（腕尺管）。',
    clinicalNoteEn: 'Sesamoid within the FCU tendon forming the medial wall of Guyon canal (ulnar nerve & artery).',
    clinicalQuestion: '位于尺侧腕屈肌腱内、参与围成尺神经穿行的 Guyon 管内侧壁的腕骨是？',
    clinicalQuestionEn: 'Which sesamoid carpal bone sits within the FCU tendon and forms the medial wall of Guyon canal?',
  },
  hamate_l: {
    landmarks: ['钩骨钩（Hook of hamate）'],
    landmarksEn: ['Hook of hamate'],
    clinicalNote: '挥棒/球拍撞击掌根易折断钩骨钩，损伤紧邻的尺神经深支致手内在肌无力。',
    clinicalNoteEn: 'Golf/baseball bat impacts fracture the hook of hamate, risking deep ulnar nerve palsy (Guyon canal).',
    clinicalQuestion: '球拍/球棒击掌根部易折断其掌侧钩状突起并压迫 Guyon 管内尺神经的腕骨是？',
    clinicalQuestionEn: 'Fracture of which carpal bone’s palmar hook from bat/racquet impact threatens the deep ulnar nerve?',
  },
  mc5_l: {
    landmarks: ['第 5 掌骨颈', '小指侧手缘'],
    landmarksEn: ['5th metacarpal neck', 'Ulnar hand border'],
    clinicalNote: '拳击击打硬物最常致第 5 掌骨颈掌侧成角骨折（“拳击手骨折” Boxer’s fracture）。',
    clinicalNoteEn: 'Classic Boxer’s fracture involves volar angulation of the neck following a punch with a clenched fist.',
    clinicalQuestion: '握拳猛击硬物最常导致颈部掌侧成角骨折（“拳击手骨折”）的掌骨是？',
    clinicalQuestionEn: 'Which metacarpal neck sustains a classic "Boxer’s fracture" with volar angulation after striking a hard object?',
  },
  navicular_l: {
    landmarks: ['舟骨粗隆', '内侧纵弓拱顶'],
    landmarksEn: ['Navicular tuberosity', 'Keystone of medial arch'],
    clinicalNote: '胫骨后肌主止点所在，应力性骨折血供欠佳（中 1/3 缺血区），常致内侧足背痛。',
    clinicalNoteEn: 'Main insertion of tibialis posterior; central third watershed predisposes athletes to stress fractures.',
    clinicalQuestion: '作为足内侧纵弓拱顶、胫骨后肌主止点附着且跑步者易发生应力骨折的跗骨是？',
    clinicalQuestionEn: 'Which tarsal bone serves as the tibialis posterior insertion and is prone to watershed stress fractures in runners?',
  },
  cuboid_l: {
    landmarks: ['腓骨长肌沟', '外侧纵弓支柱'],
    landmarksEn: ['Groove for fibularis longus', 'Lateral column pillar'],
    clinicalNote: '外侧足弓核心骨块，下面斜行腓骨长肌腱沟；挤压性“胡桃夹”骨折常伴 Lisfranc 损伤。',
    clinicalNoteEn: 'Lateral column keystone grooved plantarly by fibularis longus; "nutcracker" fractures signal Lisfranc injury.',
    clinicalQuestion: '位于足外侧纵弓、足底有斜沟供腓骨长肌腱穿行且挤压伤称“胡桃夹骨折”的跗骨是？',
    clinicalQuestionEn: 'Which lateral tarsal bone houses a plantar groove for fibularis longus and suffers "nutcracker" compression fractures?',
  },
  l4: {
    landmarks: ['粗厚椎体', '宽短棘突', '横突'],
    landmarksEn: ['Thick kidney-shaped body', 'Broad short spinous process', 'Transverse process'],
    clinicalNote: '两侧髂嵴最高点连线（Tuffier 线）通常穿过 L4 棘突或 L4–L5 间隙，用于腰穿定位。',
    clinicalNoteEn: 'The intercristal (Tuffier) line linking the highest points of the iliac crests typically crosses the L4 spinous process or L4–L5 interspace for lumbar puncture.',
    clinicalQuestion: '临床腰椎穿刺常取两侧髂嵴最高点连线作为定位标志，该线通常通过哪一节腰椎水平？',
    clinicalQuestionEn: 'The intercristal (Tuffier) line used to guide lumbar puncture typically passes across which lumbar vertebral level?',
  },
  l5: {
    landmarks: ['楔形椎体', '粗大横突', '椎弓峡部'],
    landmarksEn: ['Wedge-shaped body', 'Massive transverse process', 'Pars interarticularis'],
    clinicalNote: 'L5 椎弓峡部裂可导致腰椎滑脱，L4–L5 / L5–S1 为椎间盘突出高发节段。',
    clinicalNoteEn: 'Defects in the L5 pars interarticularis can cause spondylolisthesis; L4–L5 and L5–S1 are the most frequent sites of disc herniation.',
    clinicalQuestion: '承受上半身最大负荷、且与骶骨交界处最易发生滑脱与椎间盘突出的是？',
    clinicalQuestionEn: 'Which lumbar vertebra bears the greatest axial load and is most prone to spondylolisthesis and herniation at its sacral junction?',
  },
  sacrum: {
    landmarks: ['骶岬', '骶前孔/骶后孔', '耳状面', '骶管裂孔'],
    landmarksEn: ['Sacral promontory', 'Anterior & posterior sacral foramina', 'Auricular surface', 'Sacral hiatus'],
    clinicalNote: '骶管裂孔（骶角之间）是硬膜外骶管麻醉的进针标志。',
    clinicalNoteEn: 'The sacral hiatus (flanked by the sacral cornua) is the entry landmark for caudal epidural anesthesia.',
    clinicalQuestion: '由 5 块椎骨融合呈三角形，下端裂孔用于骶管麻醉进针的骨骼是？',
    clinicalQuestionEn: 'Which triangular bone formed by five fused vertebrae contains an inferior hiatus used for caudal epidural anesthesia?',
  },
  sternum: {
    landmarks: ['颈静脉切迹', '胸骨角（Louis 角）', '剑突'],
    landmarksEn: ['Jugular (suprasternal) notch', 'Sternal angle (of Louis)', 'Xiphoid process'],
    clinicalNote: '胸骨角平对第 2 肋软骨，是计数肋骨的关键标志；心肺复苏按压位于胸骨中下段。',
    clinicalNoteEn: 'The sternal angle aligns with the 2nd costal cartilage for rib counting; CPR compressions target the lower half of the body.',
    clinicalQuestion: '其标志性骨角平对第 2 肋软骨用于计数肋骨，且是心肺复苏胸外按压部位的骨是？',
    clinicalQuestionEn: 'Which anterior chest bone features an angle aligned with the 2nd costal cartilage for rib counting and serves as the CPR compression site?',
  },
  rib_l1: {
    landmarks: ['前斜角肌结节', '锁骨下动脉沟', '锁骨下静脉沟'],
    landmarksEn: ['Scalene tubercle', 'Groove for subclavian artery', 'Groove for subclavian vein'],
    clinicalNote: '位于胸廓入口深处受锁骨保护，若发生骨折常提示高能量创伤并需警惕血管神经损伤。',
    clinicalNoteEn: 'Protected deeply beneath the clavicle; fractures imply high-energy trauma and warrant evaluation for subclavian vessel or brachial plexus injury.',
    clinicalQuestion: '最短、最宽且弯曲度最大，上面有锁骨下血管压迹的真肋是？',
    clinicalQuestionEn: 'Which true rib is the shortest, broadest, and most sharply curved, marked superiorly by grooves for the subclavian vessels?',
  },
  clavicle_l: {
    landmarks: ['胸骨端', '肩峰端', '圆锥结节'],
    landmarksEn: ['Sternal end', 'Acromial end', 'Conoid tubercle'],
    clinicalNote: '人体最易骨折的长骨之一，中 1/3 交界处最薄弱，常因侧肩摔倒发生。',
    clinicalNoteEn: 'One of the most frequently fractured long bones; the middle third is structurally weakest and commonly breaks from a fall onto the shoulder.',
    clinicalQuestion: '呈 S 形皮下可触及、中 1/3 处是人体最常见骨折部位之一的长骨是？',
    clinicalQuestionEn: 'Which subcutaneous S-shaped long bone is among the most commonly fractured bones, especially at its middle third?',
  },
  scapula_l: {
    landmarks: ['肩峰', '喙突', '肩胛冈', '关节盂'],
    landmarksEn: ['Acromion', 'Coracoid process', 'Spine of scapula', 'Glenoid cavity'],
    clinicalNote: '前锯肌瘫痪（胸长神经损伤）可出现典型的「翼状肩胛」。',
    clinicalNoteEn: 'Long thoracic nerve injury paralyzing the serratus anterior produces classic winging of this bone.',
    clinicalQuestion: '胸长神经损伤致前锯肌无力时会出现“翼状”隆起畸形的三角形扁骨是？',
    clinicalQuestionEn: 'Which triangular flat bone develops classic "winging" when long thoracic nerve injury weakens the serratus anterior?',
  },
  humerus_l: {
    landmarks: ['肱骨头', '外科颈', '三角肌粗隆', '桡神经沟', '内上髁'],
    landmarksEn: ['Humeral head', 'Surgical neck', 'Deltoid tuberosity', 'Radial groove', 'Medial epicondyle'],
    clinicalNote: '外科颈骨折易伤腋神经，中段骨折易伤桡神经（垂腕），内上髁后方走尺神经。',
    clinicalNoteEn: 'Surgical neck fractures endanger the axillary nerve, midshaft fractures injure the radial nerve (wrist drop), and the ulnar nerve runs behind the medial epicondyle.',
    clinicalQuestion: '中段骨折易损伤紧贴其后方浅沟穿行的神经而导致“垂腕”畸形的长骨是？',
    clinicalQuestionEn: 'Midshaft fracture of which long bone commonly injures the nerve in its posterior groove, causing wrist drop?',
  },
  radius_l: {
    landmarks: ['桡骨头', '桡骨粗隆', '茎突'],
    landmarksEn: ['Radial head', 'Radial tuberosity', 'Styloid process'],
    clinicalNote: '跌倒手掌撑地常导致远端伸直型骨折（Colles 骨折），典型呈“银叉样”畸形。',
    clinicalNoteEn: 'A fall onto an outstretched hand often causes a distal Colles fracture with a classic "dinner-fork" deformity.',
    clinicalQuestion: '老年跌倒手掌撑地最易发生远端 Colles 骨折（餐叉样畸形）的前臂外侧骨是？',
    clinicalQuestionEn: 'Which lateral forearm bone is classically broken in a distal Colles ("dinner-fork") fracture after a fall on an outstretched hand?',
  },
  ulna_l: {
    landmarks: ['鹰嘴', '滑车切迹', '冠突', '尺骨茎突'],
    landmarksEn: ['Olecranon', 'Trochlear notch', 'Coronoid process', 'Ulnar styloid process'],
    clinicalNote: '鹰嘴构成肘部骨性后突；单纯尺骨中上段骨折合并桡骨头脱位称孟氏骨折（Monteggia）。',
    clinicalNoteEn: 'The olecranon forms the prominent posterior point of the elbow; proximal shaft fracture with radial head dislocation defines a Monteggia fracture.',
    clinicalQuestion: '位于前臂内侧、近端有勾状鹰嘴构成肘关节主体的长骨是？',
    clinicalQuestionEn: 'Which medial forearm bone carries the hook-like olecranon forming the main hinge of the elbow joint?',
  },
  scaphoid_l: {
    landmarks: ['舟骨结节', '腰部'],
    landmarksEn: ['Scaphoid tubercle', 'Waist'],
    clinicalNote: '最常骨折的腕骨；跌倒手掌撑地致鼻烟窝压痛，因血供从远端进入，近端易缺血性坏死。',
    clinicalNoteEn: 'Most commonly fractured carpal bone; presents with anatomical snuffbox tenderness and risks proximal pole avascular necrosis due to retrograde blood supply.',
    clinicalQuestion: '跌倒手掌撑地后出现解剖学鼻烟窝压痛，最易骨折且近端易发生缺血性坏死的腕骨是？',
    clinicalQuestionEn: 'Which carpal bone is most frequently fractured after a FOOSH injury, presenting with anatomical snuffbox tenderness and risk of avascular necrosis?',
  },
  lunate_l: {
    landmarks: ['月牙形近侧关节面'],
    landmarksEn: ['Crescentic proximal articular surface'],
    clinicalNote: '腕骨中最常发生脱位者；前脱位易压迫腕管内的正中神经。',
    clinicalNoteEn: 'Most commonly dislocated carpal bone; volar dislocation can compress the median nerve inside the carpal tunnel.',
    clinicalQuestion: '腕骨中最容易向前脱位并可能压迫腕管内正中神经的新月形腕骨是？',
    clinicalQuestionEn: 'Which crescent-shaped carpal bone dislocates anteriorly most often and may compress the median nerve in the carpal tunnel?',
  },
  hip_l: {
    landmarks: ['髂前上棘 (ASIS)', '髂嵴', '坐骨结节', '耻骨联合', '髋臼'],
    landmarksEn: ['Anterior superior iliac spine (ASIS)', 'Iliac crest', 'Ischial tuberosity', 'Pubic symphysis', 'Acetabulum'],
    clinicalNote: '由髂骨、坐骨、耻骨融合而成；耻骨支骨折需警惕膀胱或尿道损伤。',
    clinicalNoteEn: 'Formed by fusion of ilium, ischium, and pubis at the acetabulum; pubic ramus fractures warrant assessment for bladder or urethral injury.',
    clinicalQuestion: '由三块骨在髋臼处融合而成、拥有髂前上棘与坐骨结节等体表标志的带骨是？',
    clinicalQuestionEn: 'Which pelvic girdle bone fuses three elements at the acetabulum and bears the ASIS and ischial tuberosity?',
  },
  femur_l: {
    landmarks: ['股骨头', '股骨颈', '大转子', '小转子', '粗线', '股骨髁'],
    landmarksEn: ['Femoral head', 'Femoral neck', 'Greater trochanter', 'Lesser trochanter', 'Linea aspera', 'Femoral condyles'],
    clinicalNote: '老年骨质疏松患者易发生股骨颈骨折，因旋股内/外侧动脉受损可致股骨头坏死。',
    clinicalNoteEn: 'Osteoporotic femoral neck fractures can disrupt the medial circumflex femoral artery, risking avascular necrosis of the femoral head.',
    clinicalQuestion: '人体最长最强壮的长骨，老年骨折后因血供中断易引发头部缺血坏死的是？',
    clinicalQuestionEn: 'Which longest and strongest long bone carries a high risk of head avascular necrosis after fragility fractures of its neck?',
  },
  patella_l: {
    landmarks: ['髌骨底', '髌骨尖', '关节面'],
    landmarksEn: ['Base of patella', 'Apex of patella', 'Articular surface'],
    clinicalNote: '人体最大的籽骨，提高股四头肌力臂；外伤或力线异常可向外侧脱位。',
    clinicalNoteEn: 'The largest sesamoid bone in the body, increasing quadriceps leverage; commonly dislocates laterally after trauma or malalignment.',
    clinicalQuestion: '包埋在股四头肌腱内、人体最大且能保护膝关节前方的三角形籽骨是？',
    clinicalQuestionEn: 'Which largest triangular sesamoid bone lies embedded within the quadriceps tendon to protect the anterior knee?',
  },
  tibia_l: {
    landmarks: ['胫骨平台', '胫骨粗隆', '前缘', '内踝'],
    landmarksEn: ['Tibial plateau', 'Tibial tuberosity', 'Anterior border', 'Medial malleolus'],
    clinicalNote: '前内侧仅覆皮肤缺少肌肉保护，是开放性骨折好发部位。',
    clinicalNoteEn: 'Because its anteromedial surface lies directly beneath the skin without muscle padding, it is prone to open fractures.',
    clinicalQuestion: '位于小腿内侧主要承担体重，前缘皮下可直接摸到且易发生开放性骨折的骨是？',
    clinicalQuestionEn: 'Which medial weight-bearing leg bone lies subcutaneously along its anterior border and is prone to open fractures?',
  },
  fibula_l: {
    landmarks: ['腓骨头', '腓骨颈', '外踝'],
    landmarksEn: ['Fibular head', 'Fibular neck', 'Lateral malleolus'],
    clinicalNote: '腓骨颈骨折易损伤腓总神经，引起足下垂和“跨阈步态”。',
    clinicalNoteEn: 'Fibular neck fractures can injure the common fibular nerve, resulting in foot drop and a steppage gait.',
    clinicalQuestion: '小腿外侧不直接承重，其颈部骨折易伤及神经导致“足下垂”的细长骨是？',
    clinicalQuestionEn: 'Which slender non-weight-bearing lateral leg bone has a neck fracture risk causing foot drop?',
  },
  talus_l: {
    landmarks: ['距骨滑车', '距骨颈', '距骨头'],
    landmarksEn: ['Trochlea of talus', 'Neck of talus', 'Head of talus'],
    clinicalNote: '无肌肉附着，严重距骨颈骨折易发生缺血性坏死。',
    clinicalNoteEn: 'Lacks any muscular attachments; displaced fractures of the talar neck frequently lead to avascular necrosis.',
    clinicalQuestion: '衔接小腿骨构成踝关节、表面无肌肉附着且颈部骨折易缺血坏死的跗骨是？',
    clinicalQuestionEn: 'Which tarsal bone forms the ankle mortise, has no muscular attachments, and risks avascular necrosis after neck fracture?',
  },
  calcaneus_l: {
    landmarks: ['跟骨结节', '载距突'],
    landmarksEn: ['Calcaneal tuberosity', 'Sustentaculum tali'],
    clinicalNote: '高处坠落足跟着地最易致跟骨压缩骨折，常伴腰椎压缩骨折。',
    clinicalNoteEn: 'Landing heavily on the heels from a height causes compression fractures, frequently associated with lumbar vertebral compression fractures.',
    clinicalQuestion: '高处坠落足跟着地最易发生压缩骨折、人体足部最大的跗骨是？',
    clinicalQuestionEn: 'Which largest tarsal bone commonly sustains compression fractures after falling onto the heels from a height?',
  },
  mt5_l: {
    landmarks: ['第5跖骨粗隆（茎突）'],
    landmarksEn: ['Tuberosity (styloid process) of 5th metatarsal'],
    clinicalNote: '基底部远端干骺交界处易发生 Jones 骨折，血供较差、愈合慢。',
    clinicalNoteEn: 'The metaphyseal-diaphyseal junction distal to the tuberosity is prone to Jones fractures with relatively poor blood supply and slower healing.',
    clinicalQuestion: '位于足外侧缘、基底部粗隆处常因足内翻发生撕脱或 Jones 骨折的长骨是？',
    clinicalQuestionEn: 'Which lateral foot bone is prone to avulsion or Jones fractures at its base following inversion injuries?',
  },
  zygomatic_l: {
    landmarks: ['颧弓', '颞突', '眶外侧缘'],
    landmarksEn: ['Zygomatic arch', 'Temporal process', 'Lateral orbital rim'],
    clinicalNote: '颧骨复合体（三脚架）骨折塌陷可压迫下颌冠突致开口受限，并累及眶下神经引发颊部麻木。',
    clinicalNoteEn: 'Zygomaticomaxillary complex ("tripod") fracture depression can impinge on the coronoid process (trismus) and injure the infraorbital nerve (cheek numbness).',
    clinicalQuestion: '构成面颊部骨性突起与眼眶外下缘，塌陷骨折后易顶压下颌冠突致开口受限的面颅骨是？',
    clinicalQuestionEn: 'Which facial bone forms the cheek prominence and lateral orbital rim, where a depressed arch fracture can impinge on the coronoid process causing trismus?',
  },
  maxilla_l: {
    landmarks: ['眶下孔', '牙槽突', '上颌窦', '腭突'],
    landmarksEn: ['Infraorbital foramen', 'Alveolar process', 'Maxillary sinus', 'Palatine process'],
    clinicalNote: '高能量面中份创伤按 Le Fort I/II/III 型分型；眶下壁薄弱处可发生眶底爆裂骨折致下直肌嵌顿与复视。',
    clinicalNoteEn: 'Midface trauma follows Le Fort I/II/III patterns; thin orbital floor blowout fractures can trap the inferior rectus muscle, causing diplopia on upward gaze.',
    clinicalQuestion: 'Le Fort I–III 型面部骨折的核心受累骨，内部含人体最大副鼻窦并承托上列牙齿的是？',
    clinicalQuestionEn: 'Which central midface bone defines Le Fort I–III fracture planes, houses the largest paranasal sinus, and carries the upper dental arch?',
  },
  nasal_l: {
    landmarks: ['鼻根', '鼻梁外侧缘'],
    landmarksEn: ['Nasion', 'Lateral nasal margin'],
    clinicalNote: '面部最常见骨折部位；外伤后必须前鼻镜排除鼻中隔血肿，未及时切开引流易致软骨缺血坏死（鞍鼻）。',
    clinicalNoteEn: 'Most frequently fractured facial bone; always rule out septal hematoma on exam to prevent avascular necrosis of the cartilaginous septum (saddle-nose deformity).',
    clinicalQuestion: '因位置突出居面部骨折首位，外伤查体必须排查中隔血肿以防软骨坏死畸形的成对小面颅骨是？',
    clinicalQuestionEn: 'Which small paired facial bone is the most commonly fractured bone of the face and requires inspection for septal hematoma after trauma?',
  },
  malleus_l: {
    landmarks: ['锤骨头', '锤骨柄（附着鼓膜）'],
    landmarksEn: ['Head of malleus', 'Handle (manubrium) on tympanic membrane'],
    clinicalNote: '最外侧听小骨，直接借鼓膜接收声波振动；鼓索神经跨经其颈部内面传递舌前 2/3 味觉。',
    clinicalNoteEn: 'Lateralmost ossicle attached directly to the tympanic membrane; the chorda tympani nerve crosses its neck medially carrying anterior 2/3 tongue taste.',
    clinicalQuestion: '中耳三块传音小骨中最靠外侧、其长柄紧贴鼓膜内面并受鼓索神经跨经颈部的结构是？',
    clinicalQuestionEn: 'Which lateralmost middle-ear ossicle attaches directly to the tympanic membrane and is crossed medially by the chorda tympani nerve?',
  },
  incus_l: {
    landmarks: ['砧骨体', '短脚', '长脚（连接镫骨）'],
    landmarksEn: ['Body of incus', 'Short crus', 'Long crus (incudostapedial joint)'],
    clinicalNote: '位于听骨链中间；长脚远端血供相对薄弱，慢性中耳炎骨质破坏最易在此发生听骨链中断。',
    clinicalNoteEn: 'Central link of the ossicular chain; its long crus has precarious blood supply and is the most common site of ossicular erosion in chronic otitis media.',
    clinicalQuestion: '位于中耳听骨链正中、长脚最易因慢性化脓性中耳炎缺血坏死导致传导性聋的小骨是？',
    clinicalQuestionEn: 'Which central middle-ear ossicle connects the outer and inner ossicles and most commonly suffers necrosis of its long crus in chronic otitis media?',
  },
  c3: {
    landmarks: ['分叉棘突', '横突孔'],
    landmarksEn: ['Bifid spinous process', 'Transverse foramen'],
    clinicalNote: '参与构成膈神经（C3–C5）上源；高位脊髓损伤可致呼吸肌麻痹需紧急机械通气。',
    clinicalNoteEn: 'Contributes upper roots of the phrenic nerve (C3–C5); high cervical cord injury impairs diaphragmatic ventilation.',
    clinicalQuestion: '在“3、4、5 保膈肌呼吸”口诀中位居最上位、位于舌骨大体水平且含典型分叉棘突的颈段椎骨是？',
    clinicalQuestionEn: 'Which uppermost cervical vertebra contributes to the C3–C5 phrenic nerve mnemonic and lies roughly at the level of the hyoid body?',
  },
  c4: {
    landmarks: ['甲状软骨上缘标志平面', '横突孔'],
    landmarksEn: ['Upper thyroid cartilage plane', 'Transverse foramen'],
    clinicalNote: '体表对应甲状软骨上缘及颈总动脉分叉平面（C4）；颈丛发出锁骨上神经支配肩部皮肤感觉。',
    clinicalNoteEn: 'Surface landmark for the upper thyroid cartilage and common carotid bifurcation; core root of the phrenic nerve and supraclavicular dermatome.',
    clinicalQuestion: '体表对应甲状软骨上缘及颈总动脉分叉处，并作为膈神经中段主要根源的颈段椎骨是？',
    clinicalQuestionEn: 'Which cervical vertebra aligns with the upper border of the thyroid cartilage and the common carotid artery bifurcation?',
  },
  c5: {
    landmarks: ['横突孔', '脊神经沟'],
    landmarksEn: ['Transverse foramen', 'Groove for spinal nerve'],
    clinicalNote: '主导三角肌与肱二头肌反射（C5–C6）；臂丛上干牵拉伤（Erb 麻痹）呈典型“侍者讨小费”姿势。',
    clinicalNoteEn: 'Key root for deltoid/biceps reflex (C5–C6); upper trunk brachial plexus injury (Erb palsy) causes the classic "waiter’s tip" posture.',
    clinicalQuestion: '上肢肱二头肌反射与肩外展主要神经根所在节段，受损可参与 Erb 麻痹的中下位颈段椎骨是？',
    clinicalQuestionEn: 'Which mid-cervical vertebra corresponds to the nerve root driving shoulder abduction and the upper trunk Erb palsy level (C5–C6)?',
  },
  t1: {
    landmarks: ['第1肋全肋凹', '较长近水平棘突'],
    landmarksEn: ['Full costal facet for rib 1', 'Prominent horizontal spinous process'],
    clinicalNote: 'T1 神经根与第 1 肋参与组成胸廓出口；Pancoast 肺尖癌累及 T1 可致手内在肌萎缩及 Horner 综合征。',
    clinicalNoteEn: 'Participates in thoracic outlet anatomy; Pancoast apical lung tumors invading T1 cause intrinsic hand weakness and Horner syndrome.',
    clinicalQuestion: '肺尖癌 (Pancoast 瘤) 常侵犯其前支致手内在肌萎缩并伴 Horner 综合征，位于胸廓入口后方的首枚胸段椎骨是？',
    clinicalQuestionEn: 'Which uppermost thoracic vertebra shares its level with the thoracic inlet and Pancoast tumor invasion causing intrinsic hand weakness and Horner syndrome?',
  },
  t10: {
    landmarks: ['脐水平皮节标志'],
    landmarksEn: ['Umbilical dermatome landmark'],
    clinicalNote: '临床经典皮节定位：T10 对应脐平面（早期急性阑尾炎内脏牵涉痛位于脐周）。',
    clinicalNoteEn: 'Classic dermatome reference: T10 maps to the umbilicus, explaining early periumbilical visceral pain in acute appendicitis.',
    clinicalQuestion: '急性阑尾炎早期牵涉痛位于脐周，临床体表皮节图谱中严格对应肚脐平面的胸段椎骨是？',
    clinicalQuestionEn: 'Which lower thoracic vertebra corresponds to the umbilical dermatome involved in early referred pain of acute appendicitis?',
  },
  rib_l2: {
    landmarks: ['前锯肌粗隆', '对接胸骨角 (Louis 角)'],
    landmarksEn: ['Tuberosity for serratus anterior', 'Articulates at sternal angle'],
    clinicalNote: '前内侧软骨精准对接胸骨角（T4–T5 平面），临床体格检查以此为基准向下数清肋间隙。',
    clinicalNoteEn: 'Its costal cartilage anchors reliably at the sternal angle (Louis angle), making it the primary bedside landmark for counting intercostal spaces.',
    clinicalQuestion: '体格检查中作为计数肋间隙的黄金基准、其软骨精准对接胸骨角 (Louis 角) 的成对骨性弧形结构是？',
    clinicalQuestionEn: 'Which paired curved thoracic bone articulates directly at the sternal angle (angle of Louis), serving as the primary landmark for counting intercostal spaces?',
  },
  rib_l11: {
    landmarks: ['游离前尖端', '无肋结节'],
    landmarksEn: ['Free anterior tip', 'No costal tubercle'],
    clinicalNote: '属浮肋之一，前端不与胸骨或上位肋软骨相连；左侧下胸后外侧创伤警惕脾挫裂伤，双侧警惕肾损伤。',
    clinicalNoteEn: 'Floating rib with free anterior tip; posterior/flank blunt trauma risks splenic (left) or renal (bilateral) injury.',
    clinicalQuestion: '前端游离于腹壁肌层内不接胸骨，后外侧钝性暴力下最易伴发脾或肾挫裂伤的较上位浮肋是？',
    clinicalQuestionEn: 'Which upper floating rib ends freely in the abdominal wall and places the spleen (left) or kidney at risk during flank trauma?',
  },
  rib_l12: {
    landmarks: ['游离尖端', '腰肋角界标'],
    landmarksEn: ['Free anterior tip', 'Costovertebral angle boundary'],
    clinicalNote: '最短浮肋，与竖脊肌外缘构成肾区叩痛（脊肋角）上界；经皮肾镜穿刺多经其下缘以避开胸膜返折。',
    clinicalNoteEn: 'Shortest floating rib forming the costovertebral angle (CVA tenderness in pyelonephritis); inferior approach avoids the pleural reflection.',
    clinicalQuestion: '与竖脊肌外缘构成肾区叩痛（脊肋角）边界、经皮肾穿刺常选其下缘进针以避开胸膜的最末对胸廓弧形骨是？',
    clinicalQuestionEn: 'Which shortest, lowest rib defines the costovertebral angle for CVA tenderness and serves as a landmark to avoid the pleura during renal access?',
  },
  trapezium_l: {
    landmarks: ['鞍状关节面', '骨结节'],
    landmarksEn: ['Saddle articular surface', 'Tubercle of trapezium'],
    clinicalNote: '与第 1 掌骨形成鞍状第 1 腕掌关节，允许拇指对掌；是手部骨关节炎最高发部位之一。',
    clinicalNoteEn: 'Forms the saddle-shaped first carpometacarpal (CMC) joint enabling thumb opposition; one of the most common sites of hand osteoarthritis.',
    clinicalQuestion: '远侧列最桡侧，与拇指基底部形成允许对掌运动的鞍状关节且好发骨关节炎的腕骨是？',
    clinicalQuestionEn: 'Which radialmost distal carpal forms the saddle-shaped thumb CMC joint enabling opposition and is a frequent site of hand osteoarthritis?',
  },
  capitate_l: {
    landmarks: ['球形头', '中央轴线'],
    landmarksEn: ['Rounded head', 'Central carpal axis'],
    clinicalNote: '人体最大腕骨，位于腕部中轴；高能量腕背伸跌倒可发生经舟骨经头状骨月骨周围骨折脱位。',
    clinicalNoteEn: 'Largest carpal bone along the central axis; high-energy wrist hyperextension can produce perilunate fracture-dislocations.',
    clinicalQuestion: '居远侧列中央、体积最大且在手腕过度背伸跌倒中可能参与月骨周围骨折脱位的腕部小骨是？',
    clinicalQuestionEn: 'Which largest carpal bone occupies the central distal row and anchors the wrist axis in perilunate injuries?',
  },
  mc1_l: {
    landmarks: ['基底部鞍状面', '掌指关节籽骨'],
    landmarksEn: ['Saddle-shaped base', 'Sesamoid groove at head'],
    clinicalNote: '基底部关节内斜行骨折伴脱位称 Bennett 骨折（外展拇长肌牵拉远端）；粉碎性 Y/T 型骨折称 Rolando 骨折。',
    clinicalNoteEn: 'Intra-articular fracture-subluxation at its base is a Bennett fracture (APL pulls shaft proximally); comminuted Y/T pattern is a Rolando fracture.',
    clinicalQuestion: '基底部易因纵向撞击发生关节内 Bennett 或 Rolando 骨折、支撑拇指对掌运动的掌部短管状骨是？',
    clinicalQuestionEn: 'Which thumb ray bone sustains intra-articular Bennett or Rolando fractures at its base following axial loading?',
  },
  mt1_l: {
    landmarks: ['头下双籽骨沟', '粗壮骨干'],
    landmarksEn: ['Dual plantar sesamoid grooves', 'Robust weight-bearing shaft'],
    clinicalNote: '足内侧纵弓核心承重柱；其远端关节（第 1 跖趾关节）为急性痛风性关节炎最经典首发部位（足痛风）。',
    clinicalNoteEn: 'Primary medial column weight-bearer; its distal first MTP joint is the classic acute presentation site for gout (podagra).',
    clinicalQuestion: '全足最粗壮的内侧纵弓承重柱，其远端关节为急性痛风 (Podagra) 最典型首发部位的长骨是？',
    clinicalQuestionEn: 'Which stoutest medial weight-bearing foot bone forms the joint most classically affected in acute gout (podagra)?',
  },
}

// 构造原始双向关节连接表（随后自动对称化）
const RAW_ARTICULATIONS = {
  // 颅骨关键连接
  frontal: ['parietal_l', 'parietal_r', 'sphenoid', 'ethmoid', 'nasal_l', 'nasal_r', 'zygomatic_l', 'zygomatic_r', 'lacrimal_l', 'lacrimal_r', 'maxilla_l', 'maxilla_r'],
  parietal_l: ['parietal_r', 'temporal_l', 'occipital', 'sphenoid'],
  parietal_r: ['temporal_r', 'occipital', 'sphenoid'],
  temporal_l: ['occipital', 'sphenoid', 'zygomatic_l', 'mandible'],
  temporal_r: ['occipital', 'sphenoid', 'zygomatic_r', 'mandible'],
  occipital: ['sphenoid', 'c1_atlas'],
  sphenoid: ['ethmoid', 'vomer', 'palatine_l', 'palatine_r', 'zygomatic_l', 'zygomatic_r'],
  ethmoid: ['vomer', 'nasal_l', 'nasal_r', 'lacrimal_l', 'lacrimal_r', 'maxilla_l', 'maxilla_r', 'inferior_nasal_concha_l', 'inferior_nasal_concha_r'],
  maxilla_l: ['maxilla_r', 'nasal_l', 'lacrimal_l', 'zygomatic_l', 'palatine_l', 'vomer', 'inferior_nasal_concha_l'],
  maxilla_r: ['nasal_r', 'lacrimal_r', 'zygomatic_r', 'palatine_r', 'vomer', 'inferior_nasal_concha_r'],
  palatine_l: ['palatine_r', 'vomer', 'inferior_nasal_concha_l'],
  palatine_r: ['vomer', 'inferior_nasal_concha_r'],
  malleus_l: ['incus_l'],
  incus_l: ['stapes_l'],
  malleus_r: ['incus_r'],
  incus_r: ['stapes_r'],
  // 脊柱序列
  c1_atlas: ['c2_axis'],
  c2_axis: ['c3'],
  c3: ['c4'], c4: ['c5'], c5: ['c6'], c6: ['c7'], c7: ['t1'],
  t1: ['t2', 'rib_l1', 'rib_r1'],
  t2: ['t3', 'rib_l2', 'rib_r2'],
  t3: ['t4', 'rib_l3', 'rib_r3'],
  t4: ['t5', 'rib_l4', 'rib_r4'],
  t5: ['t6', 'rib_l5', 'rib_r5'],
  t6: ['t7', 'rib_l6', 'rib_r6'],
  t7: ['t8', 'rib_l7', 'rib_r7'],
  t8: ['t9', 'rib_l8', 'rib_r8'],
  t9: ['t10', 'rib_l9', 'rib_r9'],
  t10: ['t11', 'rib_l10', 'rib_r10'],
  t11: ['t12', 'rib_l11', 'rib_r11'],
  t12: ['l1', 'rib_l12', 'rib_r12'],
  l1: ['l2'], l2: ['l3'], l3: ['l4'], l4: ['l5'], l5: ['sacrum'],
  sacrum: ['coccyx', 'hip_l', 'hip_r'],
  // 胸廓（真肋 1–7 借肋软骨连胸骨）
  sternum: [
    'clavicle_l', 'clavicle_r',
    'rib_l1', 'rib_l2', 'rib_l3', 'rib_l4', 'rib_l5', 'rib_l6', 'rib_l7',
    'rib_r1', 'rib_r2', 'rib_r3', 'rib_r4', 'rib_r5', 'rib_r6', 'rib_r7',
  ],
}

// 补齐左右上肢与下肢的镜像关节链
for (const side of ['l', 'r']) {
  Object.assign(RAW_ARTICULATIONS, {
    [`clavicle_${side}`]: [`scapula_${side}`],
    [`scapula_${side}`]: [`humerus_${side}`],
    [`humerus_${side}`]: [`radius_${side}`, `ulna_${side}`],
    [`radius_${side}`]: [`ulna_${side}`, `scaphoid_${side}`, `lunate_${side}`],
    [`scaphoid_${side}`]: [`lunate_${side}`, `trapezium_${side}`, `trapezoid_${side}`, `capitate_${side}`],
    [`lunate_${side}`]: [`triquetrum_${side}`, `capitate_${side}`, `hamate_${side}`],
    [`triquetrum_${side}`]: [`pisiform_${side}`, `hamate_${side}`],
    [`trapezium_${side}`]: [`trapezoid_${side}`, `mc1_${side}`, `mc2_${side}`],
    [`trapezoid_${side}`]: [`capitate_${side}`, `mc2_${side}`],
    [`capitate_${side}`]: [`hamate_${side}`, `mc2_${side}`, `mc3_${side}`, `mc4_${side}`],
    [`hamate_${side}`]: [`mc4_${side}`, `mc5_${side}`],
    [`mc1_${side}`]: [`pp_thumb_${side}`],
    [`pp_thumb_${side}`]: [`dp_thumb_${side}`],
    [`mc2_${side}`]: [`pp_index_${side}`],
    [`pp_index_${side}`]: [`mp_index_${side}`],
    [`mp_index_${side}`]: [`dp_index_${side}`],
    [`mc3_${side}`]: [`pp_middle_${side}`],
    [`pp_middle_${side}`]: [`mp_middle_${side}`],
    [`mp_middle_${side}`]: [`dp_middle_${side}`],
    [`mc4_${side}`]: [`pp_ring_${side}`],
    [`pp_ring_${side}`]: [`mp_ring_${side}`],
    [`mp_ring_${side}`]: [`dp_ring_${side}`],
    [`mc5_${side}`]: [`pp_pinky_${side}`],
    [`pp_pinky_${side}`]: [`mp_pinky_${side}`],
    [`mp_pinky_${side}`]: [`dp_pinky_${side}`],
    // 下肢
    [`hip_${side}`]: [`femur_${side}`],
    [`femur_${side}`]: [`patella_${side}`, `tibia_${side}`],
    [`tibia_${side}`]: [`fibula_${side}`, `talus_${side}`],
    [`fibula_${side}`]: [`talus_${side}`],
    [`talus_${side}`]: [`calcaneus_${side}`, `navicular_${side}`],
    [`calcaneus_${side}`]: [`cuboid_${side}`],
    [`navicular_${side}`]: [`cuboid_${side}`, `cuneiform_med_${side}`, `cuneiform_mid_${side}`, `cuneiform_lat_${side}`],
    [`cuboid_${side}`]: [`cuneiform_lat_${side}`, `mt4_${side}`, `mt5_${side}`],
    [`cuneiform_med_${side}`]: [`cuneiform_mid_${side}`, `mt1_${side}`, `mt2_${side}`],
    [`cuneiform_mid_${side}`]: [`cuneiform_lat_${side}`, `mt2_${side}`],
    [`cuneiform_lat_${side}`]: [`mt3_${side}`, `mt4_${side}`],
    [`mt1_${side}`]: [`pp_bigtoe_${side}`],
    [`pp_bigtoe_${side}`]: [`dp_bigtoe_${side}`],
    [`mt2_${side}`]: [`pp_toe2_${side}`],
    [`pp_toe2_${side}`]: [`mp_toe2_${side}`],
    [`mp_toe2_${side}`]: [`dp_toe2_${side}`],
    [`mt3_${side}`]: [`pp_toe3_${side}`],
    [`pp_toe3_${side}`]: [`mp_toe3_${side}`],
    [`mp_toe3_${side}`]: [`dp_toe3_${side}`],
    [`mt4_${side}`]: [`pp_toe4_${side}`],
    [`pp_toe4_${side}`]: [`mp_toe4_${side}`],
    [`mp_toe4_${side}`]: [`dp_toe4_${side}`],
    [`mt5_${side}`]: [`pp_toe5_${side}`],
    [`pp_toe5_${side}`]: [`mp_toe5_${side}`],
    [`mp_toe5_${side}`]: [`dp_toe5_${side}`],
  })
}

const VALID_IDS = new Set(bones.map((b) => b.id))

// 自动对称化关节邻接表
const articulationSets = new Map()
for (const b of bones) articulationSets.set(b.id, new Set())
for (const [src, targets] of Object.entries(RAW_ARTICULATIONS)) {
  if (!VALID_IDS.has(src)) continue
  for (const dst of targets) {
    if (!VALID_IDS.has(dst) || src === dst) continue
    articulationSets.get(src).add(dst)
    articulationSets.get(dst).add(src)
  }
}

// 为全部 206 块骨骼构建完整元数据索引（右侧骨骼自动复用左侧的标志与临床要点）
export const BONE_META_MAP = Object.fromEntries(
  bones.map((bone) => {
    const base = deriveBaseMeta(bone)
    const mirrorId = bone.id.endsWith('_r')
      ? `${bone.id.slice(0, -2)}_l`
      : bone.id.startsWith('rib_r')
        ? `rib_l${bone.id.slice(5)}`
        : null
    const extra = CLINICAL_AND_LANDMARKS[bone.id] || (mirrorId ? CLINICAL_AND_LANDMARKS[mirrorId] : null) || {}
    return [
      bone.id,
      {
        latinName: base.latinName,
        subGroup: base.subGroup,
        subGroupName: SUBGROUP_BY_ID.get(base.subGroup)?.name || '',
        aliases: base.aliases,
        articulations: [...articulationSets.get(bone.id)],
        landmarks: extra.landmarks || [],
        landmarksEn: extra.landmarksEn || [],
        clinicalNote: extra.clinicalNote || '',
        clinicalNoteEn: extra.clinicalNoteEn || '',
        clinicalQuestion: CLINICAL_AND_LANDMARKS[bone.id]?.clinicalQuestion || '',
        clinicalQuestionEn: CLINICAL_AND_LANDMARKS[bone.id]?.clinicalQuestionEn || '',
      },
    ]
  })
)

export function getBoneMeta(boneId) {
  return BONE_META_MAP[boneId] || null
}

export function getArticulatingBoneIds(boneId) {
  return BONE_META_MAP[boneId]?.articulations || []
}

// 支持中文名、英文名、拉丁名、别名/缩写与 ID 的综合检索
export function matchesBoneQuery(bone, rawQuery) {
  const q = (rawQuery || '').toLowerCase().trim()
  if (!q) return true
  const meta = BONE_META_MAP[bone.id]
  if (
    bone.nameZh.toLowerCase().includes(q) ||
    bone.nameEn.toLowerCase().includes(q) ||
    bone.id.toLowerCase().includes(q)
  ) {
    return true
  }
  if (!meta) return false
  if (meta.latinName.toLowerCase().includes(q)) return true
  if (meta.aliases.some((alias) => alias.toLowerCase().includes(q))) return true
  return matchesClinicalBoneQuery(bone.id, q)
}

// 构建 3 级解剖层级树（分类 -> 子分组 -> 骨骼数组）
export function buildAnatomyTree(boneList, categories) {
  return categories
    .map((cat) => {
      const catBones = boneList.filter((b) => b.category === cat.id)
      if (!catBones.length) return null
      const subGroups = ANATOMY_SUBGROUPS
        .filter((sg) => sg.category === cat.id)
        .map((sg) => ({
          ...sg,
          bones: catBones.filter((b) => BONE_META_MAP[b.id]?.subGroup === sg.id),
        }))
        .filter((sg) => sg.bones.length > 0)
      return { ...cat, total: catBones.length, subGroups }
    })
    .filter(Boolean)
}

// 关系测验题库（至少有 1 块相邻关节骨的骨骼）
export const RELATION_QUIZ_BONE_IDS = bones
  .filter((b) => (BONE_META_MAP[b.id]?.articulations?.length || 0) >= 1)
  .map((b) => b.id)

// 临床病例测验题库（含无剧透题干的高价值临床骨骼）
export const CLINICAL_QUIZ_BONE_IDS = Object.entries(CLINICAL_AND_LANDMARKS)
  .filter(([, entry]) => Boolean(entry.clinicalQuestion))
  .map(([id]) => id)
