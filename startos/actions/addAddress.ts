import {
  Access,
  defined,
  exportId,
  present,
  storeJson,
  writeStore,
} from '../fileModels/store.json'
import { i18n } from '../i18n'
import { manifest } from '../manifest'
import { sdk } from '../sdk'
import { bindingState } from '../tunnel'
import { exportIdentityFile, ident, isStartOs, requireOwner } from '../utils'

const { InputSpec, Value } = sdk

type UrlPluginMetadata = {
  packageId: string
  interfaceId: string
  hostId: string
  internalPort: number
}

/** What the address can carry depends on the links between the servers. */
const speedNote = () =>
  i18n(
    'Works over internet and I2P links. Over LoRa or packet radio, only small text services are usable; web pages are too slow.',
  )

const accessDescription = () =>
  i18n(
    'Trusted servers only: just the servers listed in Trusted Nodes. Anyone: every Reticulum node that knows the address. Choose Anyone only for a service built to face the public, never for an admin page.',
  )

const inputSpec = InputSpec.of({
  urlPluginMetadata: Value.hidden<UrlPluginMetadata>(),
  access: Value.dynamicSelect(async ({ prefill }) => {
    const meta = (prefill as { urlPluginMetadata?: UrlPluginMetadata } | null)
      ?.urlPluginMetadata
    const values: Record<string, string> = {
      trusted: i18n('Trusted servers only'),
    }
    if (!isStartOs(meta?.packageId)) {
      values.anyone = i18n('Anyone on the Reticulum network')
    }
    return {
      name: i18n('Who can reach it'),
      description: isStartOs(meta?.packageId)
        ? i18n(
            'The StartOS dashboard can only be offered to your trusted servers.',
          )
        : accessDescription(),
      default: 'trusted',
      values,
    }
  }),
  ssl: Value.toggle({
    name: i18n('Use HTTPS'),
    description: i18n(
      'Forward to the service’s HTTPS port instead of plain HTTP. Reticulum already encrypts all traffic end to end, so most services are better without it.',
    ),
    default: false,
  }),
})

export const addAddress = sdk.Action.withInput(
  'add-address',

  async () => ({
    name: i18n('Add Reticulum Address'),
    description: i18n(
      'Make this interface reachable by other servers over Reticulum',
    ),
    warning: speedNote(),
    allowedStatuses: 'any',
    group: null,
    visibility: 'hidden',
    access: 'public',
  }),

  async ({ effects, prefill, caller }) => {
    const meta = (prefill as { urlPluginMetadata?: UrlPluginMetadata } | null)
      ?.urlPluginMetadata
    requireOwner(caller, meta?.packageId)
    let offerSsl = false
    if (meta?.hostId && meta.internalPort != null) {
      const binding = await bindingState(effects, {
        packageId: meta.packageId,
        hostId: meta.hostId,
        internalPort: meta.internalPort,
      }).once()
      offerSsl = !!binding && !binding.nativeSsl && binding.addSslPort !== null
    }
    return inputSpec.filter({ ssl: offerSsl }, true)
  },

  async () => null,

  async ({ effects, input, caller }) => {
    const { packageId, hostId, interfaceId, internalPort } =
      input.urlPluginMetadata
    requireOwner(caller, packageId)
    if (packageId === manifest.id) {
      throw new Error(
        i18n('Reticulum Network’s own interfaces cannot be shared this way'),
      )
    }
    const access = input.access as Access
    if (access === 'anyone' && isStartOs(packageId)) {
      throw new Error(
        i18n(
          'The StartOS dashboard can only be offered to your trusted servers.',
        ),
      )
    }

    const binding = await bindingState(effects, {
      packageId,
      hostId,
      internalPort,
    }).once()
    if (!binding?.enabled || !binding.interfaces.includes(interfaceId)) {
      throw new Error(
        i18n(
          'This interface is not available, so it cannot get a Reticulum address',
        ),
      )
    }
    const ssl =
      binding.nativeSsl || (!!input.ssl && binding.addSslPort !== null)
    const id = exportId({ packageId, hostId, internalPort, ssl })

    const store = await storeJson.read().once()
    const exports = present(store?.exports)
    if (exports[id]) {
      throw new Error(i18n('This interface already has a Reticulum address'))
    }
    // Its own identity, kept when the address is removed, so adding it again
    // brings back the same address.
    const identities = { ...(store?.identities ?? {}) }
    if (identities[id] === undefined) {
      identities[id] = Math.max(0, ...Object.values(identities)) + 1
    }
    const { address } = await ident(effects, exportIdentityFile(identities[id]))
    await writeStore(effects, {
      identities,
      exports: {
        ...exports,
        [id]: { packageId, hostId, internalPort, ssl, access, address },
      },
    })

    const noNodes =
      access === 'trusted' && defined(store?.trustedNodes).length === 0
    const next = noNodes
      ? i18n(
          'The address is ready, but no server can use it yet: add the servers that may reach it in Reticulum Network’s Trusted Nodes action. On the other server, add this address with its Remote Services action.',
        )
      : access === 'anyone'
        ? i18n(
            'Every Reticulum node that knows this address can now reach this interface. Make sure it has its own login. On the other server, add this address with its Remote Services action.',
          )
        : i18n(
            'Your trusted servers can now reach this interface. On the other server, add this address with its Remote Services action.',
          )
    return {
      version: '1',
      title: i18n('Reticulum Address Added'),
      message: `${next} ${speedNote()}`,
      result: {
        type: 'single',
        value: address,
        masked: false,
        copyable: true,
        qr: false,
        launchable: false,
      },
    }
  },
)
