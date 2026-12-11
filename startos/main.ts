import { Daemons } from '@start9labs/start-sdk'
import { defined, present, storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { manifest } from './manifest'
import { sdk } from './sdk'
import { liveExports, trustedIdentities, tunnelSpec } from './tunnel'
import { mainMounts, tcpPort, tunnelStatusPort } from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Reticulum daemon'))

  // The reconciler restarts only what changed: peering restarts rnsd, while
  // sharing or connecting a service restarts the tunnel alone.
  return sdk.Daemons.dynamic(effects, async ({ effects }) => {
    const store = await storeJson.read().const(effects)
    const peering = JSON.stringify({
      peers: defined(store?.peers),
      discovery: store?.discovery ?? false,
      autoconnect: store?.autoconnect ?? 2,
    })
    const exports = await liveExports(effects, 'const')
    const remotes = Object.values(present(store?.remotes))

    let daemons: Daemons<typeof manifest, string> = sdk.Daemons.of(effects)
      // Writes the default config on first start, then the package's peers and
      // discovery setting; everything else in the file stays the user's.
      .addOneshot('peering', {
        subcontainer: sdk.SubContainer.of(
          effects,
          { imageId: 'reticulum' },
          mainMounts(),
          'peering',
        ),
        exec: {
          command: ['rns-config', '/data/reticulum/config', peering],
        },
        requires: [],
      })
      .addDaemon('primary', {
        subcontainer: sdk.SubContainer.of(
          effects,
          { imageId: 'reticulum' },
          mainMounts(),
          'reticulum-sub',
        ),
        exec: { command: ['/usr/local/bin/entrypoint.sh'] },
        // rnsd reads its config only at start.
        uses: peering,
        ready: {
          display: i18n('Reticulum Network'),
          fn: () =>
            sdk.healthCheck.checkPortListening(effects, tcpPort, {
              successMessage: i18n(
                'Reticulum is running and accepting connections',
              ),
              errorMessage: i18n('Reticulum TCP interface is not ready'),
            }),
        },
        requires: ['peering'],
      })

    if (exports.length === 0 && remotes.length === 0) return daemons

    // Attaches to rnsd as a shared-instance client, so it uses all of rnsd's
    // links. It never starts a Reticulum instance of its own.
    return daemons.addDaemon('tunnel' as never, {
      subcontainer: sdk.SubContainer.of(
        effects,
        { imageId: 'reticulum' },
        mainMounts(),
        'tunnel',
      ),
      exec: {
        command: [
          'rns-tunnel',
          'serve',
          tunnelSpec(exports, remotes, trustedIdentities(store?.trustedNodes)),
        ],
      },
      ready: {
        display: i18n('Shared and remote services'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, tunnelStatusPort, {
            successMessage: i18n(
              '${shared} shared, ${remote} remote service(s) connected through Reticulum',
              { shared: exports.length, remote: remotes.length },
            ),
            errorMessage: i18n('The service tunnel is not running'),
          }),
      },
      requires: ['primary'],
    })
  })
})
