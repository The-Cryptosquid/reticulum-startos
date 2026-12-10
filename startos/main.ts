import { i18n } from './i18n'
import { sdk } from './sdk'
import { tcpPort } from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Reticulum daemon'))

  return sdk.Daemons.of(effects).addDaemon('primary', {
    subcontainer: sdk.SubContainer.of(
      effects,
      { imageId: 'reticulum' },
      sdk.Mounts.of().mountVolume({
        volume: sdk.volumes.main,
        subpath: null,
        mountpoint: '/data',
        readonly: false,
      }),
      'reticulum-sub',
    ),
    exec: { command: ['/usr/local/bin/entrypoint.sh'] },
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
    requires: [],
  })
})
