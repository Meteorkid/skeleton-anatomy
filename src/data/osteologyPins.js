// 核心高频骨性标志 3D 大头针坐标（通过 Three.js Raycaster 在真实 CT GLB 骨面采样生成）
// 说明：右侧配对骨在运行时自动按 X 轴镜像生成，避免重复数据；未列入骨骼仍保留文字版骨性标志。

export const OSTEOLOGY_PINS = [
  {
    "id": "femur_head_l",
    "boneId": "femur_l",
    "nameZh": "股骨头",
    "nameEn": "Femoral Head",
    "descZh": "与髋臼构成球窝髋关节，主要血供来自旋股内侧动脉。",
    "descEn": "Articulates with acetabulum; mainly supplied by medial circumflex femoral artery.",
    "pos": [
      0.2891,
      2.5849,
      -0.0497
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "femur_neck_l",
    "boneId": "femur_l",
    "nameZh": "股骨颈",
    "nameEn": "Femoral Neck",
    "descZh": "连接股骨头与股骨干的狭窄区，老年骨质疏松骨折高发且易并发头缺血坏死。",
    "descEn": "Narrow bridge prone to fragility fractures and avascular necrosis.",
    "pos": [
      0.3143,
      2.5306,
      -0.0573
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "femur_gt_l",
    "boneId": "femur_l",
    "nameZh": "大转子",
    "nameEn": "Greater Trochanter",
    "descZh": "臀中肌、臀小肌与梨状肌附着点，体表可触及的髋外侧骨性标志。",
    "descEn": "Insertion for gluteus medius/minimus and piriformis; palpable laterally.",
    "pos": [
      0.6647,
      2.4217,
      -0.0998
    ],
    "surface": "raycast"
  },
  {
    "id": "femur_lt_l",
    "boneId": "femur_l",
    "nameZh": "小转子",
    "nameEn": "Lesser Trochanter",
    "descZh": "髂腰肌肌腱止点，位于股骨近端后内侧。",
    "descEn": "Insertion of the iliopsoas tendon on the posteromedial proximal femur.",
    "pos": [
      0.4239,
      2.3071,
      -0.1502
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "femur_lat_condyle_l",
    "boneId": "femur_l",
    "nameZh": "股骨外侧髁",
    "nameEn": "Lateral Condyle",
    "descZh": "与胫骨外侧髁及髌骨构成膝关节，外侧为外侧副韧带止点。",
    "descEn": "Forms lateral compartment of knee joint.",
    "pos": [
      0.5028,
      0.6488,
      -0.0752
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "femur_med_condyle_l",
    "boneId": "femur_l",
    "nameZh": "股骨内侧髁",
    "nameEn": "Medial Condyle",
    "descZh": "承担膝关节较多负荷，其上方内收肌结节为大收肌腱止点。",
    "descEn": "Bears major knee load; medial epicondyle anchors MCL.",
    "pos": [
      0.2313,
      0.6443,
      0.0326
    ],
    "surface": "raycast"
  },
  {
    "id": "humerus_head_l",
    "boneId": "humerus_l",
    "nameZh": "肱骨头",
    "nameEn": "Humeral Head",
    "descZh": "朝向内上后方与肩胛骨关节盂构成盂肱关节，活动度全身最大。",
    "descEn": "Articulates with glenoid cavity to form the mobile glenohumeral joint.",
    "pos": [
      0.6278,
      5.0929,
      0.0549
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "humerus_gt_l",
    "boneId": "humerus_l",
    "nameZh": "肱骨大结节",
    "nameEn": "Greater Tubercle",
    "descZh": "冈上肌、冈下肌与小圆肌（肩袖三肌）附着处，腋神经紧贴外科颈。",
    "descEn": "Insertion of supraspinatus, infraspinatus, and teres minor.",
    "pos": [
      0.8741,
      5.0792,
      0.0796
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "humerus_lat_epi_l",
    "boneId": "humerus_l",
    "nameZh": "肱骨外上髁",
    "nameEn": "Lateral Epicondyle",
    "descZh": "前臂伸肌总腱起点，“网球肘”好发压痛点。",
    "descEn": "Common extensor origin; site of lateral epicondylitis (tennis elbow).",
    "pos": [
      1.0854,
      3.7615,
      -0.0186
    ],
    "surface": "raycast"
  },
  {
    "id": "humerus_med_epi_l",
    "boneId": "humerus_l",
    "nameZh": "肱骨内上髁",
    "nameEn": "Medial Epicondyle",
    "descZh": "前臂屈肌总腱起点，后方尺神经沟内走形尺神经（“麻筋”），“高尔夫球肘”好发处。",
    "descEn": "Common flexor origin; ulnar nerve passes posteriorly.",
    "pos": [
      0.8575,
      3.7615,
      -0.0738
    ],
    "surface": "raycast"
  },
  {
    "id": "tibia_tuberosity_l",
    "boneId": "tibia_l",
    "nameZh": "胫骨粗隆",
    "nameEn": "Tibial Tuberosity",
    "descZh": "髌韧带止点，青少年好发骨骺炎（Osgood-Schlatter 病）。",
    "descEn": "Insertion of patellar ligament; site of Osgood-Schlatter disease.",
    "pos": [
      0.29,
      0.2935,
      0.0037
    ],
    "surface": "raycast"
  },
  {
    "id": "tibia_med_malleolus_l",
    "boneId": "tibia_l",
    "nameZh": "内踝",
    "nameEn": "Medial Malleolus",
    "descZh": "胫骨远端内侧突出，参与构成踝穴并附着三角韧带。",
    "descEn": "Forms medial wall of ankle mortise; anchors deltoid ligament.",
    "pos": [
      0.1064,
      -1.2661,
      -0.0752
    ],
    "surface": "raycast"
  },
  {
    "id": "fibula_head_l",
    "boneId": "fibula_l",
    "nameZh": "腓骨头",
    "nameEn": "Fibular Head",
    "descZh": "外侧皮下可触及，腓总神经紧绕腓骨颈走形，压迫易致垂足。",
    "descEn": "Palpable laterally; common fibular nerve wraps around neck.",
    "pos": [
      0.5205,
      0.369,
      -0.121
    ],
    "surface": "raycast"
  },
  {
    "id": "fibula_lat_malleolus_l",
    "boneId": "fibula_l",
    "nameZh": "外踝",
    "nameEn": "Lateral Malleolus",
    "descZh": "腓骨远端较内踝更低更靠后，踝外侧副韧带重要附着点。",
    "descEn": "Extends lower and more posteriorly than medial malleolus.",
    "pos": [
      0.3344,
      -1.3659,
      -0.1301
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "ulna_olecranon_l",
    "boneId": "ulna_l",
    "nameZh": "尺骨鹰嘴",
    "nameEn": "Olecranon",
    "descZh": "肱三头肌腱止点，构成肘后最突出的骨性标志。",
    "descEn": "Insertion of triceps brachii tendon; posterior point of elbow.",
    "pos": [
      1.0526,
      3.7852,
      -0.173
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "radius_styloid_l",
    "boneId": "radius_l",
    "nameZh": "桡骨茎突",
    "nameEn": "Radial Styloid Process",
    "descZh": "比尺骨茎突低约 1–1.5 cm；Colles 骨折时可见“餐叉样畸形”。",
    "descEn": "Projects distal to ulnar styloid; displaced in Colles fracture.",
    "pos": [
      1.52,
      2.5891,
      0.1353
    ],
    "surface": "raycast"
  },
  {
    "id": "scapula_acromion_l",
    "boneId": "scapula_l",
    "nameZh": "肩峰",
    "nameEn": "Acromion",
    "descZh": "肩胛冈向外上方延续，与锁骨构成肩锁关节。",
    "descEn": "Forms acromioclavicular joint with clavicle; roof of shoulder.",
    "pos": [
      0.7771,
      5.2758,
      -0.0186
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "scapula_coracoid_l",
    "boneId": "scapula_l",
    "nameZh": "喙突",
    "nameEn": "Coracoid Process",
    "descZh": "肱二头肌短头、喙肱肌及胸小肌附着点，朝向前外侧。",
    "descEn": "Origin of short head of biceps and coracobrachialis; insertion of pectoralis minor.",
    "pos": [
      0.7396,
      5.272,
      0.0757
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "scapula_spine_l",
    "boneId": "scapula_l",
    "nameZh": "肩胛冈",
    "nameEn": "Spine of Scapula",
    "descZh": "斜向横贯肩胛骨背面，内侧端平对 T3 棘突。",
    "descEn": "Divides dorsal scapula into supraspinous and infraspinous fossae (T3 level).",
    "pos": [
      0.4849,
      5.1378,
      -0.2669
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "sternum_manubrium",
    "boneId": "sternum",
    "nameZh": "胸骨柄",
    "nameEn": "Manubrium",
    "descZh": "胸骨上部梯形结构，上缘为颈静脉切迹（平对 T2–T3 间盘）。",
    "descEn": "Superior sternum; jugular notch aligns with T2–T3 intervertebral disc.",
    "pos": [
      0.0187,
      4.933,
      0.4181
    ],
    "surface": "raycast"
  },
  {
    "id": "sternum_angle",
    "boneId": "sternum",
    "nameZh": "胸骨角 (Louis 角)",
    "nameEn": "Sternal Angle",
    "descZh": "平对第 2 肋软骨与 T4–T5 间盘，临床计数肋骨和定位气管分叉的关键标志。",
    "descEn": "Marks 2nd costal cartilage & T4–T5 disc; key rib-counting landmark.",
    "pos": [
      0.0187,
      4.7923,
      0.4839
    ],
    "surface": "raycast"
  },
  {
    "id": "sternum_xiphoid",
    "boneId": "sternum",
    "nameZh": "剑突",
    "nameEn": "Xiphoid Process",
    "descZh": "胸骨最下端薄片（约平对 T9–T10），心肺复苏按压时应避开以防肝破裂。",
    "descEn": "Inferior tip (~T9–T10); avoid during CPR compressions.",
    "pos": [
      0.0187,
      4.3776,
      0.5272
    ],
    "surface": "raycast"
  },
  {
    "id": "hip_iliac_crest_l",
    "boneId": "hip_l",
    "nameZh": "髂嵴",
    "nameEn": "Iliac Crest",
    "descZh": "两侧髂嵴最高点连线平对 L4 棘突，腰椎穿刺定位标志。",
    "descEn": "Intercristal line aligns with L4; landmark for lumbar puncture.",
    "pos": [
      0.3415,
      3.0535,
      -0.1151
    ],
    "surface": "raycast"
  },
  {
    "id": "hip_asis_l",
    "boneId": "hip_l",
    "nameZh": "髂前上棘 (ASIS)",
    "nameEn": "ASIS",
    "descZh": "腹股沟韧带外侧端与缝匠肌起点，体表易触及。",
    "descEn": "Lateral anchor of inguinal ligament and origin of sartorius.",
    "pos": [
      0.5252,
      2.992,
      0.2258
    ],
    "surface": "raycast"
  },
  {
    "id": "hip_ischial_tub_l",
    "boneId": "hip_l",
    "nameZh": "坐骨结节",
    "nameEn": "Ischial Tuberosity",
    "descZh": "坐位主要负重骨点，亦为腘绳肌共同起点。",
    "descEn": "Weight-bearing bone when seated; common hamstring origin.",
    "pos": [
      0.3224,
      2.4228,
      -0.2497
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "hip_pubis_l",
    "boneId": "hip_l",
    "nameZh": "耻骨联合面",
    "nameEn": "Pubic Symphysis",
    "descZh": "两侧耻骨经纤维软骨盘相连，骨盆前环关键稳定结构。",
    "descEn": "Midline fibrocartilage joint uniting left and right pubic bones.",
    "pos": [
      0.1164,
      2.4987,
      0.1928
    ],
    "surface": "raycast"
  },
  {
    "id": "cranium_glabella",
    "boneId": "frontal",
    "nameZh": "眉间",
    "nameEn": "Glabella",
    "descZh": "两侧眉弓之间的平滑微隆区，鼻根上方。",
    "descEn": "Smooth prominence between superciliary arches above nasion.",
    "pos": [
      0.0889,
      6.0005,
      0.794
    ],
    "surface": "raycast"
  },
  {
    "id": "cranium_pterion_l",
    "boneId": "parietal_l",
    "nameZh": "翼点 (Pterion)",
    "nameEn": "Pterion",
    "descZh": "额、顶、颞、蝶四骨交汇处，骨质最薄，深面走形脑膜中动脉前支（硬膜外血肿高危）。",
    "descEn": "H-shaped suture junction; thinnest skull area overlying middle meningeal artery.",
    "pos": [
      0.3793,
      6.0005,
      0.5108
    ],
    "surface": "raycast"
  },
  {
    "id": "cranium_mastoid_l",
    "boneId": "temporal_l",
    "nameZh": "乳突",
    "nameEn": "Mastoid Process",
    "descZh": "颞骨后下方锥形隆起，胸锁乳突肌止点，内含乳突气房。",
    "descEn": "Conical projection behind ear; sternocleidomastoid insertion.",
    "pos": [
      0.3321,
      5.718,
      0.2482
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "cranium_eop",
    "boneId": "occipital",
    "nameZh": "枕外隆凸",
    "nameEn": "External Occipital Protuberance",
    "descZh": "枕骨鳞部中央隆起，项韧带与斜方肌上端附着点。",
    "descEn": "Midline posterior bump; nuchal ligament and trapezius attachment.",
    "pos": [
      0.0889,
      5.879,
      -0.0288
    ],
    "surface": "raycast"
  },
  {
    "id": "mandible_mental",
    "boneId": "mandible",
    "nameZh": "颏隆凸",
    "nameEn": "Mental Protuberance",
    "descZh": "下颌骨前正中标志性三角隆起（下巴顶点）。",
    "descEn": "Anterior midline triangular prominence forming the chin.",
    "pos": [
      0.1012,
      5.3837,
      0.6601
    ],
    "surface": "raycast"
  },
  {
    "id": "mandible_angle_l",
    "boneId": "mandible",
    "nameZh": "下颌角",
    "nameEn": "Mandibular Angle",
    "descZh": "下颌体与下颌支后缘交界，咬肌止点，体表明显可触及。",
    "descEn": "Junction of mandibular body and ramus; masseter insertion.",
    "pos": [
      0.2811,
      5.4731,
      0.4908
    ],
    "surface": "raycast"
  },
  {
    "id": "sacrum_promontory",
    "boneId": "sacrum",
    "nameZh": "骶岬",
    "nameEn": "Sacral Promontory",
    "descZh": "S1 椎体前缘最突出处，骨盆上口后界与产科径线测量标志。",
    "descEn": "Anterior lip of S1; key obstetric pelvic inlet landmark.",
    "pos": [
      0.0284,
      3.1051,
      -0.1144
    ],
    "surface": "raycast"
  }
]

export function getPinsForBone(boneId) {
  if (!boneId) return []
  const direct = OSTEOLOGY_PINS.filter((p) => p.boneId === boneId)
  if (direct.length > 0) return direct
  // 对称右侧骨骼沿世界 X 轴镜像对应左侧标志点
  if (boneId.endsWith('_r')) {
    const leftId = boneId.replace(/_r$/, '_l')
    return OSTEOLOGY_PINS
      .filter((p) => p.boneId === leftId)
      .map((p) => ({
        ...p,
        id: p.id.replace(/_l$/, '_r'),
        boneId,
        pos: [-p.pos[0], p.pos[1], p.pos[2]],
      }))
  }
  return []
}
