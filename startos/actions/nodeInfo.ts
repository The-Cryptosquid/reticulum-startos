import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

export const nodeInfo = sdk.Action.withoutInput(
  'node-info',

  async () => ({
    name: i18n('Node Info'),
    description: i18n(
      'Show this server’s Reticulum identity, which other servers add to their Trusted Nodes',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Network'),
    visibility: 'enabled',
  }),

  async () => {
    const identity = await storeJson.read((s) => s.nodeIdentity).once()
    if (!identity) throw new Error(i18n('The node identity is not ready yet'))
    return {
      version: '1',
      title: i18n('Node Info'),
      message: i18n(
        'To use a service another server shares with “Trusted servers only”, send its owner this identity: they add it in their Trusted Nodes action. It identifies this server only to the servers it connects to.',
      ),
      result: {
        type: 'single',
        value: identity,
        masked: false,
        copyable: true,
        qr: false,
        launchable: false,
      },
    }
  },
)
