import { present, storeJson, writeStore } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { normalizeHash, remotePortBase } from '../utils'

const { InputSpec, Value, List } = sdk

const inputSpec = InputSpec.of({
  remotes: Value.list(
    List.obj(
      {
        name: i18n('Remote services'),
        description: i18n(
          'Services other servers share over Reticulum. Each one appears as an interface of Reticulum Network, opened like any other service on this server. Remote Services Status shows whether each can be reached, and how fast.',
        ),
        default: [],
      },
      {
        spec: InputSpec.of({
          label: Value.text({
            name: i18n('Name'),
            description: i18n(
              'What to call it here, such as "Alice’s Nextcloud"',
            ),
            required: true,
            default: null,
            maxLength: 64,
          }),
          address: Value.text({
            name: i18n('Reticulum address'),
            description: i18n(
              'The 32-character address shown on the service’s interface page on the other server',
            ),
            required: true,
            default: null,
            placeholder: 'ad8ef24a4d4d596f976e04bdc0c23433',
            patterns: [
              {
                regex: '^\\s*<?[0-9A-Fa-f]{32}>?\\s*$',
                description: i18n('Must be 32 hexadecimal characters'),
              },
            ],
          }),
          kind: Value.select({
            name: i18n('Kind'),
            description: i18n(
              'Web page: opens in a browser, with HTTPS from this server. Other: passed through as it is, for apps and other protocols.',
            ),
            default: 'ui',
            values: {
              ui: i18n('Web page'),
              api: i18n('Other'),
            },
          }),
        }),
        displayAs: '{{label}}',
        uniqueBy: 'address',
      },
    ),
  ),
})

export const remoteServices = sdk.Action.withInput(
  'remote-services',

  async () => ({
    name: i18n('Remote Services'),
    description: i18n(
      'Reach services that other servers share over Reticulum, from this server',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Services'),
    visibility: 'enabled',
  }),

  inputSpec,

  async () => {
    const remotes = present(await storeJson.read((s) => s.remotes).once())
    return {
      remotes: Object.values(remotes).map((r) => ({
        label: r.label,
        address: r.address,
        kind: r.kind,
      })),
    }
  },

  async ({ effects, input }) => {
    const old = present(await storeJson.read((s) => s.remotes).once())
    const used = new Set(Object.values(old).map((r) => r.port))
    const remotes: Record<string, (typeof old)[string]> = {}
    for (const r of input.remotes) {
      const address = normalizeHash(r.address)
      if (!address) continue // the pattern already refused it
      // A service keeps its port, and so its interface and addresses here.
      let port = old[address]?.port
      if (port === undefined) {
        port = remotePortBase
        while (used.has(port)) port++
        used.add(port)
      }
      remotes[address] = {
        label: r.label.trim(),
        address,
        port,
        kind: r.kind as 'ui' | 'api',
      }
    }
    await writeStore(effects, { remotes })
    return null
  },
)
