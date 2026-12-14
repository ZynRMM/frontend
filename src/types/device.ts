export type OsFamily = 'Windows' | 'Linux' | 'macOS'

export interface DeviceHardware {
  cpu: string
  ram: string
  disk: string
  uptime: string
}

export interface Device {
  /** The agent's ID. It identifies the device everywhere (routes, API paths, scopes): hostnames can repeat. */
  id: string
  host: string
  /** Set by a System account in the console to tell devices apart; empty when unset. */
  alias: string
  /** Product name only, e.g. Ubuntu or Windows 11 Pro. */
  os: string
  /** Release, e.g. 24.04 LTS or 24H2. */
  osVersion: string
  osArchitecture: string
  osFamily: OsFamily
  ip: string
  mac: string
  online: boolean
  agentVersion: string
  /** Server compares agentVersion with the latest agent release. */
  agentOutdated: boolean
  /** Ids of the groups this device belongs to; a device can be in several, or none. */
  groups: string[]
  tag: string
  /** ISO 8601 timestamps */
  lastSeen: string
  enrolledAt: string
  /** Current usage in percent */
  cpu: number
  ram: number
  disk: number
  latencyMs: number
  hardware: DeviceHardware
}

/** Empty string means "All". */
export interface DeviceFilter {
  q: string
  os: string
  status: string
  /** A group id. */
  group: string
}

/** A named set of devices, managed on the Devices page. */
export interface DeviceGroup {
  id: string
  name: string
}

/** One sample of a device's usage: cpu, ram and disk in percent, network in Mbps. */
export interface MetricPoint {
  at: string
  cpu: number
  ram: number
  disk: number
  netIn: number
  netOut: number
}

export type ProcessStatus = 'running' | 'suspended' | 'not-responding'

export interface DeviceProcess {
  pid: number
  name: string
  user: string
  status: ProcessStatus
  /** Percent of the whole machine */
  cpu: number
  memoryMb: number
  /** The parent process's PID; 0 when it has none or the agent could not read it. */
  ppid: number
}


export interface PendingEnrollment {
  host: string
  os: string
  ip: string
}
