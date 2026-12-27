import { useEffect, useMemo, useState } from 'react'
import useStore, { getQuizPool } from '../store/useStore'
import { bones, getBoneById, boneCategories } from '../data/boneData'
import { getBoneMeta } from '../data/boneAnatomyMeta'
import { OSTEOLOGY_PINS } from '../data/osteologyPins'
import { getCategoryMastery, getDueBoneIds } from '../utils/srsEngine'

const QUIZ_MODES = [
  { id: 'identify', labelZh: '识名', labelEn: 'Name' },
  { id: 'find', labelZh: '寻骨', labelEn: 'Find' },
  { id: 'relation', labelZh: '关系', labelEn: 'Joint' },
  { id: 'clinical', labelZh: '临床', labelEn: 'Clinic' },
  { id: 'landmark', labelZh: '标志', labelEn: 'Pin' },
]

const SRS_GRADES = [
  { id: 'again', labelZh: '忘记', labelEn: 'Again', cls: 'srs-again' },
  { id: 'hard', labelZh: '困难', labelEn: 'Hard', cls: 'srs-hard' },
  { id: 'good', labelZh: '掌握', labelEn: 'Good', cls: 'srs-good' },
  { id: 'easy', labelZh: '秒答', labelEn: 'Easy', cls: 'srs-easy' },
]

function QuizBody({
  locale = 'zh',
  bone,
  meta,
  category,
  poolSize,
  quizModeType,
  quizInputMode,
  quizPinId,
  quizWrongPinId,
  quizCorrectOptionId,
  quizOptions,
  quizResult,
  quizWrongBone,
  setQuizInputMode,
  submitQuizAttempt,
  gradeQuizCard,
  nextQuizBone,
}) {
  const isZh = locale !== 'en'
  const [showHint, setShowHint] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [graded, setGraded] = useState(null)

  const answerId = quizCorrectOptionId || bone.id
  const answerBone = getBoneById(answerId) || bone
  const answerMeta = getBoneMeta(answerBone.id)
  const wrongBoneObj = quizWrongBone ? getBoneById(quizWrongBone) : null
  const targetPin = quizModeType === 'landmark' ? OSTEOLOGY_PINS.find((p) => p.id === quizPinId) : null
  const wrongPin = quizWrongPinId ? OSTEOLOGY_PINS.find((p) => p.id === quizWrongPinId) : null

  const handleTextSubmit = () => {
    if (!inputValue.trim() || quizResult) return
    const q = inputValue.trim().toLowerCase()
    const isCorrect =
      q === bone.nameZh.toLowerCase() ||
      q === bone.nameEn.toLowerCase() ||
      q === bone.id.toLowerCase() ||
      Boolean(meta?.latinName && q === meta.latinName.toLowerCase()) ||
      Boolean(meta?.aliases?.some((a) => a.toLowerCase() === q))
    submitQuizAttempt(isCorrect)
  }

  const handleChoiceSubmit = (optionId) => {
    if (quizResult) return
    submitQuizAttempt(optionId === answerId, optionId)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      if (quizResult) nextQuizBone()
      else handleTextSubmit()
    }
  }

  const showOptions =
    quizModeType === 'relation' ||
    quizModeType === 'clinical' ||
    (quizModeType === 'identify' && quizInputMode === 'choice')

  // Anki 式键盘快捷键：1–4 选答案、H 切换提示、Enter 进入下一题
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'h' || e.key === 'H') {
        setShowHint((v) => !v)
        return
      }
      if (e.key === 'Enter' && quizResult) {
        e.preventDefault()
        nextQuizBone()
        return
      }
      if (showOptions && !quizResult && /^[1-4]$/.test(e.key)) {
        const idx = Number(e.key) - 1
        const optId = quizOptions[idx]
        if (optId) {
          submitQuizAttempt(optId === answerId, optId)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showOptions, quizResult, quizOptions, answerId, submitQuizAttempt, nextQuizBone])

  return (
    <>
      <div className="quiz-question">
        {quizModeType === 'identify' && (
          <div className="quiz-prompt-row">
            <p>{isZh ? <>请识别 3D 中高亮的<strong>青色骨骼</strong>：</> : <>Identify the <strong>cyan bone</strong>:</>}</p>
            <div className="quiz-input-toggle">
              <button
                type="button"
                className={quizInputMode === 'choice' ? 'active' : ''}
                onClick={() => setQuizInputMode('choice')}
              >
                {isZh ? '选择' : 'Choice'}
              </button>
              <button
                type="button"
                className={quizInputMode === 'text' ? 'active' : ''}
                onClick={() => setQuizInputMode('text')}
              >
                {isZh ? '输入' : 'Type'}
              </button>
            </div>
          </div>
        )}

        {quizModeType === 'find' && (
          <div className="quiz-find-target">
            <p className="quiz-find-tip">
              {isZh ? `请在 3D 模型中点击以下骨骼（共 ${poolSize} 块范围）：` : `Click this bone in 3D (${poolSize} in pool):`}
            </p>
            <div className="quiz-find-name">{isZh ? bone.nameZh : bone.nameEn}</div>
            <div className="quiz-find-en">{isZh ? bone.nameEn : bone.nameZh}</div>
            {meta?.latinName && <div className="quiz-find-latin">{meta.latinName}</div>}
          </div>
        )}

        {quizModeType === 'relation' && (
          <div className="quiz-relation-target">
            <p>
              {isZh
                ? <>以下哪块骨骼与 3D 高亮的<strong>「{bone.nameZh}」</strong>直接构成关节？</>
                : <>Which bone directly articulates with <strong>{bone.nameEn}</strong>?</>}
            </p>
            <div className="quiz-find-en">{isZh ? bone.nameEn : bone.nameZh} · {meta?.latinName}</div>
          </div>
        )}

        {quizModeType === 'clinical' && (
          <div className="quiz-clinical-target">
            <p className="quiz-clinical-badge">{isZh ? '临床病例推理' : 'Clinical Vignette'}</p>
            <p className="quiz-clinical-stem">
              {isZh
                ? (meta?.clinicalQuestion || bone.descriptionZh)
                : (meta?.clinicalQuestionEn || bone.descriptionEn)}
            </p>
          </div>
        )}

        {quizModeType === 'landmark' && targetPin && (
          <div className="quiz-find-target">
            <p className="quiz-find-tip">
              {isZh
                ? `请在 3D 骨架上点击以下骨性标志圆点（共 ${OSTEOLOGY_PINS.length} 处）：`
                : `Click this landmark pin on the 3D skeleton (${OSTEOLOGY_PINS.length} pins):`}
            </p>
            <div className="quiz-find-name">{isZh ? targetPin.nameZh : targetPin.nameEn}</div>
            <div className="quiz-find-en">{isZh ? targetPin.nameEn : targetPin.nameZh}</div>
          </div>
        )}

        <div className="quiz-hint-area">
          <button
            type="button"
            className="quiz-hint-btn"
            onClick={() => setShowHint(!showHint)}
          >
            {isZh ? (showHint ? '隐藏提示' : '显示提示') : (showHint ? 'Hide hint' : 'Show hint')}
          </button>
          {showHint && (
            <div className="quiz-hint">
              <p>{isZh ? '分类：' : 'Category: '}{isZh ? category?.name : category?.nameEn}{isZh && meta?.subGroupName ? ` · ${meta.subGroupName}` : ''}</p>
              {quizModeType === 'relation' && (
                <p>{isZh ? `该骨共有 ${meta?.articulations?.length || 0} 块直接相连的关节骨。` : `${meta?.articulations?.length || 0} articulating neighbors.`}</p>
              )}
              {quizModeType === 'clinical' && (isZh ? meta?.landmarks?.length > 0 : meta?.landmarksEn?.length > 0) && (
                <p>
                  {isZh
                    ? `相关标志：${meta.landmarks.slice(0, 2).join('、')}`
                    : `Landmarks: ${meta.landmarksEn.slice(0, 2).join(', ')}`}
                </p>
              )}
              {quizModeType === 'landmark' && targetPin && (
                <p>
                  {isZh
                    ? `所属骨骼：${bone.nameZh} (${bone.nameEn})`
                    : `Parent bone: ${bone.nameEn} (${bone.nameZh})`}
                </p>
              )}
              {(quizModeType === 'identify' || quizModeType === 'find') && (
                <p>{isZh ? `描述：${bone.descriptionZh.slice(0, 36)}...` : `${bone.descriptionEn.slice(0, 68)}...`}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {showOptions && (
        <div className="quiz-options">
          {quizOptions.map((optId, idx) => {
            const opt = getBoneById(optId)
            if (!opt) return null
            const optMeta = getBoneMeta(optId)
            let statusClass = ''
            if (quizResult) {
              if (optId === answerId) statusClass = 'option-correct'
              else if (optId === quizWrongBone) statusClass = 'option-wrong'
            }
            return (
              <button
                key={optId}
                type="button"
                className={`quiz-option-btn ${statusClass}`}
                disabled={!!quizResult}
                onClick={() => handleChoiceSubmit(optId)}
              >
                <span className="opt-zh"><kbd className="quiz-kbd">{idx + 1}</kbd>{isZh ? opt.nameZh : opt.nameEn}</span>
                <span className="opt-en">{isZh ? opt.nameEn : opt.nameZh}{optMeta?.latinName ? ` · ${optMeta.latinName}` : ''}</span>
              </button>
            )
          })}
        </div>
      )}

      {quizModeType === 'identify' && quizInputMode === 'text' && (
        <div className="quiz-input-area">
          <input
            type="text"
            placeholder={isZh ? '输入中文、英文、拉丁名或缩写' : 'Name, Latin, or alias'}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!!quizResult}
            autoFocus
          />
          {!quizResult && (
            <button type="button" className="quiz-submit" onClick={handleTextSubmit}>
              {isZh ? '提交' : 'Submit'}
            </button>
          )}
        </div>
      )}

      {quizResult && (
        <div className={`quiz-result ${quizResult}`}>
          {quizModeType === 'landmark' && targetPin ? (
            quizResult === 'correct' ? (
              <p>
                ✓ {isZh ? '定位准确！' : 'Correct! '}<strong>{isZh ? targetPin.nameZh : targetPin.nameEn}</strong> ({isZh ? targetPin.nameEn : targetPin.nameZh})
              </p>
            ) : (
              <p>
                ✕ {wrongPin ? (isZh ? `你点了「${wrongPin.nameZh}」，` : `Clicked ${wrongPin.nameEn}. `) : ''}
                {isZh ? '正确位置：' : 'Correct: '}<strong>{isZh ? targetPin.nameZh : targetPin.nameEn}</strong>
              </p>
            )
          ) : quizResult === 'correct' ? (
            <p>
              ✓ {isZh ? '回答正确！' : 'Correct! '}<strong>{isZh ? answerBone.nameZh : answerBone.nameEn}</strong> ({isZh ? answerBone.nameEn : answerBone.nameZh})
            </p>
          ) : (
            <p>
              ✕ {wrongBoneObj ? (isZh ? `你选了「${wrongBoneObj.nameZh}」，` : `Picked ${wrongBoneObj.nameEn}. `) : ''}
              {isZh ? '正确答案：' : 'Answer: '}<strong>{isZh ? answerBone.nameZh : answerBone.nameEn}</strong> ({isZh ? answerBone.nameEn : answerBone.nameZh})
            </p>
          )}
          <div className="srs-grade-row" role="group" aria-label={isZh ? '调整复习间隔' : 'Schedule next review'}>
            {SRS_GRADES.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`srs-grade-btn ${g.cls} ${graded === g.id ? 'active' : ''}`}
                onClick={() => {
                  gradeQuizCard(bone.id, g.id)
                  setGraded(g.id)
                }}
              >
                {isZh ? g.labelZh : g.labelEn}
              </button>
            ))}
          </div>

          <button type="button" className="quiz-next" onClick={nextQuizBone}>
            {isZh ? '下一题 →' : 'Next →'}
          </button>

          <div className="quiz-answer-detail">
            <span className="info-category-badge">{isZh ? category?.name : category?.nameEn}</span>
            {answerMeta?.latinName && (
              <div className="quiz-answer-latin">{answerMeta.latinName}</div>
            )}
            <p>
              {quizModeType === 'landmark' && targetPin
                ? (isZh ? targetPin.descZh : targetPin.descEn)
                : (isZh ? (answerMeta?.clinicalNote || answerBone.descriptionZh) : (answerMeta?.clinicalNoteEn || answerBone.descriptionEn))}
            </p>
          </div>
        </div>
      )}
    </>
  )
}

export default function QuizPanel({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const quizMode = useStore((s) => s.quizMode)
  const modelMode = useStore((s) => s.modelMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizInputMode = useStore((s) => s.quizInputMode)
  const quizScope = useStore((s) => s.quizScope)
  const quizBone = useStore((s) => s.quizBone)
  const quizPinId = useStore((s) => s.quizPinId)
  const quizWrongPinId = useStore((s) => s.quizWrongPinId)
  const quizCorrectOptionId = useStore((s) => s.quizCorrectOptionId)
  const quizOptions = useStore((s) => s.quizOptions)
  const quizResult = useStore((s) => s.quizResult)
  const quizWrongBone = useStore((s) => s.quizWrongBone)
  const quizScore = useStore((s) => s.quizScore)
  const quizStreak = useStore((s) => s.quizStreak)
  const quizWrongList = useStore((s) => s.quizWrongList)
  const quizSrsMap = useStore((s) => s.quizSrsMap)

  const setQuizModeType = useStore((s) => s.setQuizModeType)
  const setQuizInputMode = useStore((s) => s.setQuizInputMode)
  const setQuizScope = useStore((s) => s.setQuizScope)
  const nextQuizBone = useStore((s) => s.nextQuizBone)
  const submitQuizAttempt = useStore((s) => s.submitQuizAttempt)
  const gradeQuizCard = useStore((s) => s.gradeQuizCard)
  const stopQuiz = useStore((s) => s.stopQuiz)
  const resetQuizScore = useStore((s) => s.resetQuizScore)
  const clearQuizWrongList = useStore((s) => s.clearQuizWrongList)

  const [showMastery, setShowMastery] = useState(false)
  const dueIds = useMemo(() => getDueBoneIds(quizSrsMap), [quizSrsMap])
  const mastery = useMemo(() => getCategoryMastery(quizSrsMap, bones, boneCategories), [quizSrsMap])

  if (!quizMode) return null

  const bone = quizBone ? getBoneById(quizBone) : null
  const meta = bone ? getBoneMeta(bone.id) : null
  const category = bone ? boneCategories.find((c) => c.id === bone.category) : null
  const poolSize = getQuizPool(quizScope, quizWrongList, quizModeType, quizSrsMap).length

  return (
    <div className="quiz-panel">
      <div className="quiz-header">
        <h3>{isZh ? '骨骼测验' : 'Anatomy Quiz'}</h3>
        <div className="quiz-score">
          {quizScore.correct} / {quizScore.total}
          {quizScore.total > 0 && (
            <span className="quiz-accuracy">
              ({Math.round((quizScore.correct / quizScore.total) * 100)}%)
            </span>
          )}
          {quizStreak >= 2 && (
            <span className="quiz-streak" title={isZh ? '连对次数' : 'Streak'}>🔥{quizStreak}</span>
          )}
        </div>
        <button type="button" className="quiz-close" onClick={() => setShowMastery((v) => !v)} title={isZh ? '各分类掌握度' : 'Mastery stats'}>📊</button>
        <button type="button" className="quiz-close" onClick={resetQuizScore} title={isZh ? '重置分数' : 'Reset score'}>↺</button>
        <button type="button" className="quiz-close" onClick={stopQuiz} title={isZh ? '退出测验' : 'Exit quiz'}>✕</button>
      </div>

      {showMastery && (
        <div className="srs-mastery-panel">
          <div className="srs-mastery-head">
            <span>{isZh ? 'SRS 分类掌握度' : 'SRS Mastery'}</span>
            <span>{isZh ? `待复习 ${dueIds.length}` : `Due ${dueIds.length}`}</span>
          </div>
          {mastery.map((m) => (
            <div key={m.id} className="srs-mastery-row">
              <span className="srs-mastery-label">{isZh ? m.name : m.nameEn}</span>
              <div className="srs-mastery-track">
                <div className="srs-mastery-fill" style={{ width: `${m.pct}%` }} />
              </div>
              <span className="srs-mastery-val">{m.mastered}/{m.total}</span>
            </div>
          ))}
        </div>
      )}

      {/* 四模式切换 + 出题范围 */}
      <div className="quiz-controls">
        <div className="quiz-mode-tabs">
          {QUIZ_MODES.map((m) => {
            const disabled = m.id === 'landmark' && modelMode !== 'ct'
            return (
              <button
                key={m.id}
                type="button"
                disabled={disabled}
                className={`quiz-tab ${quizModeType === m.id ? 'active' : ''}`}
                title={disabled ? (isZh ? '标志点测验基于 CT 骨骼采样，请切回 CT骨骼' : 'Switch to CT model for landmark pin quiz') : undefined}
                onClick={() => setQuizModeType(m.id)}
              >
                {isZh ? m.labelZh : m.labelEn}
              </button>
            )
          })}
        </div>
        {quizModeType !== 'clinical' && quizModeType !== 'landmark' && (
          <select
            className="quiz-scope-select"
            value={quizScope}
            onChange={(e) => setQuizScope(e.target.value)}
            aria-label={isZh ? '出题范围' : 'Quiz scope'}
          >
            <option value="mesh">{isZh ? '独立网格 (180)' : 'Mesh-backed (180)'}</option>
            <option value="all">{isZh ? '全部骨骼 (206)' : 'All bones (206)'}</option>
            <option value="due" disabled={dueIds.length === 0}>
              {isZh ? `今日待复习 (${dueIds.length})` : `SRS Due (${dueIds.length})`}
            </option>
            <option value="wrong" disabled={quizWrongList.length === 0}>
              {isZh ? `错题复习 (${quizWrongList.length})` : `Wrong list (${quizWrongList.length})`}
            </option>
            {boneCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {isZh ? cat.name : cat.nameEn} ({cat.count})
              </option>
            ))}
          </select>
        )}
      </div>

      {quizWrongList.length > 0 && (
        <div className="quiz-wrong-bar">
          <span>
            {isZh
              ? <>错题本：<strong>{quizWrongList.length}</strong> 块（答对移出）</>
              : <>Wrong: <strong>{quizWrongList.length}</strong></>}
          </span>
          <div className="quiz-wrong-actions">
            {quizScope !== 'wrong' && (
              <button
                type="button"
                className="quiz-wrong-btn"
                onClick={() => setQuizScope('wrong')}
              >
                {isZh ? '去复习' : 'Review'}
              </button>
            )}
            <button
              type="button"
              className="quiz-wrong-btn muted"
              onClick={clearQuizWrongList}
            >
              {isZh ? '清空' : 'Clear'}
            </button>
          </div>
        </div>
      )}

      {bone && (
        <QuizBody
          key={`${quizBone}-${quizModeType}-${quizPinId || ''}-${quizCorrectOptionId || ''}`}
          locale={locale}
          bone={bone}
          meta={meta}
          category={category}
          poolSize={poolSize}
          quizModeType={quizModeType}
          quizInputMode={quizInputMode}
          quizPinId={quizPinId}
          quizWrongPinId={quizWrongPinId}
          quizCorrectOptionId={quizCorrectOptionId}
          quizOptions={quizOptions}
          quizResult={quizResult}
          quizWrongBone={quizWrongBone}
          setQuizInputMode={setQuizInputMode}
          submitQuizAttempt={submitQuizAttempt}
          gradeQuizCard={gradeQuizCard}
          nextQuizBone={nextQuizBone}
        />
      )}
    </div>
  )
}
