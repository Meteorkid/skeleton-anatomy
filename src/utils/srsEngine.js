// 轻量 SM-2 间隔重复算法（本地持久化，无后端依赖）

const DAY_MS = 24 * 60 * 60 * 1000
const MIN_EASE = 1.3
const DEFAULT_EASE = 2.5

export function createInitialSrsCard(now = Date.now()) {
  return {
    reps: 0,
    intervalDays: 0,
    ease: DEFAULT_EASE,
    dueAt: now,
    lapses: 0,
    lastGrade: null,
    lastAt: null,
  }
}

/**
 * 根据自评/判分结果推进 SRS 排期
 * @param {object|null} prevCard
 * @param {'again'|'hard'|'good'|'easy'} grade
 * @param {number} now
 */
export function gradeSrsCard(prevCard, grade, now = Date.now()) {
  const card = prevCard ? { ...prevCard } : createInitialSrsCard(now)
  let { reps, intervalDays, ease, lapses } = card
  ease = Number.isFinite(ease) ? ease : DEFAULT_EASE
  reps = Number.isFinite(reps) ? reps : 0
  intervalDays = Number.isFinite(intervalDays) ? intervalDays : 0
  lapses = Number.isFinite(lapses) ? lapses : 0

  if (grade === 'again') {
    reps = 0
    intervalDays = 0
    ease = Math.max(MIN_EASE, Number((ease - 0.2).toFixed(2)))
    lapses += 1
    return {
      reps,
      intervalDays,
      ease,
      dueAt: now + 10 * 60 * 1000, // 10 分钟后可重刷
      lapses,
      lastGrade: grade,
      lastAt: now,
    }
  }

  if (grade === 'hard') {
    if (reps === 0) {
      intervalDays = 1
      reps = 1
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * 1.2))
      reps += 1
    }
    ease = Math.max(MIN_EASE, Number((ease - 0.15).toFixed(2)))
  } else if (grade === 'easy') {
    if (reps === 0) intervalDays = 4
    else if (reps === 1) intervalDays = 7
    else intervalDays = Math.max(2, Math.round(intervalDays * ease * 1.3))
    reps += 1
    ease = Number((ease + 0.15).toFixed(2))
  } else {
    // good
    if (reps === 0) intervalDays = 1
    else if (reps === 1) intervalDays = 3
    else intervalDays = Math.max(2, Math.round(intervalDays * ease))
    reps += 1
  }

  return {
    reps,
    intervalDays,
    ease,
    dueAt: now + intervalDays * DAY_MS,
    lapses,
    lastGrade: grade,
    lastAt: now,
  }
}

export function isCardDue(card, now = Date.now()) {
  if (!card) return false
  return Number.isFinite(card.dueAt) && card.dueAt <= now
}

export function getDueBoneIds(srsMap, now = Date.now()) {
  if (!srsMap || typeof srsMap !== 'object') return []
  return Object.entries(srsMap)
    .filter(([, card]) => isCardDue(card, now))
    .sort((a, b) => (a[1].dueAt || 0) - (b[1].dueAt || 0))
    .map(([id]) => id)
}

export function getCategoryMastery(srsMap, bones, categories) {
  const safeMap = srsMap && typeof srsMap === 'object' ? srsMap : {}
  return categories.map((cat) => {
    const catBones = bones.filter((b) => b.category === cat.id)
    let mastered = 0
    let learning = 0
    for (const b of catBones) {
      const card = safeMap[b.id]
      if (!card) continue
      if (card.reps >= 2 && card.intervalDays >= 3) mastered += 1
      else learning += 1
    }
    const total = catBones.length
    return {
      id: cat.id,
      name: cat.name,
      nameEn: cat.nameEn,
      total,
      mastered,
      learning,
      pct: total > 0 ? Math.round((mastered / total) * 100) : 0,
    }
  })
}

export function migrateWrongListToSrs(existingSrs, wrongList, now = Date.now()) {
  const next = existingSrs && typeof existingSrs === 'object' ? { ...existingSrs } : {}
  let changed = false
  for (const id of wrongList || []) {
    if (!next[id]) {
      next[id] = {
        reps: 0,
        intervalDays: 0,
        ease: DEFAULT_EASE,
        dueAt: now,
        lapses: 1,
        lastGrade: 'again',
        lastAt: now,
      }
      changed = true
    }
  }
  return changed ? next : existingSrs || {}
}

const VALID_GRADES = new Set(['again', 'hard', 'good', 'easy'])

/**
 * 校验导入的 SRS 学习进度备份（含 quizSrsMap / quizWrongList / quizScore）
 * @param {unknown} raw
 * @param {Set<string>} validBoneIds
 */
export function validateStudyProgressPayload(raw, validBoneIds) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const safeSrs = {}
  if (raw.quizSrsMap && typeof raw.quizSrsMap === 'object' && !Array.isArray(raw.quizSrsMap)) {
    for (const [id, card] of Object.entries(raw.quizSrsMap)) {
      if (!validBoneIds.has(id) || !card || typeof card !== 'object') continue
      const reps = Number.isFinite(card.reps) ? Math.max(0, Math.min(1000, Math.floor(card.reps))) : 0
      const intervalDays = Number.isFinite(card.intervalDays) ? Math.max(0, Math.min(3650, Math.round(card.intervalDays))) : 0
      const ease = Number.isFinite(card.ease) ? Math.max(MIN_EASE, Math.min(5, Number(card.ease.toFixed(2)))) : DEFAULT_EASE
      const lapses = Number.isFinite(card.lapses) ? Math.max(0, Math.min(1000, Math.floor(card.lapses))) : 0
      const dueAt = Number.isFinite(card.dueAt) && card.dueAt > 0 ? card.dueAt : Date.now()
      const lastGrade = VALID_GRADES.has(card.lastGrade) ? card.lastGrade : null
      const lastAt = Number.isFinite(card.lastAt) && card.lastAt > 0 ? card.lastAt : null
      safeSrs[id] = { reps, intervalDays, ease, dueAt, lapses, lastGrade, lastAt }
    }
  }
  const safeWrong = Array.isArray(raw.quizWrongList)
    ? [...new Set(raw.quizWrongList.filter((id) => typeof id === 'string' && validBoneIds.has(id)))]
    : []
  const safeMultiWrong = Array.isArray(raw.multiQuizWrongList)
    ? [...new Set(raw.multiQuizWrongList.filter((k) => typeof k === 'string' && /^[a-z0-9_]+$/i.test(k)).slice(0, 200))]
    : []
  let safeScore = null
  if (raw.quizScore && typeof raw.quizScore === 'object' && !Array.isArray(raw.quizScore)) {
    const total = Number.isFinite(raw.quizScore.total) ? Math.max(0, Math.floor(raw.quizScore.total)) : 0
    const correct = Number.isFinite(raw.quizScore.correct) ? Math.max(0, Math.min(total, Math.floor(raw.quizScore.correct))) : 0
    safeScore = { correct, total }
  }
  return {
    quizSrsMap: migrateWrongListToSrs(safeSrs, safeWrong),
    quizWrongList: safeWrong,
    multiQuizWrongList: safeMultiWrong,
    quizScore: safeScore,
    cardCount: Object.keys(safeSrs).length,
    wrongCount: safeWrong.length,
    multiWrongCount: safeMultiWrong.length,
  }
}
