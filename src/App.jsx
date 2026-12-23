import { useEffect } from 'react'
import Canvas3D from './components/Canvas3D'
import Sidebar from './components/Sidebar'
import InfoPanel from './components/InfoPanel'
import QuizPanel from './components/QuizPanel'
import useStore from './store/useStore'
import './App.css'

export default function App({ license }) {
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

  // 全局快捷键：R 重置视图，Esc 取消选中/关闭面板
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
        <h1>人体骨骼 3D 图谱</h1>
        <span className="app-subtitle">Human Skeleton 3D Atlas · 206 Bones</span>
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
          <Canvas3D />
        </div>
        {quizMode ? <QuizPanel /> : <InfoPanel />}
      </div>
      <div
        className={`mobile-overlay ${(sidebarOpen || infoPanelOpen) ? 'visible' : ''}`}
        onClick={closePanels}
      />
    </div>
  )
}
