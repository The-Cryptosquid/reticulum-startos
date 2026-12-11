# Reticulum Network

## Documentation

- [Reticulum Manual](https://reticulum.network/manual/) — the upstream manual: concepts, configuration reference, interface types and the bundled utilities.
- [Bootstrapping Connectivity](https://reticulum.network/manual/gettingstartedfast.html#bootstrapping-connectivity) — how Reticulum recommends finding peers.
- Interface directories: [directory.rns.recipes](https://directory.rns.recipes/) and [rmap.world](https://rmap.world/).

## What you get on StartOS

Your server runs `rnsd`, the Reticulum daemon, as a transport node. It routes traffic for other Reticulum nodes, and it is your server's Reticulum hub:

- **TCP Interface** — the address other Reticulum nodes and apps use to connect to your node, on port 4242.
- **Peers and discovery** — choose the nodes your server connects to, and let Reticulum find more by itself.
- **Reticulum apps on this server** — RRC Hub and Nomad Network can connect through Reticulum Network and use all of its connections.
- **Services between servers** — give any service a Reticulum address, so your other servers, or a friend's, reach it over Reticulum alone. Nothing else is needed between the servers: no open router port, no VPN, no internet path if Reticulum has another way.

Your node's identities, its configuration and the network data it learns are stored on the server and included in backups.

## Getting set up

1. Start the service and wait for the **Reticulum Network** health check to report that Reticulum is running and accepting connections.
2. Connect it to other Reticulum nodes, in one or both ways:
   - **Peers** (in Actions): add the nodes your server connects to, by host and port. For another StartOS server, use the address of its **TCP Interface**. For a public node from the directories above, turn on **Bootstrap only**.
   - **Interface Discovery** (in Actions): let Reticulum find nodes near you and keep 2 or 3 of them connected. The form explains when to leave it off.
3. To let devices and other nodes connect in, open the **TCP Interface** and copy the address they should use. In a Reticulum config file that looks like:

   ```
   [[My StartOS Node]]
     type = TCPClientInterface
     enabled = yes
     target_host = <host from the TCP Interface>
     target_port = 4242
   ```

   Apps such as Sideband and MeshChat have a setting for adding a TCP interface with the same host and port.

## Sharing a service with another server

Both servers need Reticulum Network, connected to each other through Reticulum: as peers, or through any nodes between them.

1. **On the server that uses the service:** run **Node Info** and copy its identity.
2. **On the server with the service:** run **Trusted Nodes** and add that identity, with a name to remember it by.
3. **Still there:** open the service's interface page, choose **Add Reticulum Address**, and keep **Trusted servers only**. Copy the address it shows.
4. **Back on the first server:** run **Remote Services** and add the address, with a name. Choose **Web page** for something you open in a browser, **Other** for an app.
5. The service now appears among Reticulum Network's interfaces on the first server. Open it like any other service there.

Choose **Anyone on the Reticulum network** only for a service built to face the public, never for an admin page: then any Reticulum node that learns the address can reach it. The StartOS dashboard can only be shared with trusted servers.

On the server that uses remote services, **Remote Services Status** checks each one: whether it can be reached right now, and whether the way there is fast enough for web pages.

**Shared Services** lists everything you share and who can reach it. To stop sharing, remove the address on the service's interface page; added again later, it gets the same address back.

## Using Reticulum

Once peers are connected, your node forwards announces, path requests and traffic between them. There is nothing to manage day to day.

Shared services are as fast as the Reticulum links between the servers. Over internet or I2P links, web pages work well. Over LoRa or packet radio, links carry a few kilobits per second: fine for Reticulum's own apps and small text services, too slow for web pages. A service that loaded fine yesterday can be slow today if the internet link went down and Reticulum is using radio instead: **Remote Services Status** tells you which.
