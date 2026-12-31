// 医学生 / 医师专用结构化临床速查库（双语教科书摘要；严禁虚构编号或未验证数据）
// 包含：1) 核心骨骼经典骨折/易损神经血管/体表影像标志  2) 重点内脏血管神经临床与影像要点
//       3) 骨科/放射学正常角度参考值              4) 横断面 CT 快捷层位（对应 CLIP_BOUNDS.y ∈ [-1.92, 6.45]）

const BONE_CLINICAL_PROFILES = {
  temporal_l: {
    fracturesZh: '颞骨纵行骨折（鼓膜破裂、传导性聋、面神经延迟麻痹）；横行骨折（感音神经性聋、眩晕、面瘫更常见）；翼点骨折。',
    fracturesEn: 'Longitudinal (conductive loss, TM rupture) vs. transverse (SNHL, vertigo, higher CN VII palsy risk); pterion fracture.',
    atRiskZh: '脑膜中动脉前支（硬膜外血肿）、面神经 (CN VII)、前庭蜗神经 (CN VIII)、乙状窦。',
    atRiskEn: 'Middle meningeal artery (epidural hematoma), facial nerve (CN VII), CN VIII, sigmoid sinus.',
    examZh: 'Battle 征（乳突后瘀斑提示颅中/后窝底骨折）；外耳道血性耳漏查 β₂-转铁蛋白鉴别脑脊液漏。',
    examEn: 'Battle sign (mastoid ecchymosis); test bloody otorrhea for β₂-transferrin to rule out CSF leak.',
  },
  occipital: {
    fracturesZh: '枕骨髁骨折（高能量轴向暴力）；枕骨鳞部线性骨折跨越横窦。',
    fracturesEn: 'Occipital condyle fracture (high-energy axial load); squamous fracture crossing transverse sinus.',
    atRiskZh: '横窦/窦汇、延髓与小脑扁桃体、舌下神经 (CN XII)、椎动脉。',
    atRiskEn: 'Transverse sinus/confluence, brainstem & cerebellar tonsils, CN XII, vertebral artery.',
    examZh: '枕外隆凸（Inion）为后颅窝定位基准；脑疝时警惕 Cushing 三联征（高血压、心动过缓、呼吸不规则）。',
    examEn: 'Inion marks posterior fossa; monitor Cushing triad (HTN, bradycardia, irregular respirations) in herniation.',
  },
  sphenoid: {
    fracturesZh: '蝶窦壁骨折（常伴颅中窝骨折与气颅）；视神经管骨折。',
    fracturesEn: 'Sphenoid sinus fracture (pneumocephalus, middle fossa fracture); optic canal fracture.',
    atRiskZh: '视交叉（双颞侧偏盲）、海绵窦（CN III/IV/V₁/V₂/VI 与颈内动脉）、脑膜中动脉（棘孔）。',
    atRiskEn: 'Optic chiasm (bitemporal hemianopia), cavernous sinus (CN III/IV/V₁/V₂/VI, ICA), MMA (foramen spinosum).',
    examZh: 'CT 见蝶窦气-液平面高度提示颅底骨折；海绵窦血栓首发常为外展神经 (CN VI) 麻痹。',
    examEn: 'Sphenoid sinus air-fluid level suggests skull base fracture; CN VI palsy is often the earliest cavernous sinus sign.',
  },
  ethmoid: {
    fracturesZh: '筛板骨折（前颅窝）；眶内壁（纸样板）爆裂骨折致眼球内陷/皮下气肿。',
    fracturesEn: 'Cribriform plate fracture (anterior fossa); lamina papyracea blowout fracture.',
    atRiskZh: '嗅神经丝 (CN I)、筛前/后动脉、内直肌嵌顿。',
    atRiskEn: 'Olfactory filaments (CN I), anterior/posterior ethmoidal arteries, medial rectus entrapment.',
    examZh: '熊猫眼征（眶周瘀斑）+ 清水样鼻漏（晕环征 / β₂-转铁蛋白阳性）。',
    examEn: 'Raccoon eyes + clear rhinorrhea (halo sign / β₂-transferrin positive).',
  },
  mandible: {
    fracturesZh: '好发于下颌角、颏孔区、髁突颈（多为“双处骨折环”）；双侧颏部骨折可致舌后坠窒息。',
    fracturesEn: 'Angle, parasymphysis/body, and condylar neck ("ring rule" → check for second fracture).',
    atRiskZh: '下牙槽神经 (V3)、颏神经、面神经下颌缘支、颞浅/上颌动脉。',
    atRiskEn: 'Inferior alveolar nerve (V3), mental nerve, marginal mandibular branch of CN VII.',
    examZh: '查咬合关系错位、开口度受限（牙关紧闭）及下唇麻木；全景片/CT 必查双侧。',
    examEn: 'Assess malocclusion, trismus, and lower lip paresthesia; always inspect both sides on CT/panorex.',
  },
  c1_atlas: {
    fracturesZh: 'Jefferson 爆裂骨折（轴向垂直载荷，前后弓同时骨折，横韧带断裂评估稳定性）。',
    fracturesEn: 'Jefferson burst fracture (axial load fracturing anterior/posterior arches).',
    atRiskZh: '椎动脉（穿行椎动脉沟）、寰枢横韧带、延髓上颈段脊髓。',
    atRiskEn: 'Vertebral artery, transverse ligament of atlas, cervicomedullary junction.',
    examZh: '张口正位片测量双侧侧块外移总和 > 6.9 mm（Spence 规则）提示横韧带不稳定。',
    examEn: 'Open-mouth odontoid view: combined lateral mass overhang > 6.9 mm (Spence rule) suggests instability.',
  },
  c2_axis: {
    fracturesZh: 'Hangman 骨折（双侧椎弓峡部，过伸过牵）；齿状突骨折（Anderson-D’Alonzo I–III 型，II 型骨不连风险高）。',
    fracturesEn: 'Hangman fracture (pars interarticularis); odontoid/dens fracture (Anderson-D’Alonzo I–III; type II high nonunion).',
    atRiskZh: '高颈髓（呼吸骤停风险）、椎动脉 (V3 段)。',
    atRiskEn: 'Upper cervical cord (respiratory arrest risk), vertebral artery.',
    examZh: '寰齿前间隙 (ADI) 成人 > 3 mm 提示寰枢不稳定（类风湿关节炎/Down 综合征警惕）。',
    examEn: 'Atlantodental interval (ADI) > 3 mm in adults indicates instability (RA, Down syndrome).',
  },
  c7: {
    fracturesZh: '铲土工骨折（Clay-shoveler，棘突撕脱，稳定性骨折）。',
    fracturesEn: 'Clay-shoveler fracture (stable avulsion of spinous process).',
    atRiskZh: 'C8 神经根（经 C7–T1 椎间孔穿出）。',
    atRiskEn: 'C8 nerve root (exits below C7 pedicle via C7–T1 foramen).',
    examZh: '颈椎侧位片须完整显影至 C7–T1 交界，避免漏诊低颈椎脱位。',
    examEn: 'Lateral C-spine film/CT must clear through C7–T1 junction to avoid missed subluxation.',
  },
  l4: {
    fracturesZh: '骨质疏松压缩骨折（前柱楔形）；高能量爆裂骨折（后壁骨块入椎管）。',
    fracturesEn: 'Osteoporotic compression fracture; burst fracture (retropulsion into canal).',
    atRiskZh: '马尾神经丛、L4/L5 神经根（L4–L5 突出常压迫行走根 L5）。',
    atRiskEn: 'Cauda equina; L4–L5 posterolateral disc herniation typically compresses traversing L5 root.',
    examZh: '双侧髂嵴最高点连线（Tuffier 线）通常位于 L4 棘突或 L4–L5 间隙，腰穿常规进针节段。',
    examEn: 'Tuffier line (iliac crests) crosses L4 / L4–L5 interspace — standard lumbar puncture landmark.',
  },
  l5: {
    fracturesZh: '峡部裂与峡部型腰椎滑脱（Meyerding I–IV 度）；L5–S1 椎间盘突出。',
    fracturesEn: 'Pars interarticularis defect (spondylolysis/spondylolisthesis); L5–S1 disc herniation.',
    atRiskZh: 'S1 神经根（L5–S1 突出常见，踝反射减弱、跖屈无力）。',
    atRiskEn: 'S1 nerve root (diminished Achilles reflex, weak plantarflexion).',
    examZh: '斜位片见“苏格兰梗犬颈圈断离”（Scottie dog collar）；直腿抬高试验 (SLR) 评估坐骨神经牵拉。',
    examEn: 'Oblique radiograph "Scottie dog collar" sign; assess straight-leg raise (SLR).',
  },
  sacrum: {
    fracturesZh: 'Denis I–III 区骨折（I 翼部，II 骶孔，III 中央骶管—神经损伤率最高）。',
    fracturesEn: 'Denis zones I (ala), II (foramina), III (central canal — highest neuro deficit).',
    atRiskZh: '骶神经根 S1–S4（S2–S4 受损致马尾/大小便障碍）、髂内动静脉。',
    atRiskEn: 'S1–S4 roots (saddle anesthesia, bowel/bladder dysfunction), internal iliac vessels.',
    examZh: '双侧骶角之间为骶管裂孔；直肠指诊排查隐匿性开放性骨盆骨折与括约肌张力。',
    examEn: 'Sacral hiatus lies between sacral cornua; DRE checks rectal tone and occult open injury.',
  },
  sternum: {
    fracturesZh: '方向盘撞击致胸骨体横行骨折（合并心脏钝挫伤风险高）。',
    fracturesEn: 'Seatbelt/steering-wheel sternal fracture (evaluate for blunt cardiac injury).',
    atRiskZh: '心脏右心室（紧贴胸骨后）、主动脉弓、胸廓内动脉。',
    atRiskEn: 'Right ventricle, aortic arch, internal thoracic arteries.',
    examZh: '胸骨角（Louis 角，T4–T5）平第 2 肋软骨；外伤建议查心电图 + 肌钙蛋白排除心肌挫伤。',
    examEn: 'Sternal angle (T4–T5) aligns with 2nd costal cartilage; obtain ECG + troponin after sternal trauma.',
  },
  rib_l1: {
    fracturesZh: '第 1–2 肋骨折提示极高能量创伤；第 4–9 肋最易骨折；连枷胸（相邻≥3 肋多处骨折致反常呼吸）。',
    fracturesEn: 'Rib 1–2 fractures imply high-energy trauma; ribs 4–9 most common; flail chest (≥3 adjacent double fractures).',
    atRiskZh: '锁骨下血管与臂丛（第 1 肋）、肋间神经血管束 VAN（下缘肋沟）、胸膜/肺/肝脾。',
    atRiskEn: 'Subclavian vessels & brachial plexus (1st rib), intercostal VAN bundle (subcostal groove), lung/liver/spleen.',
    examZh: '胸腔穿刺/闭式引流须贴「肋骨上缘」进针，避开下缘肋沟内 VAN 神经血管束。',
    examEn: 'Insert thoracentesis needle over the SUPERIOR rib border to avoid the inferior VAN bundle.',
  },
  clavicle_l: {
    fracturesZh: 'Allman I 型（中 1/3，约 80%）；II 型（外 1/3，喙锁韧带损伤）；III 型（内 1/3，警惕后脱位）。',
    fracturesEn: 'Allman I (middle third, ~80%), II (distal, CC ligament tear), III (medial; watch posterior SC dislocation).',
    atRiskZh: '锁骨下动静脉、臂丛神经、胸膜顶（肺尖气胸）。',
    atRiskEn: 'Subclavian vessels, brachial plexus, apical pleura (pneumothorax).',
    examZh: '典型移位：近端受胸锁乳突肌向上拉，远端受上肢重力与胸大肌向下内拉。',
    examEn: 'Deformity: medial fragment pulled up by SCM; lateral fragment pulled down/in by weight & pec major.',
  },
  scapula_l: {
    fracturesZh: '肩胛体/颈/肩峰骨折（多伴高能量合并伤）；关节盂 Ideberg 骨折。',
    fracturesEn: 'Scapular body/neck/acromion (high-energy trauma); glenoid Ideberg fracture.',
    atRiskZh: '腋神经（四边孔）、肩胛上神经（肩胛切迹）、胸长神经（翼状肩胛）。',
    atRiskEn: 'Axillary nerve (quadrangular space), suprascapular nerve (suprascapular notch), long thoracic nerve.',
    examZh: '撞墙试验诱发翼状肩胛提示胸长神经损伤（前锯肌瘫痪，如腋窝淋巴清扫术后）。',
    examEn: 'Wall push-off winging indicates long thoracic nerve injury (e.g., axillary lymph node dissection).',
  },
  humerus_l: {
    fracturesZh: '近端（Neer 分型 1–4 部分）、中段（Holstein-Lewis 螺旋骨折）、儿童肱骨髁上骨折（Gartland I–III）。',
    fracturesEn: 'Proximal (Neer 1–4 part), shaft (Holstein-Lewis), pediatric supracondylar (Gartland I–III).',
    atRiskZh: '外科颈：腋神经/旋肱后动脉；中段：桡神经（垂腕）；髁上/内上髁：正中神经、肱动脉、尺神经。',
    atRiskEn: 'Surgical neck: axillary nerve; shaft: radial nerve (wrist drop); supracondylar: median/brachial; medial epicondyle: ulnar.',
    examZh: '急诊必查“三神经一脉”：三角肌区感觉（腋）、伸腕伸指（桡）、爪形手/骨间肌（尺）、桡动脉搏动。',
    examEn: 'Document axillary sensation, wrist/finger extension (radial), interossei (ulnar), and radial pulse pre-reduction.',
  },
  radius_l: {
    fracturesZh: 'Colles（背侧移位，银叉样）、Smith（掌侧移位，反 Colles）、Barton（关节内合并脱位）、Galeazzi（远端骨折+下尺桡脱位）、桡骨头 Mason 分型。',
    fracturesEn: 'Colles (dorsal tilt, dinner-fork), Smith (volar), Barton (intra-articular), Galeazzi (shaft + DRUJ dislocation).',
    atRiskZh: '正中神经（腕管急性压迫）、骨间后神经 (PIN，桡骨颈/旋后肌管)、拇长伸肌腱（延迟断裂）。',
    atRiskEn: 'Median nerve (acute CTS), posterior interosseous nerve (radial neck), EPL tendon (delayed rupture).',
    examZh: '桡骨茎突正常低于尺骨茎突约 1–1.5 cm；复位重点恢复掌倾角 (≈11°) 与尺偏角 (≈22°)。',
    examEn: 'Radial styloid sits 1–1.5 cm distal to ulnar; target volar tilt ≈11° & radial inclination ≈22°.',
  },
  ulna_l: {
    fracturesZh: 'Monteggia 骨折（尺骨上 1/3 骨折 + 桡骨头脱位）；鹰嘴骨折；夜棍骨折（单纯尺骨干防御伤）。',
    fracturesEn: 'Monteggia (proximal ulna + radial head dislocation); olecranon; nightstick isolated shaft fracture.',
    atRiskZh: '尺神经（肘管）、骨间后神经 (PIN，桡骨头脱位易牵拉受损)。',
    atRiskEn: 'Ulnar nerve (cubital tunnel), PIN (at risk with radial head dislocation).',
    examZh: '肘后三点（内/外上髁 + 鹰嘴）屈肘 90° 成等腰三角形，伸直成一直线，鉴别髁上骨折与肘脱位。',
    examEn: 'Hueter triangle (epicondyles + olecranon) is equilateral at 90° flexion, linear in extension.',
  },
  scaphoid_l: {
    fracturesZh: '腰部骨折最常见（≈70%），其次近极（缺血坏死风险最高）与远极结节。',
    fracturesEn: 'Waist (~70%), proximal pole (highest AVN risk), distal tubercle.',
    atRiskZh: '桡动脉逆行供血支（自远背侧进入，近端易发生缺血性坏死 AVN 与骨不连）。',
    atRiskEn: 'Retrograde branch of radial artery (proximal pole AVN and nonunion).',
    examZh: '初诊 X 线阴性但鼻烟窝压痛/第 1 掌骨轴向叩击痛阳性者，先拇指人字石膏制动，10–14 天复查或行 MRI。',
    examEn: 'Negative initial X-ray with snuffbox tenderness → thumb spica immobilization & repeat film in 10–14 d or MRI.',
  },
  lunate_l: {
    fracturesZh: '月骨掌侧脱位 / 经舟骨月骨周围脱位；Kienböck 病（月骨缺血性坏死）。',
    fracturesEn: 'Volar lunate / perilunate dislocation; Kienböck disease (avascular necrosis).',
    atRiskZh: '腕管内正中神经（急性腕管综合征，拇食中指麻木）。',
    atRiskEn: 'Median nerve within carpal tunnel (acute carpal tunnel syndrome).',
    examZh: '腕侧位片必查桡骨-月骨-头状骨“共线三连”，月骨掌脱呈现典型“泼洒茶杯征”（spilled teacup）。',
    examEn: 'Lateral wrist X-ray: radius-lunate-capitate collinear; volar dislocation shows "spilled teacup" sign.',
  },
  hip_l: {
    fracturesZh: '骨盆环骨折（Young-Burgess / Tile 分型）；髋臼骨折；撕脱骨折（ASIS 缝匠肌 / AIIS 股直肌 / 坐骨结节腘绳肌）。',
    fracturesEn: 'Pelvic ring (Young-Burgess / Tile); acetabular; apophyseal avulsions (ASIS, AIIS, ischial tuberosity).',
    atRiskZh: '髂内动静脉丛（致命后腹膜大出血）、坐骨神经（髋后脱位）、膀胱/后尿道（耻骨支骨折）、臀上神经。',
    atRiskEn: 'Internal iliac venous plexus (hemorrhage), sciatic nerve (posterior hip dislocation), bladder/urethra.',
    examZh: '“书本打开”骨盆骨折即刻骨盆兜绑定止血；尿道口滴血/前列腺上移忌盲目导尿，先行逆行尿道造影。',
    examEn: 'Bind open-book pelvic ring immediately; blood at meatus/high-riding prostate → retrograde urethrogram before Foley.',
  },
  femur_l: {
    fracturesZh: '股骨颈（Garden I–IV 型）、转子间（Evan 分型）、股骨干骨折（成人失血可达 1000–1500 mL，警惕脂肪栓塞）。',
    fracturesEn: 'Femoral neck (Garden I–IV), intertrochanteric, shaft (1–1.5 L blood loss; fat embolism risk).',
    atRiskZh: '旋股内侧动脉（股骨头主要血供 → AVN）、股深动脉、坐骨神经、腘动脉（远端骨折）。',
    atRiskEn: 'Medial circumflex femoral artery (AVN), profunda femoris, sciatic nerve, popliteal artery.',
    examZh: '股骨颈骨折典型体征：患肢短缩、外旋 (45°–60°)、内收畸形；Bryant 三角与 Nelaton 线评估大转子上移。',
    examEn: 'Displaced femoral neck fracture presents SHORTENED & EXTERNALLY ROTATED; check Nelaton line.',
  },
  patella_l: {
    fracturesZh: '横断骨折（伸膝装置中断）；粉碎星状骨折（仪表盘直击）；习惯性外侧脱位。',
    fracturesEn: 'Transverse (extensor mechanism disrupted), stellate, recurrent lateral dislocation.',
    atRiskZh: '伸膝装置（股四头肌腱-髌骨-髌韧带）；须与正常“二分髌骨”（多位于外上极）鉴别。',
    atRiskEn: 'Extensor mechanism; distinguish from congenital bipartite patella (typically superolateral).',
    examZh: '查主动直腿抬高能力判断伸膝装置完整性；Q 角增大与股内侧斜肌薄弱易致外侧脱位。',
    examEn: 'Test active straight-leg raise to verify intact extensor mechanism; high Q-angle predisposes lateral tilt.',
  },
  tibia_l: {
    fracturesZh: '胫骨平台（Schatzker I–VI 型）；骨干螺旋/开放骨折（Gustilo 分型）；Pilon 骨折（远端关节面）。',
    fracturesEn: 'Tibial plateau (Schatzker I–VI), open shaft (Gustilo), Pilon intra-articular distal fracture.',
    atRiskZh: '骨筋膜室综合征（5P 征，最早信号为被动牵拉痛与进行性剧痛）；腓总神经、胫前/后动脉。',
    atRiskEn: 'Acute compartment syndrome (pain out of proportion & passive stretch); peroneal nerve, tibial arteries.',
    examZh: '中下 1/3 交界处滋养动脉易断、皮下软组织薄，骨不连与感染率高；疑骨筋膜室综合征立即切开减压。',
    examEn: 'Distal third has sparse soft tissue & high nonunion rate; emergent fasciotomy for compartment syndrome.',
  },
  fibula_l: {
    fracturesZh: 'Maisonneuve 骨折（腓骨近端骨折 + 下胫腓联合/内踝三角韧带撕裂）；踝关节 Weber A–C 分型。',
    fracturesEn: 'Maisonneuve (proximal fibula + syndesmosis/deltoid tear); Weber A–C malleolar classification.',
    atRiskZh: '腓总神经（紧绕腓骨颈 → 足背伸外翻丧失、足下垂及虎口/小腿外侧麻木）。',
    atRiskEn: 'Common fibular nerve wrapping neck (foot drop, loss of eversion, first dorsal web/lateral leg numbness).',
    examZh: '内踝压痛伴下胫腓压痛时务必触诊并加拍「腓骨近端」，严防漏诊 Maisonneuve。',
    examEn: 'Always palpate and radiograph the PROXIMAL FIBULA in medial ankle injuries (Maisonneuve).',
  },
  talus_l: {
    fracturesZh: '距骨颈骨折（Hawkins I–IV 型，移位越高缺血坏死率可达 90%–100%）。',
    fracturesEn: 'Talar neck fracture (Hawkins I–IV; AVN risk rises sharply with displacement).',
    atRiskZh: '跗骨窦/跗骨管动脉吻合网（表面 60%–70% 为关节软骨，无肌附着）。',
    atRiskEn: 'Tarsal sinus/canal arterial sling (60–70% articular surface, zero muscular origins).',
    examZh: '术后 6–8 周 X 线见距骨穹窿下透亮带（Hawkins 征阳性）提示血运良好、预后佳。',
    examEn: 'Positive Hawkins sign (subchondral lucency at 6–8 wk) confirms preserved vascularity.',
  },
  calcaneus_l: {
    fracturesZh: '“恋人骨折 / Don Juan”（高处坠落双侧跟骨骨折，约 10%–15% 伴胸腰椎压缩骨折）；跟骨结节撕脱。',
    fracturesEn: 'Calcaneal compression ("Lover’s fracture"; ~10–15% concurrent thoracolumbar compression).',
    atRiskZh: '腓肠神经、胫后神经血管束（跗管）、距下关节创伤性关节炎。',
    atRiskEn: 'Sural nerve, posterior tibial bundle (tarsal tunnel), subtalar post-traumatic arthritis.',
    examZh: '足侧位测 Böhler 角（正常 20°–40°），压缩变小或负角提示关节面塌陷；务必同时排查腰椎。',
    examEn: 'Measure lateral Böhler angle (normal 20°–40°); always screen the thoracolumbar spine.',
  },
  mt5_l: {
    fracturesZh: '1 区：粗隆撕脱骨折（腓骨短肌）；2 区：Jones 骨折（干骺交界，血供差易不愈合）；3 区：骨干疲劳骨折。',
    fracturesEn: 'Zone 1: tuberosity avulsion; Zone 2: Jones fracture (watershed, high nonunion); Zone 3: stress fracture.',
    atRiskZh: '基底部远端分水岭微循环缺血导致愈合延迟与再骨折。',
    atRiskEn: 'Watershed vascular zone distal to tuberosity increases delayed union/refracture risk.',
    examZh: '区分 1 区（负重靴保守）与 2/3 区（运动员多考虑髓内螺钉固定），避免混淆治疗决策。',
    examEn: 'Distinguish zone 1 (conservative boot) vs. zones 2–3 (high nonunion; consider screw in athletes).',
  },
}

const MULTI_CLINICAL_PROFILES = {
  heart: {
    titleZh: '听诊区与影像定位',
    titleEn: 'Auscultation & Imaging',
    bodyZh: '瓣膜听诊：主动脉瓣(右第2肋间胸骨旁)、肺动脉瓣(左第2肋间)、三尖瓣(左第4–5肋间)、二尖瓣(左第5肋间锁骨中线内)。PA 片心胸比 > 0.5 提示心脏增大。',
    bodyEn: 'APTM: Aortic (R 2nd ICS), Pulmonic (L 2nd ICS), Tricuspid (L 4th–5th ICS), Mitral (L 5th ICS MCL). Cardiothoracic ratio > 0.5 on PA CXR suggests cardiomegaly.',
  },
  aorta: {
    titleZh: '解剖标志与夹层分型',
    titleEn: 'Landmarks & Dissection',
    bodyZh: '主动脉弓上缘平 T4/胸骨角，穿膈裂孔平 T12，分叉为双髂总动脉平 L4。主动脉夹层 Stanford A 型累及升主动脉（急诊手术），B 型仅限降主动脉（控压控心率为主）。',
    bodyEn: 'Arch (T4), diaphragmatic hiatus (T12), bifurcation (L4). Stanford A involves ascending aorta (urgent surgery); B is descending only (anti-impulse medical therapy).',
  },
  carotid: {
    titleZh: '分叉水平与临床检查',
    titleEn: 'Bifurcation & Clinical Exam',
    bodyZh: '颈总动脉分叉平 C4/甲状软骨上缘；颈动脉窦过敏按压可致心动过缓/晕厥，双侧严禁同时按压。狭窄 ≥70% 有症状患者评估颈动脉内膜剥脱术 (CEA)。',
    bodyEn: 'Bifurcates at C4 (upper thyroid cartilage); never massage both sinuses simultaneously. Symptomatic stenosis ≥70% evaluated for carotid endarterectomy.',
  },
  coronary_arteries: {
    titleZh: '供血支配与心电图定位',
    titleEn: 'ECG Territories',
    bodyZh: 'LAD 前降支：V1–V4（前间壁/前壁，最常受累）；LCx 回旋支：I/aVL/V5–V6（侧壁）；RCA 右冠：II/III/aVF（下壁，多供窦房结与房室结 → 易伴传导阻滞）。',
    bodyEn: 'LAD: V1–V4 (anterior/septal, most common); LCx: I/aVL/V5–V6 (lateral); RCA: II/III/aVF (inferior, supplies SA/AV nodes → bradyarrhythmia).',
  },
  lung: {
    titleZh: '叶裂体表投影与穿刺',
    titleEn: 'Fissures & Procedures',
    bodyZh: '左肺 2 叶 1 斜裂，右肺 3 叶（斜裂+水平裂平右第 4 肋软骨）。胸腔闭式引流多选“安全三角”（胸大肌外缘、背阔肌前缘、第 5 肋水平）；张力性气胸紧急穿刺患侧锁骨中线第 2 肋间或腋前线第 4–5 肋间。',
    bodyEn: 'Left: 2 lobes; right: 3 lobes (horizontal fissure at 4th rib). Chest tube: Triangle of Safety (5th ICS); tension pneumothorax needle decompression: 4th–5th ICS AAL (or 2nd MCL).',
  },
  liver: {
    titleZh: 'Couinaud 分段与门脉三联',
    titleEn: 'Couinaud & Portal Triad',
    bodyZh: '按肝静脉与门静脉分为 I–VIII 8 个独立功能肝段；Pringle 手法夹闭肝十二指肠韧带内的门脉三联（门静脉、肝固有动脉、胆总管）控制大出血。',
    bodyEn: '8 functional Couinaud segments. Pringle maneuver compresses the hepatoduodenal ligament (portal vein, hepatic artery proper, common bile duct) to control hemorrhage.',
  },
  gallbladder: {
    titleZh: 'Murphy 征与 Calot 三角',
    titleEn: 'Murphy Sign & Calot Triangle',
    bodyZh: '右锁骨中线与肋弓交界处深吸气痛骤停为 Murphy 征阳性（急性胆囊炎）。腹腔镜胆囊切除核心标志为 Calot 三角（胆囊管、肝总管、肝下缘），内含胆囊动脉。',
    bodyEn: 'Inspiratory arrest on RUQ palpation = positive Murphy sign. Identify critical view of safety in Calot triangle (cystic duct, common hepatic duct, liver edge) containing cystic artery.',
  },
  pancreas: {
    titleZh: '临床体征与胰头/体尾区别',
    titleEn: 'Pancreatic Signs',
    bodyZh: '胰头癌常压迫胆总管致无痛性进行性黄疸伴无痛肿大胆囊（Courvoisier 征）；急性出血坏死性胰腺炎可见 Grey Turner 征（侧腹瘀斑）与 Cullen 征（脐周瘀斑）。',
    bodyEn: 'Head mass: painless jaundice + palpable nontender gallbladder (Courvoisier sign). Severe pancreatitis: Grey Turner (flank) and Cullen (periumbilical) ecchymosis.',
  },
  spleen: {
    titleZh: '创伤易损与 Kehr 征',
    titleEn: 'Trauma & Kehr Sign',
    bodyZh: '紧邻左第 9–11 肋内面，左上腹钝伤最常破裂的实质脏器；膈面受积血刺激经左膈神经 (C3–C5) 牵涉至左肩痛称 Kehr 征。脾切除后需接种包膜菌疫苗（肺炎链球菌等）。',
    bodyEn: 'Underlies left ribs 9–11; most commonly injured solid organ in blunt trauma. Left shoulder referred pain = Kehr sign (C3–C5). Vaccinate vs. encapsulated organisms post-splenectomy.',
  },
  appendix: {
    titleZh: '定位体征与急腹症鉴别',
    titleEn: 'Appendicitis Signs',
    bodyZh: 'McBurney 点（右 ASIS 至脐连线外 1/3）；Rovsing 征（按压左下腹诱发右下腹痛）；腰大肌征（后位阑尾）；闭孔内肌征（盆位阑尾）。典型表现为转移性右下腹痛。',
    bodyEn: 'McBurney point (1/3 from R ASIS to umbilicus); Rovsing (LLQ pressure → RLQ pain), psoas (retrocecal), obturator (pelvic). Classic migratory RLQ pain.',
  },
  kidney: {
    titleZh: '解剖毗邻与三处生理狭窄',
    titleEn: 'Anatomy & Stone Narrowings',
    bodyZh: '右肾因肝压迫低于左肾约 1–2 cm；肋脊角 (CVA) 叩击痛提示肾盂肾炎或结石。输尿管结石易嵌顿于 3 处狭窄：肾盂输尿管连接部 (UPJ)、跨髂血管处、输尿管膀胱壁内段 (UVJ)。',
    bodyEn: 'Right kidney sits 1–2 cm lower (liver). CVA tenderness suggests pyelonephritis/stones. 3 ureteral stone choke points: UPJ, pelvic brim (iliac vessels), UVJ.',
  },
  brain: {
    titleZh: '血管综合征与功能定位',
    titleEn: 'Stroke Territories',
    bodyZh: 'ACA：对侧下肢感觉运动重于上肢；MCA：对侧面部/上肢重于下肢，优势半球伴 Broca（表达）/ Wernicke（理解）失语；PCA：对侧同向偏盲（黄斑回避）。',
    bodyEn: 'ACA: contralateral leg > arm; MCA: face/arm > leg ± aphasia (dominant); PCA: contralateral homonymous hemianopia with macular sparing.',
  },
  spinal_cord: {
    titleZh: '圆锥水平与腰穿安全区',
    titleEn: 'Conus & Lumbar Puncture',
    bodyZh: '成人脊髓圆锥止于 L1–L2（新生儿 L3），故腰椎穿刺选 L3–L4 或 L4–L5 间隙避开脊髓实质。Brown-Séquard 脊髓半切：同侧运动/本体感觉丧失 + 对侧痛温觉丧失。',
    bodyEn: 'Conus ends at L1–L2 in adults (L3 newborn) → perform LP at L3–L4 or L4–L5. Brown-Séquard: ipsilateral motor/proprioception loss + contralateral pain/temp loss.',
  },
  larynx: {
    titleZh: '手术易损神经与急症',
    titleEn: 'Thyroid Surgery & Airway',
    bodyZh: '甲状腺手术：喉返神经受损（单侧声音嘶哑；双侧声带内收致急性气道梗阻！）；喉上神经外支受损（环甲肌无力、高音/发声疲劳）。环甲膜切开选甲状与环状软骨之间。',
    bodyEn: 'Post-thyroidectomy: unilateral RLN = hoarseness, bilateral RLN = stridor/airway emergency; external SLN = weak high-pitch voice. Cricothyrotomy between thyroid & cricoid cartilages.',
  },
  uterus: {
    titleZh: '手术解剖金律：“桥下流水”',
    titleEn: 'Surgical Pearl: Water Under Bridge',
    bodyZh: '子宫动脉于输尿管前上方跨过（“Water under the bridge”），子宫切除结扎子宫动脉时须辨认输尿管以防误扎致肾积水或输尿管瘘。',
    bodyEn: 'The uterine artery crosses superior/anterior to the ureter ("water under the bridge") — identify ureter before clamping during hysterectomy.',
  },
  stomach: {
    titleZh: '溃疡好发区与血管毗邻',
    titleEn: 'Ulcer Sites & Bleeders',
    bodyZh: '胃小弯及十二指肠球部好发消化性溃疡。胃小弯穿孔/后壁溃疡易侵蚀胃左动脉或胃十二指肠动脉致大出血；迷走神经干切断术影响排空。',
    bodyEn: 'Lesser curvature & duodenal bulb are prime ulcer sites; posterior duodenal ulcers risk gastroduodenal artery hemorrhage.',
  },
  esophagus: {
    titleZh: '三处狭窄与急症',
    titleEn: '3 Constrictions & Emergencies',
    bodyZh: '三处生理狭窄：距门齿约 15 cm(环咽肌)、25 cm(主动脉弓/左主支气管)、40 cm(膈裂孔)。门脉高压易致下段静脉曲张破裂；Boerhaave 综合征表现为剧烈呕吐后全层撕裂/纵隔气肿。',
    bodyEn: 'Constrictions at ~15 cm (cricopharyngeus), 25 cm (arch/L bronchus), 40 cm (diaphragm). Watch variceal bleed & Boerhaave rupture.',
  },
  colon: {
    titleZh: '缺血分水岭与憩室',
    titleEn: 'Watershed Zones & Diverticula',
    bodyZh: '结肠脾曲（Griffiths 点，SMA/IMA 交界）与直肠乙状结肠交界（Sudeck 点）为缺血性结肠炎好发分水岭区。乙状结肠易发憩室炎（左下腹压痛）。',
    bodyEn: 'Splenic flexure (Griffiths point, SMA/IMA) and rectosigmoid (Sudeck point) are watershed zones prone to ischemia; sigmoid diverticulitis causes LLQ pain.',
  },
  bladder: {
    titleZh: '腹膜内与腹膜外破裂',
    titleEn: 'Bladder Rupture Types',
    bodyZh: '顶壁覆腹膜，充盈撞击易致腹膜内破裂（手术修补）；骨盆骨折碎骨片多致腹膜外破裂（多留置导尿引流保守治疗），CT 膀胱造影鉴别。',
    bodyEn: 'Dome is intraperitoneal (full bladder blow → operative repair); pelvic fracture causes extraperitoneal tear (typically Foley drainage).',
  },
  trachea: {
    titleZh: '隆嵴角度与气管插管/误吸',
    titleEn: 'Carina & Airway Mechanics',
    bodyZh: '气管隆嵴位于 T4–T5；右主支气管更粗、更短、更垂直，异物误吸及气管插管过深多进入右肺。环甲膜切开为紧急气道首选，常规气切在 2–4 气管软骨环。',
    bodyEn: 'Carina at T4–T5; right main bronchus is wider, shorter & more vertical (aspiration/deep ETT). Emergent cricothyrotomy vs. tracheostomy at rings 2–4.',
  },
  diaphragm: {
    titleZh: '三大裂孔口诀 (T8/T10/T12)',
    titleEn: 'Hiatus Mnemonic (T8/T10/T12)',
    bodyZh: '“I 8 (IVC, T8) Ate 10 (Esophagus, T10) Eggs At 12 (Aorta, T12)”：T8 下腔静脉孔、T10 食管裂孔（伴迷走干）、T12 主动脉裂孔（伴胸导管与奇静脉）。膈神经 (C3–C5) 损伤致膈肌抬高与反常运动。',
    bodyEn: '"I 8 (IVC) Ate 10 (Esophagus) Eggs At 12 (Aorta)": T8 IVC, T10 esophagus + vagal trunks, T12 aorta + thoracic duct. Phrenic injury → elevated hemidiaphragm.',
  },
}

// 骨科 / 放射学常用正常参考角度（供 3D 测量面板对照）
export const ORTHO_REFERENCE_ANGLES = [
  { id: 'nsa', labelZh: '股骨颈干角 (NSA)', labelEn: 'Neck-Shaft (NSA)', range: '125°–135°', noteZh: '<120° 髋内翻 · >135° 髋外翻', noteEn: '<120° varus · >135° valgus' },
  { id: 'q_angle', labelZh: 'Q 角（股四头肌角）', labelEn: 'Q-Angle', range: '♂10–14° · ♀15–18°', noteZh: '>20° 髌骨外侧脱位风险升', noteEn: '>20° lateral patellar tracking risk' },
  { id: 'bohler', labelZh: '跟骨 Böhler 角', labelEn: 'Böhler Angle', range: '20°–40°', noteZh: '<20° 提示跟骨压缩塌陷', noteEn: '<20° calcaneal compression' },
  { id: 'carrying', labelZh: '肘提携角', labelEn: 'Carrying Angle', range: '♂5–10° · ♀10–15°', noteZh: '髁上骨折后警惕肘内翻', noteEn: 'Watch cubitus varus post-fx' },
  { id: 'acetab', labelZh: '髋臼前倾角', labelEn: 'Acetabular Anteversion', range: '15°–20°', noteZh: '人工髋关节假体安放参考', noteEn: 'THA cup orientation guide' },
  { id: 'lordosis', labelZh: '腰椎前凸角', labelEn: 'Lumbar Lordosis', range: '40°–60°', noteZh: 'L1 上终板至 S1 上终板', noteEn: 'L1 superior to S1 superior' },
  { id: 'cobb', labelZh: '脊柱侧弯 Cobb 角', labelEn: 'Scoliosis Cobb', range: '<10°', noteZh: '≥10° 诊断脊柱侧弯', noteEn: '≥10° defines scoliosis' },
]

// 横断面 CT 快捷层位（严格对齐 SkeletonModel.jsx CLIP_BOUNDS.y ∈ [-1.92, 6.45]）
export const AXIAL_LEVEL_PRESETS = [
  { id: 'skull', labelZh: '颅底', labelEn: 'Skull', pos: 0.9 },
  { id: 'neck', labelZh: 'C4', labelEn: 'C4', pos: 0.83 },
  { id: 't4', labelZh: 'T4胸骨角', labelEn: 'T4', pos: 0.74 },
  { id: 'l4', labelZh: 'L4髂嵴', labelEn: 'L4', pos: 0.59 },
  { id: 'pelvis', labelZh: '骨盆', labelEn: 'Pelvis', pos: 0.52 },
  { id: 'knee', labelZh: '膝', labelEn: 'Knee', pos: 0.28 },
]

export function getBoneClinicalProfile(boneId) {
  if (!boneId) return null
  if (BONE_CLINICAL_PROFILES[boneId]) return BONE_CLINICAL_PROFILES[boneId]
  let baseId = null
  if (boneId.endsWith('_r')) baseId = `${boneId.slice(0, -2)}_l`
  else if (/^rib_[lr]\d+$/.test(boneId)) baseId = 'rib_l1'
  return baseId ? BONE_CLINICAL_PROFILES[baseId] || null : null
}

export function getMultiClinicalProfile(rawKey) {
  if (!rawKey) return null
  const norm = rawKey.trim().toLowerCase().replace(/\s+/g, '_')
  const noNum = norm.replace(/_?\d+$/, '')
  const noSide = noNum.replace(/_(l|r)$/, '')
  return MULTI_CLINICAL_PROFILES[norm] || MULTI_CLINICAL_PROFILES[noNum] || MULTI_CLINICAL_PROFILES[noSide] || null
}

export const BONE_CLINICAL_PROFILE_COUNT = Object.keys(BONE_CLINICAL_PROFILES).length
export const MULTI_CLINICAL_PROFILE_COUNT = Object.keys(MULTI_CLINICAL_PROFILES).length

// 临床反查检索：让侧栏搜索直接支持 Colles / Garden / 桡神经 / 足下垂 / Murphy / Tuffier 等关键词
export function matchesClinicalBoneQuery(boneId, rawQuery) {
  const q = (rawQuery || '').toLowerCase().trim()
  if (!q) return false
  const cp = getBoneClinicalProfile(boneId)
  if (!cp) return false
  return [cp.fracturesZh, cp.fracturesEn, cp.atRiskZh, cp.atRiskEn, cp.examZh, cp.examEn]
    .some((s) => s && s.toLowerCase().includes(q))
}

export function matchesClinicalMultiQuery(rawKey, rawQuery) {
  const q = (rawQuery || '').toLowerCase().trim()
  if (!q) return false
  const mc = getMultiClinicalProfile(rawKey)
  if (!mc) return false
  return [mc.titleZh, mc.titleEn, mc.bodyZh, mc.bodyEn]
    .some((s) => s && s.toLowerCase().includes(q))
}

// 4 大床旁临床速查表（支持一键跳转 3D 定位）
export const CLINICAL_GUIDE_SECTIONS = [
  {
    id: 'upper_nerves',
    titleZh: '上肢神经损伤',
    titleEn: 'Upper Nerves',
    rows: [
      { key: 'axillary', nameZh: '腋神经 (C5–C6)', nameEn: 'Axillary (C5–C6)', siteZh: '肱骨外科颈 / 肩脱位', siteEn: 'Surgical neck / shoulder disloc.', deficitZh: '三角肌萎缩(方肩)、外展 15–90° 无力、袖章区感觉减退', deficitEn: 'Flattened deltoid, weak abduction 15–90°, regimental badge numbness', jump: { kind: 'bone', id: 'humerus_l' } },
      { key: 'radial_mid', nameZh: '桡神经 (中段)', nameEn: 'Radial (Midshaft)', siteZh: '肱骨干桡神经沟骨折', siteEn: 'Humeral shaft (radial groove)', deficitZh: '垂腕（伸腕伸指无力）、手背第 1–2 掌骨间虎口麻木', deficitEn: 'Wrist drop, first dorsal web space numbness', jump: { kind: 'bone', id: 'humerus_l' } },
      { key: 'pin', nameZh: '骨间后神经 (PIN)', nameEn: 'PIN (Radial Neck)', siteZh: '桡骨颈 / Monteggia', siteEn: 'Radial neck / Monteggia', deficitZh: '伸指无力但可桡侧伸腕，无皮肤感觉障碍', deficitEn: 'Finger drop without wrist drop; pure motor (no sensory loss)', jump: { kind: 'bone', id: 'ulna_l' } },
      { key: 'median_cts', nameZh: '正中神经 (腕管)', nameEn: 'Median (Carpal Tunnel)', siteZh: '月骨掌脱 / 腕管综合征', siteEn: 'Lunate disloc. / CTS', deficitZh: '桡侧 3.5 指麻木、大鱼际萎缩(猿手)、OK 征受限(AIN)', deficitEn: 'Lateral 3.5 digit numbness, thenar atrophy (ape hand)', jump: { kind: 'bone', id: 'lunate_l' } },
      { key: 'ulnar_elbow', nameZh: '尺神经 (肘管/腕)', nameEn: 'Ulnar (Cubital/Guyon)', siteZh: '内上髁 / 钩骨钩 / 豌豆骨', siteEn: 'Medial epicondyle / hamate', deficitZh: '尺侧 1.5 指麻木、爪形手、Froment 纸夹征阳性', deficitEn: 'Medial 1.5 digit numbness, claw hand, positive Froment sign', jump: { kind: 'bone', id: 'hamate_l' } },
      { key: 'long_thoracic', nameZh: '胸长神经 (C5–C7)', nameEn: 'Long Thoracic', siteZh: '腋窝手术 / 胸侧壁创伤', siteEn: 'Axillary node dissection', deficitZh: '前锯肌瘫痪 → 推墙时典型翼状肩胛', deficitEn: 'Serratus anterior palsy → winged scapula on wall push', jump: { kind: 'bone', id: 'scapula_l' } },
    ],
  },
  {
    id: 'lower_myotomes',
    titleZh: '下肢肌节反射',
    titleEn: 'Myotomes',
    rows: [
      { key: 'l2', nameZh: 'L2（屈髋）', nameEn: 'L2 (Hip Flexion)', siteZh: '髂腰肌 / 股神经近端', siteEn: 'Iliopsoas / proximal femoral', deficitZh: '大腿前上部感觉；坐位抬膝无力', deficitEn: 'Upper anterior thigh sensory; weak hip flexion', jump: { kind: 'bone', id: 'l2' } },
      { key: 'l3', nameZh: 'L3（伸膝）', nameEn: 'L3 (Knee Extension)', siteZh: '股四头肌 / 股神经', siteEn: 'Quadriceps / femoral nerve', deficitZh: '大腿前内及膝上感觉；伸膝肌力下降', deficitEn: 'Distal anterior thigh/knee sensory; weak knee ext.', jump: { kind: 'bone', id: 'femur_l' } },
      { key: 'l4', nameZh: 'L4（踝背伸 · 膝反射）', nameEn: 'L4 (Dorsiflex · Patellar)', siteZh: '胫骨前肌 / L3–L4 突出', siteEn: 'Tibialis anterior / L3–L4 disc', deficitZh: '内踝/小腿内侧感觉减退；膝腱反射减弱', deficitEn: 'Medial leg/ankle sensory; diminished patellar reflex', jump: { kind: 'bone', id: 'l4' } },
      { key: 'l5', nameZh: 'L5（踇背伸）', nameEn: 'L5 (Great Toe Ext.)', siteZh: '踇长伸肌 / L4–L5 突出', siteEn: 'EHL / L4–L5 disc', deficitZh: '小腿外侧及足背第 1 趾蹼感觉；无经典深反射', deficitEn: 'Lateral leg/dorsal foot sensory; weak great toe dorsiflex.', jump: { kind: 'bone', id: 'l5' } },
      { key: 's1', nameZh: 'S1（跖屈 · 跟腱反射）', nameEn: 'S1 (Plantarflex · Achilles)', siteZh: '小腿三头肌 / L5–S1 突出', siteEn: 'Gastroc-soleus / L5–S1 disc', deficitZh: '足外侧缘/足底感觉减退；跟腱反射减弱', deficitEn: 'Lateral foot/sole sensory; diminished Achilles reflex', jump: { kind: 'bone', id: 'sacrum' } },
      { key: 'cpn', nameZh: '腓总神经 (L4–S2)', nameEn: 'Common Fibular Nerve', siteZh: '腓骨颈骨折 / 石膏压迫', siteEn: 'Fibular neck fx / tight cast', deficitZh: '足下垂、跨阈步态、外翻无力、小腿外侧及足背麻木', deficitEn: 'Foot drop, steppage gait, weak eversion', jump: { kind: 'bone', id: 'fibula_l' } },
    ],
  },
  {
    id: 'skull_foramina',
    titleZh: '颅底孔裂',
    titleEn: 'Foramina',
    rows: [
      { key: 'cribriform', nameZh: '筛孔', nameEn: 'Cribriform Plate', siteZh: '筛骨（前颅窝）', siteEn: 'Ethmoid (anterior fossa)', deficitZh: 'CN I 嗅神经；骨折致嗅觉丧失 + CSF 鼻漏', deficitEn: 'CN I; fracture → anosmia + CSF rhinorrhea', jump: { kind: 'bone', id: 'ethmoid', modelMode: 'bp3d' } },
      { key: 'optic_canal', nameZh: '视神经管', nameEn: 'Optic Canal', siteZh: '蝶骨小翼（中颅窝）', siteEn: 'Sphenoid lesser wing', deficitZh: 'CN II 视神经 + 眼动脉', deficitEn: 'CN II + ophthalmic artery', jump: { kind: 'bone', id: 'sphenoid', modelMode: 'bp3d' } },
      { key: 'sof', nameZh: '眶上裂', nameEn: 'Sup. Orbital Fissure', siteZh: '蝶骨大小翼间', siteEn: 'Between sphenoid wings', deficitZh: 'CN III / IV / V₁ / VI + 眼上静脉', deficitEn: 'CN III, IV, V₁, VI + sup. ophthalmic vein', jump: { kind: 'bone', id: 'sphenoid', modelMode: 'bp3d' } },
      { key: 'rotundum', nameZh: '圆孔 / 卵圆孔', nameEn: 'Rotundum / Ovale', siteZh: '蝶骨大翼', siteEn: 'Sphenoid greater wing', deficitZh: '圆孔 V₂（上颌）；卵圆孔 V₃（下颌）', deficitEn: 'Rotundum: V₂; Ovale: V₃ (+ accessory MMA)', jump: { kind: 'bone', id: 'sphenoid', modelMode: 'bp3d' } },
      { key: 'spinosum', nameZh: '棘孔', nameEn: 'Foramen Spinosum', siteZh: '蝶骨大翼后外', siteEn: 'Posterolateral sphenoid', deficitZh: '脑膜中动脉 (MMA) → 硬膜外血肿来源', deficitEn: 'Middle meningeal artery (epidural hematoma)', jump: { kind: 'bone', id: 'sphenoid', modelMode: 'bp3d' } },
      { key: 'iam', nameZh: '内耳门', nameEn: 'Internal Acoustic Meatus', siteZh: '颞骨岩部', siteEn: 'Petrous temporal bone', deficitZh: 'CN VII 面神经 + CN VIII 前庭蜗神经 + 迷路动脉', deficitEn: 'CN VII + CN VIII + labyrinthine artery', jump: { kind: 'bone', id: 'temporal_l', modelMode: 'bp3d' } },
      { key: 'jugular', nameZh: '颈静脉孔', nameEn: 'Jugular Foramen', siteZh: '颞骨与枕骨之间', siteEn: 'Temporal-occipital junction', deficitZh: 'CN IX / X / XI + 颈内静脉（球部）', deficitEn: 'CN IX, X, XI + internal jugular vein', jump: { kind: 'bone', id: 'occipital', modelMode: 'bp3d' } },
      { key: 'magnum', nameZh: '枕骨大孔', nameEn: 'Foramen Magnum', siteZh: '枕骨（后颅窝）', siteEn: 'Occipital (posterior fossa)', deficitZh: '延髓-脊髓移行部、椎动脉、CN XI 脊髓根', deficitEn: 'Medulla/cord, vertebral arteries, spinal CN XI', jump: { kind: 'bone', id: 'occipital', modelMode: 'bp3d' } },
    ],
  },
  {
    id: 'spine_levels',
    titleZh: '脊柱标志',
    titleEn: 'Levels',
    rows: [
      { key: 'lvl_c4', nameZh: 'C4（颈动脉分叉）', nameEn: 'C4 (Carotid Bifurc.)', siteZh: '甲状软骨上缘', siteEn: 'Upper thyroid cartilage', deficitZh: '颈总动脉分颈内/颈外动脉水平', deficitEn: 'Common carotid bifurcation level', jump: { kind: 'multi', id: 'carotid_l' } },
      { key: 'lvl_c6', nameZh: 'C6（Chassaignac）', nameEn: 'C6 (Carotid Tubercle)', siteZh: '环状软骨水平', siteEn: 'Cricoid cartilage', deficitZh: '咽/喉移行食管/气管；星状神经节阻滞标志', deficitEn: 'Pharynx→esophagus / larynx→trachea; stellate block', jump: { kind: 'bone', id: 'c6' } },
      { key: 'lvl_t4', nameZh: 'T4–T5（胸骨角）', nameEn: 'T4–T5 (Sternal Angle)', siteZh: 'Louis 角 / 第 2 肋软骨', siteEn: 'Angle of Louis / 2nd rib', deficitZh: '上/下纵隔界、主动脉弓起止、气管隆嵴', deficitEn: 'Mediastinal plane, aortic arch, tracheal carina', jump: { kind: 'bone', id: 'sternum' } },
      { key: 'lvl_t8', nameZh: 'T8（下腔静脉孔）', nameEn: 'T8 (IVC Hiatus)', siteZh: '膈肌中心腱', siteEn: 'Central tendon of diaphragm', deficitZh: '下腔静脉与右膈神经末梢穿过', deficitEn: 'IVC + terminal right phrenic nerve', jump: { kind: 'multi', id: 'diaphragm' } },
      { key: 'lvl_t12', nameZh: 'T12（主动脉裂孔）', nameEn: 'T12 (Aortic Hiatus)', siteZh: '膈肌脚后方', siteEn: 'Behind diaphragmatic crura', deficitZh: '降主动脉、胸导管、奇静脉；胸腰交界骨折', deficitEn: 'Aorta, thoracic duct, azygos; burst fx zone', jump: { kind: 'bone', id: 't12' } },
      { key: 'lvl_l1', nameZh: 'L1（圆锥 · 幽门面）', nameEn: 'L1 (Conus · Transpyloric)', siteZh: '第 9 肋软骨水平', siteEn: '9th costal cartilage', deficitZh: '成人脊髓圆锥下界；胆囊底、肾门、胰头颈', deficitEn: 'Adult conus ends; renal hila, gallbladder fundus', jump: { kind: 'bone', id: 'l1' } },
      { key: 'lvl_l4', nameZh: 'L4（Tuffier 线）', nameEn: 'L4 (Tuffier Line)', siteZh: '双侧髂嵴最高点连线', siteEn: 'Intercristal line', deficitZh: '主动脉分叉；腰椎穿刺 L3–L4 / L4–L5 进针定位', deficitEn: 'Aortic bifurcation; LP at L3–L4 / L4–L5', jump: { kind: 'bone', id: 'l4' } },
      { key: 'lvl_s2', nameZh: 'S2（硬膜囊下界）', nameEn: 'S2 (Dural Sac Ends)', siteZh: '双侧髂后上棘 (PSIS)', siteEn: 'PSIS dimples', deficitZh: '蛛网膜下腔终止于 S2（骶管阻滞避免穿破硬膜）', deficitEn: 'Subarachnoid space ends at S2', jump: { kind: 'bone', id: 'sacrum' } },
    ],
  },
  {
    id: 'procedures',
    titleZh: '穿刺与急救',
    titleEn: 'Procedures',
    rows: [
      { key: 'proc_crico', nameZh: '环甲膜穿刺 / 切开', nameEn: 'Cricothyrotomy', siteZh: '甲状软骨与环状软骨间正中膜', siteEn: 'Cricothyroid membrane (midline)', deficitZh: '紧急外科气道首选；无大血管横跨，切口勿偏离中线防伤环甲动脉支', deficitEn: 'Emergent surgical airway; stay midline between thyroid & cricoid cartilages', jump: { kind: 'multi', id: 'larynx' } },
      { key: 'proc_chest_tube', nameZh: '胸腔穿刺 / 闭式引流', nameEn: 'Thoracostomy (Safe Triangle)', siteZh: '胸大肌外缘 · 背阔肌前缘 · 第 5 肋间', siteEn: '5th ICS, mid/anterior axillary line', deficitZh: '紧贴「下一肋骨上缘」进针，避开上位肋骨下缘肋沟内的肋间静脉-动脉-神经 (VAN)', deficitEn: 'Advance over SUPERIOR border of lower rib to spare subcostal VAN bundle', jump: { kind: 'bone', id: 'rib_l5' } },
      { key: 'proc_pericardio', nameZh: '心包穿刺 (剑肋角)', nameEn: 'Pericardiocentesis', siteZh: '剑突与左第 7 肋软骨夹角 (Larrey 点)', siteEn: 'Left xiphocostal angle', deficitZh: '针尖与腹壁成 30°–45° 朝向左肩峰方向缓慢负压进针，超声引导避开胸廓内动脉与肝左叶', deficitEn: 'Aim 30°–45° toward left shoulder under ultrasound guidance, sparing internal thoracic a.', jump: { kind: 'bone', id: 'sternum' } },
      { key: 'proc_lp', nameZh: '腰椎穿刺 (蛛网膜下腔)', nameEn: 'Lumbar Puncture', siteZh: 'L3–L4 或 L4–L5 棘突间隙 (Tuffier 线)', siteEn: 'L3–L4 or L4–L5 interspace', deficitZh: '层次：皮肤→皮下→棘上韧带→棘间韧带→黄韧带(突破感)→硬脊膜→蛛网膜；避开成人 L1–L2 圆锥', deficitEn: 'Skin → supraspinous → interspinous → ligamentum flavum (pop) → dura → arachnoid', jump: { kind: 'bone', id: 'l4' } },
      { key: 'proc_bm', nameZh: '成人骨髓穿刺 / 活检', nameEn: 'Bone Marrow Biopsy', siteZh: '髂后上棘 (PSIS) 首选 / 髂前上棘', siteEn: 'Posterior superior iliac spine (PSIS)', deficitZh: '皮质较薄、骨髓腔丰富且深面无重要脏器大血管；避开臀上神经出坐骨大孔路径', deficitEn: 'Broad marrow space without underlying viscera; avoid superior gluteal neurovascular exit', jump: { kind: 'bone', id: 'hip_l' } },
      { key: 'proc_io', nameZh: '胫骨近端骨髓腔输液 (IO)', nameEn: 'Proximal Tibial IO Access', siteZh: '胫骨粗隆内下方 1–2 cm 平坦骨面', siteEn: '1–2 cm medial & distal to tibial tuberosity', deficitZh: '休克/心搏骤停快速血管替代通路；垂直或略向尾侧进针，严禁朝头侧刺入儿童近端骨骺板', deficitEn: 'Rapid resuscitation access; angle slightly caudal in pediatrics to spare proximal physis', jump: { kind: 'bone', id: 'tibia_l' } },
      { key: 'proc_fem_cvc', nameZh: '股静脉穿刺置管 (NAVEL)', nameEn: 'Femoral Venous Access', siteZh: '腹股沟韧带下方 1–2 cm 股动脉搏动内侧', siteEn: '1–2 cm below inguinal lig., medial to pulse', deficitZh: '由外向内排列：股神经(N)-股动脉(A)-股静脉(V)-股管空隙(E)-淋巴(L)；高位穿刺易致腹膜后血肿', deficitEn: 'Lateral-to-medial: Nerve–Artery–Vein–Empty–Lymphatics; high puncture risks retroperitoneal bleed', jump: { kind: 'multi', id: 'veins_leg_l' } },
      { key: 'proc_caudal', nameZh: '骶管硬膜外阻滞', nameEn: 'Caudal Epidural Block', siteZh: '双侧骶角之间骶管裂孔', siteEn: 'Sacral hiatus between sacral cornua', deficitZh: '穿透骶尾背侧韧带进入硬膜外腔，进针深度不可超过 S2 水平以防误穿硬膜囊', deficitEn: 'Pierce sacrococcygeal ligament; do not advance above S2 dural sac termination', jump: { kind: 'bone', id: 'sacrum' } },
    ],
  },
  {
    id: 'approaches',
    titleZh: '手术入路',
    titleEn: 'Approaches',
    rows: [
      { key: 'app_deltopec', nameZh: '肩胸大肌-三角肌入路', nameEn: 'Deltopectoral Approach', siteZh: '三角肌(腋神经) ↔ 胸大肌(胸前神经)', siteEn: 'Deltoid (axillary) ↔ Pec major (pectoral)', deficitZh: '浅层游离并保护三角肌胸大肌沟内的「头静脉」；深层联合腱内侧注意肌皮神经、下缘注意腋神经', deficitEn: 'Preserve cephalic vein in groove; protect musculocutaneous medially & axillary nerve inferiorly', jump: { kind: 'bone', id: 'humerus_l' } },
      { key: 'app_hum_ant', nameZh: '肱骨干前外侧入路', nameEn: 'Anterolateral Humerus', siteZh: '肱肌内侧部(肌皮) ↔ 外侧部(桡神经)', siteEn: 'Dual-innervated brachialis split', deficitZh: '利用肱肌双重神经支配纵行劈开肌腹；远端外侧必须辨认自肌间隔穿出的桡神经主干', deficitEn: 'Splits dual-innervated brachialis; identify radial nerve piercing lateral intermuscular septum distally', jump: { kind: 'bone', id: 'humerus_l' } },
      { key: 'app_hum_post', nameZh: '肱骨干后方入路', nameEn: 'Posterior Triceps Approach', siteZh: '肱三头肌长头与外侧头间隙', siteEn: 'Triceps long ↔ lateral heads', deficitZh: '深层切开内侧头前必须先在桡神经沟内全程显露并保护「桡神经与肱深动脉」', deficitEn: 'Identify and protect radial nerve & profunda brachii artery in spiral groove before deep incision', jump: { kind: 'bone', id: 'humerus_l' } },
      { key: 'app_radius_henry', nameZh: '桡骨掌侧 Henry 入路', nameEn: 'Volar Henry (Radius)', siteZh: '肱桡肌(桡) ↔ 旋前圆肌/桡侧腕屈肌(正中)', siteEn: 'Brachioradialis (radial) ↔ PT/FCR (median)', deficitZh: '全程神经间平面暴露桡骨全长；近端旋后肌浅深层间避开骨间后神经(PIN)，掌侧牵开保护桡动脉', deficitEn: 'True internervous plane; supinate forearm proximally to displace PIN away from surgical field', jump: { kind: 'bone', id: 'radius_l' } },
      { key: 'app_cts', nameZh: '腕管切开减压入路', nameEn: 'Carpal Tunnel Release', siteZh: '掌长肌腱尺侧 · 环指桡侧纵轴线', siteEn: 'Ulnar to palmaris longus, inline with 4th ray', deficitZh: '纵行切开腕横韧带（屈肌支持带），严禁偏桡侧误伤正中神经「鱼际返支」及偏远端掌浅弓', deficitEn: 'Divide flexor retinaculum ulnarly to spare recurrent motor branch of median nerve & palmar arch', jump: { kind: 'bone', id: 'lunate_l' } },
      { key: 'app_hip_post', nameZh: '髋后外侧 / 直接外侧入路', nameEn: 'Posterior / Lateral Hip', siteZh: '后路劈臀大肌；外侧 Hardinge 劈臀中肌', siteEn: 'Kocher-Langenbeck / Hardinge lateral', deficitZh: '后路将切断的短外旋肌群向后翻开以遮挡保护「坐骨神经」；外侧路臀中肌劈开勿超转子尖上方 5 cm 防伤臀上神经', deficitEn: 'Posterior: reflect short external rotators over sciatic nerve; Lateral: stay <5 cm above trochanter (sup. gluteal n.)', jump: { kind: 'bone', id: 'femur_l' } },
      { key: 'app_knee_med', nameZh: '膝内侧髌旁入路 (TKA)', nameEn: 'Medial Parapatellar Knee', siteZh: '股四头肌腱内缘 · 髌骨内缘 · 胫骨结节内侧', siteEn: 'Medial border of quad tendon & patella', deficitZh: '全膝关节置换标准入路；皮下注意保护隐神经髌下支（术后前外侧皮肤麻木常见原因）', deficitEn: 'Workhorse TKA exposure; protect infrapatellar branch of saphenous nerve subcutaneously', jump: { kind: 'bone', id: 'patella_l' } },
      { key: 'app_ankle_lat', nameZh: '外踝直接外侧 / 后外侧入路', nameEn: 'Lateral / Posterolateral Ankle', siteZh: '腓骨短肌(腓浅) ↔ 踇长屈肌(胫神经)', siteEn: 'Peroneals (sup. fibular) ↔ FHL (tibial)', deficitZh: '直接外侧近端前方慎防损伤穿出深筋膜的腓浅神经；后外侧入路皮下必须游离保护「腓肠神经」与小隐静脉', deficitEn: 'Protect superficial fibular nerve anteriorly and sural nerve / small saphenous vein posterolaterally', jump: { kind: 'bone', id: 'fibula_l' } },
    ],
  },
  {
    id: 'cranial_nerves',
    titleZh: '脑神经 I–XII',
    titleEn: 'CN I–XII',
    rows: [
      { key: 'cn1', nameZh: 'CN I 嗅神经', nameEn: 'CN I Olfactory', siteZh: '纯感觉 · 筛骨筛孔', siteEn: 'Sensory · Cribriform plate', deficitZh: '嗅觉传导（唯一不经丘脑）；前颅窝骨折致嗅觉丧失伴脑脊液鼻漏', deficitEn: 'Smell (bypasses thalamus); anterior fossa fx → anosmia & CSF rhinorrhea', jump: { kind: 'bone', id: 'ethmoid', modelMode: 'bp3d' } },
      { key: 'cn2', nameZh: 'CN II 视神经', nameEn: 'CN II Optic', siteZh: '纯感觉 · 视神经管', siteEn: 'Sensory · Optic canal', deficitZh: '视觉输入与对光反射传入；视交叉受压致双颞侧偏盲，损伤见 RAPD 阳性', deficitEn: 'Vision & PLR afferent; chiasmal lesion → bitemporal hemianopia, RAPD+', jump: { kind: 'bone', id: 'sphenoid', modelMode: 'bp3d' } },
      { key: 'cn3', nameZh: 'CN III 动眼神经', nameEn: 'CN III Oculomotor', siteZh: '运动+副交感 · 眶上裂', siteEn: 'Motor+PS · Sup. orbital fissure', deficitZh: '上睑下垂、眼球外下斜视、瞳孔散大对光消失（警惕后交通动脉瘤压迫）', deficitEn: 'Ptosis, down-and-out gaze, mydriasis (rule out PComm aneurysm)', jump: { kind: 'bone', id: 'sphenoid', modelMode: 'bp3d' } },
      { key: 'cn4', nameZh: 'CN IV 滑车神经', nameEn: 'CN IV Trochlear', siteZh: '纯运动 · 眶上裂', siteEn: 'Motor · Sup. orbital fissure', deficitZh: '唯一自脑干背侧出脑；支配上斜肌，损伤致下楼复视、头向健侧倾斜代偿', deficitEn: 'Only dorsal exit; SO palsy → diplopia descending stairs, head tilt away', jump: { kind: 'bone', id: 'sphenoid', modelMode: 'bp3d' } },
      { key: 'cn5', nameZh: 'CN V 三叉神经 (V₁/V₂/V₃)', nameEn: 'CN V Trigeminal', siteZh: '混合 · 眶上裂/圆孔/卵圆孔', siteEn: 'Mixed · SOF / Rotundum / Ovale', deficitZh: '面部感觉与咀嚼肌运动（角膜反射传入 V₁）；损伤致下颌偏向患侧', deficitEn: 'Facial sensation & mastication (corneal afferent V₁); jaw deviates toward lesion', jump: { kind: 'bone', id: 'mandible', modelMode: 'bp3d' } },
      { key: 'cn6', nameZh: 'CN VI 外展神经', nameEn: 'CN VI Abducens', siteZh: '纯运动 · 眶上裂', siteEn: 'Motor · Sup. orbital fissure', deficitZh: '支配外直肌；颅内行程长，颅高压/海绵窦病变最早出现内斜视、水平复视', deficitEn: 'LR palsy → esotropia & horizontal diplopia; earliest sign in raised ICP/cavernous sinus', jump: { kind: 'bone', id: 'sphenoid', modelMode: 'bp3d' } },
      { key: 'cn7', nameZh: 'CN VII 面神经', nameEn: 'CN VII Facial', siteZh: '混合+副交感 · 内耳门/茎乳孔', siteEn: 'Mixed+PS · IAM / Stylomastoid', deficitZh: '表情肌、舌前 2/3 味觉、镫骨肌（听觉过敏）；核下性累及额纹，核上性保留额纹', deficitEn: 'Facial expression, ant. 2/3 taste, hyperacusis; LMN affects forehead, UMN spares it', jump: { kind: 'bone', id: 'temporal_l', modelMode: 'bp3d' } },
      { key: 'cn8', nameZh: 'CN VIII 前庭蜗神经', nameEn: 'CN VIII Vestibulocochlear', siteZh: '纯感觉 · 内耳门', siteEn: 'Sensory · Internal acoustic meatus', deficitZh: '听觉与平衡；桥小脑角听神经瘤常伴单侧感音神经性聋、耳鸣与眩晕', deficitEn: 'Hearing & balance; CPA schwannoma → unilateral SNHL, tinnitus, vertigo', jump: { kind: 'bone', id: 'temporal_l', modelMode: 'bp3d' } },
      { key: 'cn9', nameZh: 'CN IX 舌咽神经', nameEn: 'CN IX Glossopharyngeal', siteZh: '混合+副交感 · 颈静脉孔', siteEn: 'Mixed+PS · Jugular foramen', deficitZh: '舌后 1/3 味/感觉、咽反射传入、腮腺分泌；损伤致咽反射减弱', deficitEn: 'Post. 1/3 taste/sensation, gag afferent, parotid secretion', jump: { kind: 'bone', id: 'occipital', modelMode: 'bp3d' } },
      { key: 'cn10', nameZh: 'CN X 迷走神经', nameEn: 'CN X Vagus', siteZh: '混合+副交感 · 颈静脉孔', siteEn: 'Mixed+PS · Jugular foramen', deficitZh: '软腭/咽喉运动（咽反射传出）及胸腹内脏副交感；损伤致悬雍垂偏向健侧、声嘶', deficitEn: 'Palate/larynx (gag efferent) & autonomic; uvula deviates away, hoarseness', jump: { kind: 'multi', id: 'larynx' } },
      { key: 'cn11', nameZh: 'CN XI 副神经', nameEn: 'CN XI Accessory', siteZh: '纯运动 · 颈静脉孔（脊髓根经枕骨大孔入）', siteEn: 'Motor · Jugular foramen', deficitZh: '支配胸锁乳突肌（转头向对侧）与斜方肌（耸肩）；颈后三角活检易损伤', deficitEn: 'SCM (turns head contralateral) & trapezius (shrug); at risk in post. triangle biopsy', jump: { kind: 'bone', id: 'occipital', modelMode: 'bp3d' } },
      { key: 'cn12', nameZh: 'CN XII 舌下神经', nameEn: 'CN XII Hypoglossal', siteZh: '纯运动 · 舌下神经管', siteEn: 'Motor · Hypoglossal canal', deficitZh: '支配舌内/外肌；核下性损伤伸舌偏向患侧，伴同侧舌肌萎缩与纤颤', deficitEn: 'Tongue motor; LMN lesion causes tongue deviation toward affected side with atrophy', jump: { kind: 'bone', id: 'occipital', modelMode: 'bp3d' } },
    ],
  },
  {
    id: 'fractures',
    titleZh: '骨折分型',
    titleEn: 'Fx Grades',
    rows: [
      { key: 'fx_garden', nameZh: '股骨颈 Garden 分型 (I–IV)', nameEn: 'Garden Femoral Neck (I–IV)', siteZh: '股骨头血供评估 · 旋股内侧动脉', siteEn: 'AVN risk · MFCA supply', deficitZh: 'I 不完全外翻嵌插；II 完全无移位；III 完全部分移位；IV 完全全移位（高龄 III/IV 多行关节置换）', deficitEn: 'I incomplete/valgus impacted; II complete nondisplaced; III partial; IV complete displacement', jump: { kind: 'bone', id: 'femur_l' } },
      { key: 'fx_schatzker', nameZh: '胫骨平台 Schatzker 分型 (I–VI)', nameEn: 'Schatzker Tibial Plateau (I–VI)', siteZh: '膝关节面塌陷与软组织损伤', siteEn: 'Articular step-off & ligaments', deficitZh: 'I 外侧劈裂；II 外侧劈裂塌陷；III 纯外侧塌陷；IV 内侧髁；V 双髁；VI 干骺端分离（警惕骨筋膜室综合征）', deficitEn: 'I lat. split; II split-depress; III pure depress; IV medial; V bicondylar; VI shaft dissociation', jump: { kind: 'bone', id: 'tibia_l' } },
      { key: 'fx_weber', nameZh: '踝关节 Danis-Weber (A/B/C)', nameEn: 'Danis-Weber Ankle (A/B/C)', siteZh: '以「下胫腓联合」平面为基准', siteEn: 'Relative to syndesmosis', deficitZh: 'A 联合下方（多保守）；B 经联合水平；C 联合上方（包括 Maisonneuve 高位腓骨颈骨折，常需固定联合）', deficitEn: 'A infrasyndesmotic; B transsyndesmotic; C suprasyndesmotic (incl. Maisonneuve)', jump: { kind: 'bone', id: 'fibula_l' } },
      { key: 'fx_neer', nameZh: '肱骨近端 Neer 分型 (1–4 部分)', nameEn: 'Neer Proximal Humerus (1–4 Part)', siteZh: '四部分：头 / 大小结节 / 干', siteEn: 'Head / GT / LT / Shaft', deficitZh: '移位阈值：成角 > 45° 或分离 > 1 cm 才计为独立部分（小结节/大结节/解剖颈/外科颈），警惕腋神经损伤', deficitEn: 'Displacement = >45° angulation or >1 cm separation; screen axillary nerve function', jump: { kind: 'bone', id: 'humerus_l' } },
      { key: 'fx_denis', nameZh: '胸腰椎 Denis 三柱理论', nameEn: 'Denis Three-Column Spine', siteZh: '前柱 / 中柱 / 后柱稳定性', siteEn: 'Anterior / Middle / Posterior', deficitZh: '前柱=前纵韧带+椎体前2/3；中柱=椎体后1/3+后纵韧带；后柱=弓板韧带复合体。累及 ≥2 柱或中柱多不稳定', deficitEn: 'Middle column = post. 1/3 body & PLL; ≥2 columns (or middle column) → unstable', jump: { kind: 'bone', id: 'l4' } },
      { key: 'fx_gustilo', nameZh: '开放骨折 Gustilo-Anderson', nameEn: 'Gustilo-Anderson Open Fx', siteZh: '清创与抗生素升级指征', siteEn: 'Soft tissue & vascular injury', deficitZh: 'I <1 cm 低能量；II 1–10 cm 无广泛剥脱；IIIa >10 cm 可覆盖；IIIb 广泛骨膜剥脱需皮瓣；IIIc 伴须修复主干动脉伤', deficitEn: 'I <1 cm; II 1–10 cm; IIIa >10 cm coverable; IIIb flap needed; IIIc arterial repair required', jump: { kind: 'bone', id: 'tibia_l' } },
      { key: 'fx_salter', nameZh: '儿童骨骺 Salter-Harris (I–V)', nameEn: 'Salter-Harris Physis (I–V)', siteZh: 'SALTR 口诀 · 生长板预后', siteEn: 'Mnemonic: S-A-L-T-R', deficitZh: 'I 滑脱(Straight)；II 累及干骺端(Above，最常见)；III 累及骨骺关节面(Lower)；IV 贯通(Through)；V 压缩(ERasure，预后最差)', deficitEn: 'I Straight; II Above (most common); III Lower (articular); IV Through; V cRush (worst)', jump: { kind: 'bone', id: 'radius_l' } },
      { key: 'fx_odontoid', nameZh: '齿状突 Anderson-D’Alonzo', nameEn: 'Odontoid (Anderson-D’Alonzo)', siteZh: '枢椎 C2 · 骨不连风险分层', siteEn: 'C2 dens · Nonunion risk', deficitZh: 'I 尖端斜行（稳定）；II 颈部基底部（血供差、骨不连率最高）；III 延及 C2 椎体（松质骨血供好、多支具愈合）', deficitEn: 'I tip (stable); II waist/base (highest nonunion); III into C2 body (best healing)', jump: { kind: 'bone', id: 'c2_axis' } },
    ],
  },
]

// 多系统双语临床病例推理题库（题干隐藏答案结构名，支持男/女多系统模型临床测验）
export const MULTI_CLINICAL_QUESTIONS = {
  heart: {
    qZh: '胸片示心胸比 > 0.52，听诊于左第 5 肋间锁骨中线内侧闻及舒张期隆隆样杂音，受累瓣膜所属的核心泵血器官是？',
    qEn: 'PA chest radiograph shows cardiothoracic ratio > 0.52 with a rumbling diastolic murmur at the left 5th ICS midclavicular line. Which central organ houses the affected valve?',
  },
  coronary_arteries: {
    qZh: '急性胸痛患者心电图 II、III、aVF 导联 ST 段弓背向上抬高并伴二度房室传导阻滞，急性闭塞的血管属于？',
    qEn: 'Acute chest pain with ST-segment elevation in leads II, III, and aVF complicated by AV nodal block indicates occlusion within which vascular tree?',
  },
  aorta: {
    qZh: '高血压患者突发胸背部撕裂样剧痛，双上肢收缩压相差 30 mmHg，CTA 见升段与弓部真假双腔内膜片，受累主干血管是？',
    qEn: 'Sudden tearing chest-to-back pain with a 30 mmHg inter-arm BP differential and an ascending intimal flap on CTA involves which great vessel?',
  },
  carotid_l: {
    qZh: '于甲状软骨上缘（C4 水平）分为颅内与颌面两大分支，其分叉处窦部受压可诱发迷走反射性心动过缓的颈部动脉是？',
    qEn: 'Which neck artery bifurcates at the C4 upper thyroid cartilage level and contains a baroreceptor sinus capable of triggering reflex bradycardia?',
  },
  vena_cava_superior: {
    qZh: '右肺尖恶性肿瘤压迫纵隔导致头面部及双上肢水肿、颈静脉怒张与前胸壁浅表静脉曲张，受阻的回心大静脉是？',
    qEn: 'Facial/upper-extremity edema, distended neck veins, and chest wall venous collaterals from a right apical mass result from obstruction of which vein?',
  },
  lung_r: {
    qZh: '幼儿误吸花生米或气管插管过深时，因同侧主支气管更粗、更短且走行更陡直而最常受累的一侧呼吸器官是？',
    qEn: 'Because its main bronchus is wider, shorter, and more vertical, aspirated foreign bodies or deep endotracheal tubes preferentially enter which organ?',
  },
  trachea: {
    qZh: '由 C 形透明软骨环支撑、于胸骨角（T4–T5）水平形成隆嵴并向左右两侧分叉的纵隔主气道结构是？',
    qEn: 'Supported by C-shaped hyaline cartilage rings, which midline airway structure bifurcates at the carina (T4–T5 sternal angle level)?',
  },
  larynx: {
    qZh: '甲状腺全切术后患者出现声音嘶哑，严重双侧神经受损时可因声带内收引发急性吸气性喘鸣与窒息，受累发声气道器官是？',
    qEn: 'Hoarseness or acute stridor due to vocal fold adduction after total thyroidectomy reflects nerve injury to which phonatory airway organ?',
  },
  diaphragm: {
    qZh: '由 C3–C5 神经支配，分别在 T8、T10、T12 水平开设三大裂孔供腔静脉、消化道与大动脉穿过的圆顶状骨骼肌是？',
    qEn: 'Innervated by C3–C5, which dome-shaped muscle features major apertures at T8, T10, and T12 for the IVC, GI tract, and descending aorta?',
  },
  esophagus: {
    qZh: '全长存在距门齿 15/25/40 cm 三处生理狭窄，剧烈呕吐后突发胸痛与纵隔气肿（Boerhaave 综合征）提示全层破裂的器官是？',
    qEn: 'Marked by three anatomic constrictions (~15, 25, 40 cm), which muscular tube suffers transmural rupture with pneumomediastinum after forceful retching (Boerhaave)?',
  },
  stomach: {
    qZh: '后壁慢性消化性溃疡穿孔易侵蚀深面紧邻动脉干致大呕血黑便，且壁细胞分泌内因子促进维生素 B₁₂ 吸收的上消化道囊袋器官是？',
    qEn: 'Which J-shaped digestive organ secretes intrinsic factor and risks gastroduodenal artery erosion when a posterior peptic ulcer perforates?',
  },
  liver: {
    qZh: '接收门静脉与固有动脉双重血供、按血管分布划分为 8 个 Couinaud 功能段，外伤大出血可用 Pringle 手法临时阻断入流的器官是？',
    qEn: 'Divided into eight functional Couinaud segments with dual portal-arterial inflow controlled by the Pringle maneuver, which organ is this?',
  },
  gallbladder: {
    qZh: '右上腹深压时嘱患者深吸气出现疼痛性吸气骤停（Murphy 征阳性），微创切除须在 Calot 三角内辨认供血动脉的器官是？',
    qEn: 'Inspiratory arrest during RUQ palpation (positive Murphy sign) points to acute inflammation of which organ dissected via Calot triangle?',
  },
  pancreas: {
    qZh: '头部肿瘤常引起无痛性梗阻性黄疸伴肿大无痛胆囊（Courvoisier 征），重症炎症可见脐周 Cullen 征的腹膜后腺体是？',
    qEn: 'Head tumors classically produce painless jaundice with a nontender palpable gallbladder (Courvoisier sign) in which retroperitoneal exocrine-endocrine gland?',
  },
  spleen: {
    qZh: '位于左第 9–11 肋深面、腹部闭合性钝挫伤最易破裂，且膈下积血可牵涉引起左肩痛（Kehr 征）的淋巴造血器官是？',
    qEn: 'Protected by left ribs 9–11, which solid organ is most frequently ruptured in blunt abdominal trauma, causing referred left shoulder pain (Kehr sign)?',
  },
  appendix: {
    qZh: '急性炎症典型表现为脐周牵涉痛数小时后转移并固定于右髂前上棘与脐连线中外 1/3 交点（McBurney 点）的结构是？',
    qEn: 'Periumbilical pain migrating to tenderness one-third along the line from the right ASIS to the umbilicus (McBurney point) characterizes inflammation of which structure?',
  },
  colon: {
    qZh: '肠系膜上、下动脉交界处的脾曲（Griffiths 点）在低灌注休克时极易发生缺血性黏膜坏死便血，该消化道节段属于？',
    qEn: 'Hypoperfusion across the Griffiths watershed point at the splenic flexure classically causes ischemic mucosal sloughing in which bowel structure?',
  },
  kidney_l: {
    qZh: '肋脊角叩击痛阳性且因上方无肝右叶压迫而位置较对侧略高 1–2 cm，直接接受腹主动脉侧支灌注的成对滤过器官是？',
    qEn: 'Sitting 1–2 cm higher than its contralateral partner and assessed via costovertebral angle percussion tenderness, which left retroperitoneal organ is this?',
  },
  ureter_l: {
    qZh: '全程有 3 处生理狭窄易嵌顿草酸钙结石致剧烈绞痛，盆段在女性子宫动脉下方穿过（“桥下流水”）的肌性管道是？',
    qEn: 'Featuring three stone-impaction narrowings and passing inferior to the uterine artery ("water under the bridge"), which retroperitoneal duct is this?',
  },
  bladder: {
    qZh: '充盈状态下遭受下腹钝击易在覆有腹膜的顶壁发生腹膜内破裂，而骨盆骨折多致其腹膜外破裂的储尿器官是？',
    qEn: 'Blunt trauma when distended ruptures its peritonealized dome intraperitoneally, whereas pelvic ring fractures cause extraperitoneal tears of which organ?',
  },
  uterus: {
    qZh: '受盆内脏神经与交感丛支配，两侧主韧带内供血动脉横跨输尿管前上方，切除术中须严防误扎输尿管的女性盆腔器官是？',
    qEn: 'Supplied by vessels crossing superior-anterior to the ureters within the cardinal ligaments, which female pelvic muscular organ is this?',
  },
  brain: {
    qZh: '左侧中动脉 (MCA) 主干栓塞可导致右侧面肌及上肢重于下肢的偏瘫，并伴发运动性或感觉性失语，受累中枢结构是？',
    qEn: 'Occlusion of its left middle arterial trunk produces contralateral face/arm-predominant hemiparesis with Broca or Wernicke aphasia. Which CNS organ is affected?',
  },
  spinal_cord: {
    qZh: '成人下端圆锥终止于 L1–L2 水平，若发生半切损伤（Brown-Séquard）会出现同侧深感觉/运动丧失与对侧痛温觉丧失的结构是？',
    qEn: 'Terminating at L1–L2 in adults, hemisection of which structure produces ipsilateral motor/proprioception loss and contralateral pain/temperature loss?',
  },
  deltoid_l: {
    qZh: '肱骨外科颈骨折伤及腋神经后，患者肩部外侧圆隆塌陷呈“方肩”且主动外展上臂 15°–90° 丧失，瘫痪的肌群是？',
    qEn: 'Axillary nerve injury from a surgical neck fracture flattens the shoulder contour and abolishes 15°–90° arm abduction due to paralysis of which muscle?',
  },
  gluteal_l: {
    qZh: '臀上神经 (L4–S1) 受损导致患侧单腿站立时对侧骨盆下沉（Trendelenburg 征阳性），功能障碍的髋周肌群是？',
    qEn: 'Superior gluteal nerve palsy causes the contralateral pelvis to droop during single-leg stance (positive Trendelenburg sign) due to weakness of which muscle group?',
  },
  shin_muscles_l: {
    qZh: '腓骨颈骨折压迫腓深神经后患者踝关节背伸无力、行走呈高抬腿“跨阈步态”（足下垂），受累的小腿肌群是？',
    qEn: 'Fibular neck trauma injuring the deep fibular nerve produces foot drop and a steppage gait by denervating which anterior leg muscle compartment?',
  },
}

export const MULTI_CLINICAL_QUIZ_KEYS = Object.keys(MULTI_CLINICAL_QUESTIONS)

export function getMultiClinicalQuestion(rawKey) {
  if (!rawKey) return null
  const norm = rawKey.trim().toLowerCase().replace(/\s+/g, '_')
  if (MULTI_CLINICAL_QUESTIONS[norm]) return MULTI_CLINICAL_QUESTIONS[norm]
  const baseL = norm.replace(/_r$/, '_l')
  return MULTI_CLINICAL_QUESTIONS[baseL] || null
}

function mapVertebraTokenToBoneId(token) {
  const t = (token || '').toLowerCase()
  if (t === 'c1') return 'c1_atlas'
  if (t === 'c2') return 'c2_axis'
  if (t === 's1') return 'sacrum'
  if (/^[ctl]\d+$/.test(t)) return t
  return null
}

// BP3D 242 精细模型附属结构（23 椎间盘 / 16 肋软骨 / 2 足底籽骨）临床深度解析
export function getExtraClinicalProfile(extra) {
  if (!extra || !extra.id) return null
  const raw = extra.id.replace(/^extra:/, '').toLowerCase()

  const discMatch = raw.match(/^intervertebral-disc-([ctl]\d+)-([ctls]\d+)$/)
  if (discMatch) {
    const upper = discMatch[1].toUpperCase()
    const lower = discMatch[2].toUpperCase()
    const adjacentBoneIds = [mapVertebraTokenToBoneId(discMatch[1]), mapVertebraTokenToBoneId(discMatch[2])].filter(Boolean)
    const pair = `${upper}-${lower}`

    if (upper.startsWith('C')) {
      const rootNum = lower === 'T1' ? 'C8' : lower
      const specific = {
        'C4-C5': {
          zh: '后外侧突出常压迫 C5 神经根：肩外侧袖章区麻木、三角肌外展减弱，肱二头肌反射可受累。',
          en: 'Posterolateral herniation compresses C5 root: lateral shoulder numbness & weak deltoid abduction.',
        },
        'C5-C6': {
          zh: '颈椎高频突出节段！压迫 C6 神经根：拇指/食指麻木，屈肘与桡侧伸腕减弱，肱二头肌/肱桡肌反射减弱。',
          en: 'High-frequency cervical level! Compresses C6 root: thumb/index paresthesia, weak biceps/wrist extension, diminished biceps/brachioradialis reflex.',
        },
        'C6-C7': {
          zh: '最常见颈椎间盘突出节段！压迫 C7 神经根：中指麻木，肱三头肌伸肘与屈腕减弱，肱三头肌反射减弱。',
          en: 'Most common cervical disc herniation! Compresses C7 root: middle finger paresthesia, weak triceps/wrist flexion, diminished triceps reflex.',
        },
        'C7-T1': {
          zh: '压迫 C8 神经根（经 C7–T1 椎间孔穿出）：环指/小指麻木，手内在肌与屈指握力减弱。',
          en: 'Compresses C8 root: ring/little finger paresthesia and intrinsic hand / finger flexor weakness.',
        },
      }[pair]
      return {
        titleZh: `神经根定位法则（主累 ${rootNum} 根）`,
        titleEn: `Cervical Root Rule (${rootNum} Root)`,
        mechanismZh: `颈神经根自同序数椎体上方穿出（C8 自 C7–T1 穿出），故 ${upper}–${lower} 后外侧突出压迫「${rootNum} 神经根」；中央型大突出可压迫颈髓致四肢上运动神经元征（Hoffmann 征阳性）。`,
        mechanismEn: `Cervical roots exit above their numbered pedicle (C8 at C7–T1), so ${upper}–${lower} posterolateral herniation compresses the ${rootNum} root; central extrusion risks cervical myelopathy.`,
        deficitZh: specific?.zh || `后外侧突出主要累及 ${rootNum} 神经根（颈枕肩部放射痛）；钩椎关节（Luschka 关节）骨赘增生易合并椎间孔狭窄。`,
        deficitEn: specific?.en || `Posterolateral herniation affects the ${rootNum} nerve root; uncovertebral (Luschka) osteophytes narrow the neural foramen.`,
        redFlagZh: 'Spurling 压颈试验可诱发上肢放射痛；若伴踩棉花感、束带感或病理征阳性提示脊髓型颈椎病，忌粗暴手法推拿。',
        redFlagEn: 'Positive Spurling maneuver reproduces radicular pain; gait instability or hyperreflexia signals cervical spondylotic myelopathy.',
        adjacentBoneIds,
      }
    }

    if (upper.startsWith('T')) {
      const isJunction = pair === 'T12-L1'
      return {
        titleZh: isJunction ? '胸腰交界与脊髓圆锥毗邻' : '胸段椎管狭窄与脊髓压迫',
        titleEn: isJunction ? 'Thoracolumbar Conus Level' : 'Thoracic Canal & Myelopathy',
        mechanismZh: isJunction
          ? 'T12–L1 处于较固定的后凸胸椎向活动前凸腰椎的力学转换点，后方紧邻成人脊髓圆锥 (L1–L2)。'
          : `胸椎受肋笼保护活动度小，椎间盘突出相对少见（多伴钙化），但胸段椎管容积狭小、脊髓血供属分水岭区。`,
        mechanismEn: isJunction
          ? 'Mechanical transition between rigid thoracic kyphosis and mobile lumbar lordosis, directly anterior to the adult conus medullaris.'
          : 'Rib-cage stability makes thoracic herniation uncommon (often calcified), but the narrow thoracic canal leaves the cord vulnerable.',
        deficitZh: isJunction
          ? '突出可引起上+下运动神经元混合体征、鞍区感觉异常及早期膀胱直肠括约肌功能障碍（圆锥综合征）。'
          : '一旦突出极易压迫胸髓产生肋间带状束带痛及下肢痉挛性截瘫、腱反射亢进、Babinski 征阳性（感觉平面参考：T4 乳头、T6 剑突、T10 脐）。',
        deficitEn: isJunction
          ? 'Compression produces mixed UMN/LMN deficits, perianal sensory loss, and early bowel/bladder dysfunction (conus medullaris syndrome).'
          : 'Cord compression causes band-like thoracic pain and UMN signs (spasticity, hyperreflexia, Babinski+; dermatomes: T4 nipple, T6 xiphoid, T10 umbilicus).',
        redFlagZh: '胸髓耐受压迫差，后路单纯椎板切除牵拉脊髓风险高，多需侧前方或经椎弓根入路减压。',
        redFlagEn: 'Avoid cord retraction during decompression; posterolateral/transthoracic approaches are preferred over simple laminectomy.',
        adjacentBoneIds,
      }
    }

    // Lumbar discs (L1-L2 .. L5-S1)
    const traversingRoot = lower
    const exitingRoot = upper
    const specificL = {
      'L3-L4': {
        zh: '后外侧突出压迫行走根 L4：大腿前侧至小腿内侧/内踝麻木，胫骨前肌踝背伸减弱，膝腱反射减弱；股神经牵拉试验阳性。',
        en: 'Posterolateral herniation compresses traversing L4 root: medial leg/malleolus numbness, weak ankle dorsiflexion, diminished patellar reflex.',
      },
      'L4-L5': {
        zh: '最常见腰突节段之一！后外侧突出压迫行走根 L5：小腿外侧及足背第 1 趾蹼麻木，踇长伸肌（踇背伸）与足背伸减弱；直腿抬高试验阳性。',
        en: 'Top lumbar herniation level! Posterolateral compresses traversing L5 root: lateral leg/dorsal foot numbness & weak great-toe (EHL) dorsiflexion.',
      },
      'L5-S1': {
        zh: '最常见腰突节段之一！后外侧突出压迫行走根 S1：小腿后侧、外踝及足外侧缘麻木，跖屈（踮脚尖）无力，跟腱反射减弱。',
        en: 'Top lumbar herniation level! Posterolateral compresses traversing S1 root: lateral foot numbness, weak plantarflexion, diminished Achilles reflex.',
      },
    }[pair]
    return {
      titleZh: `行走根 ${traversingRoot} vs 出口根 ${exitingRoot}`,
      titleEn: `Traversing ${traversingRoot} vs. Exiting ${exitingRoot}`,
      mechanismZh: `腰神经根自上位椎弓根下方穿出椎间孔，故 ${upper}–${lower} 常见的「后外侧（旁中央）突出」避开已穿出的 ${exitingRoot}，专压下一节行走根「${traversingRoot}」；仅少见的「极外侧（椎间孔型）突出」压迫本节出口根「${exitingRoot}」。`,
      mechanismEn: `Because lumbar roots exit beneath the upper pedicle above the disc, posterolateral ${upper}–${lower} herniation compresses the traversing ${traversingRoot} root, whereas far-lateral foraminal herniation compresses the exiting ${exitingRoot} root.`,
      deficitZh: specificL?.zh || `后外侧突出累及 ${traversingRoot} 神经根（腹股沟/大腿前侧放射痛，屈髋或伸膝肌力减退，股神经牵拉试验可阳性）。`,
      deficitEn: specificL?.en || `Posterolateral herniation compresses the traversing ${traversingRoot} root (anterior thigh radiation, hip flexion/knee extension weakness).`,
      redFlagZh: '马尾综合征红旗征：鞍区麻木、急性尿潴留/充溢性尿失禁、肛门括约肌松弛或双侧进行性足下垂 → 需急诊 MRI 与外科减压！',
      redFlagEn: 'Cauda equina red flags: saddle anesthesia, urinary retention/incontinence, lax anal tone, or bilateral motor deficit → emergent MRI & decompression.',
      adjacentBoneIds,
    }
  }

  if (extra.kind === 'cartilage') {
    const side = raw.startsWith('right-') ? 'r' : 'l'
    const numWordMatch = raw.match(/^(?:left|right)-([a-z]+)-costal-cartilage$/)
    const wordMap = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7 }
    const n = numWordMatch ? wordMap[numWordMatch[1]] : null
    const adjacentBoneIds = n
      ? ['sternum', `rib_${side}${n}`]
      : [`rib_${side}8`, `rib_${side}9`, `rib_${side}10`]
    return {
      titleZh: n === 2 ? 'Louis 角定标与肋软骨炎鉴别' : (n ? '胸肋关节与胸痛鉴别' : '肋弓体表标志与季肋区保护'),
      titleEn: n === 2 ? 'Angle of Louis & Costochondritis' : (n ? 'Costochondral Pain Differential' : 'Costal Margin Landmark'),
      mechanismZh: n
        ? `第 ${n} 肋透明软骨连接真肋骨性端与胸骨${n === 1 ? '柄（不动软骨结合）' : n === 2 ? '柄体交界（胸骨角 T4–T5）' : '体侧缘胸肋关节'}，赋予胸廓呼吸顺应性。`
        : '第 8–10 假肋软骨借纤维软骨依次连接上位肋软骨构成肋弓（Costal arch），界定胸廓下口与上腹部体表分区。',
      mechanismEn: n
        ? `Hyaline costal cartilage ${n} links the bony rib to the sternum${n === 2 ? ' at the sternal angle (T4–T5)' : ''}, providing elastic thoracic compliance.`
        : 'Costal cartilages 8–10 articulate sequentially with the cartilage above to form the palpable costal margin.',
      deficitZh: '肋软骨炎 / Tietze 综合征（好发第 2–5 胸肋交界）：局部按压可完全复现胸痛，但急诊仍须先行心电图与肌钙蛋白排除急性冠脉综合征 (ACS)。',
      deficitEn: 'Costochondritis / Tietze syndrome causes reproducible localized tenderness (2nd–5th junctions); rule out ACS with ECG/troponin first.',
      redFlagZh: n
        ? '老年肋软骨渐进钙化变脆，心肺复苏胸外按压易发生胸肋或肋骨-肋软骨交界分离；超声优于平片检出纯软骨骨折。'
        : '右肋弓下锁骨中线为胆囊底体表投影（Murphy 征触诊点）；左肋弓骨折撕裂须超声/CT 排查脾包膜下血肿。',
      redFlagEn: n
        ? 'Age-related calcification predisposes to costochondral separation during CPR; ultrasound detects non-calcified cartilage fractures missed on X-ray.'
        : 'Right costal margin at MCL marks the gallbladder fundus (Murphy sign); left costal arch trauma warrants splenic evaluation.',
      adjacentBoneIds,
    }
  }

  if (extra.kind === 'sesamoid') {
    const side = raw.startsWith('right-') ? 'r' : 'l'
    return {
      titleZh: '第一跖趾负重滑轮与二分籽骨鉴别',
      titleEn: '1st MTP Pulley & Bipartite Differential',
      mechanismZh: '胫侧（内侧）与腓侧（外侧）两枚籽骨包埋于踇短屈肌 (FHB) 双头肌腱内，紧贴第 1 跖骨头跖面，增大跖屈力臂并保护踇长屈肌腱。',
      mechanismEn: 'Tibial and fibular sesamoids sit within the dual heads of flexor hallucis brevis beneath the 1st metatarsal head, acting as a weight-bearing pulley.',
      deficitZh: '芭蕾/短跑蹬地易发籽骨炎、应力骨折或「草地趾」（Turf toe，第 1 跖趾跖板过度背伸撕裂致蹬离剧痛与前足失稳）。',
      deficitEn: 'Repetitive push-off or hyperextension causes sesamoiditis, stress fracture, or "turf toe" (plantar plate sprain/rupture).',
      redFlagZh: '影像鉴别：约 10%–30% 正常人存在先天性「二分籽骨」（多为内侧胫侧籽骨，边缘圆钝硬化、总体体积偏大），勿误诊为急性横断骨折（边缘锐利无硬化）。',
      redFlagEn: 'Radiology pearl: congenital bipartite sesamoid (usually medial/tibial, smooth corticated margins) occurs in 10%–30% — distinguish from acute sharp-margined fracture.',
      adjacentBoneIds: [`mt1_${side}`, `pp_bigtoe_${side}`],
    }
  }

  return null
}

export function formatExtraStudyMarkdown({ extra, ecp, isZh = true }) {
  if (!extra) return ''
  const lines = [
    `## ${isZh ? extra.nameZh : extra.nameEn} (${isZh ? extra.nameEn : extra.nameZh})`,
  ]
  if (extra.fma) lines.push(`- **FMA**: ${extra.fma}`)
  if (ecp) {
    lines.push(`- **${isZh ? ecp.titleZh : ecp.titleEn}**: ${isZh ? ecp.mechanismZh : ecp.mechanismEn}`)
    lines.push(`- **${isZh ? '临床表现' : 'Clinical Presentation'}**: ${isZh ? ecp.deficitZh : ecp.deficitEn}`)
    lines.push(`- **${isZh ? '诊疗警示' : 'Clinical Warning'}**: ${isZh ? ecp.redFlagZh : ecp.redFlagEn}`)
  } else {
    lines.push(`- **${isZh ? '概述' : 'Overview'}**: ${isZh ? extra.descriptionZh : extra.descriptionEn}`)
  }
  return lines.join('\n')
}

export function formatBoneStudyMarkdown({ bone, meta, fmaId, cp, note, isZh = true }) {
  if (!bone) return ''
  const lines = [
    `## ${isZh ? bone.nameZh : bone.nameEn} (${isZh ? bone.nameEn : bone.nameZh})`,
  ]
  const codes = [meta?.latinName ? `TA2: ${meta.latinName}` : null, fmaId ? `FMA: ${fmaId}` : null].filter(Boolean)
  if (codes.length) lines.push(`- **${isZh ? '标准命名' : 'Nomenclature'}**: ${codes.join(' | ')}`)
  if (cp) {
    lines.push(`- **${isZh ? '经典骨折' : 'Fractures'}**: ${isZh ? cp.fracturesZh : cp.fracturesEn}`)
    lines.push(`- **${isZh ? '易损结构' : 'At Risk'}**: ${isZh ? cp.atRiskZh : cp.atRiskEn}`)
    lines.push(`- **${isZh ? '查体/影像' : 'Exam / Imaging'}**: ${isZh ? cp.examZh : cp.examEn}`)
  } else if (isZh ? meta?.clinicalNote : meta?.clinicalNoteEn) {
    lines.push(`- **${isZh ? '临床要点' : 'Clinical Pearl'}**: ${isZh ? meta.clinicalNote : meta.clinicalNoteEn}`)
  }
  const lm = isZh ? meta?.landmarks : meta?.landmarksEn
  if (lm?.length) lines.push(`- **${isZh ? '骨性标志' : 'Landmarks'}**: ${lm.join('、')}`)
  if (note?.trim()) lines.push(`- **${isZh ? '个人笔记' : 'Note'}**: ${note.trim()}`)
  return lines.join('\n')
}

export function formatMultiStudyMarkdown({ part, nv, mc, isZh = true }) {
  if (!part) return ''
  const lines = [
    `## ${isZh ? part.nameZh : part.nameEn} (${isZh ? part.nameEn : part.nameZh})`,
    `- **${isZh ? '系统' : 'System'}**: ${isZh ? part.systemName : part.system}`,
  ]
  if (nv) {
    lines.push(`- **${isZh ? '神经支配' : 'Innervation'}**: ${isZh ? nv.nerveZh : nv.nerveEn}`)
    lines.push(`- **${isZh ? '主要血供' : 'Blood Supply'}**: ${isZh ? nv.arteryZh : nv.arteryEn}`)
    lines.push(`- **${isZh ? '主要功能' : 'Function'}**: ${isZh ? nv.actionZh : nv.actionEn}`)
  }
  if (mc) {
    lines.push(`- **${isZh ? mc.titleZh : mc.titleEn}**: ${isZh ? mc.bodyZh : mc.bodyEn}`)
  }
  return lines.join('\n')
}
