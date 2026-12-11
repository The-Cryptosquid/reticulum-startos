import { storeJson, writeStore } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

const inputSpec = InputSpec.of({
  discovery: Value.toggle({
    name: i18n('Discover interfaces'),
    description: i18n(
      'On: Reticulum listens for nodes that announce themselves as connectable, over the links it already has, and can connect to them. Good for staying connected when a peer goes away, and for finding nodes near you. Off (default): this server connects only to the peers you list. Good for a private network between servers you know.',
    ),
    default: false,
  }),
  autoconnect: Value.number({
    name: i18n('Keep connected'),
    description: i18n(
      'How many discovered nodes to keep connected. 2 or 3 is plenty: more uses other people’s nodes without making this server more reachable. 0 only lists them in the log.',
    ),
    required: true,
    default: 2,
    min: 0,
    max: 3,
    step: 1,
    integer: true,
  }),
})

export const interfaceDiscovery = sdk.Action.withInput(
  'interface-discovery',

  async () => ({
    name: i18n('Interface Discovery'),
    description: i18n(
      'Let Reticulum find and connect to other nodes by itself. Reticulum restarts to apply changes.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Network'),
    visibility: 'enabled',
  }),

  inputSpec,

  async () => {
    const store = await storeJson.read().once()
    return {
      discovery: store?.discovery ?? false,
      autoconnect: store?.autoconnect ?? 2,
    }
  },

  async ({ effects, input }) => {
    await writeStore(effects, {
      discovery: input.discovery,
      autoconnect: input.autoconnect,
    })
    return null
  },
)
