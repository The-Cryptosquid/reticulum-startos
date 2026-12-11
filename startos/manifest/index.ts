import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'reticulum',
  title: 'Reticulum Network',
  license: 'Reticulum License',
  packageRepo: 'https://github.com/The-Cryptosquid/reticulum-startos',
  upstreamRepo: 'https://github.com/markqvist/Reticulum',
  marketingUrl: 'https://reticulum.network/',
  donationUrl: null,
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
  // Offers a Reticulum address on every service's interface page.
  plugins: ['url-v0'],
})
