import { useState } from 'react'
import useStore, { getQuizPool } from '../store/useStore'
import { getBoneById, boneCategories } from '../data/boneData'

// 通过 key={quizBone} 在切题时自动重置本地提示与输入状态，避免 effect setState
function QuizBody({
  bone,
  category,
  poolSize,
  quizModeType,
  quizInputMode,
  quizOptions,
  quizResult,
  quizWrongBone,
  setQuizInputMode,
  submitQuizAttempt,
  nextQuizBone,
}) {
  const [showHint, setShowHint] = useState(false)
  const [inputValue, setInputValue] = useState('')

  const wrongBoneObj = quizWrongBone ? getBoneById(quizWrongBone) : null

  const handleTextSubmit = () => {
    if (!inputValue.trim() || quizResult) return
    const ans = inputValue.trim().toLowerCase()
    const isCorrect =
      ans === bone.nameZh ||
      ans === bone.nameEn.toLowerCase() ||
      ans === bone.id.toLowerCase()
    submitQuizAttempt(isCorrect)
  }

  const handleChoiceSubmit = (optionId) => {
    if (quizResult) return
    submitQuizAttempt(optionId === bone.id, optionId)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      if (quizResult) nextQuizBone()
      else handleTextSubmit()
    }
  }

  return (
    <>
      <div className="quiz-question">
        {quizModeType === 'identify' ? (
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
        ) : (
          <div className="quiz-find-target">
            <p className="quiz-find-tip">请在 3D 模型中点击以下骨骼（共 {poolSize} 块范围）：</p>
            <div className="quiz-find-name">{bone.nameZh}</div>
            <div className="quiz-find-en">{bone.nameEn}</div>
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
              <p>分类：{category?.name}</p>
              <p>{quizModeType === 'identify' ? '描述' : '位置提示'}：{bone.descriptionZh.slice(0, 36)}...</p>
            </div>
          )}
        </div>
      </div>

      {/* 看骨识名：四选一模式 */}
      {quizModeType === 'identify' && quizInputMode === 'choice' && (
        <div className="quiz-options">
          {quizOptions.map((optId) => {
            const opt = getBoneById(optId)
            if (!opt) return null
            let statusClass = ''
            if (quizResult) {
              if (optId === bone.id) statusClass = 'option-correct'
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
                <span className="opt-en">{opt.nameEn}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* 看骨识名：文本输入模式 */}
      {quizModeType === 'identify' && quizInputMode === 'text' && (
        <div className="quiz-input-area">
          <input
            type="text"
            placeholder="输入骨骼名称（中文、英文或 ID）"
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
            <p>✓ 回答正确！<strong>{bone.nameZh}</strong> ({bone.nameEn})</p>
          ) : (
            <p>
              ✕ {wrongBoneObj ? `你选了「${wrongBoneObj.nameZh}」，` : ''}
              正确答案：<strong>{bone.nameZh}</strong> ({bone.nameEn})
            </p>
          )}
          <div className="quiz-answer-detail">
            <span className="info-category-badge">{category?.name}</span>
            <p>{bone.descriptionZh}</p>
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
  const category = bone ? boneCategories.find((c) => c.id === bone.category) : null
  const poolSize = getQuizPool(quizScope, quizWrongList).length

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

      {/* 双模式切换（借鉴 live-anatomy-atlas） + 出题范围 */}
      <div className="quiz-controls">
        <div className="quiz-mode-tabs">
          <button
            type="button"
            className={`quiz-tab ${quizModeType === 'identify' ? 'active' : ''}`}
            onClick={() => setQuizModeType('identify')}
          >
            看骨识名
          </button>
          <button
            type="button"
            className={`quiz-tab ${quizModeType === 'find' ? 'active' : ''}`}
            onClick={() => setQuizModeType('find')}
          >
            听名寻骨
          </button>
        </div>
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
          key={`${quizBone}-${quizModeType}`}
          bone={bone}
          category={category}
          poolSize={poolSize}
          quizModeType={quizModeType}
          quizInputMode={quizInputMode}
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
