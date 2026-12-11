import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { sdk } from '../sdk'
import { configSubpath } from '../utils'

export const current = VersionInfo.of({
  version: '1.6.2:4',
  releaseNotes: {
    en_US: `Packaging update; Reticulum itself stays at 1.6.2. The package is now called Reticulum Network.

- Share any service with your other servers over Reticulum: an "Add Reticulum Address" button on every service's interface page, and a Remote Services action on the other server. Trusted servers only by default
- Remote Services Status shows whether each remote service can be reached, and whether the route is fast enough for web pages; the service log warns when a route is radio-speed
- New Peers and Interface Discovery actions to choose how this server connects to the Reticulum network
- RRC Hub and Nomad Network can connect through it
- Reticulum's own logo
- Requires StartOS 0.4.3 or later`,
    es_ES: `Actualización del paquete; Reticulum sigue en la versión 1.6.2. El paquete ahora se llama Red Reticulum.

- Comparte cualquier servicio con tus otros servidores a través de Reticulum: un botón «Añadir dirección Reticulum» en la página de la interfaz de cada servicio, y una acción Servicios remotos en el otro servidor. Solo servidores de confianza de forma predeterminada
- Estado de los servicios remotos muestra si se puede acceder a cada servicio remoto y si la ruta es lo bastante rápida para páginas web; el registro avisa cuando una ruta va a velocidad de radio
- Nuevas acciones Pares y Descubrimiento de interfaces para elegir cómo se conecta este servidor a la red Reticulum
- RRC Hub y Nomad Network pueden conectarse a través de él
- El logotipo oficial de Reticulum
- Requiere StartOS 0.4.3 o posterior`,
    de_DE: `Paketaktualisierung; Reticulum selbst bleibt bei 1.6.2. Das Paket heißt jetzt Reticulum-Netzwerk.

- Teile jeden Dienst über Reticulum mit deinen anderen Servern: eine Schaltfläche „Reticulum-Adresse hinzufügen“ auf der Schnittstellenseite jedes Dienstes und eine Aktion Entfernte Dienste auf dem anderen Server. Standardmäßig nur vertrauenswürdige Server
- Status entfernter Dienste zeigt, ob jeder entfernte Dienst erreichbar ist und ob die Route schnell genug für Webseiten ist; das Protokoll warnt, wenn eine Route nur Funkgeschwindigkeit hat
- Neue Aktionen Peers und Schnittstellenerkennung, um festzulegen, wie sich dieser Server mit dem Reticulum-Netzwerk verbindet
- RRC Hub und Nomad Network können sich darüber verbinden
- Das offizielle Reticulum-Logo
- Erfordert StartOS 0.4.3 oder neuer`,
    pl_PL: `Aktualizacja pakietu; sam Reticulum pozostaje w wersji 1.6.2. Pakiet nazywa się teraz Sieć Reticulum.

- Udostępniaj dowolną usługę innym swoim serwerom przez Reticulum: przycisk „Dodaj adres Reticulum” na stronie interfejsu każdej usługi i akcja Usługi zdalne na drugim serwerze. Domyślnie tylko zaufane serwery
- Stan usług zdalnych pokazuje, czy każda usługa zdalna jest dostępna i czy trasa jest wystarczająco szybka dla stron internetowych; dziennik ostrzega, gdy trasa ma prędkość radiową
- Nowe akcje Węzły równorzędne i Wykrywanie interfejsów do wyboru, jak ten serwer łączy się z siecią Reticulum
- RRC Hub i Nomad Network mogą łączyć się przez niego
- Oficjalne logo Reticulum
- Wymaga StartOS 0.4.3 lub nowszego`,
    fr_FR: `Mise à jour du paquet ; Reticulum reste en version 1.6.2. Le paquet s’appelle désormais Réseau Reticulum.

- Partagez n’importe quel service avec vos autres serveurs via Reticulum : un bouton « Ajouter une adresse Reticulum » sur la page d’interface de chaque service, et une action Services distants sur l’autre serveur. Serveurs de confiance uniquement par défaut
- État des services distants indique si chaque service distant est joignable et si l’itinéraire est assez rapide pour des pages web ; le journal avertit quand un itinéraire est à vitesse radio
- Nouvelles actions Pairs et Découverte d’interfaces pour choisir comment ce serveur se connecte au réseau Reticulum
- RRC Hub et Nomad Network peuvent se connecter par son intermédiaire
- Le logo officiel de Reticulum
- Nécessite StartOS 0.4.3 ou version ultérieure`,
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
