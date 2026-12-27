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
  temporal_l: {
    origins: [
      { nameZh: '二腹肌后腹（乳突切迹）与茎突舌骨肌', nameEn: 'Digastric posterior belly (mastoid notch) & stylohyoid', muscleKey: 'neck_muscles_l' },
    ],
    insertions: [
      { nameZh: '胸锁乳突肌（乳突外侧面）', nameEn: 'Sternocleidomastoid (lateral mastoid process)', muscleKey: 'neck_muscles_l' },
    ],
  },
  mandible: {
    origins: [
      { nameZh: '下颌舌骨肌、颏舌骨肌与二腹肌前腹', nameEn: 'Mylohyoid, geniohyoid & anterior belly of digastric', muscleKey: 'neck_muscles_l' },
    ],
    insertions: [],
  },
  hyoid: {
    origins: [
      { nameZh: '舌骨上肌群附着（协助抬高喉/吞咽）', nameEn: 'Suprahyoid attachments (elevate larynx in swallowing)', muscleKey: 'neck_muscles_l' },
    ],
    insertions: [
      { nameZh: '舌骨下肌群（胸骨舌骨肌、肩胛舌骨肌、甲状舌骨肌）', nameEn: 'Infrahyoid strap muscles (sternohyoid, omohyoid, thyrohyoid)', muscleKey: 'neck_muscles_l' },
    ],
  },
  c1_atlas: {
    origins: [
      { nameZh: '头下斜肌、头上斜肌与头后小直肌', nameEn: 'Suboccipital muscles (obliquus capitis & rectus capitis posterior minor)', muscleKey: 'back_muscles_l' },
      { nameZh: '头长肌/头前直肌（颈前深肌）', nameEn: 'Rectus capitis anterior & lateralis', muscleKey: 'neck_muscles_l' },
    ],
    insertions: [],
  },
  c2_axis: {
    origins: [
      { nameZh: '头下斜肌与头后大直肌（棘突）', nameEn: 'Obliquus capitis inferior & rectus capitis posterior major', muscleKey: 'back_muscles_l' },
    ],
    insertions: [
      { nameZh: '中斜角肌与颈夹肌/竖脊肌上束', nameEn: 'Middle scalene & deep cervical extensors', muscleKey: 'neck_muscles_l' },
    ],
  },
  c7: {
    origins: [
      { nameZh: '斜方肌下部与项韧带附着', nameEn: 'Trapezius & ligamentum nuchae', muscleKey: 'trapezius_l' },
      { nameZh: '菱形肌与竖脊肌颈段', nameEn: 'Rhomboids & cervical erector spinae', muscleKey: 'back_muscles_l' },
    ],
    insertions: [
      { nameZh: '颈长肌与斜角肌', nameEn: 'Longus colli & scalenes', muscleKey: 'neck_muscles_l' },
    ],
  },
  t12: {
    origins: [
      { nameZh: '膈肌脚（T12–L2/L3 椎体前外侧）', nameEn: 'Diaphragmatic crura (anterolateral vertebral body)', muscleKey: 'diaphragm' },
      { nameZh: '竖脊肌与背阔肌下部腱膜', nameEn: 'Erector spinae & thoracolumbar fascia / latissimus', muscleKey: 'back_muscles_l' },
    ],
    insertions: [],
  },
  l1: {
    origins: [
      { nameZh: '膈肌左/右脚（椎体及椎间盘）', nameEn: 'Diaphragmatic crura (body & disc)', muscleKey: 'diaphragm' },
      { nameZh: '腰大肌（椎体及横突）', nameEn: 'Psoas major (body & transverse process)', muscleKey: 'iliopsoas_l' },
      { nameZh: '竖脊肌与腰方肌', nameEn: 'Erector spinae & quadratus lumborum', muscleKey: 'back_muscles_l' },
    ],
    insertions: [],
  },
  l2: {
    origins: [
      { nameZh: '膈肌脚（右侧可下达 L3）', nameEn: 'Diaphragmatic crura (right crus extends to L3)', muscleKey: 'diaphragm' },
      { nameZh: '腰大肌（L1–L5）', nameEn: 'Psoas major (L1–L5)', muscleKey: 'iliopsoas_l' },
      { nameZh: '竖脊肌与腰方肌', nameEn: 'Erector spinae & quadratus lumborum', muscleKey: 'back_muscles_l' },
    ],
    insertions: [],
  },
  l3: {
    origins: [
      { nameZh: '腰大肌（L1–L5）', nameEn: 'Psoas major (L1–L5)', muscleKey: 'iliopsoas_l' },
      { nameZh: '竖脊肌与多裂肌', nameEn: 'Erector spinae & multifidus', muscleKey: 'back_muscles_l' },
    ],
    insertions: [],
  },
  coccyx: {
    origins: [
      { nameZh: '臀大肌最下部纤维（尾骨外侧缘）', nameEn: 'Gluteus maximus (lower fibers, lateral border)', muscleKey: 'gluteal_l' },
    ],
    insertions: [
      { nameZh: '肛提肌/尾骨肌（盆底承托肌群）', nameEn: 'Levator ani & coccygeus (pelvic floor)', muscleKey: 'pelvic_floor' },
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
  pisiform_l: {
    origins: [
      { nameZh: '小指展肌（豆骨掌侧）', nameEn: 'Abductor digiti minimi', muscleKey: 'hand_muscles_l' },
    ],
    insertions: [
      { nameZh: '尺侧腕屈肌（经豌豆骨至第 5 掌骨底）', nameEn: 'Flexor carpi ulnaris (via pisiform)', muscleKey: 'forearm_muscles_l' },
    ],
  },
  hamate_l: {
    origins: [
      { nameZh: '小指短屈肌与小指对掌肌（钩骨钩）', nameEn: 'Flexor & opponens digiti minimi (hook of hamate)', muscleKey: 'hand_muscles_l' },
    ],
    insertions: [],
  },
  scaphoid_l: {
    origins: [
      { nameZh: '拇短展肌部分纤维（舟骨结节）', nameEn: 'Abductor pollicis brevis (scaphoid tubercle)', muscleKey: 'hand_muscles_l' },
    ],
    insertions: [],
  },
  trapezium_l: {
    origins: [
      { nameZh: '拇短展肌、拇短屈肌与拇对掌肌（大多角骨结节）', nameEn: 'Thenar muscles (tubercle of trapezium)', muscleKey: 'hand_muscles_l' },
    ],
    insertions: [],
  },
  mc1_l: {
    origins: [
      { nameZh: '第一背侧骨间肌', nameEn: '1st dorsal interosseous', muscleKey: 'hand_muscles_l' },
    ],
    insertions: [
      { nameZh: '拇长展肌（第 1 掌骨底）', nameEn: 'Abductor pollicis longus (base)', muscleKey: 'forearm_muscles_l' },
      { nameZh: '拇对掌肌（第 1 掌骨外侧缘）', nameEn: 'Opponens pollicis (radial border)', muscleKey: 'hand_muscles_l' },
    ],
  },
  mc3_l: {
    origins: [
      { nameZh: '拇收肌横头（第 3 掌骨干掌面）', nameEn: 'Adductor pollicis transverse head', muscleKey: 'hand_muscles_l' },
    ],
    insertions: [
      { nameZh: '桡侧腕短伸肌（第 3 掌骨底背面）', nameEn: 'Extensor carpi radialis brevis (base)', muscleKey: 'forearm_muscles_l' },
    ],
  },
  mc5_l: {
    origins: [
      { nameZh: '骨间肌（掌骨间隙）', nameEn: 'Interossei', muscleKey: 'hand_muscles_l' },
    ],
    insertions: [
      { nameZh: '尺侧腕伸肌（第 5 掌骨底）', nameEn: 'Extensor carpi ulnaris (base)', muscleKey: 'forearm_muscles_l' },
      { nameZh: '小指对掌肌（第 5 掌骨内侧缘）', nameEn: 'Opponens digiti minimi (ulnar border)', muscleKey: 'hand_muscles_l' },
    ],
  },
  dp_thumb_l: {
    origins: [],
    insertions: [
      { nameZh: '拇长屈肌（掌面）与拇长伸肌（背面）', nameEn: 'Flexor pollicis longus & extensor pollicis longus', muscleKey: 'forearm_muscles_l' },
    ],
  },
  navicular_l: {
    origins: [],
    insertions: [
      { nameZh: '胫骨后肌主止点（舟骨粗隆）', nameEn: 'Tibialis posterior main insertion (tuberosity)', muscleKey: 'calf_l' },
    ],
  },
  cuneiform_med_l: {
    origins: [],
    insertions: [
      { nameZh: '胫骨前肌与腓骨长肌（内/底面）', nameEn: 'Tibialis anterior & fibularis longus', muscleKey: 'shin_muscles_l' },
    ],
  },
  cuboid_l: {
    origins: [
      { nameZh: '拇短屈肌部分起点（骰骨足底）', nameEn: 'Flexor hallucis brevis (partial)', muscleKey: 'foot_muscles_l' },
    ],
    insertions: [],
  },
  mt1_l: {
    origins: [
      { nameZh: '第一背侧骨间肌', nameEn: '1st dorsal interosseous', muscleKey: 'foot_muscles_l' },
    ],
    insertions: [
      { nameZh: '胫骨前肌（第 1 跖骨底内侧）', nameEn: 'Tibialis anterior (medial base)', muscleKey: 'shin_muscles_l' },
      { nameZh: '腓骨长肌（第 1 跖骨底足底外侧）', nameEn: 'Fibularis longus (plantar lateral base)', muscleKey: 'calf_l' },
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
  trapezius: ['occipital', 'c7', 'clavicle', 'scapula'],
  upper_arm_muscles: ['scapula', 'humerus', 'radius', 'ulna'],
  forearm_muscles: ['humerus', 'radius', 'ulna', 'pisiform', 'mc1', 'mc3', 'mc5', 'dp_thumb'],
  hand_muscles: ['pisiform', 'hamate', 'scaphoid', 'trapezium', 'mc1', 'mc3', 'mc5'],
  chest_muscles: ['clavicle', 'sternum', 'humerus', 'rib_2'],
  diaphragm: ['sternum', 't12', 'l1', 'l2', 'rib_7'],
  abdominal_muscles: ['sternum', 'rib_7', 'hip'],
  neck_muscles: ['occipital', 'temporal', 'mandible', 'hyoid', 'c1_atlas', 'c2_axis', 'clavicle', 'sternum', 'rib_1'],
  pelvic_floor: ['coccyx'],
  gluteal: ['hip', 'sacrum', 'coccyx', 'femur'],
  iliopsoas: ['l1', 'l2', 'l3', 'l4', 'l5', 'hip', 'femur'],
  quadriceps: ['hip', 'femur', 'patella', 'tibia'],
  hamstrings: ['hip', 'femur', 'tibia', 'fibula'],
  adductors: ['hip', 'femur'],
  calf: ['femur', 'tibia', 'fibula', 'calcaneus', 'navicular', 'mt1'],
  shin_muscles: ['tibia', 'fibula', 'cuneiform_med', 'mt1', 'mt5'],
  back_muscles: ['c1_atlas', 'c2_axis', 'c7', 't12', 'l1', 'l2', 'l3', 'l4', 'l5', 'sacrum', 'rib_12'],
  intercostals: ['rib_1', 'rib_2', 'rib_7', 'rib_12'],
  foot_muscles: ['calcaneus', 'cuboid', 'mt1', 'mt5'],
}

// 第 2–12 肋骨共用按解剖分区推导的附着点，保持精简不冗余
function buildRibAttachment(num, side) {
  const m = (k) => mirrorMuscleKey(k, side)
  if (num <= 6) {
    return {
      origins: [
        { nameZh: `肋间肌（第 ${num} 肋间隙）`, nameEn: `Intercostals (${num}th intercostal space)`, muscleKey: m('intercostals_l') },
        { nameZh: '胸大肌/胸小肌肋部', nameEn: 'Pectoralis major / minor (costal slips)', muscleKey: m('chest_muscles_l') },
      ],
      insertions: [
        { nameZh: `肋间肌（上位第 ${num - 1} 肋间隙）`, nameEn: `Intercostals (space above)`, muscleKey: m('intercostals_l') },
      ],
    }
  }
  if (num <= 10) {
    return {
      origins: [
        { nameZh: '膈肌肋部（肋弓内面）', nameEn: 'Diaphragm (costal margin)', muscleKey: 'diaphragm' },
        { nameZh: `肋间肌（第 ${num} 肋间隙）`, nameEn: `Intercostals (${num}th intercostal space)`, muscleKey: m('intercostals_l') },
      ],
      insertions: [
        { nameZh: '腹直肌/腹外斜肌（下位肋骨与肋软骨）', nameEn: 'Rectus abdominis & external oblique', muscleKey: 'abdominal_muscles' },
      ],
    }
  }
  return {
    origins: [
      { nameZh: '膈肌肋部与腰方肌/背阔肌附着', nameEn: 'Diaphragm costal slips & deep back/QL attachments', muscleKey: 'diaphragm' },
      { nameZh: '背阔肌/竖脊肌下束（浮肋）', nameEn: 'Latissimus dorsi & erector spinae (floating ribs)', muscleKey: m('back_muscles_l') },
    ],
    insertions: [
      { nameZh: '肋间肌（第 10/11 肋间隙）', nameEn: 'Intercostal muscles', muscleKey: m('intercostals_l') },
    ],
  }
}

function mirrorMuscleKey(key, side) {
  if (!key || side !== 'r') return key
  return key.endsWith('_l') ? `${key.slice(0, -2)}_r` : key
}

export function getMuscleAttachments(boneId) {
  if (!boneId) return null
  if (CORE_MUSCLE_ATTACHMENTS[boneId]) return CORE_MUSCLE_ATTACHMENTS[boneId]
  const ribMatch = boneId.match(/^rib_(l|r)(\d+)$/)
  if (ribMatch) {
    const num = Number(ribMatch[2])
    if (num >= 2 && num <= 12) return buildRibAttachment(num, ribMatch[1])
  }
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
  const midline = new Set(['occipital', 'mandible', 'hyoid', 'c1_atlas', 'c2_axis', 'c7', 't12', 'l1', 'l2', 'l3', 'l4', 'l5', 'sacrum', 'coccyx', 'sternum'])
  return list.map((b) => {
    if (midline.has(b)) return b
    if (b.startsWith('rib_')) return `rib_${side}${b.slice(4)}`
    return `${b}_${side}`
  })
}
