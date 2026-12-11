import { defined, storeJson, writeStore } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { normalizeHash } from '../utils'

const { InputSpec, Value } = sdk

const inputSpec = InputSpec.of({
  nodes: Value.textarea({
    name: i18n('Trusted nodes'),
    description: i18n(
      'One server per line: the identity its Node Info action shows, optionally followed by a name, such as "8f0487bddfd2c347dcd28226a57b0ae3 Alice’s server". A server proves its identity with a signature on every connection, so an identity here cannot be faked.',
    ),
    required: false,
    default: null,
    minRows: 4,
  }),
})

export const trustedNodes = sdk.Action.withInput(
  'trusted-nodes',

  async () => ({
    name: i18n('Trusted Nodes'),
    description: i18n(
      'The servers that may reach services you share with "Trusted servers only" access',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Services'),
    visibility: 'enabled',
  }),

  inputSpec,

  async () => {
    const nodes = defined(await storeJson.read((s) => s.trustedNodes).once())
    const text = nodes
      .map((n) => `${n.identity}${n.label ? ` ${n.label}` : ''}`)
      .join('\n')
    return { nodes: text || null }
  },

  async ({ effects, input }) => {
    const nodes = []
    const seen = new Set<string>()
    for (const raw of (input.nodes ?? '').split('\n')) {
      const line = raw.trim()
      if (!line) continue
      const [first, ...rest] = line.split(/\s+/)
      const identity = normalizeHash(first)
      if (!identity) {
        throw new Error(
          i18n(
            'Not a Reticulum identity: "${text}". Use the 32-character identity the other server’s Node Info action shows.',
            { text: first },
          ),
        )
      }
      if (seen.has(identity)) continue
      seen.add(identity)
      nodes.push({ identity, label: rest.join(' ') })
    }
    await writeStore(effects, { trustedNodes: nodes })
    return null
  },
)
