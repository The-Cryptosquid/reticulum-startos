import { addAddress } from '../actions/addAddress'
import { AddressInfo, removeAddress } from '../actions/removeAddress'
import { setAccess } from '../actions/setAccess'
import { liveExports } from '../tunnel'
import { sdk } from '../sdk'

/** Puts "Add Reticulum Address" on every service interface in StartOS. */
export const registerUrlPlugin = sdk.setupOnInit(async (effects) =>
  sdk.plugin.url.register(effects, { tableAction: addAddress }),
)

/**
 * Lists each shared service's Reticulum address on its interface, beside the
 * LAN and Tor ones. It has no port: another server's Remote Services action
 * takes the address alone.
 */
export const exportUrls = sdk.plugin.url.setupExportedUrls(
  async ({ effects }) => {
    for (const x of await liveExports(effects, 'const')) {
      const info: AddressInfo = { exportId: x.id }
      await sdk.plugin.url
        .exportUrl(effects, {
          hostnameInfo: {
            packageId: x.export.packageId,
            hostId: x.export.hostId,
            internalPort: x.export.internalPort,
            ssl: x.export.ssl,
            public: x.export.access === 'anyone',
            hostname: x.export.address,
            port: null,
            info,
          },
          removeAction: removeAddress,
          overflowActions: [setAccess],
        })
        .catch((e) => console.error(`Failed to export ${x.id}`, e))
    }
  },
)
