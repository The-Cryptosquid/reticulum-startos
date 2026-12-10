import { i18n } from './i18n'
import { sdk } from './sdk'
import { tcpPort } from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const peerMulti = sdk.MultiHost.of(effects, 'peer-multi')
  const peerMultiOrigin = await peerMulti.bindPort(tcpPort, {
    protocol: null,
    transport: ['tcp'],
    preferredExternalPort: tcpPort,
    addSsl: null,
    secure: { ssl: false },
  })
  const peer = sdk.createInterface(effects, {
    name: i18n('TCP Interface'),
    id: 'peer',
    description: i18n(
      'TCP interface for connecting other Reticulum nodes to this instance',
    ),
    type: 'p2p',
    masked: false,
    schemeOverride: null,
    username: null,
    path: '',
    query: {},
  })

  const peerReceipt = await peerMultiOrigin.export([peer])

  return [peerReceipt]
})
