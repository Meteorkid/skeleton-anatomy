import test from 'node:test'
import assert from 'node:assert/strict'
import { bones, boneCategories } from '../src/data/boneData.js'
import { getBonePositions } from '../src/utils/bonePositions.js'
import {
  ANATOMY_SUBGROUPS,
  BONE_META_MAP,
  CLINICAL_QUIZ_BONE_IDS,
  RELATION_QUIZ_BONE_IDS,
  buildAnatomyTree,
  getArticulatingBoneIds,
  getBoneMeta,
  matchesBoneQuery,
} from '../src/data/boneAnatomyMeta.js'
import {
  CAMERA_PRESETS,
  CRANIUM_BONE_IDS,
  ESTIMATED_BONE_IDS,
  MESH_BACKED_BONE_IDS,
  MESH_NAME_TO_BONE,
  getPairedBoneId,
  isPosteriorBone,
  resolveBoneIdFromMeshName,
  resolveCraniumSubBone,
  stripMeshSuffix,
} from '../src/utils/meshBoneMap.js'
import { computeInventoryGrid } from '../src/utils/inventoryLayout.js'
import useStore, { buildQuizOptions, buildQuizRound, getQuizPool } from '../src/store/useStore.js'
import { CLINICAL_TOUR_TRACKS, buildShareUrl, buildStarterTourViews, buildTourTrackViews, decodeViewState, encodeViewState, validateBookmarksPayload } from '../src/utils/viewStateUrl.js'
import { getCategoryMastery, getDueBoneIds, gradeSrsCard, migrateWrongListToSrs, validateStudyProgressPayload } from '../src/utils/srsEngine.js'
import { computeAngleDeg, computeDistanceCm, SCENE_UNITS_TO_CM, validateBoneNotesPayload } from '../src/utils/geometryMeasure.js'
import { OSTEOLOGY_PINS, getPinsForBone, getPinsForModel } from '../src/data/osteologyPins.js'
import { BP3D_PIN_POSITIONS } from '../src/data/osteologyPinsBp3d.js'
import { NEUROVASCULAR_LINKS, getNeurovascularLink } from '../src/data/neurovascularLinks.js'
import { getAttachedBoneIdsForMuscle, getMuscleAttachments } from '../src/data/muscleAttachments.js'
import { splitGeometryByYGap } from '../src/utils/splitMergedMeshes.js'
import {
  AUTO_RETRY_MAX,
  clearModelLoad,
  computeDownloadProgress,
  finishModelLoad,
  formatMegabytes,
  getModelLoadSnapshot,
  getRetryDelayMs,
  inferModelModeFromPath,
  isModelLoaded,
  isRetriableModelError,
  markModelLoading,
  updateModelLoadProgress,
} from '../src/utils/modelLoadState.js'
import {
  BP3D_EXTRA_FMA,
  BP3D_FMA_BY_BONE_ID,
  getBp3dExtraInfo,
  getVerifiedFmaId,
  resolveBp3dBoneId,
} from '../src/data/bp3dManifest.js'
import {
  ANATOMY_SYSTEMS,
  MULTI_SYSTEM_KEYS,
  SYSTEM_PRESETS,
  computeMultiPartCameraPose,
  getMultiSystemLabel,
  isPosteriorMultiPart,
} from '../src/data/multiSystemCatalog.js'
import {
  AXIAL_LEVEL_PRESETS,
  BONE_CLINICAL_PROFILE_COUNT,
  CLINICAL_GUIDE_SECTIONS,
  MULTI_CLINICAL_PROFILE_COUNT,
  MULTI_CLINICAL_QUESTIONS,
  MULTI_CLINICAL_QUIZ_KEYS,
  ORTHO_REFERENCE_ANGLES,
  formatBoneStudyMarkdown,
  formatExtraStudyMarkdown,
  formatMultiStudyMarkdown,
  getBoneClinicalProfile,
  getExtraClinicalProfile,
  getMultiClinicalProfile,
  getMultiClinicalQuestion,
  matchesClinicalBoneQuery,
  matchesClinicalMultiQuery,
} from '../src/data/clinicalAtlasData.js'
import {
  createGpuStateTexture,
  setBatchPartState,
  shouldUseGpuBatching,
} from '../src/utils/gpuStateBatcher.js'
import {
  DEFAULT_EXAM_COUNT,
  buildMockExam,
  formatExamClock,
  formatExamReportMarkdown,
  summarizeExam,
} from '../src/utils/examEngine.js'

test('boneData 与 bonePositions 保持 206 块骨骼 1:1 一致', () => {
  const pos = getBonePositions()
  assert.equal(bones.length, 206)
  assert.equal(Object.keys(pos).length, 206)
  for (const cat of boneCategories) {
    const actual = bones.filter((b) => b.category === cat.id).length
    assert.equal(actual, cat.count, `分类 ${cat.id} 数量不一致`)
  }
  assert.equal(MESH_BACKED_BONE_IDS.size + ESTIMATED_BONE_IDS.size, 206)
})

test('meshBoneMap 归一化兼容 GLTFLoader 空格转下划线与点号清除', () => {
  assert.equal(stripMeshSuffix('Xiphoid process_beige_0'), 'Xiphoid_process')
  assert.equal(stripMeshSuffix('l cuboid_beige_0'), 'l_cuboid')
  assert.equal(stripMeshSuffix('sesamoids.001_beige_0'), 'sesamoids001')
  assert.equal(resolveBoneIdFromMeshName('Xiphoid_process_beige_0'), 'sternum')
  assert.equal(resolveBoneIdFromMeshName('l_interemediate_phalange_5_beige_0'), 'mp_toe5_l')

  const validIds = new Set(bones.map((b) => b.id))
  for (const [meshName, boneId] of Object.entries(MESH_NAME_TO_BONE)) {
    assert.ok(validIds.has(boneId), `无效映射: ${meshName} -> ${boneId}`)
  }
})

test('Cranium 21 块颅骨细分中心点定位准确', () => {
  const pos = getBonePositions()
  for (const id of CRANIUM_BONE_IDS) {
    const [x, y, z] = pos[id].p
    assert.equal(resolveCraniumSubBone({ x, y, z }, pos), id)
  }
})

test('对侧配对、后侧视角判断与相机预设完整', () => {
  const validIds = new Set(bones.map((b) => b.id))
  assert.equal(getPairedBoneId('femur_l', validIds), 'femur_r')
  assert.equal(getPairedBoneId('rib_r12', validIds), 'rib_l12')
  assert.equal(getPairedBoneId('sternum', validIds), null)
  assert.equal(isPosteriorBone('sacrum'), true)
  assert.equal(isPosteriorBone('scapula_l'), true)
  assert.equal(isPosteriorBone('sternum'), false)
  assert.equal(CAMERA_PRESETS.length, 8)
})

test('TA2 拉丁学名、3 级层级树、检索别名与双向关节毗邻完整', () => {
  const validIds = new Set(bones.map((b) => b.id))
  const subGroupIds = new Set(ANATOMY_SUBGROUPS.map((g) => g.id))

  for (const bone of bones) {
    const meta = BONE_META_MAP[bone.id]
    assert.ok(meta, `缺失元数据: ${bone.id}`)
    assert.ok(meta.latinName.length > 0, `缺失拉丁名: ${bone.id}`)
    assert.ok(subGroupIds.has(meta.subGroup), `无效子分组: ${bone.id} -> ${meta.subGroup}`)
    for (const nb of meta.articulations) {
      assert.ok(validIds.has(nb), `无效相邻骨骼: ${bone.id} -> ${nb}`)
      assert.ok(
        getArticulatingBoneIds(nb).includes(bone.id),
        `关节关系不对称: ${bone.id} -> ${nb}`
      )
    }
  }

  // 右侧骨骼继承左侧临床要点
  assert.ok(BONE_META_MAP.scaphoid_r.clinicalNote.includes('鼻烟窝'))
  assert.ok(BONE_META_MAP.femur_r.landmarks.length > 0)

  // 层级树总数等于 206
  const tree = buildAnatomyTree(bones, boneCategories)
  const treeTotal = tree.reduce(
    (sum, cat) => sum + cat.subGroups.reduce((s2, sg) => s2 + sg.bones.length, 0),
    0
  )
  assert.equal(treeTotal, 206)

  // 搜索命中拉丁名与别名缩写
  const atlas = bones.find((b) => b.id === 'c1_atlas')
  assert.equal(matchesBoneQuery(atlas, 'Atlas (CI)'), true)
  assert.equal(matchesBoneQuery(atlas, 'C1'), true)
  const scaphoid = bones.find((b) => b.id === 'scaphoid_l')
  assert.equal(matchesBoneQuery(scaphoid, '鼻烟窝'), true)
})

test('四模式测验题库与选项生成有效且无重复', () => {
  assert.ok(CLINICAL_QUIZ_BONE_IDS.length >= 25)
  assert.ok(RELATION_QUIZ_BONE_IDS.length >= 150)

  for (const mode of ['identify', 'find', 'relation', 'clinical']) {
    const pool = getQuizPool('mesh', [], mode)
    assert.ok(pool.length >= 10, `模式 ${mode} 题库过少`)
    const sample = pool[0].id
    const round = buildQuizRound(sample, 'mesh', [], mode)
    assert.equal(round.options.length, 4)
    assert.equal(new Set(round.options).size, 4)
    assert.ok(round.options.includes(round.correctOptionId))
    if (mode === 'relation') {
      assert.ok(getArticulatingBoneIds(sample).includes(round.correctOptionId))
    }
  }

  // 错题本范围选项补齐 4 个不重复选项
  const wrongOpts = buildQuizOptions('femur_l', 'wrong', ['femur_l'])
  assert.equal(wrongOpts.length, 4)
  assert.equal(new Set(wrongOpts).size, 4)
  assert.ok(wrongOpts.includes('femur_l'))
})

test('无重叠陈列视图为全部 183 个 mesh 分配互不重叠的网格槽位', () => {
  const items = Array.from({ length: 183 }, (_, i) => ({
    id: `mesh_${i}`,
    category: boneCategories[i % boneCategories.length].id,
    maxDim: 0.4,
  }))
  const grid = computeInventoryGrid(items, { cols: 16, cellX: 0.9, cellY: 0.88 })
  assert.equal(grid.size, 183)
  const cellKeys = new Set([...grid.values()].map((p) => `${p.row}:${p.col}`))
  assert.equal(cellKeys.size, 183)
})

test('BP3D 242 映射、真实 FMA ID、软骨与椎间盘元数据有效', () => {
  assert.equal(Object.keys(BP3D_FMA_BY_BONE_ID).length, 199)
  assert.equal(Object.keys(BP3D_EXTRA_FMA).length, 41)
  assert.equal(resolveBp3dBoneId('left-parietal-bone'), 'parietal_l')
  assert.equal(resolveBp3dBoneId('sphenoid-bone'), 'sphenoid')
  assert.equal(resolveBp3dBoneId('xiphoid-process'), 'sternum')
  assert.equal(getVerifiedFmaId('frontal'), 'FMA52734')

  const disc = getBp3dExtraInfo('intervertebral-disc-l4-l5')
  assert.equal(disc?.kind, 'disc')
  assert.ok(disc?.fma?.startsWith('FMA'))

  const costal = getBp3dExtraInfo('left-first-costal-cartilage')
  assert.equal(costal?.kind, 'cartilage')
  assert.ok(costal?.nameZh.includes('左第1肋软骨'))
})

test('多系统目录覆盖 6 大系统及男女特有器官双语标签', () => {
  assert.equal(ANATOMY_SYSTEMS.length, 6)
  assert.equal(getMultiSystemLabel('heart', 'organs').nameZh, '心脏')
  assert.equal(getMultiSystemLabel('uterus', 'organs').nameZh, '子宫')
  assert.equal(getMultiSystemLabel('aorta', 'vessels').nameZh, '主动脉')
  assert.equal(getMultiSystemLabel('spinal_cord', 'nerves').nameZh, '脊髓')
})

test('GPU 状态纹理合批工具阈值与 RGBA 像素编码正确', () => {
  assert.equal(shouldUseGpuBatching(183), false)
  assert.equal(shouldUseGpuBatching(242), false)
  assert.equal(shouldUseGpuBatching(1200), true)

  const stateTex = createGpuStateTexture(64)
  assert.equal(stateTex.width, 8)
  assert.equal(stateTex.height, 8)
  setBatchPartState(stateTex, 5, { visible: true, opacity: 0.5, highlight: 1 })
  const o = 5 * 4
  assert.equal(stateTex.data[o], 255)
  assert.ok(stateTex.data[o + 3] >= 127 && stateTex.data[o + 3] <= 128)
  setBatchPartState(stateTex, 5, { visible: false, opacity: 1 })
  assert.equal(stateTex.data[o + 3], 0)
})

test('视图状态 URL 编解码安全可靠并校验非法参数', () => {
  const state = {
    modelMode: 'bp3d',
    selectedBone: 'femur_l',
    viewMode: 'ghost',
    hiddenCategories: ['ear_ossicles'],
    hiddenBoneIds: ['rib_l1'],
    hiddenMultiKeys: ['skin'],
    clipPlane: { axis: 'x', position: 0.42, invert: true },
    explodeFactor: 0.36,
    inventoryMode: false,
    showPins: true,
    showCartilage: false,
  }
  const camera = { position: [1.234, 2.345, 3.456], target: [0.1, 0.2, 0.3] }
  const qs = encodeViewState(state, camera)
  const decoded = decodeViewState(qs)
  assert.equal(decoded.modelMode, 'bp3d')
  assert.equal(decoded.selectedBone, 'femur_l')
  assert.equal(decoded.viewMode, 'ghost')
  assert.deepEqual(decoded.hiddenCategories, ['ear_ossicles'])
  assert.deepEqual(decoded.hiddenBoneIds, ['rib_l1'])
  assert.deepEqual(decoded.clipPlane, { axis: 'x', position: 0.42, invert: true })
  assert.equal(decoded.explodeFactor, 0.36)
  assert.equal(decoded.showPins, true)
  assert.equal(decoded.showCartilage, false)
  assert.deepEqual(decoded.camera.position, [1.23, 2.35, 3.46])

  const shareUrl = buildShareUrl('https://example.com/app', state, camera)
  assert.ok(shareUrl.includes('m=bp3d'))

  // 非法参数安全过滤；越界剖面位置被安全夹紧到 [0.02, 0.98]
  assert.equal(decodeViewState('?m=hacked&vm=bad&cp=bad:0.5:0&ex=NaN'), null)
  const clamped = decodeViewState('?m=hacked&vm=bad&cp=z:99:0&ex=NaN')
  assert.deepEqual(clamped, { clipPlane: { axis: 'z', position: 0.98, invert: false } })
})

test('SRS 间隔重复算法与分类掌握度统计正确', () => {
  const now = 1_700_000_000_000
  const c1 = gradeSrsCard(null, 'good', now)
  assert.equal(c1.reps, 1)
  assert.equal(c1.intervalDays, 1)
  const c2 = gradeSrsCard(c1, 'good', now)
  assert.equal(c2.reps, 2)
  assert.equal(c2.intervalDays, 3)
  const cFail = gradeSrsCard(c2, 'again', now)
  assert.equal(cFail.reps, 0)
  assert.equal(cFail.lapses, 1)

  const migrated = migrateWrongListToSrs({}, ['femur_l'], now)
  assert.deepEqual(getDueBoneIds(migrated, now), ['femur_l'])
  const mastery = getCategoryMastery({ femur_l: c2 }, bones, boneCategories)
  const lower = mastery.find((m) => m.id === 'lower_limb')
  assert.equal(lower.mastered, 1)
})

test('3D 骨性标志 Pins 贴合骨面且股骨解剖内外侧顺序正确', () => {
  assert.ok(OSTEOLOGY_PINS.length >= 30)
  for (const p of OSTEOLOGY_PINS) {
    assert.ok(['raycast', 'nearest_vertex'].includes(p.surface))
    assert.equal(p.pos.length, 3)
  }
  const head = OSTEOLOGY_PINS.find((p) => p.id === 'femur_head_l')
  const neck = OSTEOLOGY_PINS.find((p) => p.id === 'femur_neck_l')
  const gt = OSTEOLOGY_PINS.find((p) => p.id === 'femur_gt_l')
  assert.ok(head.pos[0] < neck.pos[0] && neck.pos[0] < gt.pos[0], '左股骨头→颈→大转子 X 坐标应由内向外递增')

  // 右股骨镜像生成
  const rightPins = getPinsForBone('femur_r')
  assert.equal(rightPins.length, getPinsForBone('femur_l').length)
  assert.equal(rightPins.find((p) => p.id === 'femur_head_r').pos[0], -head.pos[0])
})

test('多系统神经血管关联覆盖重点肌肉与内脏', () => {
  assert.ok(getNeurovascularLink('deltoid_l')?.nerveZh.includes('腋神经'))
  assert.ok(getNeurovascularLink('diaphragm')?.nerveZh.includes('膈神经'))
  assert.ok(getNeurovascularLink('heart')?.arteryZh.includes('冠状动脉'))
  assert.ok(getNeurovascularLink('quadriceps_r')?.nerveZh.includes('股神经'))
})

test('useStore 支持逐层隐藏与撤销/重做栈', () => {
  useStore.getState().unhideAll()
  useStore.getState().hideBone('rib_l1')
  assert.ok(useStore.getState().hiddenBoneIds.includes('rib_l1'))
  useStore.getState().undoViewAction()
  assert.ok(!useStore.getState().hiddenBoneIds.includes('rib_l1'))
  useStore.getState().redoViewAction()
  assert.ok(useStore.getState().hiddenBoneIds.includes('rib_l1'))
  useStore.getState().unhideAll()
  assert.equal(useStore.getState().hiddenBoneIds.length, 0)
})

test('空间测距/测角几何计算与个人笔记校验准确', () => {
  const dist = computeDistanceCm([0, 0, 0], [1, 0, 0])
  assert.ok(Math.abs(dist - SCENE_UNITS_TO_CM) < 1e-6)
  assert.equal(computeDistanceCm([0, 0], [1, 0, 0]), null)

  const rightAngle = computeAngleDeg([1, 0, 0], [0, 0, 0], [0, 1, 0])
  assert.ok(Math.abs(rightAngle - 90) < 1e-6)
  const straightAngle = computeAngleDeg([-1, 0, 0], [0, 0, 0], [1, 0, 0])
  assert.ok(Math.abs(straightAngle - 180) < 1e-6)
  assert.equal(computeAngleDeg([0, 0, 0], [0, 0, 0], [1, 0, 0]), null)

  const validSet = new Set(bones.map((b) => b.id))
  const sanitized = validateBoneNotesPayload({
    femur_l: '  股骨颈骨折好发区  ',
    invalid_bone: 'should drop',
    'bad-key!': 'drop',
    tibia_r: '   ',
    humerus_l: 123,
  }, validSet)
  assert.deepEqual(sanitized, { femur_l: '股骨颈骨折好发区' })
})

test('useStore 支持测量模式循环、演示模式、右键菜单与个人笔记导入', () => {
  const st = useStore.getState()
  st.setMeasureMode('distance')
  assert.equal(useStore.getState().measureMode, 'distance')
  st.addMeasurePoint({ p: [0, 0, 0], label: 'A' })
  st.addMeasurePoint({ p: [1, 0, 0], label: 'B' })
  assert.equal(useStore.getState().measurePoints.length, 2)
  // 第 3 次点击自动重置为新一轮第 1 点
  st.addMeasurePoint({ p: [2, 0, 0], label: 'C' })
  assert.equal(useStore.getState().measurePoints.length, 1)

  st.setMeasureMode('angle')
  st.addMeasurePoint({ p: [1, 0, 0], label: 'A' })
  st.addMeasurePoint({ p: [0, 0, 0], label: 'B' })
  st.addMeasurePoint({ p: [0, 1, 0], label: 'C' })
  assert.equal(useStore.getState().measurePoints.length, 3)

  // 开启测验会自动退出测量模式
  st.startQuiz('femur_l')
  assert.equal(useStore.getState().measureMode, 'off')
  assert.equal(useStore.getState().measurePoints.length, 0)
  st.stopQuiz()

  // 演示模式与右键菜单
  st.togglePresentMode()
  assert.equal(useStore.getState().presentMode, true)
  st.setPresentAutoRotate(false)
  assert.equal(useStore.getState().presentAutoRotate, false)
  st.togglePresentMode()
  assert.equal(useStore.getState().presentMode, false)

  st.openContextMenu({ kind: 'bone', id: 'femur_l', x: 10, y: 20 })
  assert.equal(useStore.getState().contextMenu?.id, 'femur_l')
  st.closeContextMenu()
  assert.equal(useStore.getState().contextMenu, null)

  // 个人学习笔记增删与导入
  st.setBoneNote('femur_l', '重点：股骨头血供')
  assert.equal(useStore.getState().boneNotes.femur_l, '重点：股骨头血供')
  const count = st.importBoneNotes({ humerus_l: '外科颈腋神经', fake: 'skip' }, 'merge')
  assert.equal(count, 1)
  assert.equal(useStore.getState().boneNotes.femur_l, '重点：股骨头血供')
  assert.equal(useStore.getState().boneNotes.humerus_l, '外科颈腋神经')
  st.setBoneNote('femur_l', '')
  st.setBoneNote('humerus_l', '')
  assert.equal(Object.keys(useStore.getState().boneNotes).length, 0)
})

test('P3: 英文医学临床要点/题干齐备、50 个标志点解剖顺序正确、导览书签校验与标志点测验闭环', () => {
  // 所有含临床要点的骨骼均有英文临床要点与英文标志；含病例题的均有英文病例题
  for (const bone of bones) {
    const meta = BONE_META_MAP[bone.id]
    if (meta.clinicalNote) assert.ok(meta.clinicalNoteEn.length > 10, `缺少英文临床要点: ${bone.id}`)
    if (meta.landmarks.length > 0) assert.ok(meta.landmarksEn.length > 0, `缺少英文骨性标志: ${bone.id}`)
    if (meta.clinicalQuestion) assert.ok(meta.clinicalQuestionEn.length > 10, `缺少英文临床题干: ${bone.id}`)
  }

  // 50 个标志点全为真实几何采样（raycast / nearest_vertex）且核心解剖顺序正确
  assert.equal(OSTEOLOGY_PINS.length, 50)
  for (const p of OSTEOLOGY_PINS) {
    assert.ok(['raycast', 'nearest_vertex'].includes(p.surface))
  }
  const byId = Object.fromEntries(OSTEOLOGY_PINS.map((p) => [p.id, p]))
  assert.ok(byId.clavicle_sternal_l.pos[0] < byId.clavicle_acromial_l.pos[0])
  assert.ok(byId.scapula_inf_angle_l.pos[1] < byId.scapula_spine_l.pos[1])
  assert.ok(byId.hip_psis_l.pos[2] < byId.hip_asis_l.pos[2])
  assert.ok(byId.tibia_med_condyle_l.pos[0] < byId.tibia_lat_condyle_l.pos[0])
  assert.ok(byId.radius_head_l.pos[1] > byId.radius_tuberosity_l.pos[1])

  // 导览书签校验与示范导览
  const starter = buildStarterTourViews(true)
  assert.equal(starter.length, 5)
  const validated = validateBookmarksPayload([
    starter[0],
    { name: 'bad', snapshot: { modelMode: 'evil' } },
    { name: '', snapshot: { modelMode: 'ct' } },
  ])
  assert.equal(validated.length, 1)

  // 标志点测验模式闭环
  const st = useStore.getState()
  st.setQuizModeType('landmark')
  st.startQuiz()
  const pinId = useStore.getState().quizPinId
  assert.ok(pinId)
  assert.equal(useStore.getState().showPins, true)
  st.submitLandmarkAttempt(pinId)
  assert.equal(useStore.getState().quizResult, 'correct')
  st.nextQuizBone()
  assert.notEqual(useStore.getState().quizPinId, pinId)
  st.stopQuiz()
  st.setQuizModeType('identify')
})

test('P4: 肌肉起止点双语映射、左右镜像、跨模型跳转与 region 着色 URL 编解码正确', () => {
  const validBoneIds = new Set(bones.map((b) => b.id))
  const femAtt = getMuscleAttachments('femur_l')
  assert.ok(femAtt.origins.length >= 2 && femAtt.insertions.length >= 2)
  const femAttR = getMuscleAttachments('femur_r')
  assert.equal(femAttR.insertions[0].muscleKey, 'gluteal_r')

  for (const key of ['deltoid_l', 'quadriceps_r', 'hamstrings_l', 'calf_r', 'diaphragm']) {
    const attached = getAttachedBoneIdsForMuscle(key)
    assert.ok(attached.length >= 1, `缺失肌肉反向附着骨: ${key}`)
    for (const id of attached) assert.ok(validBoneIds.has(id), `无效骨 ID: ${id}`)
  }

  // region 视图模式可被 URL 编码与安全解码
  const qs = encodeViewState({ modelMode: 'ct', viewMode: 'region' })
  assert.equal(decodeViewState(qs).viewMode, 'region')

  // 跨模型双向跳转
  const st = useStore.getState()
  st.jumpToMultiMuscle('deltoid_l')
  assert.equal(useStore.getState().modelMode, 'male')
  assert.equal(useStore.getState().systemStates.muscles.visible, true)
  assert.equal(useStore.getState().selectedMultiPart.key, 'deltoid_l')
  st.jumpToSkeletonBone('humerus_l')
  assert.equal(useStore.getState().modelMode, 'ct')
  assert.equal(useStore.getState().selectedBone, 'humerus_l')
})

test('P5: BP3D 242 专属 50 标志点真实骨面采样与多系统双模式测验闭环', () => {
  assert.equal(Object.keys(BP3D_PIN_POSITIONS).length, 50)
  for (const [id, entry] of Object.entries(BP3D_PIN_POSITIONS)) {
    assert.ok(['raycast', 'nearest_vertex'].includes(entry.surface), `非真实骨面采样: ${id}`)
    assert.equal(entry.pos.length, 3)
  }
  const bp3dPins = getPinsForModel('bp3d')
  assert.equal(bp3dPins.length, 50)
  const bp3dById = Object.fromEntries(bp3dPins.map((p) => [p.id, p]))
  assert.ok(bp3dById.femur_head_l.pos[0] < bp3dById.femur_neck_l.pos[0] && bp3dById.femur_neck_l.pos[0] < bp3dById.femur_gt_l.pos[0])
  assert.ok(bp3dById.hip_psis_l.pos[2] < bp3dById.hip_asis_l.pos[2])
  // BP3D 右股骨自动镜像
  const rightBp3d = getPinsForBone('femur_r', 'bp3d')
  assert.equal(rightBp3d.find((p) => p.id === 'femur_head_r').pos[0], -bp3dById.femur_head_l.pos[0])

  // 多系统测验排除皮肤并自动显示目标系统
  const st = useStore.getState()
  st.setModelMode('male')
  st.setMultiParts([
    { key: 'skin', system: 'skin', systemName: '皮肤体表', nameZh: '体表皮肤', nameEn: 'Skin' },
    { key: 'heart', system: 'organs', systemName: '内脏器官', nameZh: '心脏', nameEn: 'Heart' },
    { key: 'liver', system: 'organs', systemName: '内脏器官', nameZh: '肝脏', nameEn: 'Liver' },
    { key: 'deltoid_l', system: 'muscles', systemName: '肌肉系统', nameZh: '左三角肌', nameEn: 'Deltoid (L)' },
    { key: 'aorta', system: 'vessels', systemName: '血管系统', nameZh: '主动脉', nameEn: 'Aorta' },
  ])
  st.setMultiQuizSystem('muscles')
  st.startQuiz()
  assert.equal(useStore.getState().quizMode, true)
  assert.equal(useStore.getState().multiQuizTargetKey, 'deltoid_l')
  assert.equal(useStore.getState().systemStates.muscles.visible, true)
  assert.equal(useStore.getState().multiQuizOptions.length, 4)
  assert.ok(!useStore.getState().multiQuizOptions.includes('skin'))
  st.submitMultiQuizAttempt('deltoid_l')
  assert.equal(useStore.getState().multiQuizResult, 'correct')
  st.setMultiQuizSystem('all')
  st.stopQuiz()
  assert.equal(useStore.getState().multiQuizTargetKey, null)
})

test('P6: larynx/肋软骨空隙拆分工具、器官神经血供全覆盖、外链有效性及扩展肌肉附着点', () => {
  // 1. splitGeometryByYGap 正常拆分与边界保护
  const pos = new Float32Array([
    0, -1.0, 0,  1, -1.0, 0,  0, -0.8, 0, // lower tri (y in [-1, -0.8])
    0,  0.8, 0,  1,  0.8, 0,  0,  1.0, 0, // upper tri (y in [0.8, 1.0])
  ])
  const norm = new Float32Array([
    0, 0, 1,  0, 0, 1,  0, 0, 1,
    0, 1, 0,  0, 1, 0,  0, 1, 0,
  ])
  const idx = new Uint16Array([0, 1, 2, 3, 4, 5])
  const split = splitGeometryByYGap(pos, norm, idx)
  assert.ok(split)
  assert.equal(split.upper.triangleCount, 1)
  assert.equal(split.lower.triangleCount, 1)
  assert.ok(split.gapRatio > 0.7)
  // 跨越空隙的三角形应拒绝拆分
  const crossIdx = new Uint16Array([0, 1, 4, 3, 4, 5])
  assert.equal(splitGeometryByYGap(pos, norm, crossIdx), null)
  // 无显著空隙应返回 null
  const tightPos = new Float32Array([
    0, 0.0, 0,  1, 0.0, 0,  0, 0.5, 0,
    0, 0.51, 0, 1, 0.51, 0, 0, 1.0, 0,
  ])
  assert.equal(splitGeometryByYGap(tightPos, null, idx), null)

  // 2. 所有 34 个内脏器官（含 larynx）及 costal_cartilages 均有神经血供条目，且 relatedKeys 全部有效
  assert.ok(MULTI_SYSTEM_KEYS.has('costal_cartilages'))
  const organKeys = [
    'adrenal_l', 'appendix', 'brain', 'brainstem', 'cerebellum', 'pituitary',
    'eye_l', 'salivary_glands', 'tongue', 'pharynx', 'larynx', 'trachea',
    'bronchi', 'lung_l', 'heart', 'thymus', 'esophagus', 'stomach', 'liver',
    'gallbladder', 'pancreas', 'spleen', 'small_intestine', 'colon',
    'kidney_l', 'ureter_l', 'bladder', 'prostate', 'reproductive',
    'breast_l', 'uterus', 'ovary_l', 'fallopian_tubes', 'vagina',
    'costal_cartilages', 'intercostals_l', 'neck_muscles_l', 'back_muscles_l', 'pelvic_floor',
  ]
  for (const key of organKeys) {
    const nv = getNeurovascularLink(key)
    assert.ok(nv, `缺少神经血供条目: ${key}`)
    assert.ok(nv.nerveZh && nv.nerveEn && nv.arteryZh && nv.arteryEn && nv.actionZh && nv.actionEn)
    for (const rk of nv.relatedKeys) {
      assert.ok(MULTI_SYSTEM_KEYS.has(rk), `NEUROVASCULAR_LINKS.${key} 含无效 relatedKey: ${rk}`)
    }
  }
  for (const [entryKey, nv] of Object.entries(NEUROVASCULAR_LINKS)) {
    for (const rk of nv.relatedKeys) {
      assert.ok(MULTI_SYSTEM_KEYS.has(rk), `NEUROVASCULAR_LINKS.${entryKey} 含无效 relatedKey: ${rk}`)
    }
  }

  // 3. 扩展后的肌肉起止点覆盖 >= 80 块骨（含 24 肋骨、枕/颞/下颌/舌骨、椎骨与手足标志骨），全部 muscleKey 有效
  const validBoneIds = new Set(bones.map((b) => b.id))
  const coveredBones = bones.filter((b) => getMuscleAttachments(b.id))
  assert.ok(coveredBones.length >= 80, `期望覆盖 >=80 块骨，实际 ${coveredBones.length}`)
  for (const b of coveredBones) {
    const att = getMuscleAttachments(b.id)
    for (const item of [...att.origins, ...att.insertions]) {
      assert.ok(MULTI_SYSTEM_KEYS.has(item.muscleKey), `${b.id} 含无效 muscleKey: ${item.muscleKey}`)
    }
  }
  // 关键新增正反向镜像与肋骨分区
  assert.equal(getMuscleAttachments('rib_r6').origins[1].muscleKey, 'chest_muscles_r')
  assert.equal(getMuscleAttachments('rib_l8').origins[0].muscleKey, 'diaphragm')
  assert.equal(getMuscleAttachments('rib_r12').origins[1].muscleKey, 'back_muscles_r')
  assert.equal(getMuscleAttachments('coccyx').insertions[0].muscleKey, 'pelvic_floor')
  for (const mk of ['pelvic_floor', 'hand_muscles_r', 'neck_muscles_r', 'intercostals_r', 'back_muscles_l', 'foot_muscles_l']) {
    const attached = getAttachedBoneIdsForMuscle(mk)
    assert.ok(attached.length >= 1, `缺失反向附着骨: ${mk}`)
    for (const id of attached) assert.ok(validBoneIds.has(id), `${mk} 含无效骨 ID: ${id}`)
  }
})

test('P7: 多系统非骨/皮结构神经血管全覆盖、一键系统预设与 SRS 进度安全导入导出', () => {
  // 1. 所有非皮肤、非骨骼结构（41 肌群 / 34 器官 / 22 血管 / 2 神经 + 肋软骨）100% 拥有双语卡片且 relatedKeys 全有效
  const nonBoneNonSkin = [
    'foot_muscles_l', 'hand_muscles_l', 'shoulder_muscles_l',
    'aorta', 'carotid_l', 'coronary_arteries', 'pulmonary_vessels',
    'arteries_head', 'arteries_thorax', 'arteries_abdomen', 'arteries_pelvis',
    'arteries_arm_l', 'arteries_leg_l', 'vena_cava_superior', 'vena_cava_inferior',
    'veins_thorax', 'veins_abdomen', 'veins_pelvis', 'veins_arm_l', 'veins_leg_l',
    'cranial_nerves', 'spinal_cord',
  ]
  for (const key of nonBoneNonSkin) {
    const nv = getNeurovascularLink(key)
    assert.ok(nv, `缺少卡片: ${key}`)
    assert.ok(nv.nerveZh && nv.nerveEn && nv.arteryZh && nv.arteryEn && nv.actionZh && nv.actionEn)
    for (const rk of nv.relatedKeys) {
      assert.ok(MULTI_SYSTEM_KEYS.has(rk), `${key} 含无效 relatedKey: ${rk}`)
    }
  }
  for (const [k, nv] of Object.entries(NEUROVASCULAR_LINKS)) {
    for (const rk of nv.relatedKeys) {
      assert.ok(MULTI_SYSTEM_KEYS.has(rk), `NEUROVASCULAR_LINKS.${k} 含无效 relatedKey: ${rk}`)
    }
  }

  // 2. 5 套多系统预设完整并可切换
  assert.equal(SYSTEM_PRESETS.length, 5)
  const sysIds = ANATOMY_SYSTEMS.map((s) => s.id)
  for (const preset of SYSTEM_PRESETS) {
    for (const sid of sysIds) {
      assert.ok(preset.states[sid], `预设 ${preset.id} 缺失系统 ${sid}`)
    }
  }
  const st = useStore.getState()
  st.applySystemPreset('vascular')
  assert.equal(useStore.getState().systemStates.vessels.visible, true)
  assert.equal(useStore.getState().systemStates.muscles.visible, false)
  assert.equal(useStore.getState().systemStates.organs.visible, false)
  st.applySystemPreset('all')
  assert.equal(useStore.getState().systemStates.organs.visible, true)

  // 3. SRS 进度导入校验与合并
  const validIds = new Set(bones.map((b) => b.id))
  const validated = validateStudyProgressPayload({
    quizSrsMap: {
      femur_l: { reps: 3, intervalDays: 10, ease: 0.4, lapses: 1, dueAt: 1700000000000, lastGrade: 'good' },
      fake_bone: { reps: 9, intervalDays: 99, ease: 2.5 },
      humerus_l: { reps: 2, intervalDays: 3, ease: 2.6, lapses: 0, dueAt: 1700000000000, lastGrade: 'bad-grade' },
    },
    quizWrongList: ['tibia_l', 'tibia_l', 'invalid_bone'],
    quizScore: { correct: 12, total: 8 },
  }, validIds)
  assert.equal(validated.cardCount, 2)
  assert.equal(validated.quizSrsMap.femur_l.ease, 1.3)
  assert.equal(validated.quizSrsMap.humerus_l.lastGrade, null)
  assert.deepEqual(validated.quizWrongList, ['tibia_l'])
  assert.deepEqual(validated.quizScore, { correct: 8, total: 8 })
  assert.equal(validateStudyProgressPayload('invalid', validIds), null)

  const res = st.importStudyProgress({
    quizSrsMap: { femur_l: { reps: 2, intervalDays: 4, ease: 2.5, dueAt: 1700000000000, lapses: 0, lastGrade: 'good' } },
    quizWrongList: ['ulna_l'],
    quizScore: { correct: 5, total: 6 },
  }, 'merge')
  assert.equal(res.cardCount, 1)
  assert.ok(useStore.getState().quizSrsMap.femur_l)
  assert.ok(useStore.getState().quizWrongList.includes('ulna_l'))
  st.clearQuizWrongList()
  st.resetQuizScore()
})

test('P8: 医师级临床速查库、骨科参考角、CT 横断面预设与扩展临床病例题库', () => {
  // 1. 骨科/内脏临床速查库无 HTML 标签、支持左右与肋骨镜像
  assert.ok(BONE_CLINICAL_PROFILE_COUNT >= 25)
  assert.ok(MULTI_CLINICAL_PROFILE_COUNT >= 14)
  for (const b of ['femur_l', 'femur_r', 'humerus_r', 'rib_r7', 'scaphoid_r', 'c1_atlas', 'c2_axis', 'calcaneus_r', 'mt5_r']) {
    const cp = getBoneClinicalProfile(b)
    assert.ok(cp, `缺少骨科速查: ${b}`)
    for (const val of [cp.fracturesZh, cp.fracturesEn, cp.atRiskZh, cp.atRiskEn, cp.examZh, cp.examEn]) {
      assert.ok(val && !/<\/?[a-z][^>]*>/i.test(val), `字段异常或含 HTML: ${b}`)
    }
  }
  for (const k of ['heart', 'aorta', 'carotid_l', 'coronary_arteries', 'lung_r', 'liver', 'gallbladder', 'pancreas', 'spleen', 'appendix', 'kidney_r', 'brain', 'spinal_cord', 'larynx', 'uterus']) {
    const mc = getMultiClinicalProfile(k)
    assert.ok(mc && mc.titleZh && mc.titleEn && mc.bodyZh && mc.bodyEn, `缺少多系统临床要点: ${k}`)
  }

  // 2. 骨科参考角度与横断面 CT 层位预设边界安全
  assert.ok(ORTHO_REFERENCE_ANGLES.length >= 6)
  assert.equal(AXIAL_LEVEL_PRESETS.length, 6)
  for (const lvl of AXIAL_LEVEL_PRESETS) {
    assert.ok(lvl.pos > 0.02 && lvl.pos < 0.98)
  }

  // 3. 临床病例测验题库扩充至 >= 40 题且全双语齐备
  assert.ok(CLINICAL_QUIZ_BONE_IDS.length >= 40, `期望 >=40 题，实际 ${CLINICAL_QUIZ_BONE_IDS.length}`)
  for (const id of CLINICAL_QUIZ_BONE_IDS) {
    const m = BONE_META_MAP[id]
    assert.ok(m?.clinicalQuestion && m?.clinicalQuestionEn, `缺少双语题干: ${id}`)
  }
})

test('P9: 临床反查搜索、床旁速查表、专科导览路线与 Markdown 摘要导出', () => {
  // 1. 多系统临床卡片扩充至 >= 20 项（含胃/食管/结肠/膀胱/气管/膈肌）
  assert.ok(MULTI_CLINICAL_PROFILE_COUNT >= 20, `期望 >=20 项，实际 ${MULTI_CLINICAL_PROFILE_COUNT}`)
  for (const k of ['stomach', 'esophagus', 'colon', 'bladder', 'trachea', 'diaphragm']) {
    assert.ok(getMultiClinicalProfile(k), `缺少多系统要点: ${k}`)
  }

  // 2. 临床反查搜索命中经典骨折/体征/神经
  const radius = bones.find((b) => b.id === 'radius_l')
  const fibula = bones.find((b) => b.id === 'fibula_l')
  assert.equal(matchesBoneQuery(radius, 'Colles'), true)
  assert.equal(matchesBoneQuery(fibula, '足下垂'), true)
  assert.equal(matchesClinicalBoneQuery('scaphoid_r', '鼻烟窝'), true)
  assert.equal(matchesClinicalMultiQuery('gallbladder', 'Murphy'), true)
  assert.equal(matchesClinicalMultiQuery('appendix', 'McBurney'), true)

  // 3. 床旁速查表（含穿刺急救与手术入路）的跳转目标均有效
  assert.ok(CLINICAL_GUIDE_SECTIONS.length >= 6)
  const validBoneIds = new Set(bones.map((b) => b.id))
  for (const sec of CLINICAL_GUIDE_SECTIONS) {
    assert.ok(sec.rows.length >= 6)
    for (const r of sec.rows) {
      if (r.jump.kind === 'bone') assert.ok(validBoneIds.has(r.jump.id), `无效骨 ID: ${r.jump.id}`)
      else assert.ok(MULTI_SYSTEM_KEYS.has(r.jump.id), `无效多系统键: ${r.jump.id}`)
    }
  }

  // 4. 4 条专科临床导览路线可安全校验并写入 store
  assert.equal(CLINICAL_TOUR_TRACKS.length, 4)
  for (const trk of CLINICAL_TOUR_TRACKS) {
    const views = buildTourTrackViews(trk.id, true)
    assert.ok(views.length >= 4)
    assert.equal(validateBookmarksPayload(views).length, views.length)
  }

  // 5. Markdown 摘要生成准确
  const mdBone = formatBoneStudyMarkdown({
    bone: bones.find((b) => b.id === 'femur_l'),
    meta: BONE_META_MAP.femur_l,
    fmaId: 'FMA24475',
    cp: getBoneClinicalProfile('femur_l'),
    note: '记住 Garden 分型',
    isZh: true,
  })
  assert.ok(mdBone.includes('FMA24475') && mdBone.includes('Garden') && mdBone.includes('记住 Garden 分型'))
  const mdMulti = formatMultiStudyMarkdown({
    part: { key: 'gallbladder', system: 'organs', systemName: '内脏器官', nameZh: '胆囊', nameEn: 'Gallbladder' },
    nv: null,
    mc: getMultiClinicalProfile('gallbladder'),
    isZh: true,
  })
  assert.ok(mdMulti.includes('Murphy'))
})

test('P10: 椎间盘突出神经根法则、多系统三模式临床测验与错题本、穿刺/手术入路速查及多系统 3D 对焦隔离', () => {
  const validBoneIds = new Set(bones.map((b) => b.id))

  // 1. BP3D 23 椎间盘 / 16 肋软骨 / 2 足底籽骨全部具备结构化临床解析与合法毗邻骨 ID
  for (const rawName of Object.keys(BP3D_EXTRA_FMA)) {
    const extra = getBp3dExtraInfo(rawName)
    assert.ok(extra, `无法解析 BP3D 附属结构: ${rawName}`)
    const ecp = getExtraClinicalProfile(extra)
    assert.ok(ecp, `缺少附属结构临床解析: ${rawName}`)
    assert.ok(ecp.mechanismZh && ecp.mechanismEn && ecp.deficitZh && ecp.deficitEn && ecp.redFlagZh && ecp.redFlagEn)
    assert.ok(ecp.adjacentBoneIds.length >= 1, `${rawName} 缺少毗邻骨`)
    for (const bid of ecp.adjacentBoneIds) {
      assert.ok(validBoneIds.has(bid), `${rawName} 含无效毗邻骨 ID: ${bid}`)
    }
  }
  const c67 = getExtraClinicalProfile(getBp3dExtraInfo('intervertebral-disc-c6-c7'))
  assert.ok(c67.titleZh.includes('C7') && c67.deficitZh.includes('肱三头肌'))
  const l45 = getExtraClinicalProfile(getBp3dExtraInfo('intervertebral-disc-l4-l5'))
  assert.ok(l45.titleZh.includes('L5') && l45.mechanismZh.includes('L4'))
  const mdDisc = formatExtraStudyMarkdown({ extra: getBp3dExtraInfo('intervertebral-disc-l5-s1'), ecp: getExtraClinicalProfile(getBp3dExtraInfo('intervertebral-disc-l5-s1')), isZh: true })
  assert.ok(mdDisc.includes('S1') && mdDisc.includes('FMA'))

  // 2. 8 大床旁临床速查表（含穿刺急救 procedures、手术入路 approaches、脑神经 cranial_nerves 与骨折分型 fractures）
  assert.equal(CLINICAL_GUIDE_SECTIONS.length, 8)
  const secIds = new Set(CLINICAL_GUIDE_SECTIONS.map((s) => s.id))
  assert.ok(secIds.has('procedures') && secIds.has('approaches') && secIds.has('cranial_nerves') && secIds.has('fractures'))

  // 3. 多系统临床病例题库（>= 25 题，双语齐备、外键合法、无直接剧透答案中文名）
  assert.ok(MULTI_CLINICAL_QUIZ_KEYS.length >= 25)
  for (const [key, item] of Object.entries(MULTI_CLINICAL_QUESTIONS)) {
    assert.ok(MULTI_SYSTEM_KEYS.has(key), `多系统病例题键不存在: ${key}`)
    assert.ok(item.qZh.length > 15 && item.qEn.length > 25, `题干过短: ${key}`)
    const label = getMultiSystemLabel(key, 'organs')
    const baseZh = label.nameZh.replace(/^[左右]/, '')
    assert.ok(!item.qZh.includes(label.nameZh) && !item.qZh.includes(baseZh), `中文题干剧透答案 (${label.nameZh}): ${key}`)
  }
  assert.ok(getMultiClinicalQuestion('ureter_r'))

  // 4. 多系统 3D 包围盒自动取景（背侧结构从 -Z 切入，腹侧从 +Z 切入）
  assert.equal(isPosteriorMultiPart('gluteal_l'), true)
  assert.equal(isPosteriorMultiPart('spinal_cord'), true)
  assert.equal(isPosteriorMultiPart('heart'), false)
  const backPose = computeMultiPartCameraPose('gluteal_l', { p: [0.4, 2.2, -0.2], s: [0.5, 0.6, 0.4] })
  const frontPose = computeMultiPartCameraPose('heart', { p: [0.1, 4.1, 0.15], s: [0.4, 0.45, 0.35] })
  assert.ok(backPose.position[2] < backPose.target[2])
  assert.ok(frontPose.position[2] > frontPose.target[2])

  // 5. 多系统三模式测验（clinical）+ 错题本闭环 + focusMultiPart & isolate 复位
  const st = useStore.getState()
  st.setModelMode('male')
  st.setMultiParts([
    { key: 'skin', system: 'skin', systemName: '皮肤体表', nameZh: '体表皮肤', nameEn: 'Skin', bounds: { p: [0, 2, 0], s: [2, 8, 1] } },
    { key: 'heart', system: 'organs', systemName: '内脏器官', nameZh: '心脏', nameEn: 'Heart', bounds: { p: [0.1, 4.1, 0.15], s: [0.4, 0.45, 0.35] } },
    { key: 'spleen', system: 'organs', systemName: '内脏器官', nameZh: '脾脏', nameEn: 'Spleen', bounds: { p: [0.5, 3.5, -0.05], s: [0.3, 0.35, 0.25] } },
    { key: 'gluteal_l', system: 'muscles', systemName: '肌肉系统', nameZh: '左臀肌群', nameEn: 'Gluteal (L)', bounds: { p: [0.4, 2.2, -0.2], s: [0.5, 0.6, 0.4] } },
    { key: 'aorta', system: 'vessels', systemName: '血管系统', nameZh: '主动脉', nameEn: 'Aorta', bounds: { p: [0, 3.8, 0], s: [0.3, 1.8, 0.3] } },
  ])
  st.clearMultiQuizWrongList()
  st.setMultiQuizModeType('clinical')
  st.startQuiz()
  const targetKey = useStore.getState().multiQuizTargetKey
  assert.ok(getMultiClinicalQuestion(targetKey))
  const wrongOpt = useStore.getState().multiQuizOptions.find((k) => k !== targetKey)
  st.submitMultiQuizAttempt(wrongOpt)
  assert.equal(useStore.getState().multiQuizResult, 'wrong')
  assert.ok(useStore.getState().multiQuizWrongList.includes(targetKey))
  // 切换至错题复习并答对移出
  st.setMultiQuizSystem('wrong')
  assert.equal(useStore.getState().multiQuizTargetKey, targetKey)
  st.submitMultiQuizAttempt(targetKey)
  assert.equal(useStore.getState().multiQuizResult, 'correct')
  assert.ok(!useStore.getState().multiQuizWrongList.includes(targetKey))
  st.stopQuiz()
  st.setMultiQuizModeType('identify')

  // focusMultiPart 自动开启隐藏的肌肉图层并定位到后侧相机；取消选中时自动退出 isolate
  st.focusMultiPart('gluteal_l')
  assert.equal(useStore.getState().selectedMultiPart?.key, 'gluteal_l')
  assert.equal(useStore.getState().systemStates.muscles.visible, true)
  assert.ok(useStore.getState().cameraPreset.position[2] < -0.2)
  st.setViewMode('isolate')
  assert.equal(useStore.getState().viewMode, 'isolate')
  st.selectMultiPart(useStore.getState().selectedMultiPart)
  assert.equal(useStore.getState().selectedMultiPart, null)
  assert.equal(useStore.getState().viewMode, 'normal')
  st.setModelMode('ct')
})

test('P11: 3D 模型字节进度、指数退避重试与过期进度隔离正确', () => {
  clearModelLoad()
  assert.equal(AUTO_RETRY_MAX, 2)
  assert.equal(inferModelModeFromPath('/apps/skeleton-anatomy/models/bp3d_skeleton_242.glb'), 'bp3d')
  assert.equal(inferModelModeFromPath('/models/anatomy-female.glb'), 'female')
  assert.equal(inferModelModeFromPath('/models/anatomy-male.glb'), 'male')
  assert.equal(inferModelModeFromPath('/models/ct_derived_human_skeleton.glb'), 'ct')

  assert.equal(formatMegabytes(0), '0.0 MB')
  assert.equal(formatMegabytes(1697420), '1.6 MB')

  // 无 Content-Length 时回退到预设总字节，无预设时进入 indeterminate
  assert.deepEqual(computeDownloadProgress(1701986, 0, 3403972), {
    loaded: 1701986,
    total: 3403972,
    percent: 50,
    indeterminate: false,
  })
  assert.deepEqual(computeDownloadProgress(1024, 0, 0), {
    loaded: 1024,
    total: 0,
    percent: 0,
    indeterminate: true,
  })

  assert.equal(getRetryDelayMs(0), 1500)
  assert.equal(getRetryDelayMs(1), 3000)
  assert.equal(isRetriableModelError(new Error('Could not load ct.glb: Failed to fetch')), true)
  assert.equal(isRetriableModelError(new Error('Error creating WebGL context.')), false)

  // 状态机隔离：切到男多系统后忽略旧 CT 的进度回写
  markModelLoading('/models/ct_derived_human_skeleton.glb', 'ct')
  assert.equal(getModelLoadSnapshot().active, true)
  assert.equal(getModelLoadSnapshot().modelMode, 'ct')
  markModelLoading('/models/anatomy-male.glb', 'male')
  updateModelLoadProgress('/models/ct_derived_human_skeleton.glb', 'ct', 999999, 3403972)
  assert.equal(getModelLoadSnapshot().modelMode, 'male')
  assert.equal(getModelLoadSnapshot().loaded, 0)

  updateModelLoadProgress('/models/anatomy-male.glb', 'male', 3807038, 7614076)
  assert.equal(getModelLoadSnapshot().percent, 50)
  finishModelLoad('/models/anatomy-male.glb')
  assert.equal(getModelLoadSnapshot().active, false)
  assert.equal(isModelLoaded('/models/anatomy-male.glb'), true)

  // 已缓存模型再次切换不应重新弹出进度条
  markModelLoading('/models/anatomy-male.glb', 'male')
  assert.equal(getModelLoadSnapshot().active, false)
  clearModelLoad('/models/anatomy-male.glb')
  assert.equal(isModelLoaded('/models/anatomy-male.glb'), false)
  clearModelLoad()
})

test('P12: 8栏床旁速查(脑神经I–XII/骨折分型)、59题无剧透骨骼题库与限时模拟考核引擎正确', () => {
  const boneById = new Map(bones.map((b) => [b.id, b]))
  const getBoneById = (id) => boneById.get(id) || null

  // 1. 脑神经 I–XII 与 8 大骨折分型外键及双语完整度校验
  const cn = CLINICAL_GUIDE_SECTIONS.find((s) => s.id === 'cranial_nerves')
  const fx = CLINICAL_GUIDE_SECTIONS.find((s) => s.id === 'fractures')
  assert.equal(cn?.rows.length, 12)
  assert.equal(fx?.rows.length, 8)
  for (const sec of [cn, fx]) {
    for (const r of sec.rows) {
      assert.ok(r.nameZh && r.nameEn && r.siteZh && r.siteEn && r.deficitZh && r.deficitEn, `字段缺失: ${r.key}`)
      if (r.jump.kind === 'bone') assert.ok(boneById.has(r.jump.id), `无效骨骼外键: ${r.jump.id}`)
      else assert.ok(MULTI_SYSTEM_KEYS.has(r.jump.id), `无效多系统外键: ${r.jump.id}`)
    }
  }

  // 2. 扩充后的高频核心骨骼临床覆盖与防剧透校验
  const coveredClinical = bones.filter((b) => Boolean(BONE_META_MAP[b.id]?.clinicalNote)).length
  assert.ok(coveredClinical >= 90, `期望 >=90 块骨有临床笔记，实际 ${coveredClinical}`)
  assert.ok(CLINICAL_QUIZ_BONE_IDS.length >= 55, `期望 >=55 题，实际 ${CLINICAL_QUIZ_BONE_IDS.length}`)
  for (const id of CLINICAL_QUIZ_BONE_IDS) {
    const bone = boneById.get(id)
    const meta = getBoneMeta(id)
    const noSideName = bone.nameZh.replace(/^[左右]/, '')
    assert.ok(meta.clinicalQuestion.length > 15 && meta.clinicalQuestionEn.length > 25, `题干过短: ${id}`)
    assert.ok(!meta.clinicalQuestion.includes(bone.nameZh), `中文题干剧透全名 (${bone.nameZh}): ${id}`)
    // 非编号骨骼（如"颧骨"、"头状骨"）不得包含去左右后的简称；编号椎骨/掌骨允许出现类别词（如"哪一节腰椎"）
    if (!/^第/.test(noSideName) && noSideName.length >= 2) {
      assert.ok(!meta.clinicalQuestion.includes(noSideName), `中文题干剧透简称 (${noSideName}): ${id}`)
    }
  }

  // 3. 限时模拟考核引擎（确定性随机源、4选1不重复、成绩统计与 Markdown 复盘导出）
  let seed = 42
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 0x100000000
  }
  const examItems = buildMockExam({
    clinicalIds: CLINICAL_QUIZ_BONE_IDS,
    relationIds: RELATION_QUIZ_BONE_IDS,
    allBoneIds: bones.map((b) => b.id),
    getBoneById,
    getBoneMeta,
    count: DEFAULT_EXAM_COUNT,
    rng,
  })
  assert.equal(examItems.length, DEFAULT_EXAM_COUNT)
  for (const item of examItems) {
    assert.equal(item.options.length, 4)
    assert.equal(new Set(item.options).size, 4)
    assert.ok(item.options.includes(item.answerId))
  }
  assert.equal(formatExamClock(300), '05:00')
  assert.equal(formatExamClock(59), '00:59')
  assert.equal(formatExamClock(-5), '00:00')

  const mockAnswers = {}
  examItems.forEach((it, idx) => {
    mockAnswers[it.id] = idx < 6 ? it.answerId : it.options.find((o) => o !== it.answerId)
  })
  const summary = summarizeExam(examItems, mockAnswers)
  assert.equal(summary.correct, 6)
  assert.equal(summary.missed.length, 4)
  assert.equal(summary.pct, 60)
  const reportMd = formatExamReportMarkdown({
    items: examItems,
    answers: mockAnswers,
    elapsedSeconds: 125,
    getBoneById,
    getBoneMeta,
    isZh: true,
  })
  assert.ok(reportMd.includes('6 / 10') && reportMd.includes('02:05') && reportMd.includes('错题与薄弱点解析'))
})
