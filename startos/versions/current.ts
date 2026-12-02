import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { configSubpath } from '../utils'

export const current = VersionInfo.of({
  version: '1.6.1:0',
  releaseNotes: {
    en_US: `Updated Reticulum to 1.6.1.

- Fixes the service failing to start.
- Much lower memory use, with known destinations, ratchets and cached announces now kept in a database. This update cannot be rolled back.
- Network stamps are now generated and sent by default to protect against spam. Expect extra CPU load for a while on first start while stamps are generated.
- Faster, more robust path request and announce handling, with ingress and egress limits tuned for transport nodes.
- Security: fixes a decompression bomb that let a remote peer crash the daemon by exhausting its memory.
- The TCP interface now also accepts connections over IPv6.

[Full release notes](https://github.com/markqvist/Reticulum/releases)`,
    es_ES: `Reticulum actualizado a 1.6.1.

- Corrige el fallo que impedía iniciar el servicio.
- Uso de memoria mucho menor: los destinos conocidos, los ratchets y los anuncios en caché se guardan ahora en una base de datos. Esta actualización no se puede revertir.
- Los sellos de red (stamps) se generan y envían ahora de forma predeterminada para proteger contra el spam. Habrá una carga de CPU adicional durante un tiempo en el primer arranque mientras se generan.
- Gestión más rápida y robusta de solicitudes de ruta y anuncios, con límites de entrada y salida ajustados para nodos de transporte.
- Seguridad: corrige una bomba de descompresión que permitía a un par remoto bloquear el demonio agotando su memoria.
- La interfaz TCP acepta ahora también conexiones por IPv6.

[Notas de la versión completas](https://github.com/markqvist/Reticulum/releases)`,
    de_DE: `Reticulum auf 1.6.1 aktualisiert.

- Behebt, dass der Dienst nicht startete.
- Deutlich geringerer Speicherverbrauch: bekannte Ziele, Ratchets und zwischengespeicherte Announces liegen jetzt in einer Datenbank. Dieses Update lässt sich nicht rückgängig machen.
- Netzwerk-Stamps werden jetzt standardmäßig erzeugt und gesendet, um vor Spam zu schützen. Beim ersten Start ist für eine Weile mit zusätzlicher CPU-Last zu rechnen, während die Stamps erzeugt werden.
- Schnellere, robustere Verarbeitung von Pfadanfragen und Announces, mit für Transportknoten abgestimmten Ein- und Ausgangslimits.
- Sicherheit: behebt eine Dekompressionsbombe, mit der ein entfernter Peer den Dienst durch Erschöpfen des Speichers zum Absturz bringen konnte.
- Die TCP-Schnittstelle nimmt jetzt auch Verbindungen über IPv6 an.

[Vollständige Versionshinweise](https://github.com/markqvist/Reticulum/releases)`,
    pl_PL: `Zaktualizowano Reticulum do wersji 1.6.1.

- Naprawiono błąd uniemożliwiający uruchomienie usługi.
- Znacznie mniejsze zużycie pamięci: znane miejsca docelowe, ratchety i zapisane ogłoszenia są teraz przechowywane w bazie danych. Tej aktualizacji nie można cofnąć.
- Znaczniki sieciowe (stamps) są teraz domyślnie generowane i wysyłane w celu ochrony przed spamem. Przy pierwszym uruchomieniu przez pewien czas wystąpi dodatkowe obciążenie procesora podczas ich generowania.
- Szybsza i bardziej niezawodna obsługa żądań ścieżek i ogłoszeń, z limitami ruchu przychodzącego i wychodzącego dostosowanymi do węzłów transportowych.
- Bezpieczeństwo: naprawiono bombę dekompresyjną, która pozwalała zdalnemu węzłowi zawiesić usługę przez wyczerpanie pamięci.
- Interfejs TCP przyjmuje teraz także połączenia przez IPv6.

[Pełne informacje o wydaniu](https://github.com/markqvist/Reticulum/releases)`,
    fr_FR: `Reticulum mis à jour vers la version 1.6.1.

- Corrige l'échec du démarrage du service.
- Consommation mémoire bien plus faible : les destinations connues, les ratchets et les annonces en cache sont désormais conservés dans une base de données. Cette mise à jour ne peut pas être annulée.
- Les tampons réseau (stamps) sont désormais générés et envoyés par défaut pour protéger contre le spam. Attendez-vous à une charge CPU supplémentaire pendant un moment au premier démarrage, le temps de les générer.
- Traitement plus rapide et plus robuste des demandes de chemin et des annonces, avec des limites d'entrée et de sortie ajustées pour les nœuds de transport.
- Sécurité : corrige une bombe de décompression qui permettait à un pair distant de faire planter le service en épuisant sa mémoire.
- L'interface TCP accepte désormais aussi les connexions en IPv6.

[Notes de version complètes](https://github.com/markqvist/Reticulum/releases)`,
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
