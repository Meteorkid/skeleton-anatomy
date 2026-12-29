import { useEffect, useState } from 'react'
import Canvas3D from './components/Canvas3D'
import Sidebar from './components/Sidebar'
import InfoPanel from './components/InfoPanel'
import QuizPanel from './components/QuizPanel'
import ClinicalGuideDrawer from './components/ClinicalGuideDrawer'
import useStore from './store/useStore'
import './App.css'

const MODEL_MODES = [
  { id: 'ct', labelZh: 'CT骨骼', labelEn: 'CT 183', title: 'CT 高精度骨骼 (183 mesh / 3.25 MiB)' },
  { id: 'bp3d', labelZh: '精细242', labelEn: 'BP3D 242', title: 'BodyParts3D 242 独立结构：23 颅骨分块 + 23 椎间盘 + 16 肋软骨 (1.6 MiB, CC BY-SA 2.1 JP)' },
  { id: 'male', labelZh: '男多系统', labelEn: 'Male', title: '男性全系统：皮肤/骨骼/肌肉/器官/血管/神经 (CC BY 4.0)' },
  { id: 'female', labelZh: '女多系统', labelEn: 'Female', title: '女性全系统：含 HRA 女性器官 (CC BY 4.0)' },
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
  const [guideOpen, setGuideOpen] = useState(false)
  const infoPanelOpen = useStore((s) => s.infoPanelOpen)
  const toggleSidebar = useStore((s) => s.toggleSidebar)
  const toggleInfoPanel = useStore((s) => s.toggleInfoPanel)
  const closePanels = useStore((s) => s.closePanels)
  const resetView = useStore((s) => s.resetView)
  const selectBone = useStore((s) => s.selectBone)
  const undoViewAction = useStore((s) => s.undoViewAction)
  const redoViewAction = useStore((s) => s.redoViewAction)
  const presentMode = useStore((s) => s.presentMode)
  const presentAutoRotate = useStore((s) => s.presentAutoRotate)
  const togglePresentMode = useStore((s) => s.togglePresentMode)
  const setPresentAutoRotate = useStore((s) => s.setPresentAutoRotate)
  const setMeasureMode = useStore((s) => s.setMeasureMode)
  const closeContextMenu = useStore((s) => s.closeContextMenu)

  const isMultiSystem = modelMode === 'male' || modelMode === 'female'

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if ((e.metaKey || e.ctrlKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault()
        if (e.shiftKey) redoViewAction()
        else undoViewAction()
        return
      }
      if (e.key === 'p' || e.key === 'P') {
        togglePresentMode()
      } else if (e.key === 'r' || e.key === 'R') {
        resetView()
      } else if (e.key === 'Escape') {
        const st = useStore.getState()
        if (st.contextMenu) {
          closeContextMenu()
        } else if (st.measureMode !== 'off') {
          setMeasureMode('off')
        } else if (st.presentMode) {
          togglePresentMode()
        } else {
          closePanels()
          selectBone(null)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [resetView, closePanels, selectBone, undoViewAction, redoViewAction, togglePresentMode, setMeasureMode, closeContextMenu])

  return (
    <div className={`app ${presentMode ? 'is-presenting' : ''}`}>
      <header className="app-header">
        <button
          type="button"
          className="mobile-toggle"
          onClick={toggleSidebar}
          aria-label={isZh ? '切换侧栏' : 'Toggle sidebar'}
          aria-expanded={sidebarOpen}
          aria-controls="skeleton-sidebar"
        >
          {sidebarOpen ? '✕' : '☰'}
        </button>
        <h1>{isZh ? '人体骨骼 3D 图谱' : 'Human Anatomy 3D Atlas'}</h1>
        {isZh && <span className="app-subtitle">Human Anatomy 3D Atlas</span>}

        <div className="model-switcher" role="group" aria-label={isZh ? '切换 3D 模型' : 'Switch 3D model'}>
          {MODEL_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`model-switch-btn ${modelMode === m.id ? 'active' : ''}`}
              onClick={() => setModelMode(m.id)}
              title={isZh ? m.title : m.labelEn}
            >
              {isZh ? m.labelZh : m.labelEn}
            </button>
          ))}
        </div>

        <div className="header-actions">
          {license && (
            <button type="button" className="license-pill" onClick={license.openPanel}>
              {license.label}
            </button>
          )}
          <button
            type="button"
            className={`clin-ref-btn ${guideOpen ? 'active' : ''}`}
            onClick={() => setGuideOpen((v) => !v)}
            title={isZh ? '上肢神经损伤 / 下肢肌节 / 颅底孔裂 / 脊柱标志速查表' : 'Bedside reference: nerves, myotomes, foramina & levels'}
          >
            {isZh ? '临床速查' : 'Clin Ref'}
          </button>
          <button
            type="button"
            className={`quiz-toggle-btn ${quizMode ? 'active' : ''}`}
            onClick={quizMode ? stopQuiz : () => startQuiz()}
            title={isMultiSystem ? (isZh ? '开启多系统肌肉/器官/血管/神经互动测验' : 'Start multi-system anatomy quiz') : undefined}
          >
            {quizMode ? (isZh ? '退出测验' : 'Exit quiz') : (isZh ? '开始测验' : 'Start quiz')}
          </button>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? (isZh ? '切换为亮色主题' : 'Switch to light theme') : (isZh ? '切换为暗色主题' : 'Switch to dark theme')}
            aria-label={isZh ? '切换主题' : 'Toggle theme'}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <button
            type="button"
            className="mobile-toggle"
            onClick={toggleInfoPanel}
            aria-label={isZh ? '切换详情面板' : 'Toggle details panel'}
            aria-expanded={infoPanelOpen}
            aria-controls="skeleton-info-panel"
          >
            {infoPanelOpen ? '✕' : 'ℹ'}
          </button>
        </div>
      </header>
      <div className="app-body">
        <Sidebar locale={locale} />
        <div className="canvas-container">
          <Canvas3D locale={locale} />
        </div>
        {quizMode ? <QuizPanel locale={locale} /> : <InfoPanel locale={locale} />}
      </div>
      <div
        className={`mobile-overlay ${(sidebarOpen || infoPanelOpen) ? 'visible' : ''}`}
        onClick={closePanels}
      />
      {presentMode && (
        <div className="present-hud" role="toolbar" aria-label={isZh ? '演示模式控制' : 'Presentation controls'}>
          <span>{isZh ? '课堂演示模式' : 'Presentation'}</span>
          <button
            type="button"
            className="toolbar-btn toolbar-btn-compact"
            onClick={() => setPresentAutoRotate(!presentAutoRotate)}
          >
            {presentAutoRotate ? (isZh ? '⏸ 暂停' : '⏸ Pause') : (isZh ? '▶ 旋转' : '▶ Rotate')}
          </button>
          <button
            type="button"
            className="toolbar-btn active"
            onClick={togglePresentMode}
          >
            {isZh ? '退出演示 (Esc)' : 'Exit (Esc)'}
          </button>
        </div>
      )}
      <ClinicalGuideDrawer open={guideOpen} onClose={() => setGuideOpen(false)} locale={locale} />
    </div>
  )
}
