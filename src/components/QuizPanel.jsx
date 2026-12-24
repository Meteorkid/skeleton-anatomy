import { useState } from 'react'
import useStore, { getQuizPool } from '../store/useStore'
import { getBoneById, boneCategories } from '../data/boneData'
import { getBoneMeta } from '../data/boneAnatomyMeta'

const QUIZ_MODES = [
  { id: 'identify', label: '识名' },
  { id: 'find', label: '寻骨' },
  { id: 'relation', label: '关系' },
  { id: 'clinical', label: '临床' },
]

function QuizBody({
  bone,
  meta,
  category,
  poolSize,
  quizModeType,
  quizInputMode,
  quizCorrectOptionId,
  quizOptions,
  quizResult,
  quizWrongBone,
  setQuizInputMode,
  submitQuizAttempt,
  nextQuizBone,
}) {
  const [showHint, setShowHint] = useState(false)
  const [inputValue, setInputValue] = useState('')

  const answerId = quizCorrectOptionId || bone.id
  const answerBone = getBoneById(answerId) || bone
  const answerMeta = getBoneMeta(answerBone.id)
  const wrongBoneObj = quizWrongBone ? getBoneById(quizWrongBone) : null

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

  return (
    <>
      <div className="quiz-question">
        {quizModeType === 'identify' && (
          <div className="quiz-prompt-row">
            <p>请识别 3D 中高亮的<strong>青色骨骼</strong>：</p>
            <div className="quiz-input-toggle">
              <button
                type="button"
                className={quizInputMode === 'choice' ? 'active' : ''}
                onClick={() => setQuizInputMode('choice')}
              >
                选择
              </button>
              <button
                type="button"
                className={quizInputMode === 'text' ? 'active' : ''}
                onClick={() => setQuizInputMode('text')}
              >
                输入
              </button>
            </div>
          </div>
        )}

        {quizModeType === 'find' && (
          <div className="quiz-find-target">
            <p className="quiz-find-tip">请在 3D 模型中点击以下骨骼（共 {poolSize} 块范围）：</p>
            <div className="quiz-find-name">{bone.nameZh}</div>
            <div className="quiz-find-en">{bone.nameEn}</div>
            {meta?.latinName && <div className="quiz-find-latin">{meta.latinName}</div>}
          </div>
        )}

        {quizModeType === 'relation' && (
          <div className="quiz-relation-target">
            <p>以下哪块骨骼与 3D 高亮的<strong>「{bone.nameZh}」</strong>直接构成关节？</p>
            <div className="quiz-find-en">{bone.nameEn} · {meta?.latinName}</div>
          </div>
        )}

        {quizModeType === 'clinical' && (
          <div className="quiz-clinical-target">
            <p className="quiz-clinical-badge">临床病例推理</p>
            <p className="quiz-clinical-stem">{meta?.clinicalQuestion || bone.descriptionZh}</p>
          </div>
        )}

        <div className="quiz-hint-area">
          <button
            type="button"
            className="quiz-hint-btn"
            onClick={() => setShowHint(!showHint)}
          >
            {showHint ? '隐藏提示' : '显示提示'}
          </button>
          {showHint && (
            <div className="quiz-hint">
              <p>分类：{category?.name}{meta?.subGroupName ? ` · ${meta.subGroupName}` : ''}</p>
              {quizModeType === 'relation' && (
                <p>该骨共有 {meta?.articulations?.length || 0} 块直接相连的关节骨。</p>
              )}
              {quizModeType === 'clinical' && meta?.landmarks?.length > 0 && (
                <p>相关标志：{meta.landmarks.slice(0, 2).join('、')}</p>
              )}
              {(quizModeType === 'identify' || quizModeType === 'find') && (
                <p>描述：{bone.descriptionZh.slice(0, 36)}...</p>
              )}
            </div>
          )}
        </div>
      </div>

      {showOptions && (
        <div className="quiz-options">
          {quizOptions.map((optId) => {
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
                <span className="opt-zh">{opt.nameZh}</span>
                <span className="opt-en">{opt.nameEn}{optMeta?.latinName ? ` · ${optMeta.latinName}` : ''}</span>
              </button>
            )
          })}
        </div>
      )}

      {quizModeType === 'identify' && quizInputMode === 'text' && (
        <div className="quiz-input-area">
          <input
            type="text"
            placeholder="输入中文、英文、拉丁名或缩写"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!!quizResult}
            autoFocus
          />
          {!quizResult && (
            <button type="button" className="quiz-submit" onClick={handleTextSubmit}>
              提交
            </button>
          )}
        </div>
      )}

      {quizResult && (
        <div className={`quiz-result ${quizResult}`}>
          {quizResult === 'correct' ? (
            <p>
              ✓ 回答正确！<strong>{answerBone.nameZh}</strong> ({answerBone.nameEn})
            </p>
          ) : (
            <p>
              ✕ {wrongBoneObj ? `你选了「${wrongBoneObj.nameZh}」，` : ''}
              正确答案：<strong>{answerBone.nameZh}</strong> ({answerBone.nameEn})
            </p>
          )}
          <div className="quiz-answer-detail">
            <span className="info-category-badge">{category?.name}</span>
            {answerMeta?.latinName && (
              <div className="quiz-answer-latin">{answerMeta.latinName}</div>
            )}
            <p>{answerMeta?.clinicalNote || answerBone.descriptionZh}</p>
          </div>
          <button type="button" className="quiz-next" onClick={nextQuizBone}>
            下一题 →
          </button>
        </div>
      )}
    </>
  )
}

export default function QuizPanel() {
  const quizMode = useStore((s) => s.quizMode)
  const quizModeType = useStore((s) => s.quizModeType)
  const quizInputMode = useStore((s) => s.quizInputMode)
  const quizScope = useStore((s) => s.quizScope)
  const quizBone = useStore((s) => s.quizBone)
  const quizCorrectOptionId = useStore((s) => s.quizCorrectOptionId)
  const quizOptions = useStore((s) => s.quizOptions)
  const quizResult = useStore((s) => s.quizResult)
  const quizWrongBone = useStore((s) => s.quizWrongBone)
  const quizScore = useStore((s) => s.quizScore)
  const quizStreak = useStore((s) => s.quizStreak)
  const quizWrongList = useStore((s) => s.quizWrongList)

  const setQuizModeType = useStore((s) => s.setQuizModeType)
  const setQuizInputMode = useStore((s) => s.setQuizInputMode)
  const setQuizScope = useStore((s) => s.setQuizScope)
  const nextQuizBone = useStore((s) => s.nextQuizBone)
  const submitQuizAttempt = useStore((s) => s.submitQuizAttempt)
  const stopQuiz = useStore((s) => s.stopQuiz)
  const resetQuizScore = useStore((s) => s.resetQuizScore)
  const clearQuizWrongList = useStore((s) => s.clearQuizWrongList)

  if (!quizMode) return null

  const bone = quizBone ? getBoneById(quizBone) : null
  const meta = bone ? getBoneMeta(bone.id) : null
  const category = bone ? boneCategories.find((c) => c.id === bone.category) : null
  const poolSize = getQuizPool(quizScope, quizWrongList, quizModeType).length

  return (
    <div className="quiz-panel">
      <div className="quiz-header">
        <h3>骨骼测验</h3>
        <div className="quiz-score">
          {quizScore.correct} / {quizScore.total}
          {quizScore.total > 0 && (
            <span className="quiz-accuracy">
              ({Math.round((quizScore.correct / quizScore.total) * 100)}%)
            </span>
          )}
          {quizStreak >= 2 && (
            <span className="quiz-streak" title="连对次数">🔥{quizStreak}</span>
          )}
        </div>
        <button type="button" className="quiz-close" onClick={resetQuizScore} title="重置分数">↺</button>
        <button type="button" className="quiz-close" onClick={stopQuiz} title="退出测验">✕</button>
      </div>

      {/* 四模式切换 + 出题范围 */}
      <div className="quiz-controls">
        <div className="quiz-mode-tabs">
          {QUIZ_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`quiz-tab ${quizModeType === m.id ? 'active' : ''}`}
              onClick={() => setQuizModeType(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
        {quizModeType !== 'clinical' && (
          <select
            className="quiz-scope-select"
            value={quizScope}
            onChange={(e) => setQuizScope(e.target.value)}
            aria-label="出题范围"
          >
            <option value="mesh">独立网格 (180)</option>
            <option value="all">全部骨骼 (206)</option>
            <option value="wrong" disabled={quizWrongList.length === 0}>
              错题复习 ({quizWrongList.length})
            </option>
            {boneCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} ({cat.count})
              </option>
            ))}
          </select>
        )}
      </div>

      {quizWrongList.length > 0 && (
        <div className="quiz-wrong-bar">
          <span>错题本：<strong>{quizWrongList.length}</strong> 块（答对自动移出）</span>
          <div className="quiz-wrong-actions">
            {quizScope !== 'wrong' && (
              <button
                type="button"
                className="quiz-wrong-btn"
                onClick={() => setQuizScope('wrong')}
              >
                去复习
              </button>
            )}
            <button
              type="button"
              className="quiz-wrong-btn muted"
              onClick={clearQuizWrongList}
            >
              清空
            </button>
          </div>
        </div>
      )}

      {bone && (
        <QuizBody
          key={`${quizBone}-${quizModeType}-${quizCorrectOptionId || ''}`}
          bone={bone}
          meta={meta}
          category={category}
          poolSize={poolSize}
          quizModeType={quizModeType}
          quizInputMode={quizInputMode}
          quizCorrectOptionId={quizCorrectOptionId}
          quizOptions={quizOptions}
          quizResult={quizResult}
          quizWrongBone={quizWrongBone}
          setQuizInputMode={setQuizInputMode}
          submitQuizAttempt={submitQuizAttempt}
          nextQuizBone={nextQuizBone}
        />
      )}
    </div>
  )
}
