import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { configSubpath } from '../utils'

export const current = VersionInfo.of({
  version: '1.6.2:1',
  releaseNotes: {
    en_US: `Packaging update; Reticulum itself stays at 1.6.2.

- Requires StartOS 0.4.3 or later
- Port 4242 now accepts TCP only; it no longer opens UDP
- Stopping the service no longer waits for a health check in progress`,
    es_ES: `Actualización del paquete; Reticulum sigue en la versión 1.6.2.

- Requiere StartOS 0.4.3 o posterior
- El puerto 4242 ahora solo acepta TCP; ya no abre UDP
- Detener el servicio ya no espera a que termine una comprobación de estado en curso`,
    de_DE: `Paketaktualisierung; Reticulum selbst bleibt bei 1.6.2.

- Erfordert StartOS 0.4.3 oder neuer
- Port 4242 nimmt nur noch TCP an und öffnet kein UDP mehr
- Das Stoppen des Dienstes wartet nicht mehr auf eine laufende Zustandsprüfung`,
    pl_PL: `Aktualizacja pakietu; sam Reticulum pozostaje w wersji 1.6.2.

- Wymaga StartOS 0.4.3 lub nowszego
- Port 4242 przyjmuje teraz tylko TCP i nie otwiera już UDP
- Zatrzymanie usługi nie czeka już na trwające sprawdzanie stanu`,
    fr_FR: `Mise à jour du paquet ; Reticulum reste en version 1.6.2.

- Nécessite StartOS 0.4.3 ou version ultérieure
- Le port 4242 n'accepte plus que le TCP et n'ouvre plus d'UDP
- L'arrêt du service n'attend plus la fin d'une vérification d'état en cours`,
  },
  migrations: {
    up: async ({ effects }) => {
      // Releases up to 1.1.4:0 wrote a TCP Server Interface bound to 0.0.0.0,
      // which accepts IPv4 only. Rebind it to `::` so it also listens on IPv6.
      const config = await sdk.volumes.main
        .readFile(configSubpath, 'utf8')
        .then(String)
        .catch(() => null)
      if (config === null) return

      const lines = config.split('\n')
      const start = lines.findIndex((l) =>
        /^\s*\[\[TCP Server Interface\]\]\s*$/.test(l),
      )
      if (start === -1) return
      let end = lines.findIndex((l, i) => i > start && /^\s*\[/.test(l))
      if (end === -1) end = lines.length

      const section = lines.slice(start + 1, end)
      const ipIndex = section.findIndex((l) =>
        /^\s*listen_ip\s*=\s*0\.0\.0\.0\s*$/.test(l),
      )
      if (ipIndex === -1) return

      const indent = section[ipIndex].match(/^\s*/)![0]
      const replacement = [`${indent}listen_ip = ::`]
      if (!section.some((l) => /^\s*prefer_ipv6\s*=/.test(l))) {
        replacement.push(`${indent}prefer_ipv6 = Yes`)
      }
      section.splice(ipIndex, 1, ...replacement)

      await sdk.volumes.main.writeFile(
        configSubpath,
        [...lines.slice(0, start + 1), ...section, ...lines.slice(end)].join(
          '\n',
        ),
      )
    },
    down: IMPOSSIBLE,
  },
})
