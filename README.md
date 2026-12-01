# pear-p2p-chat

A small peer-to-peer desktop chat and video-call demo built with [Pear](https://docs.pears.com) by Holepunch: Electron + a Bare worker + Hyperswarm + WebRTC. Create a room, share its invite, and talk over an end-to-end-encrypted peer connection with no chat server.

![Two windows chatting peer-to-peer](screenshot.png)

## Architecture
- **Renderer** (`renderer/`): sandboxed UI with no Node access.
- **Preload** (`electron/preload.js`): exposes a minimal `window.chat` API via `contextBridge`.
- **Main** (`electron/main.js`): creates the window, spawns the Bare worker with `PearRuntime.run`, and relays messages between the renderer and the worker.
- **Worker** (`workers/main.mjs`): joins a Hyperswarm topic, tracks peers, and broadcasts messages.

Keeping P2P code in a Bare worker keeps native modules out of the renderer and main thread. The official [hello-pear-electron](https://github.com/holepunchto/hello-pear-electron) template uses the same split.

Room invites use `pear-chat://room/<64-character-topic>`. The creator generates a cryptographically random 32-byte topic. Peers paste the same invite to announce and look up that topic through the HyperDHT, then Hyperswarm establishes the encrypted direct connection.

Text messages travel through the Hyperswarm stream. Video and audio travel through a browser `RTCPeerConnection`; Hyperswarm carries the WebRTC offer, answer, and ICE candidates instead of using a separate signaling server. A public STUN server helps peers discover reachable addresses, but this demo has no TURN relay, so calls only connect when WebRTC can establish a direct route.

## Run
```sh
npm install
node node_modules/electron/install.js
npm start          # window 1
npm run start:2    # window 2
node test-workers.js  # headless test: two workers connect over the DHT and exchange a message
```

Create a room in either window, copy its invite, and paste it into the other window. Once both show one peer, exchange messages or click **Start video** and approve camera and microphone access in both windows.

## Roadmap
- Usernames and a peer list
- React + TypeScript renderer
- Persistent history with Corestore/Hypercore
- Virtualised message list for large histories
