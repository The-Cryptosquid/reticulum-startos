import { defined, present, storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { liveExports } from '../tunnel'

export const sharedServices = sdk.Action.withoutInput(
  'shared-services',

  async () => ({
    name: i18n('Shared Services'),
    description: i18n(
      'Review every service you share over Reticulum and who can reach it',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: i18n('Services'),
    visibility: 'enabled',
  }),

  async ({ effects }) => {
    const live = await liveExports(effects, 'once')
    const store = await storeJson.read().once()
    const stored = present(store?.exports)
    const liveIds = new Set(live.map((x) => x.id))
    const label = (access: string) =>
      access === 'anyone'
        ? i18n('Anyone on the Reticulum network')
        : i18n('Trusted servers only')
    const rows = Object.entries(stored).map(([id, e]) => ({
      name: `${e.packageId} (${e.hostId})`,
      value: liveIds.has(id)
        ? e.address
        : i18n('Paused: the interface is not available right now'),
      description: label(e.access),
    }))
    return {
      version: '1',
      title: i18n('Shared Services'),
      message: rows.length
        ? i18n(
            '${nodes} trusted node(s). Remove an address or change its access from the service’s interface page.',
            { nodes: defined(store?.trustedNodes).length },
          )
        : i18n(
            'Nothing is shared. To share a service, open its interface page and add a Reticulum address.',
          ),
      result: {
        type: 'group',
        value: rows.map((r) => ({
          type: 'single' as const,
          name: r.name,
          description: r.description,
          value: r.value,
          masked: false,
          copyable: true,
          qr: false,
          launchable: false,
        })),
      },
    }
  },
)
