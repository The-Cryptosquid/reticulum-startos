import { T } from '@start9labs/start-sdk'
import {
  defined,
  Export,
  present,
  Remote,
  storeJson,
} from './fileModels/store.json'
import { sdk } from './sdk'
import { configDir, exportIdentityFile, nodeIdentityFile } from './utils'

/** A shared service that can be served right now. */
export type LiveExport = {
  id: string
  export: Export
  identityFile: string
  /** Where the tunnel connects: `<host>:<port>` on the StartOS bridge. */
  target: string
}

type Read = 'const' | 'once'

export type BindingState = {
  enabled: boolean
  interfaces: string[]
  nativeSsl: boolean
  addSslPort: number | null
}

export function bindingState(
  effects: T.Effects,
  opts: { packageId: string; hostId: string; internalPort: number },
) {
  return sdk.host.get(
    effects,
    { packageId: opts.packageId, hostId: opts.hostId },
    (host): BindingState | null => {
      const binding = host?.bindings[opts.internalPort]
      if (!binding) return null
      return {
        enabled: binding.enabled,
        interfaces: Object.keys(binding.interfaces),
        nativeSsl: binding.options.secure?.ssl === true,
        addSslPort: binding.options.addSsl?.preferredExternalPort ?? null,
      }
    },
  )
}

/**
 * Every stored export that can be served right now. One whose binding is gone,
 * disabled, exports no interface or has no bridge address is skipped, never
 * deleted: it resumes when the service brings the binding back.
 */
export async function liveExports(
  effects: T.Effects,
  read: Read,
): Promise<LiveExport[]> {
  const take = <A>(w: { const: () => Promise<A>; once: () => Promise<A> }) =>
    read === 'const' ? w.const() : w.once()
  const store = await take({
    const: () => storeJson.read().const(effects),
    once: () => storeJson.read().once(),
  })
  if (!store) return []
  const out: LiveExport[] = []
  for (const [id, e] of Object.entries(present(store.exports))) {
    const n = store.identities[id]
    if (n === undefined) continue
    const binding = await take(bindingState(effects, e))
    if (!binding?.enabled || binding.interfaces.length === 0) continue
    const target = await take(
      sdk.host.getBridgeAddress(effects, {
        packageId: e.packageId,
        hostId: e.hostId,
        internalPort: e.internalPort,
        ssl: e.ssl,
      }),
    )
    if (!target) continue
    out.push({ id, export: e, identityFile: exportIdentityFile(n), target })
  }
  return out
}

/** rns-tunnel's settings (see docker/rns-tunnel). */
export function tunnelSpec(
  exports: LiveExport[],
  remotes: Remote[],
  trusted: string[],
) {
  return JSON.stringify({
    configdir: configDir,
    node: nodeIdentityFile,
    trusted,
    exports: exports.map((x) => ({
      identity: x.identityFile,
      target: x.target,
      anyone: x.export.access === 'anyone',
    })),
    imports: remotes.map((r) => ({ address: r.address, port: r.port })),
  })
}

/** Trusted node identities as the tunnel checks them. */
export const trustedIdentities = (
  nodes: Parameters<typeof defined<{ identity: string }>>[0],
) => defined(nodes).map((n) => n.identity)
