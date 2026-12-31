import { useEffect, useMemo, useState } from 'react'
import { bones, getBoneById } from '../data/boneData'
import { CLINICAL_QUIZ_BONE_IDS, RELATION_QUIZ_BONE_IDS, getBoneMeta } from '../data/boneAnatomyMeta'
import {
  DEFAULT_EXAM_COUNT,
  DEFAULT_EXAM_SECONDS,
  buildMockExam,
  formatExamClock,
  formatExamReportMarkdown,
  summarizeExam,
} from '../utils/examEngine'
import useStore from '../store/useStore'

// 限时 10 题 OSPE / 执业医师模拟自测子面板（独立于日常自由测验，交卷输出复盘 Markdown）
export default function MockExamPanel({ locale = 'zh', onExit }) {
  const isZh = locale !== 'en'
  const focusBone = useStore((s) => s.focusBone)
  const allBoneIds = useMemo(() => bones.map((b) => b.id), [])

  const [examSeed, setExamSeed] = useState(0)
  // 进入模拟考核时清除日常测验残留的高亮骨，避免干扰或意外提示
  useEffect(() => {
    useStore.setState({ quizBone: null, quizPinId: null, quizResult: null, selectedBone: null })
    useStore.getState().resetView()
  }, [])
  const items = useMemo(
    () => buildMockExam({
      clinicalIds: CLINICAL_QUIZ_BONE_IDS,
      relationIds: RELATION_QUIZ_BONE_IDS,
      allBoneIds,
      getBoneById,
      getBoneMeta,
      count: DEFAULT_EXAM_COUNT,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [examSeed, allBoneIds],
  )

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [remaining, setRemaining] = useState(DEFAULT_EXAM_SECONDS)
  const [submitted, setSubmitted] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (submitted) return undefined
    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setSubmitted(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [submitted, examSeed])

  const elapsed = DEFAULT_EXAM_SECONDS - remaining
  const answeredCount = Object.keys(answers).length
  const current = items[index]
  const summary = useMemo(() => summarizeExam(items, answers), [items, answers])

  const handleRestart = () => {
    setExamSeed((v) => v + 1)
    setIndex(0)
    setAnswers({})
    setRemaining(DEFAULT_EXAM_SECONDS)
    setSubmitted(false)
    setCopied(false)
  }

  const handleDownloadReport = () => {
    const md = formatExamReportMarkdown({
      items,
      answers,
      elapsedSeconds: elapsed,
      getBoneById,
      getBoneMeta,
      isZh,
    })
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = isZh ? '骨骼解剖模拟考核复盘单.md' : 'skeleton-anatomy-exam-report.md'
    a.click()
    URL.revokeObjectURL(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (submitted) {
    return (
      <div className="mock-exam-wrap">
        <div className="mock-exam-topbar">
          <strong>{isZh ? '模拟考核成绩单' : 'Mock Exam Summary'}</strong>
          <button type="button" className="quiz-wrong-btn muted" onClick={onExit}>
            {isZh ? '返回自由测验' : 'Back'}
          </button>
        </div>

        <div className="mock-exam-score-card">
          <div className="mock-exam-big-score">
            {summary.correct}<span> / {summary.total}</span>
          </div>
          <div className="mock-exam-meta">
            <span>{summary.pct}%</span>
            <span>·</span>
            <span>{isZh ? `用时 ${formatExamClock(elapsed)}` : `Time ${formatExamClock(elapsed)}`}</span>
          </div>
          <div className="mock-exam-breakdown">
            <span>{isZh ? `临床病例 ${summary.byType.clinical.correct}/${summary.byType.clinical.total}` : `Clinical ${summary.byType.clinical.correct}/${summary.byType.clinical.total}`}</span>
            <span>{isZh ? `关节毗邻 ${summary.byType.relation.correct}/${summary.byType.relation.total}` : `Joints ${summary.byType.relation.correct}/${summary.byType.relation.total}`}</span>
          </div>
        </div>

        <div className="mock-exam-actions">
          <button type="button" className="mock-exam-primary-btn" onClick={handleDownloadReport}>
            {copied
              ? (isZh ? '已导出复盘单' : 'Exported!')
              : (isZh ? '导出复盘 Markdown' : 'Export Report (.md)')}
          </button>
          <button type="button" className="quiz-wrong-btn" onClick={handleRestart}>
            {isZh ? '再来一组' : 'New Exam'}
          </button>
        </div>

        <div className="mock-exam-missed-list">
          {summary.missed.length === 0 ? (
            <div className="clinical-empty">{isZh ? '全部答对，掌握扎实！' : 'Perfect score!'}</div>
          ) : (
            summary.missed.map((m, i) => {
              const ansBone = getBoneById(m.answerId)
              const pickedBone = m.picked ? getBoneById(m.picked) : null
              const ansMeta = getBoneMeta(m.answerId)
              return (
                <div key={m.id} className="mock-exam-missed-item">
                  <div className="mock-exam-missed-q">{i + 1}. {isZh ? m.promptZh : m.promptEn}</div>
                  <div className="mock-exam-missed-a">
                    <span className="wrong-tag">
                      {isZh ? '你选' : 'Picked'}: {pickedBone ? (isZh ? pickedBone.nameZh : pickedBone.nameEn) : (isZh ? '未作答' : 'Skipped')}
                    </span>
                    <span className="right-tag">
                      {isZh ? '正确' : 'Answer'}: {ansBone ? (isZh ? ansBone.nameZh : ansBone.nameEn) : m.answerId}
                    </span>
                  </div>
                  {(isZh ? ansMeta?.clinicalNote : ansMeta?.clinicalNoteEn) && (
                    <p className="mock-exam-note">{isZh ? ansMeta.clinicalNote : ansMeta.clinicalNoteEn}</p>
                  )}
                  <button
                    type="button"
                    className="clinical-jump-btn"
                    onClick={() => focusBone(m.answerId)}
                  >
                    {isZh ? '定位 3D 复盘' : 'Locate in 3D'}
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="mock-exam-wrap">
      <div className="mock-exam-topbar">
        <span className="mock-exam-progress">
          {isZh ? `第 ${index + 1} / ${items.length} 题（已答 ${answeredCount}）` : `Q ${index + 1}/${items.length} (${answeredCount} done)`}
        </span>
        <span className={`mock-exam-timer ${remaining <= 60 ? 'urgent' : ''}`}>
          ⏱ {formatExamClock(remaining)}
        </span>
        <button type="button" className="quiz-wrong-btn muted" onClick={onExit}>
          {isZh ? '退出' : 'Exit'}
        </button>
      </div>

      {current && (
        <div className="quiz-question">
          <div className="mock-exam-type-tag">
            {current.type === 'clinical'
              ? (isZh ? '临床病例推理' : 'Clinical Vignette')
              : (isZh ? '关节毗邻关系' : 'Joint Relation')}
          </div>
          <p className="quiz-prompt">{isZh ? current.promptZh : current.promptEn}</p>
          <div className="quiz-options">
            {current.options.map((optId, idx) => {
              const optBone = getBoneById(optId)
              const selected = answers[current.id] === optId
              return (
                <button
                  key={optId}
                  type="button"
                  className={`quiz-option-btn ${selected ? 'selected-exam' : ''}`}
                  onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: optId }))}
                >
                  <span className="opt-zh">
                    {idx + 1}. {optBone ? (isZh ? optBone.nameZh : optBone.nameEn) : optId}
                  </span>
                  {optBone && (
                    <span className="opt-en">{isZh ? optBone.nameEn : optBone.nameZh}</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="mock-exam-nav">
        <button
          type="button"
          className="quiz-wrong-btn"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
        >
          {isZh ? '上一题' : 'Prev'}
        </button>
        {index < items.length - 1 ? (
          <button
            type="button"
            className="mock-exam-primary-btn"
            onClick={() => setIndex((i) => Math.min(items.length - 1, i + 1))}
          >
            {isZh ? '下一题' : 'Next'}
          </button>
        ) : (
          <button
            type="button"
            className="mock-exam-primary-btn"
            onClick={() => setSubmitted(true)}
          >
            {isZh ? `交卷 (${answeredCount}/${items.length})` : `Submit (${answeredCount}/${items.length})`}
          </button>
        )}
      </div>
      {index < items.length - 1 && (
        <div className="mock-exam-submit-row">
          <button type="button" className="quiz-wrong-btn muted" onClick={() => setSubmitted(true)}>
            {isZh ? '提前交卷并查看解析' : 'Finish & Grade Now'}
          </button>
        </div>
      )}
    </div>
  )
}
