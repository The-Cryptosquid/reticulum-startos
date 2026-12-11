import { T } from '@start9labs/start-sdk'
import { sdk } from './sdk'

export const tcpPort = 4242

// rnsd's config directory and file, relative to the root of the `main` volume
export const configSubpath = 'reticulum/config'
export const configDir = '/data/reticulum'

// The tunnel's readiness port on loopback (docker/rns-tunnel STATUS_PORT).
export const tunnelStatusPort = 4249

// Remote services get local ports from here up, one per service.
export const remotePortBase = 20000

// Where rns-tunnel keeps identities on the main volume.
export const nodeIdentityFile = '/data/tunnel/node.id'
export const exportIdentityFile = (n: number) => `/data/tunnel/exports/${n}.id`

/** StartOS's own dashboard, as the URL plugin names it. */
export const startOsId = 'start-os'

/** Reticulum's interface directories, for finding peers. */
export const peerDirectories =
  'https://directory.rns.recipes and https://rmap.world'

export const mainMounts = () =>
  sdk.Mounts.of().mountVolume({
    volume: sdk.volumes.main,
    subpath: null,
    mountpoint: '/data',
    readonly: false,
  })

/**
 * Reads (creating it first if needed) a Reticulum identity file, with rns-tunnel
 * itself, so the hashes are Reticulum's own. Works while the service is stopped.
 */
export async function ident(
  effects: T.Effects,
  file: string,
): Promise<{ identity: string; address: string }> {
  return sdk.SubContainer.withTemp(
    effects,
    { imageId: 'reticulum' },
    mainMounts(),
    'ident',
    async (sub) => {
      const res = await sub.execFail(['rns-tunnel', 'ident', file])
      return JSON.parse(String(res.stdout))
    },
  )
}

/** A Reticulum hash: 32 hex digits. Accepts `<…>` and spaces as rnstatus prints. */
export function normalizeHash(text: string): string | null {
  const hex = text.replace(/[<>\s:]/g, '').toLowerCase()
  return /^[0-9a-f]{32}$/.test(hex) ? hex : null
}

export function requireOwner(caller: string | null, packageId?: string | null) {
  if (caller !== null && caller !== packageId) {
    throw new Error(
      `${caller} can only manage its own Reticulum addresses, not those of ${packageId ?? 'another service'}`,
    )
  }
}

/** StartOS's own dashboard: never offered to every Reticulum node. */
export const isStartOs = (packageId?: string | null) =>
  !packageId || packageId === startOsId
