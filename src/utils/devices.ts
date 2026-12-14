import type { IconName } from '../components/Icon'
import type { DeviceAccess } from '../types/admin'
import type { Device, DeviceFilter } from '../types/device'

// Default per-device alert thresholds (percent), as drawn on the device detail screen.
/** OS, version and architecture as one line ("Windows 11 Pro 24H2 · x64"); the API keeps them as three fields. */
export const osLabel = (d: Device) => `${d.os} ${d.osVersion} · ${d.osArchitecture}`

export const THRESHOLDS = { cpu: 90, ram: 90, disk: 85 }

/** How close a usage figure is to its alert threshold: over it, within 15 points of it ("high"), or below. */
export type UsageLevel = 'ok' | 'high' | 'over'
export const usageLevel = (value: number, metric: keyof typeof THRESHOLDS): UsageLevel =>
  value >= THRESHOLDS[metric] ? 'over' : value >= THRESHOLDS[metric] - 15 ? 'high' : 'ok'

/** One icon per usage metric, shared by the dashboard's stat cards and the Device summary headings, so a column is told by its icon as well as its word. */
export const USAGE_ICON: Record<keyof typeof THRESHOLDS, IconName> = { cpu: 'chip', ram: 'pulse', disk: 'box' }

export function filterDevices(list: Device[], f: DeviceFilter): Device[] {
  const q = f.q.trim().toLowerCase()
  return list.filter(
    (d) =>
      (!q || [d.host, d.alias, d.ip, d.mac].some((v) => v.toLowerCase().includes(q))) &&
      (!f.os || d.osFamily === f.os) &&
      (!f.status || (f.status === 'online') === d.online) &&
      (!f.group || d.groups.includes(f.group)),
  )
}

/** How a device reads in a list or picker: its hostname, then its alias when it has one. */
export const deviceLabel = (d: Pick<Device, 'host' | 'alias'>) => (d.alias ? `${d.host} · ${d.alias}` : d.host)

/** The devices an Operator's access reaches: those in any of its groups, plus its single devices. */
export function reachable(access: DeviceAccess, list: Device[]): Device[] {
  return list.filter((d) => access.deviceIds.includes(d.id) || d.groups.some((g) => access.groupIds.includes(g)))
}

export type Scope = 'all' | 'groups' | 'devices'

export const scopeOf = (r: { groupIds: string[]; deviceIds: string[] }): Scope =>
  r.groupIds.length ? 'groups' : r.deviceIds.length ? 'devices' : 'all'

/**
 * The devices whose groups change when a group's members become exactly `deviceIds`, each with its new group list
 * (and its host, to name it if saving fails).
 */
export function membershipChanges(list: Device[], groupId: string, deviceIds: string[]) {
  return list.flatMap((d) => {
    const has = d.groups.includes(groupId)
    const wants = deviceIds.includes(d.id)
    if (has === wants) return []
    return [{ id: d.id, host: d.host, groupIds: wants ? [...d.groups, groupId] : d.groups.filter((g) => g !== groupId) }]
  })
}
