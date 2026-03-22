import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'reticulum',
  title: 'Reticulum',
  license: 'Reticulum License',
  packageRepo: 'https://github.com/start9labs/reticulum-startos',
  upstreamRepo: 'https://github.com/markqvist/Reticulum',
  marketingUrl: 'https://reticulum.network/',
  donationUrl: null,
  docsUrls: ['https://reticulum.network/manual/'],
  description: { short, long },
  volumes: ['main'],
  images: {
    reticulum: {
      source: {
        dockerBuild: {
          workdir: '.',
          dockerfile: 'Dockerfile',
        },
      },
      arch: ['x86_64', 'aarch64'],
    },
  },
  alerts: {
    install: null,
    update: null,
    uninstall: null,
    restore: null,
    start: null,
    stop: null,
  },
  dependencies: {},
})
