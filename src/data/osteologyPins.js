// 核心高频骨性标志 3D 大头针坐标（CT 183 与 BP3D 242 各自经真实 GLB 骨面 Raycaster / nearest_vertex 采样生成）
// 说明：右侧配对骨在运行时自动按 X 轴镜像生成，避免重复数据；未列入骨骼仍保留文字版骨性标志。
import { BP3D_PIN_POSITIONS } from './osteologyPinsBp3d.js'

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
  },
  {
    "id": "clavicle_sternal_l",
    "boneId": "clavicle_l",
    "nameZh": "锁骨胸骨端",
    "nameEn": "Sternal End of Clavicle",
    "descZh": "与胸骨柄锁骨切迹构成胸锁关节，为上肢与躯干唯一骨性连接。",
    "descEn": "Forms the sternoclavicular joint with the manubrium—sole bony link of upper limb to axial skeleton.",
    "pos": [
      0.1437,
      5.0962,
      0.3249
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "clavicle_acromial_l",
    "boneId": "clavicle_l",
    "nameZh": "锁骨肩峰端",
    "nameEn": "Acromial End of Clavicle",
    "descZh": "扁平外侧端，与肩峰构成肩锁关节，摔倒易致肩锁关节脱位。",
    "descEn": "Flattened lateral end forming the acromioclavicular joint with the acromion.",
    "pos": [
      0.6964,
      5.2638,
      0.1092
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "scapula_glenoid_l",
    "boneId": "scapula_l",
    "nameZh": "关节盂",
    "nameEn": "Glenoid Cavity",
    "descZh": "朝向外侧略向前的梨形浅窝，与肱骨头构成盂肱关节，盂唇加深稳定。",
    "descEn": "Shallow pear-shaped fossa articulating with the humeral head at the glenohumeral joint.",
    "pos": [
      0.8335,
      5.2207,
      -0.0457
    ],
    "surface": "raycast"
  },
  {
    "id": "scapula_inf_angle_l",
    "boneId": "scapula_l",
    "nameZh": "肩胛下角",
    "nameEn": "Inferior Angle of Scapula",
    "descZh": "站立双臂下垂时约平对 T7 棘突或第 7 肋间隙，临床背部定位标志。",
    "descEn": "Aligns roughly with the T7 spinous process or 7th intercostal space when arms rest at the sides.",
    "pos": [
      0.3811,
      4.6117,
      -0.3227
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "humerus_surg_neck_l",
    "boneId": "humerus_l",
    "nameZh": "肱骨外科颈",
    "nameEn": "Surgical Neck",
    "descZh": "小结节下方易骨折狭窄处，腋神经与旋肱后动脉紧绕其后外侧。",
    "descEn": "Narrow fracture-prone region encircled posteriorly by the axillary nerve and posterior circumflex humeral artery.",
    "pos": [
      0.8612,
      4.9062,
      0.0679
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "humerus_deltoid_tub_l",
    "boneId": "humerus_l",
    "nameZh": "三角肌粗隆",
    "nameEn": "Deltoid Tuberosity",
    "descZh": "肱骨干中上部外侧 V 形粗糙隆起，为三角肌肌腱止点。",
    "descEn": "V-shaped lateral roughening on the proximal-mid humeral shaft where deltoid inserts.",
    "pos": [
      0.9419,
      4.5211,
      0.0256
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "radius_head_l",
    "boneId": "radius_l",
    "nameZh": "桡骨头",
    "nameEn": "Radial Head",
    "descZh": "圆盘状近端与肱骨小头及尺骨桡切迹相连，实现前臂旋前/旋后。",
    "descEn": "Discoid proximal end articulating with the capitulum and ulna for pronation/supination.",
    "pos": [
      1.1788,
      3.7147,
      -0.0686
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "radius_tuberosity_l",
    "boneId": "radius_l",
    "nameZh": "桡骨粗隆",
    "nameEn": "Radial Tuberosity",
    "descZh": "桡骨颈下方前内侧隆起，肱二头肌肌腱主要止点。",
    "descEn": "Anteromedial prominence distal to the radial neck; primary insertion of biceps brachii.",
    "pos": [
      1.1651,
      3.5471,
      -0.0088
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "ulna_styloid_l",
    "boneId": "ulna_l",
    "nameZh": "尺骨茎突",
    "nameEn": "Ulnar Styloid Process",
    "descZh": "尺骨远端后内侧细小突起，略高于桡骨茎突，三角纤维软骨复合体附着处。",
    "descEn": "Posteromedial distal projection slightly proximal to radial styloid; TFCC anchor.",
    "pos": [
      1.2367,
      2.7714,
      0.0494
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "patella_apex_l",
    "boneId": "patella_l",
    "nameZh": "髌骨尖",
    "nameEn": "Apex of Patella",
    "descZh": "髌骨下端尖突，为髌韧带起点，连接至胫骨粗隆。",
    "descEn": "Inferior pointed pole serving as the origin of the patellar ligament.",
    "pos": [
      0.3081,
      0.5957,
      0.1401
    ],
    "surface": "raycast"
  },
  {
    "id": "tibia_lat_condyle_l",
    "boneId": "tibia_l",
    "nameZh": "胫骨外侧髁",
    "nameEn": "Lateral Condyle of Tibia",
    "descZh": "与股骨外侧髁构成膝外侧间室，下方外侧有关节面连腓骨头。",
    "descEn": "Articulates with lateral femoral condyle; bears facet for the fibular head laterally.",
    "pos": [
      0.5161,
      0.4457,
      -0.0515
    ],
    "surface": "raycast"
  },
  {
    "id": "tibia_med_condyle_l",
    "boneId": "tibia_l",
    "nameZh": "胫骨内侧髁",
    "nameEn": "Medial Condyle of Tibia",
    "descZh": "较大较凹以承接股骨内侧髁，后缘为半膜肌主要止点。",
    "descEn": "Larger concave plateau articulating with medial femoral condyle; semimembranosus attachment posteriorly.",
    "pos": [
      0.1591,
      0.4457,
      -0.08
    ],
    "surface": "raycast"
  },
  {
    "id": "calcaneus_tuberosity_l",
    "boneId": "calcaneus_l",
    "nameZh": "跟骨结节",
    "nameEn": "Calcaneal Tuberosity",
    "descZh": "跟骨后下粗糙突起，后面附着跟腱（Achilles 腱），下面为跖筋膜起点。",
    "descEn": "Posterior-inferior prominence anchoring the Achilles tendon and plantar fascia.",
    "pos": [
      0.184,
      -1.5362,
      -0.2993
    ],
    "surface": "raycast"
  },
  {
    "id": "mt5_tuberosity_l",
    "boneId": "mt5_l",
    "nameZh": "第5跖骨粗隆",
    "nameEn": "Tuberosity of 5th Metatarsal",
    "descZh": "足外侧缘近端易触及骨突，腓骨短肌止点；足内翻撕脱及 Jones 骨折高发区。",
    "descEn": "Palpable lateral base anchoring fibularis brevis; prone to avulsion and Jones fractures.",
    "pos": [
      0.3609,
      -1.704,
      0.09
    ],
    "surface": "nearest_vertex"
  },
  {
    "id": "c7_spinous",
    "boneId": "c7",
    "nameZh": "C7 隆椎棘突",
    "nameEn": "C7 Spinous Process",
    "descZh": "低头时颈根部最显著骨突，临床脊柱节段计数常用起始标志。",
    "descEn": "Most prominent spinous process at the base of the neck; classic vertebral counting landmark.",
    "pos": [
      0.0208,
      5.2607,
      -0.1359
    ],
    "surface": "raycast"
  },
  {
    "id": "hip_psis_l",
    "boneId": "hip_l",
    "nameZh": "髂后上棘 (PSIS)",
    "nameEn": "PSIS",
    "descZh": "对应腰骶部皮肤凹窝（“腰窝”），平对 S2 棘突及硬膜囊下界。",
    "descEn": "Corresponds to the sacral dimples at the S2 level and lower limit of the dural sac.",
    "pos": [
      0.2741,
      3.0394,
      -0.2343
    ],
    "surface": "raycast"
  },
  {
    "id": "cranium_nasion",
    "boneId": "frontal",
    "nameZh": "鼻根点 (Nasion)",
    "nameEn": "Nasion",
    "descZh": "额骨与双侧鼻骨交界凹陷处，颅面测量学关键参考点。",
    "descEn": "Midline depression at the frontonasal suture; key craniometric landmark.",
    "pos": [
      0.0889,
      5.879,
      0.7757
    ],
    "surface": "raycast"
  }
]

export function getPinsForModel(modelMode = 'ct') {
  if (modelMode !== 'bp3d') return OSTEOLOGY_PINS
  return OSTEOLOGY_PINS.map((p) => {
    const bp = BP3D_PIN_POSITIONS[p.id]
    return bp ? { ...p, pos: bp.pos, surface: bp.surface } : p
  })
}

export function getPinsForBone(boneId, modelMode = 'ct') {
  if (!boneId) return []
  const pool = getPinsForModel(modelMode)
  const direct = pool.filter((p) => p.boneId === boneId)
  if (direct.length > 0) return direct
  // 对称右侧骨骼沿世界 X 轴镜像对应左侧标志点
  if (boneId.endsWith('_r')) {
    const leftId = boneId.replace(/_r$/, '_l')
    return pool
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
