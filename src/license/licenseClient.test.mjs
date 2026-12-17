import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_LICENSE_API_BASE_URL,
  LICENSE_STORAGE_KEY,
  MAX_DEVICES,
  PRODUCT_ID,
  TRIAL_DAYS,
  activateLicense,
  clearGrant,
  deactivateLicense,
  ensureDevice,
  evaluateLicense,
  extractGrant,
  getDeviceName,
  loadRecord,
  normalizeLease,
  refreshLicense,
  resolveBaseUrl,
  saveRecord,
  startTrial,
} from './licenseClient.js'

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-17T12:00:00+08:00')

function fakeFetch(responseBody, { ok = true, status = 200 } = {}) {
  const calls = []
  const fetchImpl = async (url, options) => {
    calls.push({ url, options, body: JSON.parse(options.body) })
    return {
      ok,
      status,
      text: async () => JSON.stringify(responseBody),
    }
  }
  return { calls, fetchImpl }
}

function trialRecord(overrides = {}) {
  return {
    deviceId: 'device-1',
    deviceName: '网页浏览器 · Chrome（Mac）',
    deviceToken: 'token-1',
    lease: normalizeLease(
      { kind: 'trial', expiresAt: new Date(NOW + TRIAL_DAYS * DAY).toISOString() },
      { now: NOW },
    ),
    lastVerifiedAt: NOW,
    trialUsed: true,
    ...overrides,
  }
}

test('base URL 可配置且去掉尾部斜杠，非法值回退默认', () => {
  assert.equal(resolveBaseUrl(''), DEFAULT_LICENSE_API_BASE_URL)
  assert.equal(resolveBaseUrl(undefined), DEFAULT_LICENSE_API_BASE_URL)
  assert.equal(
    resolveBaseUrl('https://example.com/api/software-licenses/'),
    'https://example.com/api/software-licenses',
  )
  assert.equal(resolveBaseUrl('javascript:alert(1)'), DEFAULT_LICENSE_API_BASE_URL)
  assert.equal(resolveBaseUrl('not a url'), DEFAULT_LICENSE_API_BASE_URL)
})

test('trial 请求体只含约定字段，并保存 lease 与 deviceToken', async () => {
  const { calls, fetchImpl } = fakeFetch({
    data: {
      lease: { kind: 'trial', expiresAt: new Date(NOW + 7 * DAY).toISOString() },
      deviceToken: 'trial-token',
    },
  })
  const record = ensureDevice(null, { randomUUID: () => 'device-uuid' })
  const next = await startTrial({ record, fetchImpl, now: NOW })

  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, `${DEFAULT_LICENSE_API_BASE_URL}/trial`)
  assert.equal(calls[0].options.method, 'POST')
  assert.deepEqual(Object.keys(calls[0].body).sort(), ['deviceId', 'deviceName', 'productId'])
  assert.equal(calls[0].body.productId, PRODUCT_ID)
  assert.equal(calls[0].body.deviceId, 'device-uuid')
  assert.equal(next.deviceToken, 'trial-token')
  assert.equal(next.lease.kind, 'trial')
  assert.equal(next.trialUsed, true)

  const evaluation = evaluateLicense(next, NOW)
  assert.equal(evaluation.status, 'trial')
  assert.equal(evaluation.allowed, true)
  assert.equal(evaluation.daysRemaining, 7)
})

test('试用到期锁定，不给离线延长', () => {
  const record = trialRecord()
  const evaluation = evaluateLicense(record, NOW + 7 * DAY + 1000)
  assert.equal(evaluation.status, 'trial-expired')
  assert.equal(evaluation.allowed, false)
})

test('trial lease 缺到期时间时按 7 天兜底，不无限试用', () => {
  const lease = normalizeLease({ kind: 'trial' }, { now: NOW })
  assert.equal(lease.expiresAt, NOW + TRIAL_DAYS * DAY)
  assert.equal(lease.perpetual, false)
})

test('activate 请求体带 code，成功后为已激活', async () => {
  const { calls, fetchImpl } = fakeFetch({
    lease: { kind: 'activated', perpetual: true, deviceLimit: 3, devicesUsed: 1 },
    deviceToken: 'paid-token',
  })
  const next = await activateLicense({
    record: trialRecord(),
    code: '  CODE-1234  ',
    fetchImpl,
    now: NOW,
  })
  assert.equal(calls[0].url, `${DEFAULT_LICENSE_API_BASE_URL}/activate`)
  assert.deepEqual(Object.keys(calls[0].body).sort(), [
    'code',
    'deviceId',
    'deviceName',
    'productId',
  ])
  assert.equal(calls[0].body.code, 'CODE-1234')
  const evaluation = evaluateLicense(next, NOW + 365 * DAY)
  assert.equal(evaluation.status, 'active')
  assert.equal(evaluation.allowed, true)
})

test('activate 空激活码不发请求', async () => {
  const { calls, fetchImpl } = fakeFetch({})
  await assert.rejects(
    activateLicense({ record: trialRecord(), code: '   ', fetchImpl, now: NOW }),
    /请先输入激活码/,
  )
  assert.equal(calls.length, 0)
})

test('超过 3 台设备时给出中文解绑提示且为明确拒绝', async () => {
  const { fetchImpl } = fakeFetch(
    { error: { code: 'DEVICE_LIMIT_EXCEEDED', message: 'device limit' } },
    { ok: false, status: 409 },
  )
  await assert.rejects(
    activateLicense({ record: trialRecord(), code: 'CODE', fetchImpl, now: NOW }),
    (error) => {
      assert.equal(error.definitive, true)
      assert.match(error.message, new RegExp(`${MAX_DEVICES} 台设备`))
      assert.match(error.message, /解绑/)
      return true
    },
  )
})

test('refresh 请求体带 deviceToken，省略 token 时保留旧值', async () => {
  const { calls, fetchImpl } = fakeFetch({
    lease: { kind: 'activated', expiresAt: new Date(NOW + 30 * DAY).toISOString() },
  })
  const record = trialRecord({ deviceToken: 'old-token' })
  const next = await refreshLicense({ record, fetchImpl, now: NOW })
  assert.equal(calls[0].url, `${DEFAULT_LICENSE_API_BASE_URL}/refresh`)
  assert.deepEqual(Object.keys(calls[0].body).sort(), [
    'deviceId',
    'deviceName',
    'deviceToken',
    'productId',
  ])
  assert.equal(calls[0].body.deviceToken, 'old-token')
  assert.equal(next.deviceToken, 'old-token')
  assert.equal(next.lease.kind, 'activated')
  assert.equal(next.lastVerifiedAt, NOW)
})

test('已激活 lease 到期后 7 天离线宽限，宽限结束锁定', () => {
  const expiresAt = NOW + 30 * DAY
  const record = trialRecord({
    lease: normalizeLease(
      { kind: 'activated', expiresAt: new Date(expiresAt).toISOString() },
      { now: NOW },
    ),
    lastVerifiedAt: NOW,
  })
  const inGrace = evaluateLicense(record, expiresAt + 3 * DAY)
  assert.equal(inGrace.status, 'offline-grace')
  assert.equal(inGrace.allowed, true)
  assert.equal(inGrace.daysRemaining, 4)

  const afterGrace = evaluateLicense(record, expiresAt + 7 * DAY + 1000)
  assert.equal(afterGrace.status, 'expired')
  assert.equal(afterGrace.allowed, false)
})

test('从未验证成功的已激活 lease 不享受离线宽限', () => {
  const expiresAt = NOW + DAY
  const record = trialRecord({
    lease: normalizeLease(
      { kind: 'activated', expiresAt: new Date(expiresAt).toISOString() },
      { now: NOW },
    ),
    lastVerifiedAt: null,
  })
  assert.equal(evaluateLicense(record, expiresAt + DAY).allowed, false)
})

test('网络失败与 5xx 不是明确拒绝，4xx 是', async () => {
  const networkFetch = async () => {
    throw new TypeError('fetch failed')
  }
  await assert.rejects(
    refreshLicense({ record: trialRecord(), fetchImpl: networkFetch, now: NOW }),
    (error) => error.definitive === false && /无法连接授权服务器/.test(error.message),
  )

  const { fetchImpl: serverErrorFetch } = fakeFetch(
    { error: { code: 'INTERNAL' } },
    { ok: false, status: 500 },
  )
  await assert.rejects(
    refreshLicense({ record: trialRecord(), fetchImpl: serverErrorFetch, now: NOW }),
    (error) => error.definitive === false,
  )

  const { fetchImpl: revokedFetch } = fakeFetch(
    { error: { code: 'LICENSE_REVOKED' } },
    { ok: false, status: 403 },
  )
  await assert.rejects(
    refreshLicense({ record: trialRecord(), fetchImpl: revokedFetch, now: NOW }),
    (error) => error.definitive === true && /停用/.test(error.message),
  )
})

test('deactivate 成功后清凭证但保留 deviceId 与试用标记', async () => {
  const { calls, fetchImpl } = fakeFetch({ ok: true })
  const record = trialRecord({
    lease: normalizeLease({ kind: 'activated', perpetual: true }, { now: NOW }),
  })
  const next = await deactivateLicense({ record, fetchImpl })
  assert.equal(calls[0].url, `${DEFAULT_LICENSE_API_BASE_URL}/deactivate`)
  assert.equal(calls[0].body.deviceToken, 'token-1')
  assert.equal(next.lease, null)
  assert.equal(next.deviceToken, null)
  assert.equal(next.deviceId, 'device-1')
  assert.equal(next.trialUsed, true)
  assert.equal(evaluateLicense(next, NOW).status, 'unlicensed')
})

test('clearGrant 与存储读写不触碰其他本地数据', () => {
  const store = new Map([
    ['theme', 'light'],
    ['quizScore', '{"correct":3,"total":5}'],
  ])
  const storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  }
  saveRecord(storage, clearGrant(trialRecord()))
  assert.equal(store.get('theme'), 'light')
  assert.equal(store.get('quizScore'), '{"correct":3,"total":5}')
  const loaded = loadRecord(storage)
  assert.equal(loaded.deviceId, 'device-1')
  assert.equal(loaded.deviceToken, null)
  assert.ok(store.has(LICENSE_STORAGE_KEY))
})

test('JWT 形式的 lease 可读出到期时间与类型', () => {
  const encode = (obj) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url')
  const jwt = `${encode({ alg: 'none' })}.${encode({
    kind: 'trial',
    exp: Math.floor((NOW + 7 * DAY) / 1000),
  })}.signature`
  const grant = extractGrant({ lease: jwt, deviceToken: 't' }, { now: NOW })
  assert.equal(grant.lease.kind, 'trial')
  assert.equal(grant.lease.expiresAt, NOW + 7 * DAY)
  assert.equal(grant.deviceToken, 't')
})

test('设备名只含浏览器与系统类别', () => {
  assert.equal(
    getDeviceName(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0 Safari/537.36',
    ),
    '网页浏览器 · Chrome（Mac）',
  )
  assert.equal(getDeviceName(''), '网页浏览器')
})

test('无授权记录时判定为未授权', () => {
  assert.equal(evaluateLicense(null, NOW).status, 'unlicensed')
  assert.equal(evaluateLicense({ deviceId: 'x' }, NOW).allowed, false)
})
