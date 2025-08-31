# Crypto Tracker

Simple static site showing live crypto prices and historical stats.

Run locally:

```bash
cd "/home/bensa/sami/Krypto sivu"
npm install
npm start
```

Open http://localhost:3000 in your browser.

Notes:
- Uses Binance and CoinGecko public APIs.
- Live prices update frequently; stats refresh every 5 minutes.
- If you need to serve this externally, run behind a reverse proxy or deploy to any static hosting.
