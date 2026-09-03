# Modulus Tasks — mobile client

React Native CLI (TypeScript) app for Android.

Setup, the emulator API-URL requirement, architecture notes and the demo script all live in the
[repository README](../README.md).

## Quick reference

```bash
npm install
npm start          # Metro bundler (leave running)
npm run android    # build and install on a running emulator or device
```

```bash
npm run typecheck  # tsc --noEmit
npm run lint       # ESLint
npm test           # Jest
```

The API base URL is configured in a single place: [`src/constants/config.ts`](src/constants/config.ts).
It defaults to `http://10.0.2.2:3000/api`, the Android emulator's alias for the host machine.
