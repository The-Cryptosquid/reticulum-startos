import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

export const accessModes = ['trusted', 'anyone'] as const
export type Access = (typeof accessModes)[number]

/** A service port on this server, shared with other servers over Reticulum. */
const exportShape = z.looseObject({
  packageId: z.string(),
  hostId: z.string(),
  internalPort: z.number(),
  /** Forward to the TLS leg of the binding rather than its plain one. */
  ssl: z.boolean(),
  access: z.enum(accessModes).catch('trusted'),
  /** Its Reticulum address: the destination hash of its own identity. */
  address: z.string(),
})

/** A service another server shares, reached here on a local port. */
const remoteShape = z.looseObject({
  label: z.string().catch(''),
  address: z.string(),
  /** The port it gets on this server, also its interface's internal port. */
  port: z.number(),
  /** 'ui' opens in a browser; 'api' is for apps. */
  kind: z.enum(['ui', 'api']).catch('ui'),
})

const nodeShape = z.looseObject({
  label: z.string().catch(''),
  /** A server's node identity hash, as its Node Info action shows it. */
  identity: z.string(),
})

const peerShape = z.looseObject({
  name: z.string().catch(''),
  host: z.string(),
  port: z.number(),
  bootstrapOnly: z.boolean().catch(false),
  networkName: z.string().nullable().catch(null),
  passphrase: z.string().nullable().catch(null),
})

const shape = z.looseObject({
  /** This server's node identity hash: what other servers put in Trusted Nodes. */
  nodeIdentity: z.string().nullable().catch(null),
  /**
   * `exportId` → number of the identity file in /data/tunnel/exports. Never
   * removed or reused, so a service keeps its address when it is removed and
   * shared again.
   */
  identities: z.record(z.string(), z.number()).catch(() => ({})),
  /** Keyed by `exportId`. A record, not an array: merge unions arrays. */
  exports: z
    .record(z.string(), exportShape.optional().catch(undefined))
    .catch(() => ({})),
  /** Keyed by the remote service's address. */
  remotes: z
    .record(z.string(), remoteShape.optional().catch(undefined))
    .catch(() => ({})),
  trustedNodes: z.array(nodeShape.optional().catch(undefined)).catch([]),
  peers: z.array(peerShape.optional().catch(undefined)).catch([]),
  /** Learn connectable interfaces announced on the network. */
  discovery: z.boolean().catch(false),
  /** How many discovered interfaces to keep connected; 0 = only list them. */
  autoconnect: z.number().catch(2),
})

export type Store = z.infer<typeof shape>
export type Export = z.infer<typeof exportShape>
export type Remote = z.infer<typeof remoteShape>
export type TrustedNode = z.infer<typeof nodeShape>
export type Peer = z.infer<typeof peerShape>

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: './store.json' },
  shape,
)

export const exportId = (
  e: Pick<Export, 'packageId' | 'hostId' | 'internalPort' | 'ssl'>,
) => `${e.packageId}/${e.hostId}/${e.internalPort}/${e.ssl ? 'ssl' : 'plain'}`

/** The entries that parsed. */
export function present<T>(
  record: Record<string, T | undefined> | null | undefined,
) {
  return Object.fromEntries(
    Object.entries(record ?? {}).filter((e): e is [string, T] => !!e[1]),
  )
}

export const defined = <T>(list: (T | undefined)[] | null | undefined) =>
  (list ?? []).filter((x): x is T => !!x)

/**
 * Replaces whole fields: `merge` cannot remove a record entry or an array
 * item, and removing them is what these writes are for.
 */
export async function writeStore(
  effects: Parameters<typeof storeJson.write>[0],
  patch: Partial<Store>,
) {
  const store = await storeJson.read().once()
  await storeJson.write(effects, {
    nodeIdentity: null,
    identities: {},
    exports: {},
    remotes: {},
    trustedNodes: [],
    peers: [],
    discovery: false,
    autoconnect: 2,
    ...store,
    ...patch,
  })
}
