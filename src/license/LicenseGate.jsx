import { useCallback, useEffect, useRef, useState } from 'react'
import {
  MAX_DEVICES,
  OFFLINE_GRACE_DAYS,
  PRODUCT_PAGE_URL,
  TRIAL_DAYS,
  activateLicense,
  clearGrant,
  deactivateLicense,
  ensureDevice,
  evaluateLicense,
  formatDateZh,
  loadRecord,
  refreshLicense,
  resolveBaseUrl,
  saveRecord,
  startTrial,
} from './licenseClient'
import '../App.css'
import './license.css'

// 构建期配置：
// - VITE_LICENSE_API_BASE_URL 授权服务地址（默认 https://www.imagentx.top/api/software-licenses）
// - VITE_LICENSE_GATE_ENABLED=false 仅供本地开发时关闭授权门，正式构建不要关闭。
const GATE_ENABLED = import.meta.env.VITE_LICENSE_GATE_ENABLED !== 'false'
const API_BASE_URL = resolveBaseUrl(import.meta.env.VITE_LICENSE_API_BASE_URL)

function statusLabel(evaluation) {
  switch (evaluation.status) {
    case 'trial':
      return `试用剩 ${evaluation.daysRemaining} 天`
    case 'offline-grace':
      return `离线宽限剩 ${evaluation.daysRemaining} 天`
    case 'active':
      return '已激活'
    default:
      return '授权'
  }
}

function ActivationForm({ onActivate, busy }) {
  const [code, setCode] = useState('')
  const submit = (event) => {
    event.preventDefault()
    onActivate(code)
  }
  return (
    <form className="license-form" onSubmit={submit}>
      <label className="license-form-label" htmlFor="license-code-input">
        激活码
      </label>
      <div className="license-form-row">
        <input
          id="license-code-input"
          className="license-input"
          type="text"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="粘贴或输入激活码"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={busy}
        />
        <button className="license-btn license-btn-primary" type="submit" disabled={busy}>
          {busy ? '激活中…' : '激活'}
        </button>
      </div>
      <p className="license-note">
        一枚激活码最多绑定 {MAX_DEVICES} 台设备，可在已绑定设备上解绑后换绑。
        还没有激活码？到
        <a href={PRODUCT_PAGE_URL} target="_blank" rel="noreferrer">
          产品页
        </a>
        了解购买方式。
      </p>
    </form>
  )
}

export default function LicenseGate({ children }) {
  const [record, setRecord] = useState(() =>
    ensureDevice(loadRecord(window.localStorage), { userAgent: navigator.userAgent }),
  )
  const [evaluation, setEvaluation] = useState(() => evaluateLicense(record))
  // checking: 首次确认中（挡界面）；ready: 可用；locked: 锁定展示激活入口
  const [phase, setPhase] = useState(() =>
    !GATE_ENABLED || evaluation.allowed ? 'ready' : 'checking',
  )
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [panelOpen, setPanelOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const recordRef = useRef(record)
  const initStartedRef = useRef(false)

  const commitRecord = useCallback((next) => {
    recordRef.current = next
    saveRecord(window.localStorage, next)
    setRecord(next)
    const nextEvaluation = evaluateLicense(next)
    setEvaluation(nextEvaluation)
    return nextEvaluation
  }, [])

  const lockWith = useCallback(
    (nextRecord, text) => {
      commitRecord(nextRecord)
      setMessage(text)
      setPanelOpen(false)
      setPhase('locked')
    },
    [commitRecord],
  )

  // 启动确认：缓存可用先放行再后台 refresh；无授权自动开试用；
  // 已到期先 refresh 一次（可能已续期），明确失效才锁定。
  useEffect(() => {
    if (!GATE_ENABLED || initStartedRef.current) return
    initStartedRef.current = true
    const current = recordRef.current
    saveRecord(window.localStorage, current)
    const currentEvaluation = evaluateLicense(current)

    const backgroundRefresh = async () => {
      try {
        const refreshed = await refreshLicense({ baseUrl: API_BASE_URL, record: current })
        const nextEvaluation = commitRecord(refreshed)
        if (!nextEvaluation.allowed) {
          lockWith(
            refreshed,
            nextEvaluation.status === 'trial-expired'
              ? `这台设备的 ${TRIAL_DAYS} 天试用已经结束。输入激活码后可继续使用，本地学习数据已保留。`
              : '授权已到期。输入激活码后可继续使用，本地学习数据已保留。',
          )
        }
      } catch (error) {
        if (error?.definitive) {
          lockWith(clearGrant(current), error.message)
        } else if (currentEvaluation.status === 'offline-grace') {
          setNotice(
            `暂时连不上授权服务器，正在离线宽限期内使用（至 ${formatDateZh(currentEvaluation.graceEndsAt)}）。联网后会自动重新校验。`,
          )
        } else {
          setNotice('暂时连不上授权服务器，已按本机缓存的授权状态继续使用。')
        }
      }
    }

    const blockingCheck = async () => {
      // 解绑后或试用已用过：不自动重开试用，等用户选试用或激活。
      if (currentEvaluation.status === 'unlicensed' && (current.trialUsed || current.deactivatedAt)) {
        setMessage(
          current.deactivatedAt
            ? '本机已解绑。输入激活码可重新激活本机，本地学习数据已保留。'
            : `这台设备的 ${TRIAL_DAYS} 天试用已经结束。输入激活码后可继续使用，本地学习数据已保留。`,
        )
        setPhase('locked')
        return
      }
      try {
        const next =
          currentEvaluation.status === 'unlicensed'
            ? await startTrial({ baseUrl: API_BASE_URL, record: current })
            : await refreshLicense({ baseUrl: API_BASE_URL, record: current })
        const nextEvaluation = commitRecord(next)
        if (nextEvaluation.allowed) {
          setMessage('')
          setPhase('ready')
          if (nextEvaluation.status === 'trial') {
            setNotice(
              `${TRIAL_DAYS} 天免费试用已开始，到期日 ${formatDateZh(nextEvaluation.expiresAt)}。试用期间功能完整开放。`,
            )
          }
        } else {
          lockWith(
            next,
            nextEvaluation.status === 'trial-expired'
              ? `这台设备的 ${TRIAL_DAYS} 天试用已经结束。输入激活码后可继续使用，本地学习数据已保留。`
              : '授权已到期。输入激活码后可继续使用，本地学习数据已保留。',
          )
        }
      } catch (error) {
        if (error?.definitive && current.deviceToken) {
          lockWith(clearGrant(current), error.message)
        } else {
          // 网络问题或试用被拒：停在锁定页，给重试与激活入口，数据不动。
          setMessage(
            error?.message ||
              '暂时无法确认授权状态，请检查网络后重试，或直接输入激活码。',
          )
          setPhase('locked')
        }
      }
    }

    if (currentEvaluation.allowed) {
      setPhase('ready')
      if (current.deviceToken) backgroundRefresh()
    } else {
      setPhase('checking')
      blockingCheck()
    }
    // 只在挂载时跑一次；recordRef 持有最新记录。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 长时间开着页面时，每分钟复查到期，避免试用到期后还能一直用下去。
  useEffect(() => {
    if (!GATE_ENABLED || phase !== 'ready') return undefined
    const timer = setInterval(() => {
      const nextEvaluation = evaluateLicense(recordRef.current)
      setEvaluation(nextEvaluation)
      if (!nextEvaluation.allowed) {
        setMessage(
          nextEvaluation.status === 'trial-expired'
            ? `这台设备的 ${TRIAL_DAYS} 天试用已经结束。输入激活码后可继续使用，本地学习数据已保留。`
            : `授权已到期且离线宽限（${OFFLINE_GRACE_DAYS} 天）已结束。联网重新校验或输入激活码后可继续使用，本地学习数据已保留。`,
        )
        setPanelOpen(false)
        setPhase('locked')
      }
    }, 60 * 1000)
    return () => clearInterval(timer)
  }, [phase])

  const handleActivate = useCallback(
    async (code) => {
      setBusy(true)
      try {
        const next = await activateLicense({
          baseUrl: API_BASE_URL,
          record: recordRef.current,
          code,
        })
        commitRecord(next)
        setMessage('')
        setNotice('激活成功，感谢支持。')
        setPanelOpen(false)
        setPhase('ready')
      } catch (error) {
        setMessage(error?.message || '激活失败，请稍后重试。')
      } finally {
        setBusy(false)
      }
    },
    [commitRecord],
  )

  const handleRetry = useCallback(async () => {
    const current = recordRef.current
    if (!current.deviceToken && (current.trialUsed || current.deactivatedAt)) {
      // 试用已用完或已解绑：不再重复请求试用，直接引导激活。
      setMessage('这台设备不能再领取试用。输入激活码后可继续使用，本地学习数据已保留。')
      return
    }
    setBusy(true)
    setMessage('')
    try {
      const next = current.deviceToken
        ? await refreshLicense({ baseUrl: API_BASE_URL, record: current })
        : await startTrial({ baseUrl: API_BASE_URL, record: current })
      const nextEvaluation = commitRecord(next)
      if (nextEvaluation.allowed) {
        setPhase('ready')
      } else {
        lockWith(
          next,
          nextEvaluation.status === 'trial-expired'
            ? `这台设备的 ${TRIAL_DAYS} 天试用已经结束。输入激活码后可继续使用，本地学习数据已保留。`
            : '授权已到期。输入激活码后可继续使用，本地学习数据已保留。',
        )
      }
    } catch (error) {
      if (error?.definitive && current.deviceToken) {
        lockWith(clearGrant(current), error.message)
      } else {
        setMessage(error?.message || '暂时无法确认授权状态，请检查网络后重试。')
      }
    } finally {
      setBusy(false)
    }
  }, [commitRecord, lockWith])

  const handleDeactivate = useCallback(async () => {
    const confirmed = window.confirm(
      '解绑本机后，这台设备将不能继续使用（本地学习数据会保留），激活码名额会释放给其他设备。确定解绑吗？',
    )
    if (!confirmed) return
    setBusy(true)
    try {
      const next = await deactivateLicense({
        baseUrl: API_BASE_URL,
        record: recordRef.current,
      })
      lockWith(next, '本机已解绑。输入激活码可重新激活本机，本地学习数据已保留。')
    } catch (error) {
      // 解绑没成功就不动本地状态，避免以为已释放名额其实没有。
      setMessage(error?.message || '解绑失败，请检查网络后重试。')
    } finally {
      setBusy(false)
    }
  }, [lockWith])

  if (!GATE_ENABLED) {
    return typeof children === 'function'
      ? children({ label: '授权门已关闭（开发）', openPanel: () => {} })
      : children
  }

  if (phase === 'checking') {
    return (
      <div className="license-screen">
        <div className="license-card">
          <h1>人体骨骼 3D 图谱</h1>
          <p className="license-status">正在确认授权状态…</p>
          <p className="license-note">首次打开会自动开始 {TRIAL_DAYS} 天免费试用，无需注册。</p>
        </div>
      </div>
    )
  }

  if (phase === 'locked') {
    return (
      <div className="license-screen">
        <div className="license-card">
          <h1>人体骨骼 3D 图谱</h1>
          <p className="license-status">
            {message || '试用或授权已结束，输入激活码后可继续使用。'}
          </p>
          <p className="license-note">
            锁定期间不会删除任何本地数据：主题、测验成绩等学习记录都已保留，
            激活后接着用。
          </p>
          <ActivationForm onActivate={handleActivate} busy={busy} />
          {(record.deviceToken || (!record.trialUsed && !record.deactivatedAt)) && (
            <button
              className="license-btn license-btn-ghost"
              type="button"
              onClick={handleRetry}
              disabled={busy}
            >
              {record.deviceToken ? '重新校验授权' : `重试开始 ${TRIAL_DAYS} 天试用`}
            </button>
          )}
        </div>
      </div>
    )
  }

  const lease = record.lease
  const licenseInfo = {
    label: statusLabel(evaluation),
    openPanel: () => {
      setMessage('')
      setPanelOpen(true)
    },
  }

  return (
    <>
      {typeof children === 'function' ? children(licenseInfo) : children}
      {notice && (
        <div className="license-notice" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="关闭提示">
            ✕
          </button>
        </div>
      )}
      {panelOpen && (
        <div className="license-overlay" onClick={() => setPanelOpen(false)}>
          <div
            className="license-card license-panel"
            role="dialog"
            aria-modal="true"
            aria-label="授权状态"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="license-panel-header">
              <h2>授权状态</h2>
              <button
                type="button"
                className="license-close"
                onClick={() => setPanelOpen(false)}
                aria-label="关闭"
              >
                ✕
              </button>
            </div>
            {evaluation.status === 'trial' && (
              <p className="license-status">
                免费试用中，剩 {evaluation.daysRemaining} 天（到期日{' '}
                {formatDateZh(evaluation.expiresAt)}）。试用到期后将锁定，
                本地学习数据保留，输入激活码即可继续。
              </p>
            )}
            {evaluation.status === 'active' && (
              <p className="license-status">
                本机已激活
                {evaluation.expiresAt
                  ? `，授权到期日 ${formatDateZh(evaluation.expiresAt)}`
                  : '（长期有效）'}
                。
                {lease?.devicesUsed
                  ? `激活码已绑定 ${lease.devicesUsed} / ${lease.deviceLimit ?? MAX_DEVICES} 台设备。`
                  : `一枚激活码最多绑定 ${lease?.deviceLimit ?? MAX_DEVICES} 台设备。`}
              </p>
            )}
            {evaluation.status === 'offline-grace' && (
              <p className="license-status">
                授权已到期，正在离线宽限期内使用（宽限至{' '}
                {formatDateZh(evaluation.graceEndsAt)}）。请尽快联网重新校验，
                或输入新的激活码。
              </p>
            )}
            <p className="license-note">
              本机设备：{record.deviceName}。离线时可凭本机缓存继续使用，
              已激活授权到期后另有 {OFFLINE_GRACE_DAYS} 天离线宽限。
            </p>
            {message && <p className="license-error">{message}</p>}
            {evaluation.kind === 'trial' && (
              <ActivationForm onActivate={handleActivate} busy={busy} />
            )}
            <div className="license-panel-actions">
              <button
                className="license-btn license-btn-ghost"
                type="button"
                onClick={handleRetry}
                disabled={busy}
              >
                重新校验
              </button>
              {record.deviceToken && evaluation.kind === 'activated' && (
                <button
                  className="license-btn license-btn-danger"
                  type="button"
                  onClick={handleDeactivate}
                  disabled={busy}
                >
                  解绑本机
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
