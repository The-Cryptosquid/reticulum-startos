import { present, storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { configDir, mainMounts } from '../utils'

/** One line of `rns-tunnel status` (see docker/rns-tunnel). */
type Check = {
  address: string
  reachable: boolean
  speed?: 'radio' | 'slow' | 'fast' | null
  detail?: string
}

export const remoteServicesStatus = sdk.Action.withoutInput(
  'remote-services-status',

  async () => ({
    name: i18n('Remote Services Status'),
    description: i18n(
      'Check each remote service now: whether it can be reached, and whether the way there is fast enough for web pages',
    ),
    warning: null,
    // It asks the running rnsd for paths and opens a short test link to each.
    allowedStatuses: 'only-running',
    group: i18n('Services'),
    visibility: 'enabled',
  }),

  async ({ effects }) => {
    const remotes = Object.values(
      present(await storeJson.read((s) => s.remotes).once()),
    )
    if (remotes.length === 0) {
      return {
        version: '1',
        title: i18n('Remote Services Status'),
        message: i18n(
          'No remote services yet. Add one with the Remote Services action.',
        ),
        result: null,
      }
    }
    const checks: Check[] = await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'reticulum' },
      mainMounts(),
      'status',
      async (sub) => {
        const res = await sub.execFail([
          'rns-tunnel',
          'status',
          JSON.stringify({
            configdir: configDir,
            addresses: remotes.map((r) => r.address),
          }),
        ])
        return JSON.parse(String(res.stdout))
      },
    )
    const verdict = (c: Check | undefined) => {
      if (!c?.reachable) return i18n('Not reachable right now')
      if (c.speed === 'radio')
        return i18n(
          'Reachable over a radio-speed link: only small text services are usable; web pages are too slow',
        )
      if (c.speed === 'slow')
        return i18n('Reachable over a slow route: web pages may be very slow')
      return i18n('Reachable, fast enough for web pages')
    }
    return {
      version: '1',
      title: i18n('Remote Services Status'),
      message: i18n(
        'An estimate from this moment: Reticulum reports the speed of the first link, and the round trip reveals a slow link further along. Routes change when links come and go.',
      ),
      result: {
        type: 'group',
        value: remotes.map((r) => {
          const c = checks.find((x) => x.address === r.address)
          return {
            type: 'single' as const,
            name: r.label || r.address,
            description: c?.detail ?? null,
            value: verdict(c),
            masked: false,
            copyable: false,
            qr: false,
            launchable: false,
          }
        }),
      },
    }
  },
)
