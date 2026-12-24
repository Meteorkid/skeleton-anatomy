import { useEffect } from 'react'
import Canvas3D from './components/Canvas3D'
import Sidebar from './components/Sidebar'
import InfoPanel from './components/InfoPanel'
import QuizPanel from './components/QuizPanel'
import useStore from './store/useStore'
import './App.css'

const MODEL_MODES = [
  { id: 'ct', label: 'CT骨骼', title: 'CT 高精度骨骼 (183 mesh / 3.25 MiB)' },
  { id: 'bp3d', label: '精细242', title: 'BodyParts3D 242 独立结构：23 颅骨分块 + 23 椎间盘 + 16 肋软骨 (1.6 MiB, CC BY-SA 2.1 JP)' },
  { id: 'male', label: '男多系统', title: '男性全系统：皮肤/骨骼/肌肉/器官/血管/神经 (CC BY 4.0)' },
  { id: 'female', label: '女多系统', title: '女性全系统：含 HRA 女性器官 (CC BY 4.0)' },
]

export default function App({ license, locale = 'zh' }) {
  const isZh = locale !== 'en'
  const modelMode = useStore((s) => s.modelMode)
  const setModelMode = useStore((s) => s.setModelMode)
  const quizMode = useStore((s) => s.quizMode)
  const startQuiz = useStore((s) => s.startQuiz)
  const stopQuiz = useStore((s) => s.stopQuiz)
  const theme = useStore((s) => s.theme)
  const toggleTheme = useStore((s) => s.toggleTheme)
  const sidebarOpen = useStore((s) => s.sidebarOpen)
  const infoPanelOpen = useStore((s) => s.infoPanelOpen)
  const toggleSidebar = useStore((s) => s.toggleSidebar)
  const toggleInfoPanel = useStore((s) => s.toggleInfoPanel)
  const closePanels = useStore((s) => s.closePanels)
  const resetView = useStore((s) => s.resetView)
  const selectBone = useStore((s) => s.selectBone)

  const isMultiSystem = modelMode === 'male' || modelMode === 'female'

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'r' || e.key === 'R') {
        resetView()
      } else if (e.key === 'Escape') {
        closePanels()
        selectBone(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [resetView, closePanels, selectBone])

  return (
    <div className="app">
      <header className="app-header">
        <button type="button" className="mobile-toggle" onClick={toggleSidebar} aria-label="切换侧栏">
          {sidebarOpen ? '✕' : '☰'}
        </button>
        <h1>{isZh ? '人体骨骼 3D 图谱' : 'Human Anatomy 3D Atlas'}</h1>
        {isZh && <span className="app-subtitle">Human Anatomy 3D Atlas</span>}

        <div className="model-switcher" role="group" aria-label="切换 3D 模型">
          {MODEL_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`model-switch-btn ${modelMode === m.id ? 'active' : ''}`}
              onClick={() => setModelMode(m.id)}
              title={m.title}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="header-actions">
          {license && (
            <button className="license-pill" onClick={license.openPanel}>
              {license.label}
            </button>
          )}
          <button
            type="button"
            className={`quiz-toggle-btn ${quizMode ? 'active' : ''}`}
            onClick={quizMode ? stopQuiz : () => startQuiz()}
            disabled={isMultiSystem}
            title={isMultiSystem ? '骨骼测验仅在 CT骨骼 / 精细242 模式下可用' : undefined}
          >
            {quizMode ? '退出测验' : '开始测验'}
          </button>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? '切换为亮色主题' : '切换为暗色主题'}
            aria-label="切换主题"
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <button type="button" className="mobile-toggle" onClick={toggleInfoPanel} aria-label="切换详情面板">
            {infoPanelOpen ? '✕' : 'ℹ'}
          </button>
        </div>
      </header>
      <div className="app-body">
        <Sidebar />
        <div className="canvas-container">
          <Canvas3D locale={locale} />
        </div>
        {quizMode && !isMultiSystem ? <QuizPanel /> : <InfoPanel />}
      </div>
      <div
        className={`mobile-overlay ${(sidebarOpen || infoPanelOpen) ? 'visible' : ''}`}
        onClick={closePanels}
      />
    </div>
  )
}
