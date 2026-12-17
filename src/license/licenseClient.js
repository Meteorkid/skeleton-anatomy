// Skeleton Anatomy 授权客户端
//
// 与授权服务的约定（服务端在 imagentx.top，站内实现不在本仓库）：
//   POST {baseUrl}/trial      body: { productId, deviceId, deviceName }
//   POST {baseUrl}/activate   body: { productId, deviceId, deviceName, code }
//   POST {baseUrl}/refresh    body: { productId, deviceId, deviceName, deviceToken }
//   POST {baseUrl}/deactivate body: { productId, deviceId, deviceName, deviceToken }
// 成功返回 lease + deviceToken（可能包在 data 里）。本客户端不持有任何密钥，
// base URL 通过构建期环境变量 VITE_LICENSE_API_BASE_URL 配置。
//
// 规则：
// - 试用 7 天，以服务端 lease 的到期时间为准；试用到期即锁定，不给离线延长。
// - 激活码最多绑定 3 台设备，由服务端强制；本机可解绑释放名额。
// - 已激活 lease 到期后，若此前验证成功且只是连不上服务器，给 7 天离线宽限；
//   服务器明确返回失效（4xx）时立即锁定，不走宽限。
// - 锁定只挡界面，绝不删除本地学习数据（主题、测验成绩等）。

export const PRODUCT_ID = 'skeleton-anatomy'
export const TRIAL_DAYS = 7
export const MAX_DEVICES = 3
export const OFFLINE_GRACE_DAYS = 7
// 建议价 ¥6.9，待 Meteorkid 确认；确认前不作为正式售价写进界面。
export const SUGGESTED_PRICE_CNY = 6.9
export const DEFAULT_LICENSE_API_BASE_URL =
  'https://www.imagentx.top/api/software-licenses'
export const LICENSE_STORAGE_KEY = 'skeleton-anatomy:license:v1'
export const PRODUCT_PAGE_URL =
  'https://www.imagentx.top/zh/products/skeleton-anatomy'

const DAY_MS = 24 * 60 * 60 * 1000

export class LicenseError extends Error {
  constructor(message, { code = 'LICENSE_ERROR', status = null, definitive = false } = {}) {
    super(message)
    this.name = 'LicenseError'
    this.code = code
    this.status = status
    // definitive=true 表示服务器明确拒绝（激活码无效、已解绑、超设备数等），
    // 不能靠离线宽限绕过；false 表示网络/服务器暂时不可用，可用缓存 lease。
    this.definitive = definitive
  }
}

export function resolveBaseUrl(configured) {
  const value = typeof configured === 'string' ? configured.trim() : ''
  if (!value) return DEFAULT_LICENSE_API_BASE_URL
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return DEFAULT_LICENSE_API_BASE_URL
    }
  } catch {
    return DEFAULT_LICENSE_API_BASE_URL
  }
  return value.replace(/\/+$/, '')
}

function parseDateValue(value) {
  if (value == null) return null
  if (typeof value === 'number' && Number.isFinite(value)) {
    // 秒级 epoch 转毫秒；毫秒级原样保留。
    return value < 1e12 ? Math.round(value * 1000) : Math.round(value)
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value)
    return Number.isNaN(parsed) ? null : parsed
  }
  return null
}

function decodeJwtClaims(token) {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
    const claims = JSON.parse(new TextDecoder().decode(bytes))
    return claims && typeof claims === 'object' ? claims : null
  } catch {
    return null
  }
}

function normalizeKind(rawKind, fallbackKind) {
  const kind = String(rawKind || '').toLowerCase()
  if (kind.includes('trial')) return 'trial'
  if (
    kind.includes('activ') ||
    kind.includes('paid') ||
    kind.includes('license') ||
    kind.includes('perpetual') ||
    kind.includes('lifetime') ||
    kind.includes('full') ||
    kind.includes('pro')
  ) {
    return 'activated'
  }
  return fallbackKind || 'activated'
}

function firstNumber(...values) {
  for (const value of values) {
    const num = typeof value === 'string' ? Number(value) : value
    if (typeof num === 'number' && Number.isFinite(num) && num > 0) return num
  }
  return null
}

// 把服务端 lease（对象或 JWT 字符串）归一成客户端使用的形状。
// 只读取到期时间等展示/判断字段；lease 真伪以服务器 refresh 结果为准，
// 客户端不做签名验证，也不把本地判断当作安全边界。
export function normalizeLease(rawLease, { fallbackKind = 'activated', now = Date.now() } = {}) {
  if (rawLease == null) return null
  let source = rawLease
  if (typeof rawLease === 'string') {
    source = decodeJwtClaims(rawLease)
    if (!source) {
      // 不透明 lease 字符串：没有可读到期时间，按 fallbackKind 处理，
      // 有效性靠每次启动 refresh 向服务器确认。
      source = {}
    }
  }
  if (typeof source !== 'object') return null

  const kind = normalizeKind(
    source.kind ?? source.type ?? source.plan ?? source.status,
    fallbackKind,
  )
  let expiresAt = parseDateValue(
    source.expiresAt ??
      source.expiry ??
      source.expiration ??
      source.validUntil ??
      source.trialEndsAt ??
      source.trialExpiresAt ??
      source.endsAt ??
      source.endAt ??
      source.exp,
  )
  const issuedAt = parseDateValue(
    source.issuedAt ?? source.startsAt ?? source.startAt ?? source.createdAt ?? source.iat,
  )

  let perpetual = Boolean(source.perpetual ?? source.lifetime ?? source.isPerpetual)
  if (kind === 'trial' && !expiresAt) {
    // 服务端应返回试用到期时间；缺失时按 7 天兜底，避免无限试用。
    expiresAt = (issuedAt ?? now) + TRIAL_DAYS * DAY_MS
    perpetual = false
  }
  if (kind === 'activated' && !expiresAt) {
    perpetual = true
  }

  return {
    kind,
    expiresAt: perpetual ? null : expiresAt,
    issuedAt,
    perpetual,
    deviceLimit:
      firstNumber(source.deviceLimit, source.maxDevices, source.device_limit) ?? MAX_DEVICES,
    devicesUsed: firstNumber(
      source.devicesUsed,
      source.deviceCount,
      source.usedDevices,
      source.activeDevices,
    ),
  }
}

function unwrapPayload(payload) {
  if (!payload || typeof payload !== 'object') return {}
  for (const key of ['data', 'result']) {
    const inner = payload[key]
    if (inner && typeof inner === 'object' && ('lease' in inner || 'deviceToken' in inner)) {
      return inner
    }
  }
  return payload
}

// 从成功响应里提取 lease + deviceToken。refresh 时服务端可以省略 deviceToken
// 表示不变，此时返回 null 由调用方保留旧值；lease 也可以省略表示沿用旧 lease。
export function extractGrant(payload, { fallbackKind = 'activated', now = Date.now() } = {}) {
  const body = unwrapPayload(payload)
  const deviceToken = body.deviceToken ?? body.device_token ?? body.token ?? null
  let rawLease = body.lease ?? null
  if (rawLease == null && (body.expiresAt != null || body.kind != null || body.type != null)) {
    rawLease = body
  }
  return {
    lease: rawLease == null ? null : normalizeLease(rawLease, { fallbackKind, now }),
    deviceToken: typeof deviceToken === 'string' && deviceToken ? deviceToken : null,
  }
}

const ERROR_MESSAGES = [
  [/DEVICE_LIMIT|MAX_DEVICES|TOO_MANY_DEVICES|DEVICE.*LIMIT/i,
    `这枚激活码已绑定 ${MAX_DEVICES} 台设备（上限）。请先在其中一台设备上解绑，再在本机激活。`],
  [/TRIAL.*(EXPIRED|USED|ENDED)|ALREADY.*TRIAL/i,
    '这台设备的 7 天试用已经结束。输入激活码后可继续使用，本地学习数据已保留。'],
  [/INVALID.*CODE|CODE.*INVALID|NOT_FOUND|NO_SUCH/i,
    '激活码无效，请检查是否输错，或确认激活码对应的产品是 Skeleton Anatomy。'],
  [/CODE.*EXPIRED|EXPIRED.*CODE/i, '这枚激活码已过期，请联系购买渠道处理。'],
  [/REVOKED|DISABLED|BANNED/i, '这份授权已被停用，如有疑问请联系购买渠道。'],
  [/EXPIRED/i, '授权已到期。输入激活码后可继续使用，本地学习数据已保留。'],
  [/INVALID.*TOKEN|TOKEN.*INVALID|UNAUTHORIZED|DEVICE.*MISMATCH/i,
    '本机授权状态已失效（可能已在其他地方解绑）。请重新输入激活码。'],
]

export function messageForErrorCode(code, fallbackMessage) {
  const text = String(code || '')
  for (const [pattern, message] of ERROR_MESSAGES) {
    if (pattern.test(text)) return message
  }
  if (fallbackMessage && /[一-鿿]/.test(fallbackMessage)) return fallbackMessage
  return '授权校验未通过，请稍后重试；如持续失败，请联系购买渠道。'
}

function errorFromPayload(status, payload) {
  const body = payload && typeof payload === 'object' ? payload : {}
  const nested = body.error && typeof body.error === 'object' ? body.error : {}
  const code = nested.code ?? body.code ?? nested.type ?? `HTTP_${status}`
  const serverMessage = nested.message ?? body.message ?? null
  // 4xx（408/429 除外）是明确拒绝；5xx 视为服务器暂时不可用，走离线逻辑。
  const definitive = status >= 400 && status < 500 && status !== 408 && status !== 429
  return new LicenseError(messageForErrorCode(code, serverMessage), {
    code: String(code),
    status,
    definitive,
  })
}

export async function requestLicense({
  baseUrl,
  action,
  body,
  fetchImpl = globalThis.fetch,
  timeoutMs = 10000,
}) {
  if (typeof fetchImpl !== 'function') {
    throw new LicenseError('当前环境不支持网络请求，无法校验授权。', { code: 'NO_FETCH' })
  }
  const url = `${resolveBaseUrl(baseUrl)}/${action}`
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null
  let response
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller?.signal,
    })
  } catch {
    throw new LicenseError('无法连接授权服务器，请检查网络后重试。', {
      code: 'NETWORK',
      definitive: false,
    })
  } finally {
    if (timer) clearTimeout(timer)
  }

  let payload
  try {
    const text = await response.text()
    payload = text ? JSON.parse(text) : null
  } catch {
    payload = null
  }
  if (!response.ok) throw errorFromPayload(response.status, payload)
  return payload ?? {}
}

export function createDeviceId(randomUUID) {
  const uuid =
    typeof randomUUID === 'function'
      ? randomUUID()
      : globalThis.crypto?.randomUUID?.()
  if (uuid) return uuid
  // 兜底：非加密强度的随机 ID，仅用于区分浏览器实例。
  return `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export function getDeviceName(userAgent = '') {
  const ua = String(userAgent || '')
  const os = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Macintosh|Mac OS/.test(ua)
          ? 'Mac'
          : /Windows/.test(ua)
            ? 'Windows'
            : /Linux/.test(ua)
              ? 'Linux'
              : ''
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\//.test(ua)
      ? 'Firefox'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Safari\//.test(ua)
          ? 'Safari'
          : ''
  const detail = [browser, os ? `（${os}）` : ''].join('')
  return detail ? `网页浏览器 · ${detail}` : '网页浏览器'
}

export function loadRecord(storage) {
  try {
    const raw = storage?.getItem(LICENSE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function saveRecord(storage, record) {
  try {
    storage?.setItem(LICENSE_STORAGE_KEY, JSON.stringify(record))
  } catch {
    // 存储不可用（隐私模式等）时不阻断使用，授权状态只保留在内存里。
  }
  return record
}

// 补齐 deviceId / deviceName。deviceId 一经生成就保留：解绑、到期都不换，
// 避免靠清状态反复领取试用（清浏览器数据仍会生成新 ID，属 Web 端已知局限，
// 最终以服务端对 deviceId 的试用记录为准）。
export function ensureDevice(record, { userAgent = '', randomUUID } = {}) {
  const base = record && typeof record === 'object' ? record : {}
  return {
    ...base,
    deviceId: base.deviceId || createDeviceId(randomUUID),
    deviceName: base.deviceName || getDeviceName(userAgent),
  }
}

// 解绑/失效后只清授权凭证，保留 deviceId 与试用标记；
// 主题、测验成绩等其他本地数据不在本模块管理范围内，永不触碰。
export function clearGrant(record, { deactivated = false } = {}) {
  return {
    ...record,
    lease: null,
    deviceToken: null,
    lastVerifiedAt: null,
    trialUsed: Boolean(record?.trialUsed || record?.lease?.kind === 'trial'),
    deactivatedAt: deactivated ? Date.now() : record?.deactivatedAt ?? null,
  }
}

export function evaluateLicense(record, now = Date.now()) {
  const lease = record?.lease ?? null
  if (!lease || !record?.deviceToken) {
    return { status: 'unlicensed', allowed: false, kind: null, daysRemaining: 0, expiresAt: null }
  }
  const { kind, expiresAt, perpetual } = lease
  if (perpetual || !expiresAt) {
    return { status: 'active', allowed: true, kind, daysRemaining: null, expiresAt: null }
  }
  if (expiresAt > now) {
    return {
      status: kind === 'trial' ? 'trial' : 'active',
      allowed: true,
      kind,
      daysRemaining: Math.max(1, Math.ceil((expiresAt - now) / DAY_MS)),
      expiresAt,
    }
  }
  if (kind === 'trial') {
    return { status: 'trial-expired', allowed: false, kind, daysRemaining: 0, expiresAt }
  }
  // 已激活 lease 到期：此前验证成功过、且服务器没有明确拒绝时，
  // 给 OFFLINE_GRACE_DAYS 天离线宽限；宽限结束仍连不上则锁定等联网校验。
  const graceEndsAt = expiresAt + OFFLINE_GRACE_DAYS * DAY_MS
  const lastVerifiedAt = record.lastVerifiedAt ?? null
  if (now <= graceEndsAt && lastVerifiedAt != null && lastVerifiedAt <= expiresAt) {
    return {
      status: 'offline-grace',
      allowed: true,
      kind,
      daysRemaining: Math.max(1, Math.ceil((graceEndsAt - now) / DAY_MS)),
      expiresAt,
      graceEndsAt,
    }
  }
  return { status: 'expired', allowed: false, kind, daysRemaining: 0, expiresAt, graceEndsAt }
}

function deviceBody(record) {
  return {
    productId: PRODUCT_ID,
    deviceId: record.deviceId,
    deviceName: record.deviceName,
  }
}

function applyGrant(record, grant, { now, fallbackKind }) {
  if (!grant.lease && !grant.deviceToken) {
    throw new LicenseError('授权服务器返回不完整，请稍后重试。', {
      code: 'INCOMPLETE_RESPONSE',
      definitive: false,
    })
  }
  return {
    ...record,
    lease: grant.lease ?? record.lease ?? null,
    deviceToken: grant.deviceToken ?? record.deviceToken ?? null,
    lastVerifiedAt: now,
    trialUsed: Boolean(record.trialUsed || (grant.lease?.kind ?? fallbackKind) === 'trial'),
    deactivatedAt: null,
  }
}

export async function startTrial({ baseUrl, record, fetchImpl, now = Date.now() }) {
  const payload = await requestLicense({
    baseUrl,
    action: 'trial',
    body: deviceBody(record),
    fetchImpl,
  })
  const grant = extractGrant(payload, { fallbackKind: 'trial', now })
  if (!grant.deviceToken) {
    throw new LicenseError('授权服务器返回不完整，请稍后重试。', {
      code: 'INCOMPLETE_RESPONSE',
      definitive: false,
    })
  }
  return applyGrant(record, grant, { now, fallbackKind: 'trial' })
}

export async function activateLicense({ baseUrl, record, code, fetchImpl, now = Date.now() }) {
  const trimmed = String(code || '').trim()
  if (!trimmed) {
    throw new LicenseError('请先输入激活码。', { code: 'EMPTY_CODE', definitive: true })
  }
  const payload = await requestLicense({
    baseUrl,
    action: 'activate',
    body: { ...deviceBody(record), code: trimmed },
    fetchImpl,
  })
  const grant = extractGrant(payload, { fallbackKind: 'activated', now })
  if (!grant.deviceToken) {
    throw new LicenseError('授权服务器返回不完整，请稍后重试。', {
      code: 'INCOMPLETE_RESPONSE',
      definitive: false,
    })
  }
  return applyGrant(record, grant, { now, fallbackKind: 'activated' })
}

export async function refreshLicense({ baseUrl, record, fetchImpl, now = Date.now() }) {
  const payload = await requestLicense({
    baseUrl,
    action: 'refresh',
    body: { ...deviceBody(record), deviceToken: record.deviceToken },
    fetchImpl,
  })
  const grant = extractGrant(payload, {
    fallbackKind: record.lease?.kind ?? 'activated',
    now,
  })
  // refresh 允许服务端省略 lease/deviceToken（表示不变），但两者都省略
  // 且响应里没有任何确认信息时，仍视为校验通过、只更新验证时间。
  return {
    ...record,
    lease: grant.lease ?? record.lease ?? null,
    deviceToken: grant.deviceToken ?? record.deviceToken ?? null,
    lastVerifiedAt: now,
  }
}

export async function deactivateLicense({ baseUrl, record, fetchImpl }) {
  await requestLicense({
    baseUrl,
    action: 'deactivate',
    body: { ...deviceBody(record), deviceToken: record.deviceToken },
    fetchImpl,
  })
  return clearGrant(record, { deactivated: true })
}

export function formatDateZh(timestamp) {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
