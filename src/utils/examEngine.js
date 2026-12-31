// 限时模拟考核 / OSPE 自测纯函数引擎（Node 可测，无 React 依赖）

export const DEFAULT_EXAM_COUNT = 10
export const DEFAULT_EXAM_SECONDS = 300 // 5 分钟

function shuffle(list, rng = Math.random) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function buildOptions(targetId, pool, rng = Math.random) {
  const candidates = pool.filter((id) => id !== targetId)
  return shuffle([targetId, ...shuffle(candidates, rng).slice(0, 3)], rng)
}

/**
 * 构建 10 题混合模拟试卷（优先临床病例题 + 关节毗邻关系题），保证题干无剧透且 4 选 1 选项不重复。
 */
export function buildMockExam({
  clinicalIds,
  relationIds,
  allBoneIds,
  getBoneById,
  getBoneMeta,
  count = DEFAULT_EXAM_COUNT,
  rng = Math.random,
}) {
  const targetCount = Math.max(1, Math.min(count, clinicalIds.length + relationIds.length))
  const chosenClinical = shuffle(clinicalIds, rng).slice(0, Math.ceil(targetCount * 0.7))
  const used = new Set(chosenClinical)
  const chosenRelation = shuffle(relationIds.filter((id) => !used.has(id)), rng).slice(0, targetCount - chosenClinical.length)

  const items = []
  for (const boneId of chosenClinical) {
    const bone = getBoneById(boneId)
    const meta = getBoneMeta(boneId)
    if (!bone || !meta?.clinicalQuestion) continue
    items.push({
      id: `clin_${boneId}`,
      type: 'clinical',
      boneId,
      answerId: boneId,
      promptZh: meta.clinicalQuestion,
      promptEn: meta.clinicalQuestionEn || meta.clinicalQuestion,
      options: buildOptions(boneId, allBoneIds, rng),
    })
  }

  for (const boneId of chosenRelation) {
    const bone = getBoneById(boneId)
    const meta = getBoneMeta(boneId)
    const artIds = meta?.articulations || []
    if (!bone || artIds.length === 0) continue
    const answerId = artIds[Math.floor(rng() * artIds.length)]
    const nonAdjPool = allBoneIds.filter((id) => id !== boneId && !artIds.includes(id))
    const distractorSource = nonAdjPool.length >= 3 ? nonAdjPool : allBoneIds.filter((id) => id !== answerId)
    items.push({
      id: `rel_${boneId}_${answerId}`,
      type: 'relation',
      boneId,
      answerId,
      promptZh: `以下哪块骨骼与「${bone.nameZh}」直接形成关节或骨缝连接？`,
      promptEn: `Which bone directly articulates (or forms a suture) with the ${bone.nameEn}?`,
      options: shuffle([answerId, ...shuffle(distractorSource, rng).slice(0, 3)], rng),
    })
  }

  return shuffle(items, rng).slice(0, targetCount)
}

export function formatExamClock(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function summarizeExam(items, answers) {
  let correct = 0
  const byType = { clinical: { correct: 0, total: 0 }, relation: { correct: 0, total: 0 } }
  const missed = []

  for (const item of items) {
    const picked = answers[item.id] || null
    const ok = picked === item.answerId
    if (byType[item.type]) {
      byType[item.type].total += 1
      if (ok) byType[item.type].correct += 1
    }
    if (ok) {
      correct += 1
    } else {
      missed.push({ ...item, picked })
    }
  }

  const total = items.length
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0
  return { correct, total, pct, byType, missed }
}

export function formatExamReportMarkdown({
  items,
  answers,
  elapsedSeconds,
  getBoneById,
  getBoneMeta,
  isZh = true,
}) {
  const summary = summarizeExam(items, answers)
  const lines = [
    isZh ? '# 骨骼解剖模拟考核复盘单' : '# Skeleton Anatomy Mock Exam Report',
    '',
    isZh
      ? `- **得分**：${summary.correct} / ${summary.total}（${summary.pct}%）`
      : `- **Score**: ${summary.correct} / ${summary.total} (${summary.pct}%)`,
    isZh
      ? `- **用时**：${formatExamClock(elapsedSeconds)}`
      : `- **Elapsed**: ${formatExamClock(elapsedSeconds)}`,
    isZh
      ? `- **临床病例**：${summary.byType.clinical.correct}/${summary.byType.clinical.total}｜**关节毗邻**：${summary.byType.relation.correct}/${summary.byType.relation.total}`
      : `- **Clinical**: ${summary.byType.clinical.correct}/${summary.byType.clinical.total} | **Joints**: ${summary.byType.relation.correct}/${summary.byType.relation.total}`,
    '',
  ]

  if (summary.missed.length === 0) {
    lines.push(isZh ? '🎉 全部答对，继续保持！' : '🎉 Perfect score!')
    return lines.join('\n')
  }

  lines.push(isZh ? '## 错题与薄弱点解析' : '## Missed Items & Explanations')
  lines.push('')
  summary.missed.forEach((m, idx) => {
    const ansBone = getBoneById(m.answerId)
    const pickedBone = m.picked ? getBoneById(m.picked) : null
    const ansMeta = getBoneMeta(m.answerId)
    const ansName = ansBone ? (isZh ? `${ansBone.nameZh} (${ansBone.nameEn})` : ansBone.nameEn) : m.answerId
    const pickedName = pickedBone
      ? (isZh ? pickedBone.nameZh : pickedBone.nameEn)
      : (isZh ? '未作答' : 'Skipped')
    lines.push(`${idx + 1}. **${isZh ? m.promptZh : m.promptEn}**`)
    lines.push(isZh ? `   - 你的选择：${pickedName}` : `   - Your answer: ${pickedName}`)
    lines.push(isZh ? `   - 正确答案：${ansName}` : `   - Correct answer: ${ansName}`)
    const note = isZh ? ansMeta?.clinicalNote : ansMeta?.clinicalNoteEn
    if (note) {
      lines.push(isZh ? `   - 临床要点：${note}` : `   - Clinical note: ${note}`)
    }
  })

  return lines.join('\n')
}
