import { describe, expect, it } from 'vitest'
import type { Alert, AlertRule } from '../types/alert'
import { appliesTo, conditionOf, destinationOf, isChatId, isEmail, isTeamsWebhook, limitsFor, renderMessage, sentenceOf, unknownPlaceholders } from './alerts'

describe('conditionOf', () => {
  it('reads a metric rule and an offline rule', () => {
    expect(conditionOf({ metric: 'cpu', threshold: 90, minutes: 5 })).toBe('CPU above 90% for 5 min')
    expect(conditionOf({ metric: 'offline', threshold: 0, minutes: 10 })).toBe('Offline for 10 min')
    expect(conditionOf({ metric: 'disk', threshold: 85, minutes: 0 })).toBe('Disk above 85%')
  })
})

describe('sentenceOf', () => {
  it('finishes "Sends a message when …"', () => {
    expect(sentenceOf({ metric: 'ram', threshold: 85, minutes: 10 })).toBe('RAM stays above 85% for 10 min')
    expect(sentenceOf({ metric: 'disk', threshold: 85, minutes: 0 })).toBe('Disk goes above 85%')
    expect(sentenceOf({ metric: 'offline', threshold: 0, minutes: 5 })).toBe('a device is offline for 5 min')
  })
})

describe('destinationOf', () => {
  it('never shows a secret', () => {
    expect(destinationOf({ id: 'c', kind: 'teams', name: 'x', webhookTail: 'k9Qz' })).toBe('Webhook …k9Qz')
    expect(destinationOf({ id: 'c', kind: 'email', name: 'x', to: ['a@b.co', 'c@d.co'] })).toBe('a@b.co, c@d.co')
  })
})

describe('renderMessage', () => {
  const values = { device: 'SRV-DB-01', alias: 'Database', rule: 'CPU hot', condition: 'CPU above 90%', value: '96%', groups: 'Server', time: '11 Nov 2026, 14:05' }
  it('fills known placeholders and leaves unknown ones as typed', () => {
    expect(renderMessage('{rule} on {device}: {value} {oops}', values)).toBe('CPU hot on SRV-DB-01: 96% {oops}')
    expect(unknownPlaceholders('{device} {oops} {time} {nope}')).toEqual(['oops', 'nope'])
  })
})

describe('validators', () => {
  it('accepts Teams webhooks on Microsoft hosts only', () => {
    expect(isTeamsWebhook('https://prod-12.westeurope.logic.azure.com:443/workflows/abc/triggers/manual/paths/invoke?sig=x')).toBe(true)
    expect(isTeamsWebhook('https://default1234.ab.environment.api.powerplatform.com/powerautomate/automations/direct/workflows/abc')).toBe(true)
    expect(isTeamsWebhook('https://company.webhook.office.com/webhookb2/abc')).toBe(true)
    expect(isTeamsWebhook('http://company.webhook.office.com/webhookb2/abc')).toBe(false)
    expect(isTeamsWebhook('https://logic.azure.com.evil.example/workflows/abc')).toBe(false)
    expect(isTeamsWebhook('not a url')).toBe(false)
  })
  it('accepts Telegram chat ids and public channel names', () => {
    expect(isChatId('-1002233445566')).toBe(true)
    expect(isChatId('@it_alerts')).toBe(true)
    expect(isChatId('hello')).toBe(false)
  })
  it('checks an email address', () => {
    expect(isEmail('it@company.com')).toBe(true)
    expect(isEmail('it@company')).toBe(false)
  })
})

describe('limitsFor', () => {
  const rules: AlertRule[] = [
    { id: 'cpu-90', name: 'CPU', metric: 'cpu', threshold: 90, minutes: 5 },
    { id: 'cpu-70', name: 'CPU early', metric: 'cpu', threshold: 70, minutes: 5 },
    { id: 'disk-85', name: 'Disk', metric: 'disk', threshold: 85, minutes: 0 },
    { id: 'down', name: 'Down', metric: 'offline', threshold: 0, minutes: 5 },
  ]
  const alert = (patch: Partial<Alert>): Alert => ({ id: 'a', name: 'A', ruleIds: [], groupIds: [], deviceIds: [], channelIds: [], message: '', ...patch })
  const device = { id: 'd-1', groups: ['g-srv'] }

  it('draws nothing without an alert', () => {
    expect(limitsFor(device, [], rules)).toEqual({})
  })

  it('takes the lowest threshold per metric from the alerts that cover the device', () => {
    const alerts = [
      alert({ ruleIds: ['cpu-90', 'disk-85', 'down'] }),
      alert({ ruleIds: ['cpu-70'], groupIds: ['g-srv'] }),
      alert({ ruleIds: ['cpu-70'], deviceIds: ['d-other'] }),
    ]
    expect(limitsFor(device, alerts, rules)).toEqual({ cpu: 70, disk: 85 })
  })

  it('ignores alerts scoped to other devices or groups', () => {
    const alerts = [alert({ ruleIds: ['cpu-70'], groupIds: ['g-office'] }), alert({ ruleIds: ['disk-85'], deviceIds: ['d-2'] })]
    expect(limitsFor(device, alerts, rules)).toEqual({})
  })
})

describe('appliesTo', () => {
  const pc = { id: 'd-1', groups: ['g-acc'] }
  it('no groups and no devices means every device', () => {
    expect(appliesTo({ groupIds: [], deviceIds: [] }, pc)).toBe(true)
  })
  it('a group covers only devices in it, a device only itself', () => {
    expect(appliesTo({ groupIds: ['g-acc'], deviceIds: [] }, pc)).toBe(true)
    expect(appliesTo({ groupIds: ['g-srv'], deviceIds: [] }, pc)).toBe(false)
    expect(appliesTo({ groupIds: [], deviceIds: ['d-1'] }, pc)).toBe(true)
    expect(appliesTo({ groupIds: [], deviceIds: ['d-2'] }, pc)).toBe(false)
  })
})
