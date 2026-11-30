/** The phone's public IP, as the internet sees it (the office box's on its Wi-Fi). */
export async function fetchPublicIp(): Promise<string> {
  const response = await fetch('https://api.ipify.org?format=json')
  if (!response.ok) throw new Error(`ipify ${response.status}`)
  const { ip } = (await response.json()) as { ip?: unknown }
  if (typeof ip !== 'string') throw new Error('ipify: no IP')
  return ip
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/
const IPV6 = /^[0-9a-f:]+$/i

export function isIpAddress(text: string): boolean {
  const value = text.trim()
  return IPV4.test(value) || (value.includes(':') && IPV6.test(value))
}

/** The IP is one of the office's (written as in the settings, give or take spaces and case). */
export function isOfficeIp(ip: string, officeIps: string[]): boolean {
  const wanted = ip.trim().toLowerCase()
  return officeIps.some((office) => office.trim().toLowerCase() === wanted)
}
