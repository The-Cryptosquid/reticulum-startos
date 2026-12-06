import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { configSubpath } from '../utils'

export const current = VersionInfo.of({
  version: '1.6.2:0',
  releaseNotes: {
    en_US: `Updated Reticulum to 1.6.2.

- Network stamps are now fully enforced, and all stamp types share one format. The older stamp format is still accepted for now.
- Repeated local announces are now throttled and deduplicated.
- Faster Link packet handling.
- Fixes a possible race condition when starting resource transfers.

[Full release notes](https://github.com/markqvist/Reticulum/releases/tag/1.6.2)`,
    es_ES: `Reticulum actualizado a 1.6.2.

- Los sellos de red (stamps) se exigen ahora por completo, y todos los tipos de sello comparten un mismo formato. Por ahora se sigue aceptando el formato antiguo.
- Los anuncios locales repetidos se limitan y se deduplican.
- Gestión más rápida de los paquetes de enlace (Link).
- Corrige una posible condición de carrera al iniciar transferencias de recursos.

[Notas de la versión completas](https://github.com/markqvist/Reticulum/releases/tag/1.6.2)`,
    de_DE: `Reticulum auf 1.6.2 aktualisiert.

- Netzwerk-Stamps werden jetzt vollständig durchgesetzt, und alle Stamp-Typen nutzen ein gemeinsames Format. Das ältere Format wird vorerst weiter akzeptiert.
- Wiederholte lokale Announces werden jetzt gedrosselt und dedupliziert.
- Schnellere Verarbeitung von Link-Paketen.
- Behebt eine mögliche Race Condition beim Start von Ressourcenübertragungen.

[Vollständige Versionshinweise](https://github.com/markqvist/Reticulum/releases/tag/1.6.2)`,
    pl_PL: `Zaktualizowano Reticulum do wersji 1.6.2.

- Znaczniki sieciowe (stamps) są teraz w pełni wymagane, a wszystkie ich typy korzystają ze wspólnego formatu. Starszy format jest na razie nadal akceptowany.
- Powtarzające się lokalne ogłoszenia są teraz ograniczane i deduplikowane.
- Szybsza obsługa pakietów połączeń (Link).
- Naprawiono możliwy wyścig przy rozpoczynaniu transferów zasobów.

[Pełne informacje o wydaniu](https://github.com/markqvist/Reticulum/releases/tag/1.6.2)`,
    fr_FR: `Reticulum mis à jour vers la version 1.6.2.

- Les tampons réseau (stamps) sont désormais pleinement exigés, et tous les types de tampons partagent un même format. L'ancien format reste accepté pour l'instant.
- Les annonces locales répétées sont désormais limitées et dédupliquées.
- Traitement plus rapide des paquets de liaison (Link).
- Corrige une possible situation de concurrence au démarrage des transferts de ressources.

[Notes de version complètes](https://github.com/markqvist/Reticulum/releases/tag/1.6.2)`,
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
