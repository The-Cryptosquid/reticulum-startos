import { storeJson, writeStore } from '../fileModels/store.json'
import { sdk } from '../sdk'
import { ident, nodeIdentityFile } from '../utils'

/**
 * Creates this server's node identity, if it has none, and records its hash
 * for Node Info. The tunnel identifies with it to other servers.
 */
export const nodeIdentity = sdk.setupOnInit(async (effects) => {
  const { identity } = await ident(effects, nodeIdentityFile)
  if ((await storeJson.read((s) => s.nodeIdentity).once()) !== identity) {
    await writeStore(effects, { nodeIdentity: identity })
  }
})
