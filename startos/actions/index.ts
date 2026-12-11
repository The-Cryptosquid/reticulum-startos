import { sdk } from '../sdk'
import { addAddress } from './addAddress'
import { interfaceDiscovery } from './interfaceDiscovery'
import { nodeInfo } from './nodeInfo'
import { peers } from './peers'
import { remoteServices } from './remoteServices'
import { remoteServicesStatus } from './remoteServicesStatus'
import { removeAddress } from './removeAddress'
import { setAccess } from './setAccess'
import { sharedServices } from './sharedServices'
import { trustedNodes } from './trustedNodes'

export const actions = sdk.Actions.of()
  .addAction(nodeInfo)
  .addAction(peers)
  .addAction(interfaceDiscovery)
  .addAction(remoteServices)
  .addAction(remoteServicesStatus)
  .addAction(sharedServices)
  .addAction(trustedNodes)
  .addAction(addAddress)
  .addAction(removeAddress)
  .addAction(setAccess)
