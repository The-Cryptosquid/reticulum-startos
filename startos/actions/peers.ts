import { defined, storeJson, writeStore } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { peerDirectories } from '../utils'

const { InputSpec, Value, List } = sdk

const noBrackets = [
  {
    regex: '^[^\\[\\]]*$',
    description: i18n('Square brackets are not allowed'),
  },
]

const inputSpec = InputSpec.of({
  peers: Value.list(
    List.obj(
      {
        name: i18n('Peers'),
        description: i18n(
          'Reticulum nodes this server connects out to over TCP: another StartOS server, a friend’s node, or a public node from ${directories}.',
          { directories: peerDirectories },
        ),
        default: [],
      },
      {
        spec: InputSpec.of({
          name: Value.text({
            name: i18n('Name'),
            description: i18n('A label for this peer'),
            required: false,
            default: null,
            maxLength: 64,
            patterns: noBrackets,
          }),
          host: Value.text({
            name: i18n('Host'),
            description: i18n(
              'Hostname or IP address of the peer’s TCP interface',
            ),
            required: true,
            default: null,
            placeholder: 'reticulum.example.org',
            patterns: [
              {
                regex: '^[A-Za-z0-9.:\\-]+$',
                description: i18n('Must be a hostname or IP address'),
              },
            ],
          }),
          port: Value.number({
            name: i18n('Port'),
            required: true,
            default: 4242,
            min: 1,
            max: 65535,
            step: 1,
            integer: true,
          }),
          bootstrapOnly: Value.toggle({
            name: i18n('Bootstrap only'),
            description: i18n(
              'Use this peer only to find others: Reticulum disconnects it once Interface Discovery has connected enough nearby nodes. The Reticulum manual recommends this for public nodes, so the network does not lean on a few big ones.',
            ),
            default: false,
          }),
          networkName: Value.text({
            name: i18n('Network name'),
            description: i18n(
              'Only if the peer uses a private network name (Interface Access Code). Leave empty otherwise.',
            ),
            required: false,
            default: null,
            maxLength: 128,
            patterns: noBrackets,
          }),
          passphrase: Value.text({
            name: i18n('Passphrase'),
            description: i18n(
              'Only if the peer uses a network passphrase. Leave empty otherwise.',
            ),
            required: false,
            default: null,
            masked: true,
            maxLength: 128,
            patterns: noBrackets,
          }),
        }),
        displayAs: '{{name}} {{host}}:{{port}}',
        uniqueBy: { all: ['host', 'port'] },
      },
    ),
  ),
})

export const peers = sdk.Action.withInput(
  'peers',

  async () => ({
    name: i18n('Peers'),
    description: i18n(
      'Choose the Reticulum nodes this server connects to. Reticulum restarts to apply changes.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Network'),
    visibility: 'enabled',
  }),

  inputSpec,

  async () => ({
    peers: defined(await storeJson.read((s) => s.peers).once()).map((p) => ({
      name: p.name || null,
      host: p.host,
      port: p.port,
      bootstrapOnly: p.bootstrapOnly,
      networkName: p.networkName,
      passphrase: p.passphrase,
    })),
  }),

  // main.ts reads these reactively: writing them rewrites rnsd's config and
  // restarts it.
  async ({ effects, input }) => {
    await writeStore(effects, {
      peers: input.peers.map((p) => ({
        name: p.name?.trim() ?? '',
        host: p.host.trim(),
        port: p.port,
        bootstrapOnly: p.bootstrapOnly,
        networkName: p.networkName?.trim() || null,
        passphrase: p.passphrase || null,
      })),
    })
    return null
  },
)
