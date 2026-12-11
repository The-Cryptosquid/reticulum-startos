import { actions } from '../actions'
import { restoreInit } from '../backups'
import { dependencies } from '../dependencies'
import { setInterfaces } from '../interfaces'
import { exportUrls, registerUrlPlugin } from '../plugin/url'
import { sdk } from '../sdk'
import { versionGraph } from '../versions'
import { nodeIdentity } from './nodeIdentity'

export const init = sdk.setupInit(
  restoreInit,
  versionGraph,
  nodeIdentity,
  setInterfaces,
  actions,
  dependencies,
  registerUrlPlugin,
  exportUrls,
)

export const uninit = sdk.setupUninit(versionGraph)
