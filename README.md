# pear-p2p-chat

A small peer-to-peer desktop chat built with [Pear](https://docs.pears.com) by Holepunch: Electron + a Bare worker + Hyperswarm. Peers find each other on the HyperDHT and talk over end-to-end-encrypted connections, with no server.

![Two windows chatting peer-to-peer](screenshot.png)

## Architecture
- **Renderer** (`renderer/`): sandboxed UI with no Node access.
- **Preload** (`electron/preload.js`): exposes a minimal `window.chat` API via `contextBridge`.
- **Main** (`electron/main.js`): creates the window, spawns the Bare worker with `PearRuntime.run`, and relays messages between the renderer and the worker.
- **Worker** (`workers/main.mjs`): joins a Hyperswarm topic, tracks peers, and broadcasts messages.

Keeping P2P code in a Bare worker keeps native modules out of the renderer and main thread. The official [hello-pear-electron](https://github.com/holepunchto/hello-pear-electron) template uses the same split.

## Run
```sh
npm install
node node_modules/electron/install.js
npm start          # window 1
npm run start:2    # window 2
node test-workers.js  # headless test: two workers connect over the DHT and exchange a message
```

## Roadmap
- Usernames and a peer list
- React + TypeScript renderer
- Room invites with random 32-byte topics
- Persistent history with Corestore/Hypercore
- Virtualised message list for large histories
