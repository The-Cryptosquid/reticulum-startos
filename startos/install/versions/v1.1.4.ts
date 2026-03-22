import { VersionInfo } from '@start9labs/start-sdk'

export const v_1_1_4 = VersionInfo.of({
  version: '1.1.4:0',
  releaseNotes: {
    en_US: 'Initial release of Reticulum on StartOS',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: async ({ effects }) => {},
  },
})
