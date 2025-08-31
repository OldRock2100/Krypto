// List of cryptocurrencies to display
const cryptos = [
    { symbol: 'BTCUSDT', name: 'Bitcoin' },
    { symbol: 'ETHUSDT', name: 'Ethereum' },
    { symbol: 'SOLUSDT', name: 'Solana' },
    { symbol: 'DOGEUSDT', name: 'Dogecoin' },
    { symbol: 'XRPUSDT', name: 'XRP' }
];

const listEl = document.getElementById('cryptoList');
const statsContainer = document.getElementById('statsContainer');
const rangeSelect = document.getElementById('rangeSelect');
const currencyLabel = document.getElementById('currencyLabel');
let currency = 'USD'; // or 'EUR'
let eurRate = 1; // multiplier to convert USD -> EUR (1 USD = eurRate EUR)
const rateBadge = document.getElementById('rateBadge');

async function fetchHistory(symbol, days) {
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=1d&limit=${days}`;
    try {
        const res = await fetch(url);
        const data = await res.json();
        if (!Array.isArray(data) || data.length === 0) throw new Error('No klines');
        const hist = data.map(k => ({ date: new Date(k[0]).toLocaleDateString(), price: parseFloat(k[4]) }));
        if (hist.length >= days) return hist;
        console.warn('Binance returned insufficient klines for', symbol, 'falling back to CoinGecko');
        throw new Error('Insufficient klines');
    } catch (e) {
        const symbolToId = {
            'BTCUSDT': 'bitcoin',
            'ETHUSDT': 'ethereum',
            'SOLUSDT': 'solana',
            'DOGEUSDT': 'dogecoin',
            'XRPUSDT': 'ripple'
        };
        const id = symbolToId[symbol];
        if (id) {
            try {
                const url2 = `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=${days}&interval=daily`;
                const res2 = await fetch(url2);
                const data2 = await res2.json();
                if (data2 && Array.isArray(data2.prices)) {
                    const hist2 = data2.prices.map(p => ({ date: new Date(p[0]).toLocaleDateString(), price: p[1] }));
                    if (hist2.length >= days) return hist2.slice(-days);
                }
            } catch (e2) {
                console.warn('CoinGecko fallback failed for', id, e2);
            }
        }
        return Array.from({ length: days }, (_, i) => ({ date: '', price: null }));
    }
}

async function renderStats(days) {
    let html = '<table style="width:100%; border-collapse:collapse; color:#fff;">';
    html += '<tr><th style="text-align:left; border-bottom:1px solid #333;">Coin</th>';
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        html += `<th style=\"border-bottom:1px solid #333; font-weight:normal;\">${d.toLocaleDateString()}</th>`;
    }
    html += '</tr>';
    statsContainer.innerHTML = html + `<tr><td colspan="${days+1}" style="text-align:center; color:#aaa;">Loading...</td></tr></table>`;

    const results = await Promise.allSettled(cryptos.map(c => fetchHistory(c.symbol, days)));
    for (let idx = 0; idx < cryptos.length; idx++) {
        const crypto = cryptos[idx];
        const result = results[idx];
        html += `<tr><td style=\"font-weight:bold;\">${crypto.name}</td>`;
        if (result.status === 'fulfilled') {
            const history = result.value;
            for (let i = 0; i < days; i++) {
                let price = history[i]?.price ?? null;
                if (price !== null && currency === 'EUR') price = price * eurRate;
                html += `<td style=\"text-align:right;\">${typeof price === 'number' ? price.toLocaleString('en-US', { style: 'currency', currency: currency }) : '-'}</td>`;
            }
        } else {
            for (let i = 0; i < days; i++) {
                html += `<td style=\"text-align:right; color:#f66;\">Error</td>`;
            }
        }
        html += '</tr>';
    }
    html += '</table>';
    statsContainer.innerHTML = html;
}

if (rangeSelect) {
    rangeSelect.addEventListener('change', () => {
        renderStats(Number(rangeSelect.value));
    });
    renderStats(Number(rangeSelect.value));
    setInterval(() => {
        renderStats(Number(rangeSelect.value));
    }, 5 * 60 * 1000);
}

function renderPrices(prices) {
    listEl.innerHTML = '';
    cryptos.forEach(crypto => {
        let price = prices[crypto.symbol];
        if (typeof price === 'number' && currency === 'EUR') price = price * eurRate;
        const item = document.createElement('li');
        item.className = 'crypto-item';
        const nameStyle = crypto.symbol === 'BTCUSDT' ? 'color: #FFD700;' : '';
        item.innerHTML = `
            <span class=\"crypto-name\" style=\"${nameStyle}\">${crypto.name}</span>
            <span class=\"crypto-price\">${price ? Number(price).toLocaleString('en-US', { style: 'currency', currency: currency }) : 'Loading...'}</span>
        `;
        listEl.appendChild(item);
    });
}

async function fetchEurRate() {
    try {
        const res = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=EURUSDT');
        if (!res.ok) throw new Error('Network');
        const data = await res.json();
        if (!data || !data.price) throw new Error('No price');
        const eurUSDT = parseFloat(data.price);
        if (!isFinite(eurUSDT) || eurUSDT <= 0) throw new Error('Bad rate');
        eurRate = 1 / eurUSDT; // 1 USD = (1 / EURUSDT) EUR
        if (rateBadge) rateBadge.textContent = `1 USD ≈ ${eurRate.toFixed(4)} EUR`;
    } catch (e) {
        eurRate = 0.85;
        if (rateBadge) rateBadge.textContent = `1 USD ≈ ${eurRate.toFixed(4)} EUR (fallback)`;
        console.warn('Failed to fetch EUR rate, using fallback', e);
    }
}

function formatCurrency(value, currencyCode) {
    if (value == null || !isFinite(value)) return '-';
    const abs = Math.abs(value);
    let options = { style: 'currency', currency: currencyCode };
    if (abs >= 1) {
        options.maximumFractionDigits = 0;
    } else if (abs >= 0.01) {
        options.maximumFractionDigits = 4;
    } else {
        options.maximumFractionDigits = 6;
    }
    return Number(value).toLocaleString(undefined, options);
}

if (currencyLabel) {
    currencyLabel.addEventListener('dblclick', async () => {
        if (currency === 'USD') {
            currency = 'EUR';
            currencyLabel.textContent = 'EUR';
            await fetchEurRate();
            if (rateBadge) rateBadge.style.display = 'inline';
        } else {
            currency = 'USD';
            currencyLabel.textContent = 'USD';
            if (rateBadge) rateBadge.style.display = 'none';
        }
        fetchPrices();
        renderStats(Number(rangeSelect.value));
    });
}

fetchEurRate();
setInterval(fetchEurRate, 60 * 1000);

async function fetchPrices() {
    try {
        const symbols = cryptos.map(c => `"${c.symbol}"`).join(',');
        const url = `https://api.binance.com/api/v3/ticker/price?symbols=[${symbols}]`;
        const res = await fetch(url);
        const data = await res.json();
        const prices = {};
        data.forEach(item => {
            prices[item.symbol] = parseFloat(item.price);
        });
        renderPrices(prices);
    } catch (e) {
        listEl.innerHTML = '<li style="color:red">Failed to load prices.</li>';
    }
}

fetchPrices();
setInterval(fetchPrices, 2000);

