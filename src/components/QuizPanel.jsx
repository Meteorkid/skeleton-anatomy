import { useEffect, useMemo, useState } from 'react'
import useStore, { getQuizPool } from '../store/useStore'
import { bones, getBoneById, boneCategories } from '../data/boneData'
import { getBoneMeta } from '../data/boneAnatomyMeta'
import { OSTEOLOGY_PINS } from '../data/osteologyPins'
import { ANATOMY_SYSTEMS } from '../data/multiSystemCatalog'
import { getNeurovascularLink } from '../data/neurovascularLinks'
import {
  getBoneClinicalProfile,
  getMultiClinicalProfile,
  getMultiClinicalQuestion,
} from '../data/clinicalAtlasData'
import { getCategoryMastery, getDueBoneIds } from '../utils/srsEngine'
import MockExamPanel from './MockExamPanel'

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
            {quizModeType !== 'landmark' && (() => {
              const cp = getBoneClinicalProfile(answerBone.id)
              if (!cp) return null
              return (
                <div className="quiz-clinician-mini">
                  <p><strong>{isZh ? '骨折：' : 'Fx: '}</strong>{isZh ? cp.fracturesZh : cp.fracturesEn}</p>
                  <p><strong>{isZh ? '易损：' : 'Risk: '}</strong>{isZh ? cp.atRiskZh : cp.atRiskEn}</p>
                </div>
              )
            })()}
          </div>
        </div>
      )}
    </>
  )
}

function MultiSystemQuizPanel({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const multiParts = useStore((s) => s.multiParts)
  const modeType = useStore((s) => s.multiQuizModeType)
  const sysFilter = useStore((s) => s.multiQuizSystem)
  const targetKey = useStore((s) => s.multiQuizTargetKey)
  const options = useStore((s) => s.multiQuizOptions)
  const result = useStore((s) => s.multiQuizResult)
  const wrongKey = useStore((s) => s.multiQuizWrongKey)
  const wrongList = useStore((s) => s.multiQuizWrongList)
  const score = useStore((s) => s.multiQuizScore)
  const streak = useStore((s) => s.multiQuizStreak)
  const setModeType = useStore((s) => s.setMultiQuizModeType)
  const setSystem = useStore((s) => s.setMultiQuizSystem)
  const nextPart = useStore((s) => s.nextMultiQuizPart)
  const submitAttempt = useStore((s) => s.submitMultiQuizAttempt)
  const clearWrongList = useStore((s) => s.clearMultiQuizWrongList)
  const resetScore = useStore((s) => s.resetMultiQuizScore)
  const stopQuiz = useStore((s) => s.stopQuiz)

  const [showHint, setShowHint] = useState(false)
  const partMap = useMemo(() => new Map(multiParts.map((p) => [p.key, p])), [multiParts])
  const target = targetKey ? partMap.get(targetKey) : null
  const wrongPart = wrongKey ? partMap.get(wrongKey) : null
  const nv = target ? getNeurovascularLink(target.key) : null
  const mc = target ? getMultiClinicalProfile(target.key) : null
  const cq = target ? getMultiClinicalQuestion(target.key) : null
  const sysList = ANATOMY_SYSTEMS.filter((s) => s.id !== 'skin')
  const showChoices = modeType === 'identify' || modeType === 'clinical'

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'h' || e.key === 'H') setShowHint((v) => !v)
      else if (e.key === 'Enter' && result) { e.preventDefault(); setShowHint(false); nextPart() }
      else if (showChoices && !result && /^[1-4]$/.test(e.key)) {
        const picked = options[Number(e.key) - 1]
        if (picked) submitAttempt(picked)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showChoices, result, options, submitAttempt, nextPart])

  const sysLabel = (sysId) => {
    const meta = ANATOMY_SYSTEMS.find((s) => s.id === sysId)
    return meta ? (isZh ? meta.name : meta.nameEn) : sysId
  }

  return (
    <div className="quiz-panel">
      <div className="quiz-header">
        <h3>{isZh ? '多系统测验' : 'System Quiz'}</h3>
        <div className="quiz-score">
          {score.correct} / {score.total}
          {score.total > 0 && <span className="quiz-accuracy">({Math.round((score.correct / score.total) * 100)}%)</span>}
          {streak >= 2 && <span className="quiz-streak">🔥{streak}</span>}
        </div>
        <button type="button" className="quiz-close" onClick={resetScore} title={isZh ? '重置分数' : 'Reset score'}>↺</button>
        <button type="button" className="quiz-close" onClick={stopQuiz} title={isZh ? '退出测验' : 'Exit quiz'}>✕</button>
      </div>

      <div className="quiz-controls">
        <div className="quiz-mode-tabs" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <button type="button" className={`quiz-tab ${modeType === 'identify' ? 'active' : ''}`} onClick={() => { setShowHint(false); setModeType('identify') }}>
            {isZh ? '识名' : 'Name'}
          </button>
          <button type="button" className={`quiz-tab ${modeType === 'find' ? 'active' : ''}`} onClick={() => { setShowHint(false); setModeType('find') }}>
            {isZh ? '寻结构' : 'Find'}
          </button>
          <button type="button" className={`quiz-tab ${modeType === 'clinical' ? 'active' : ''}`} onClick={() => { setShowHint(false); setModeType('clinical') }}>
            {isZh ? '临床' : 'Clinic'}
          </button>
        </div>
        <select className="quiz-scope-select" value={sysFilter} onChange={(e) => { setShowHint(false); setSystem(e.target.value) }} aria-label={isZh ? '测验系统' : 'Quiz system'}>
          <option value="all">{isZh ? '全部系统（不含皮肤）' : 'All systems (excl. skin)'}</option>
          <option value="wrong" disabled={wrongList.length === 0}>
            {isZh ? `错题复习 (${wrongList.length})` : `Wrong list (${wrongList.length})`}
          </option>
          {sysList.map((sys) => (
            <option key={sys.id} value={sys.id}>
              {isZh ? sys.name : sys.nameEn}
            </option>
          ))}
        </select>
      </div>

      {wrongList.length > 0 && (
        <div className="quiz-wrong-bar">
          <span>
            {isZh
              ? <>错题本：<strong>{wrongList.length}</strong> 项（答对移出）</>
              : <>Wrong: <strong>{wrongList.length}</strong></>}
          </span>
          <div className="quiz-wrong-actions">
            {sysFilter !== 'wrong' && (
              <button type="button" className="quiz-wrong-btn" onClick={() => setSystem('wrong')}>
                {isZh ? '去复习' : 'Review'}
              </button>
            )}
            <button type="button" className="quiz-wrong-btn muted" onClick={clearWrongList}>
              {isZh ? '清空' : 'Clear'}
            </button>
          </div>
        </div>
      )}

      {target && (
        <>
          <div className="quiz-question">
            {modeType === 'identify' ? (
              <p>{isZh ? <>请识别 3D 中高亮的<strong>青色结构</strong>：</> : <>Identify the <strong>cyan structure</strong>:</>}</p>
            ) : modeType === 'clinical' ? (
              <div className="quiz-clinical-target">
                <p className="quiz-clinical-badge">{isZh ? '临床病例推理' : 'Clinical Vignette'}</p>
                <p className="quiz-clinical-stem">
                  {cq ? (isZh ? cq.qZh : cq.qEn) : (nv ? (isZh ? nv.actionZh : nv.actionEn) : target.nameEn)}
                </p>
              </div>
            ) : (
              <div className="quiz-find-target">
                <p className="quiz-find-tip">{isZh ? '请在 3D 模型中点击以下解剖结构：' : 'Click this structure in 3D:'}</p>
                <div className="quiz-find-name">{isZh ? target.nameZh : target.nameEn}</div>
                <div className="quiz-find-en">{isZh ? target.nameEn : target.nameZh}</div>
              </div>
            )}
            <div className="quiz-hint-area">
              <button type="button" className="quiz-hint-btn" onClick={() => setShowHint(!showHint)}>
                {isZh ? (showHint ? '隐藏提示' : '显示提示') : (showHint ? 'Hide hint' : 'Show hint')}
              </button>
              {showHint && (
                <div className="quiz-hint">
                  <p>{isZh ? '所属系统：' : 'System: '}{sysLabel(target.system)}</p>
                  {nv && <p>{isZh ? `神经：${nv.nerveZh}` : `Nerve: ${nv.nerveEn}`}</p>}
                </div>
              )}
            </div>
          </div>

          {showChoices && (
            <div className="quiz-options">
              {options.map((optKey, idx) => {
                const opt = partMap.get(optKey)
                if (!opt) return null
                let cls = ''
                if (result) {
                  if (optKey === targetKey) cls = 'option-correct'
                  else if (optKey === wrongKey) cls = 'option-wrong'
                }
                return (
                  <button
                    key={optKey}
                    type="button"
                    className={`quiz-option-btn ${cls}`}
                    disabled={!!result}
                    onClick={() => submitAttempt(optKey)}
                  >
                    <span className="opt-zh"><kbd className="quiz-kbd">{idx + 1}</kbd>{isZh ? opt.nameZh : opt.nameEn}</span>
                    <span className="opt-en">{sysLabel(opt.system)} · {isZh ? opt.nameEn : opt.nameZh}</span>
                  </button>
                )
              })}
            </div>
          )}

          {result && (
            <div className={`quiz-result ${result}`}>
              <p>
                {result === 'correct' ? '✓ ' : '✕ '}
                {result === 'wrong' && wrongPart ? (isZh ? `你选了「${wrongPart.nameZh}」，` : `Picked ${wrongPart.nameEn}. `) : ''}
                {isZh ? '正确答案：' : 'Answer: '}
                <strong>{isZh ? target.nameZh : target.nameEn}</strong>
              </p>
              <button type="button" className="quiz-next" onClick={() => { setShowHint(false); nextPart() }}>
                {isZh ? '下一题 →' : 'Next →'}
              </button>
              <div className="quiz-answer-detail">
                <span className="info-category-badge">{sysLabel(target.system)}</span>
                {nv ? (
                  <>
                    <p style={{ marginTop: 6 }}><strong>{isZh ? '神经：' : 'Nerve: '}</strong>{isZh ? nv.nerveZh : nv.nerveEn}</p>
                    <p><strong>{isZh ? '血供：' : 'Blood: '}</strong>{isZh ? nv.arteryZh : nv.arteryEn}</p>
                    <p><strong>{isZh ? '功能：' : 'Action: '}</strong>{isZh ? nv.actionZh : nv.actionEn}</p>
                  </>
                ) : (
                  <p style={{ marginTop: 6 }}>{isZh ? target.nameEn : target.nameZh}</p>
                )}
                {mc && (
                  <div className="quiz-clinician-mini">
                    <p><strong>{isZh ? `${mc.titleZh}：` : `${mc.titleEn}: `}</strong>{isZh ? mc.bodyZh : mc.bodyEn}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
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
  const importStudyProgress = useStore((s) => s.importStudyProgress)

  const [showMastery, setShowMastery] = useState(false)
  const [examMode, setExamMode] = useState(false)
  const [ioMsg, setIoMsg] = useState('')
  const dueIds = useMemo(() => getDueBoneIds(quizSrsMap), [quizSrsMap])
  const mastery = useMemo(() => getCategoryMastery(quizSrsMap, bones, boneCategories), [quizSrsMap])

  const handleExportProgress = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      quizSrsMap,
      quizWrongList,
      multiQuizWrongList: useStore.getState().multiQuizWrongList,
      quizScore,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'skeleton-anatomy-progress.json'
    a.click()
    URL.revokeObjectURL(url)
    const count = Object.keys(quizSrsMap).length
    setIoMsg(isZh ? `已导出 ${count} 条卡片` : `Exported ${count} cards`)
    setTimeout(() => setIoMsg(''), 2200)
  }

  const handleImportProgress = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      const res = importStudyProgress(parsed, 'merge')
      setIoMsg(
        res
          ? (isZh ? `已导入 ${res.cardCount} 卡片 / ${res.wrongCount} 错题` : `Imported ${res.cardCount} cards / ${res.wrongCount} wrong`)
          : (isZh ? '无有效进度数据' : 'No valid progress data')
      )
    } catch {
      setIoMsg(isZh ? 'JSON 解析失败' : 'Invalid JSON')
    }
    setTimeout(() => setIoMsg(''), 2400)
  }

  if (!quizMode) return null
  if (modelMode === 'male' || modelMode === 'female') {
    return <MultiSystemQuizPanel locale={locale} />
  }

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
        <button
          type="button"
          className={`quiz-close ${examMode ? 'active' : ''}`}
          onClick={() => setExamMode((v) => !v)}
          title={isZh ? '限时 10 题模拟考核' : 'Timed 10-question mock exam'}
        >
          {isZh ? '考' : '⏱'}
        </button>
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
          <div className="srs-io-bar">
            <button type="button" className="quiz-wrong-btn" onClick={handleExportProgress}>
              {isZh ? '导出进度' : 'Export'}
            </button>
            <label className="quiz-wrong-btn srs-import-label">
              {isZh ? '导入进度' : 'Import'}
              <input type="file" accept="application/json,.json" hidden onChange={handleImportProgress} />
            </label>
            {ioMsg && <span className="srs-io-msg">{ioMsg}</span>}
          </div>
        </div>
      )}

      {examMode ? (
        <MockExamPanel
          locale={locale}
          onExit={() => {
            setExamMode(false)
            nextQuizBone()
          }}
        />
      ) : (
        <>
          {/* 五模式切换 + 出题范围 */}
          <div className="quiz-controls">
        <div className="quiz-mode-tabs">
          {QUIZ_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`quiz-tab ${quizModeType === m.id ? 'active' : ''}`}
              onClick={() => setQuizModeType(m.id)}
            >
              {isZh ? m.labelZh : m.labelEn}
            </button>
          ))}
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
        </>
      )}
    </div>
  )
}
