import {
  Access,
  present,
  storeJson,
  writeStore,
} from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { isStartOs, requireOwner } from '../utils'
import { AddressInfo, urlMetadata } from './removeAddress'

const { InputSpec, Value } = sdk

const inputSpec = InputSpec.of({
  urlPluginMetadata: urlMetadata,
  access: Value.select({
    name: i18n('Who can reach it'),
    description: i18n(
      'Trusted servers only: just the servers listed in Trusted Nodes. Anyone: every Reticulum node that knows the address. Choose Anyone only for a service built to face the public, never for an admin page.',
    ),
    default: 'trusted',
    values: {
      trusted: i18n('Trusted servers only'),
      anyone: i18n('Anyone on the Reticulum network'),
    },
  }),
})

export const setAccess = sdk.Action.withInput(
  'set-access',

  async () => ({
    name: i18n('Change Access'),
    description: i18n('Choose who can reach this Reticulum address'),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'hidden',
    access: 'public',
  }),

  inputSpec,

  async () => null,

  async ({ effects, input, caller }) => {
    const meta = input.urlPluginMetadata
    requireOwner(caller, meta.packageId)
    const access = input.access as Access
    if (access === 'anyone' && isStartOs(meta.packageId)) {
      throw new Error(
        i18n(
          'The StartOS dashboard can only be offered to your trusted servers.',
        ),
      )
    }
    const id = (meta.info as AddressInfo | null)?.exportId
    const exports = present(await storeJson.read((s) => s.exports).once())
    if (!id || !exports[id] || exports[id].packageId !== meta.packageId) {
      throw new Error(i18n('This Reticulum address no longer exists'))
    }
    exports[id] = { ...exports[id], access }
    await writeStore(effects, { exports })
    return null
  },
)
