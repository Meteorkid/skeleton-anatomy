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
import { buildQuizOptions, buildQuizRound, getQuizPool } from '../src/store/useStore.js'
import {
  BP3D_EXTRA_FMA,
  BP3D_FMA_BY_BONE_ID,
  getBp3dExtraInfo,
  getVerifiedFmaId,
  resolveBp3dBoneId,
} from '../src/data/bp3dManifest.js'
import { ANATOMY_SYSTEMS, getMultiSystemLabel } from '../src/data/multiSystemCatalog.js'
import {
  createGpuStateTexture,
  setBatchPartState,
  shouldUseGpuBatching,
} from '../src/utils/gpuStateBatcher.js'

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
