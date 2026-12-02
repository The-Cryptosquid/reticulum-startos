# Reticulum

## Documentation

- [Reticulum Manual](https://reticulum.network/manual/) — the upstream manual: concepts, configuration reference, interface types and the bundled utilities.

## What you get on StartOS

Your server runs `rnsd`, the Reticulum daemon, as a transport node. It routes traffic for other Reticulum nodes.

- **TCP Interface** — the address other Reticulum nodes and apps use to connect to your node, on port 4242.

Your node's identity, its configuration and the network data it learns are stored on the server and included in backups.

## Getting set up

1. Start the service and wait for the **Reticulum Network** health check to report that Reticulum is running and accepting connections.
2. Open the **TCP Interface** and copy the address you want peers to use.
3. On each device or node that should connect to yours, add a TCP client interface pointing at that host and port. In a Reticulum config file that looks like:

   ```
   [[My StartOS Node]]
     type = TCPClientInterface
     enabled = yes
     target_host = <host from the TCP Interface>
     target_port = 4242
   ```

   Apps such as Sideband and MeshChat have a setting for adding a TCP interface with the same host and port.

## Using Reticulum

Once peers are connected, your node forwards announces, path requests and traffic between them. There is nothing to manage day to day.
