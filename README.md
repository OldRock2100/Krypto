# Crypto Tracker

Simple static site showing live crypto prices and historical stats.

Run locally:

```bash
cd "/home/bensa/sami/Krypto sivu"
npm install
npm start
```

Open http://localhost:3000 in your browser.


## Deploying to Coolify

1. Create a new project in Coolify and connect your GitHub repository: `https://github.com/OldRock2100/Krypto.git`
2. Choose the Node.js app template.
3. Set the build command to:

```bash
npm install
```
4. Set the start command to:

```bash
npm start
```
5. Set the root directory to `/` (or leave blank if deploying the whole repo).
6. Expose port `3000` (or the port your app uses).
7. Deploy and access your app from the provided URL.


Notes:

- Uses Binance and CoinGecko public APIs.
- Live prices update frequently; stats refresh every 5 minutes.
- If you need to serve this externally, run behind a reverse proxy or deploy to any static hosting.
