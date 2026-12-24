const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')

const TARGET_URL = process.env.TEST_URL || 'http://localhost:5173'

// 自动检测 Chromium 可执行路径（兼容新旧 Playwright 目录结构）
function findChromiumPath() {
  const envPath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
  if (envPath && fs.existsSync(envPath)) return envPath

  const cacheDir = path.join(require('node:os').homedir(), 'Library/Caches/ms-playwright')
  if (!fs.existsSync(cacheDir)) return undefined

  const entries = fs.readdirSync(cacheDir)
    .filter((e) => e.startsWith('chromium-') || e.startsWith('chromium_headless_shell-'))
    .sort((a, b) => (parseInt(b.match(/\d+/)?.[0] || '0', 10)) - (parseInt(a.match(/\d+/)?.[0] || '0', 10)))

  const patterns = [
    (dir) => path.join(dir, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
    (dir) => path.join(dir, 'chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
    (dir) => path.join(dir, 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'),
    (dir) => path.join(dir, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'),
    (dir) => path.join(dir, 'chrome-headless-shell-mac/chrome-headless-shell'),
  ]

  for (const entry of entries) {
    const dir = path.join(cacheDir, entry)
    for (const pattern of patterns) {
      const p = pattern(dir)
      if (fs.existsSync(p)) {
        console.log(`[chromium] 使用 ${entry}: ${p}`)
        return p
      }
    }
  }
  const sysChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  if (fs.existsSync(sysChrome)) {
    console.log(`[chromium] 使用系统 Chrome: ${sysChrome}`)
    return sysChrome
  }
  return undefined
}

async function main() {
  const { bones, boneCategories } = await import('./src/data/boneData.js')
  const { getBonePositions } = await import('./src/utils/bonePositions.js')
  const {
    MESH_NAME_TO_BONE,
    ACCESSORY_MESH_NAMES,
    CRANIUM_BONE_IDS,
    ESTIMATED_BONE_IDS,
    MESH_BACKED_BONE_IDS,
  } = await import('./src/utils/meshBoneMap.js')

  const bonePositions = getBonePositions()
  const boneIds = new Set(bones.map((b) => b.id))
  const failures = []

  // ====== 1. 数据一致性检查 ======
  console.log('\n===== 1. 骨骼数据一致性检查 =====')
  const missingPos = bones.filter((b) => !bonePositions[b.id]).map((b) => b.id)
  const extraPos = Object.keys(bonePositions).filter((id) => !boneIds.has(id))
  const invalidMapped = Object.entries(MESH_NAME_TO_BONE)
    .filter(([, id]) => !boneIds.has(id))
    .map(([mesh, id]) => `${mesh} -> ${id}`)

  for (const cat of boneCategories) {
    const actual = bones.filter((b) => b.category === cat.id).length
    if (actual !== cat.count) {
      failures.push(`分类计数不一致：${cat.id} 声明 ${cat.count}，实际 ${actual}`)
    }
  }
  if (missingPos.length) failures.push(`bonePositions 缺失: ${missingPos.join(', ')}`)
  if (extraPos.length) failures.push(`bonePositions 多余: ${extraPos.join(', ')}`)
  if (invalidMapped.length) failures.push(`meshBoneMap 存在无效骨骼 ID: ${invalidMapped.join(', ')}`)

  const totalCovered = MESH_BACKED_BONE_IDS.size + ESTIMATED_BONE_IDS.size
  console.log(
    `骨骼总数: ${bones.length} | 独立网格骨骼: ${MESH_BACKED_BONE_IDS.size} | 估算位置骨骼: ${ESTIMATED_BONE_IDS.size} | 覆盖合计: ${totalCovered}`
  )
  if (totalCovered !== bones.length) {
    failures.push(`骨骼覆盖总数不等于 ${bones.length}: 实际 ${totalCovered}`)
  }

  // ====== 2. 浏览器运行时验证（真实 GLB 网格映射 + 交互回归） ======
  const executablePath = findChromiumPath()
  if (!executablePath) {
    console.error('[chromium] 未找到 Chromium 可执行文件，请设置 PLAYWRIGHT_CHROMIUM_EXECUTABLE')
    process.exit(1)
  }

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const consoleErrors = []
  page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(`console.error: ${msg.text()}`)
  })

  await page.goto(TARGET_URL, { waitUntil: 'networkidle' })
  await page.waitForFunction(
    () => window.__debugGLBGroup && window.__resolveBoneFromMesh && window.__resolveCraniumSubBone,
    { timeout: 25000 }
  )
  await page.waitForTimeout(800)

  // 验证真实 GLB mesh 映射覆盖率
  const meshReport = await page.evaluate(({ accessoryList }) => {
    const accessorySet = new Set(accessoryList)
    const meshes = []
    window.__debugGLBGroup.traverse((c) => {
      if (c.isMesh) meshes.push(c)
    })

    const mapped = []
    const unmapped = []
    const accessory = []

    for (const m of meshes) {
      const rawName = m.name || m.parent?.name || ''
      const stripped = rawName.replace(/_beige_0$/, '').replace(/\./g, '').replace(/\s+/g, '_').trim()
      if (accessorySet.has(stripped)) {
        accessory.push(stripped)
        continue
      }
      const boneId = window.__resolveBoneFromMesh(rawName)
      if (boneId) mapped.push({ rawName, boneId })
      else unmapped.push(rawName)
    }

    const xiphoidMapped = window.__resolveBoneFromMesh('Xiphoid_process_beige_0')
    return { total: meshes.length, mappedCount: mapped.length, accessory, unmapped, xiphoidMapped }
  }, { accessoryList: [...ACCESSORY_MESH_NAMES] })

  console.log('\n===== 2. 真实 GLB mesh 名称映射验证 =====')
  console.log(`GLB 总 mesh: ${meshReport.total} | 已映射: ${meshReport.mappedCount} | 附属籽骨: ${meshReport.accessory.length} | 未映射: ${meshReport.unmapped.length}`)
  if (meshReport.unmapped.length > 0) {
    failures.push(`存在未映射 GLB mesh: ${meshReport.unmapped.join(', ')}`)
  }
  if (meshReport.xiphoidMapped !== 'sternum') {
    failures.push(`剑突 Xiphoid_process_beige_0 未映射到 sternum: 实际 ${meshReport.xiphoidMapped}`)
  }

  // 验证 Cranium 21 块颅骨细分中心点定位
  const craniumReport = await page.evaluate((craniumIds) => {
    const pos = window.__debugBonePositions
    const results = []
    for (const id of craniumIds) {
      const p = pos[id].p
      const detected = window.__resolveCraniumSubBone({ x: p[0], y: p[1], z: p[2] })
      results.push({ id, detected, pass: detected === id })
    }
    return results
  }, CRANIUM_BONE_IDS)

  const craniumFail = craniumReport.filter((r) => !r.pass)
  console.log('\n===== 3. Cranium 21 块颅骨细分中心点验证 =====')
  console.log(`总计: ${craniumReport.length} | 通过: ${craniumReport.length - craniumFail.length} | 失败: ${craniumFail.length}`)
  if (craniumFail.length > 0) {
    for (const f of craniumFail) console.log(`  失败: ${f.id} → ${f.detected}`)
    failures.push(`Cranium 细分失败 ${craniumFail.length} 块`)
  }

  // 验证核心 UI 交互（列表选中、透视、隔离、拆解、视角预设、主题切换、双模式测验）
  console.log('\n===== 4. 核心交互回归检查 =====')
  await page.locator('.bone-list-item').filter({ hasText: '左股骨' }).click()
  await page.waitForTimeout(300)
  const selectedTitle = await page.locator('.info-bone-name-zh').textContent()
  if (selectedTitle !== '左股骨') failures.push(`选中左股骨失败，InfoPanel 显示: ${selectedTitle}`)

  await page.getByRole('button', { name: '透视', exact: true }).click()
  await page.getByRole('button', { name: '隔离', exact: true }).click()
  await page.getByRole('button', { name: '后视', exact: true }).click()
  await page.locator('.toolbar-explode input[type="range"]').fill('0.5')
  await page.waitForTimeout(300)

  // 切换亮色主题并截图
  await page.locator('.theme-toggle').click()
  await page.waitForTimeout(400)
  const themeAttr = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  if (themeAttr !== 'light') failures.push(`主题切换失败: data-theme=${themeAttr}`)

  // 切回暗色并重置，进入测验双模式验证
  await page.locator('.theme-toggle').click()
  await page.getByRole('button', { name: /重置/ }).click()
  await page.getByRole('button', { name: '开始测验' }).click()
  await page.waitForTimeout(300)
  const optionCount = await page.locator('.quiz-option-btn').count()
  if (optionCount !== 4) failures.push(`看骨识名四选一选项数异常: ${optionCount}`)
  const hasQuizHighlight = await page.evaluate(() => {
    let found = false
    window.__debugGLBGroup.traverse((c) => {
      if (c.isMesh && c.material && c.material.emissiveIntensity > 0.1) found = true
    })
    return found
  })
  if (!hasQuizHighlight) failures.push('看骨识名测验期间 3D 目标骨骼未高亮')
  const quizBlocksCanvas = await page.evaluate(() => {
    const q = document.querySelector('.quiz-panel')?.getBoundingClientRect()
    const c = document.querySelector('.canvas-container')?.getBoundingClientRect()
    return Boolean(q && c && q.left < c.right - 2)
  })
  if (quizBlocksCanvas) failures.push('桌面端测验面板遮挡了 3D 画布区域')

  await page.getByRole('button', { name: '寻骨', exact: true }).click()
  await page.waitForTimeout(200)
  const findTarget = await page.locator('.quiz-find-name').textContent()
  if (!findTarget) failures.push('寻骨模式未显示目标骨骼名称')

  await page.getByRole('button', { name: '关系', exact: true }).click()
  await page.waitForTimeout(200)
  if (!(await page.locator('.quiz-relation-target').isVisible())) failures.push('关系测验题干未显示')

  await page.getByRole('button', { name: '临床', exact: true }).click()
  await page.waitForTimeout(200)
  if (!(await page.locator('.quiz-clinical-stem').isVisible())) failures.push('临床病例测验题干未显示')

  // 验证三轴剖面裁剪与重置
  await page.getByRole('button', { name: '退出测验' }).click()
  await page.getByRole('button', { name: '矢', exact: true }).click()
  await page.waitForTimeout(200)
  const clipSliderVisible = await page.locator('.toolbar-clip-slider').isVisible()
  if (!clipSliderVisible) failures.push('点击矢状面剖切后未显示剖面位置滑块')
  const hasClipping = await page.evaluate(() => {
    let count = 0
    window.__debugGLBGroup.traverse((c) => {
      if (c.isMesh && c.material?.clippingPlanes?.length) count++
    })
    return count
  })
  if (hasClipping === 0) failures.push('开启剖面裁剪后 mesh 材质未应用 clippingPlanes')
  await page.getByRole('button', { name: /重置/ }).click()
  await page.waitForTimeout(200)
  if ((await page.locator('.toolbar-clip-slider').count()) !== 0) {
    failures.push('重置后剖面滑块未关闭')
  }

  // 验证 3 级解剖层级树、TA2 拉丁学名、关节联动与无重叠陈列视图
  await page.getByRole('button', { name: '层级', exact: true }).click()
  await page.waitForTimeout(150)
  if ((await page.locator('.tree-subgroup-header').count()) < 5) {
    failures.push('侧栏 3 级解剖层级树未正确渲染')
  }
  await page.getByRole('button', { name: '列表', exact: true }).click()

  await page.locator('.bone-list-item').filter({ hasText: '左肱骨' }).click()
  await page.waitForTimeout(250)
  const infoText = await page.locator('.info-panel').textContent()
  if (!infoText.includes('Humerus (sinister)')) failures.push('InfoPanel 未显示 TA2 拉丁学名')
  if (!infoText.includes('相邻关节骨')) failures.push('InfoPanel 未显示相邻关节骨列表')

  await page.getByRole('button', { name: '陈列', exact: true }).click()
  await page.waitForTimeout(350)
  await page.getByRole('button', { name: '陈列', exact: true }).click()

  // 验证测验错题本持久化与清空
  await page.evaluate(() => {
    localStorage.setItem('quizWrongList', JSON.stringify(['femur_l']))
  })
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__debugGLBGroup && window.__meshRecordsCount === 183, { timeout: 25000 })
  await page.getByRole('button', { name: '开始测验' }).click()
  await page.waitForTimeout(250)
  const wrongBarText = await page.locator('.quiz-wrong-bar').textContent()
  if (!wrongBarText || !wrongBarText.includes('1')) failures.push('错题本未从 localStorage 正确恢复')
  await page.getByRole('button', { name: '清空', exact: true }).click()
  await page.waitForTimeout(150)
  if ((await page.locator('.quiz-wrong-bar').count()) !== 0) failures.push('清空错题本失败')
  await page.getByRole('button', { name: '退出测验' }).click()

  // 验证精细242（BP3D 真实 23 颅骨分块 + 23 椎间盘 + 16 肋软骨 + FMA ID）
  await page.getByRole('button', { name: '精细242', exact: true }).click()
  await page.waitForFunction(() => window.__bp3dReport && window.__bp3dReport.total === 242, { timeout: 30000 })
  const bp3dReport = await page.evaluate(() => window.__bp3dReport)
  console.log('\n===== 5. BP3D 精细242 模型验证 =====')
  console.log(`总计: ${bp3dReport.total} | 骨骼: ${bp3dReport.bones} | 软骨/椎间盘: ${bp3dReport.cartilage} | 籽骨: ${bp3dReport.sesamoids} | 未映射: ${bp3dReport.unmapped.length}`)
  if (bp3dReport.unmapped.length > 0) failures.push(`BP3D 存在未映射 mesh: ${bp3dReport.unmapped.join(', ')}`)
  if (bp3dReport.bones !== 201 || bp3dReport.cartilage !== 39) {
    failures.push(`BP3D 结构数异常: bones=${bp3dReport.bones}, cartilage=${bp3dReport.cartilage}`)
  }
  await page.locator('.bone-list-item').filter({ hasText: '枕骨' }).click()
  await page.waitForTimeout(250)
  const occText = await page.locator('.info-panel').textContent()
  if (!occText.includes('FMA') || !occText.includes('独立 3D 网格')) {
    failures.push('精细242 模式下枕骨未显示真实独立网格与 FMA ID')
  }

  // 验证男/女多系统模型（CC BY 4.0）
  await page.getByRole('button', { name: '男多系统', exact: true }).click()
  await page.waitForFunction(() => window.__multiSystemReport && window.__multiSystemReport.sex === 'male', { timeout: 35000 })
  const maleReport = await page.evaluate(() => window.__multiSystemReport)
  console.log('\n===== 6. 多系统男女双模型验证 =====')
  console.log(`男性网格: ${maleReport.meshCount}`, maleReport.systems)
  if (maleReport.meshCount < 120) failures.push(`男性多系统网格数过少: ${maleReport.meshCount}`)

  await page.getByRole('button', { name: '女多系统', exact: true }).click()
  await page.waitForFunction(() => window.__multiSystemReport && window.__multiSystemReport.sex === 'female', { timeout: 35000 })
  const femaleReport = await page.evaluate(() => window.__multiSystemReport)
  console.log(`女性网格: ${femaleReport.meshCount}`, femaleReport.systems)
  if (femaleReport.meshCount < 125) failures.push(`女性多系统网格数过少: ${femaleReport.meshCount}`)

  console.log(`UI 交互检查完成 | console/page 错误数: ${consoleErrors.length}`)
  if (consoleErrors.length > 0) {
    console.log(consoleErrors.slice(0, 10).join('\n'))
    failures.push(`运行时错误 ${consoleErrors.length} 条`)
  }

  await browser.close()

  if (failures.length > 0) {
    console.error('\n关键验证失败:')
    for (const f of failures) console.error(`  - ${f}`)
    process.exit(1)
  }
  console.log('\n所有验证通过！')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
