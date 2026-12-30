import { Component } from 'react'
import {
  AUTO_RETRY_MAX,
  MODEL_DISPLAY_LABELS,
  getRetryDelayMs,
  isRetriableModelError,
} from '../utils/modelLoadState'

/**
 * 隔离 3D 画布与模型加载异常，避免单次 GLB 下载中断把整站打到错误页。
 * 支持自动指数退避重试、手动立即重试，以及一键降级到最轻量的精细 242 模型（1.6 MB）。
 */
export default class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = {
      hasError: false,
      errorMessage: '',
      retryAttempt: 0,
      retrying: false,
      canAutoRetry: false,
    }
    this.retryTimer = null
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: String(error?.message || error || 'Unknown 3D loading error'),
      canAutoRetry: isRetriableModelError(error),
    }
  }

  componentDidCatch(error) {
    this.props.onError?.(error)
    if (this.state.canAutoRetry && this.state.retryAttempt < AUTO_RETRY_MAX) {
      this.scheduleAutoRetry(this.state.retryAttempt)
    }
  }

  componentDidUpdate(prevProps) {
    // 用户在报错状态下切换了其他模型，立即清除旧错误并尝试加载新模型
    if (prevProps.modelMode !== this.props.modelMode && this.state.hasError) {
      this.clearTimer()
      this.setState({
        hasError: false,
        errorMessage: '',
        retryAttempt: 0,
        retrying: false,
        canAutoRetry: false,
      })
    }
  }

  componentWillUnmount() {
    this.clearTimer()
  }

  clearTimer() {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }
  }

  scheduleAutoRetry(attempt) {
    this.clearTimer()
    const delay = getRetryDelayMs(attempt)
    this.setState({ retrying: true })
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      const nextAttempt = attempt + 1
      this.props.onRetry?.(this.props.modelMode)
      this.setState({
        hasError: false,
        errorMessage: '',
        retryAttempt: nextAttempt,
        retrying: false,
      })
    }, delay)
  }

  handleManualRetry = () => {
    this.clearTimer()
    this.props.onRetry?.(this.props.modelMode)
    this.setState({
      hasError: false,
      errorMessage: '',
      retryAttempt: 0,
      retrying: false,
      canAutoRetry: true,
    })
  }

  handleSwitchLight = () => {
    this.clearTimer()
    this.props.onSwitchLightModel?.()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const { locale = 'zh', modelMode = 'ct' } = this.props
    const isZh = locale !== 'en'
    const labelMeta = MODEL_DISPLAY_LABELS[modelMode] || MODEL_DISPLAY_LABELS.ct
    const modelName = isZh ? labelMeta.zh : labelMeta.en
    const showSwitchLight = modelMode !== 'bp3d' && typeof this.props.onSwitchLightModel === 'function'
    const nextRetryNum = this.state.retryAttempt + 1

    return (
      <div className="canvas-error-overlay" role="alert" aria-live="assertive">
        <div className="canvas-error-card">
          <div className="canvas-error-icon" aria-hidden="true">
            {this.state.retrying ? '↻' : '⚠️'}
          </div>
          <h3 className="canvas-error-title">
            {this.state.retrying
              ? (isZh
                ? `${modelName}下载中断，正在自动重试 (${nextRetryNum}/${AUTO_RETRY_MAX})…`
                : `${modelName} interrupted. Retrying automatically (${nextRetryNum}/${AUTO_RETRY_MAX})…`)
              : (this.state.canAutoRetry
                ? (isZh ? `${modelName}加载失败` : `Failed to load ${modelName}`)
                : (isZh ? '当前浏览器无法创建 3D 渲染环境' : 'WebGL 3D context unavailable'))}
          </h3>
          <p className="canvas-error-desc">
            {this.state.canAutoRetry
              ? (isZh
                ? '网络波动或下载未完成导致模型解析中断。左侧结构列表、临床速查表与笔记仍可正常使用。'
                : 'A network interruption prevented the 3D model from finishing. Sidebars, clinical reference, and notes remain available.')
              : (isZh
                ? '请确认浏览器已启用硬件加速或 WebGL，或切换至 Chrome / Safari 最新版后重试。'
                : 'Please enable hardware acceleration / WebGL or try the latest Chrome or Safari.')}
          </p>
          <div className="canvas-error-actions">
            <button type="button" className="canvas-error-btn primary" onClick={this.handleManualRetry}>
              {this.state.retrying
                ? (isZh ? '立即重试' : 'Retry now')
                : (isZh ? '重新加载模型' : 'Reload model')}
            </button>
            {showSwitchLight && (
              <button type="button" className="canvas-error-btn" onClick={this.handleSwitchLight}>
                {isZh ? '切换轻量精细 242 (1.6 MB)' : 'Switch to BP3D 242 (1.6 MB)'}
              </button>
            )}
          </div>
          {this.state.errorMessage && (
            <details className="canvas-error-detail">
              <summary>{isZh ? '查看错误详情' : 'Technical details'}</summary>
              <code>{this.state.errorMessage}</code>
            </details>
          )}
        </div>
      </div>
    )
  }
}
