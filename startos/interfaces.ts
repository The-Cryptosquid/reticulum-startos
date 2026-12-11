import { present, storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { tcpPort } from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  // Other Reticulum nodes, and Reticulum apps on this server (RRC Hub, Nomad
  // Network), connect here. Their stable contract: host 'peer-multi', port 4242.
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
  const receipts = [await peerMultiOrigin.export([peer])]

  // One interface per service of another server, reached through Reticulum.
  // The tunnel listens on the remote's port; Reticulum encrypts the way there.
  const remotes = await storeJson.read((s) => s.remotes).const(effects)
  for (const r of Object.values(present(remotes))) {
    const id = `remote-${r.port}`
    // A web page gets StartOS's HTTPS like any web interface; anything else
    // passes through as raw TCP.
    const host = sdk.MultiHost.of(effects, id)
    const origin = await (r.kind === 'ui'
      ? host.bindPort(r.port, {
          protocol: 'http',
          preferredExternalPort: r.port,
        })
      : host.bindPort(r.port, {
          protocol: null,
          transport: ['tcp'],
          preferredExternalPort: r.port,
          addSsl: null,
          secure: { ssl: false },
        }))
    const iface = sdk.createInterface(effects, {
      name: r.label || r.address.slice(0, 8),
      id,
      description: i18n(
        'A service of another server, reached through Reticulum at ${address}',
        { address: r.address },
      ),
      type: r.kind,
      masked: false,
      schemeOverride: null,
      username: null,
      path: '',
      query: {},
    })
    receipts.push(await origin.export([iface]))
  }
  return receipts
})
