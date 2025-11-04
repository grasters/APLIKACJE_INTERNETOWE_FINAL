const API_KEY = '61c9bef340c8b5298213e79ed1925dcd';

const CURRENT_URL = 'https://api.openweathermap.org/data/2.5/weather';
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast';

const cityInput = document.getElementById('cityInput');
const btn = document.getElementById('getWeatherBtn');
const curPlaceholder = document.getElementById('currentPlaceholder');
const curContent = document.getElementById('currentContent');
const fPlaceholder = document.getElementById('forecastPlaceholder');
const fList = document.getElementById('forecastList');
const msg = document.getElementById('msg');

function buildUrl(base, city) {
    const p = new URLSearchParams({ q: city, appid: API_KEY, units: 'metric', lang: 'pl' });
    return `${base}?${p}`;
}

function showMsg(text) { msg.textContent = text || ''; }

// =======================
// XMLHttpRequest - Current
// =======================
function getCurrentXHR(city) {
    return new Promise((resolve, reject) => {
        const url = buildUrl(CURRENT_URL, city);
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.timeout = 10000;

        console.log('=== [XHR] Wysyłanie żądania bieżącej pogody ==='); // log do sprawozdania
        console.log('URL (Current):', url);

        xhr.onload = () => {
            console.log('--- [XHR] Odpowiedź odebrana ---');
            console.log('Status XHR:', xhr.status);
            console.log('Treść odpowiedzi (XHR):', xhr.responseText);

            if (xhr.status === 200) {
                try {
                    resolve(JSON.parse(xhr.responseText));
                } catch (e) {
                    reject(new Error('Błąd parsowania Current'));
                }
            } else {
                reject(new Error(`Current HTTP ${xhr.status}`));
            }
        };

        xhr.onerror = () => reject(new Error('Błąd sieci XHR'));
        xhr.ontimeout = () => reject(new Error('Timeout XHR'));
        xhr.send(null);
    });
}

// =======================
// Fetch API - Forecast
// =======================
async function getForecastFetch(city) {
    const url = buildUrl(FORECAST_URL, city);

    console.log('=== [FETCH] Wysyłanie żądania prognozy 5-dniowej ==='); // log do sprawozdania
    console.log('URL (Forecast):', url);

    const response = await fetch(url);

    console.log('--- [FETCH] Odpowiedź odebrana ---');
    console.log('Status Fetch:', response.status);
    console.log('Obiekt odpowiedzi (Fetch):', response);

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        console.warn('Fetch not ok', response.status, text);
        throw new Error(`Forecast HTTP ${response.status}`);
    }

    return response.json();
}

// =======================
// Render bieżącej pogody
// =======================
function renderCurrent(d) {
    if (!d) { curPlaceholder.textContent = 'Brak danych'; curContent.innerHTML = ''; return; }
    curPlaceholder.textContent = '';
    const name = d.name || '';
    const temp = d.main?.temp != null ? `${d.main.temp} °C` : '—';
    const desc = d.weather?.[0]?.description || '—';
    const hum = d.main?.humidity != null ? `${d.main.humidity}%` : '—';
    const wind = d.wind?.speed != null ? `${d.wind.speed} m/s` : '—';

    curContent.innerHTML = `
    <div><strong>Miasto:</strong> ${name}</div>
    <div><strong>Temperatura:</strong> ${temp}</div>
    <div><strong>Opis:</strong> ${desc}</div>
    <div><strong>Wilgotność:</strong> ${hum}</div>
    <div><strong>Wiatr:</strong> ${wind}</div>
  `;
}

// =======================
// Render prognozy (lista 3h)
// =======================
function renderForecast(d) {
    fList.innerHTML = '';
    if (!d?.list?.length) { fPlaceholder.textContent = 'Brak danych'; return; }
    fPlaceholder.textContent = '';
    for (const item of d.list) {
        const dt = item.dt_txt || '';
        const temp = item.main?.temp != null ? `${item.main.temp} °C` : '—';
        const desc = item.weather?.[0]?.description || '—';

        const li = document.createElement('li');
        li.className = 'forecast-item';
        li.innerHTML = `<div><strong>${dt}</strong></div><div>${desc}</div><div>Temp: ${temp}</div>`;
        fList.appendChild(li);
    }
}

// =======================
// Główna akcja (po kliknięciu)
// =======================
btn.addEventListener('click', async () => {
    const city = cityInput.value.trim();
    if (!city) { showMsg('Wpisz nazwę miasta'); return; }
    showMsg('');
    btn.disabled = true;
    curPlaceholder.textContent = 'Ładowanie...';
    fPlaceholder.textContent = 'Ładowanie...';
    curContent.innerHTML = '';
    fList.innerHTML = '';

    console.log('======================================');
    console.log('Rozpoczynam pobieranie danych dla miasta:', city);
    console.log('======================================');

    // równolegle pobieramy oba źródła
    const [curRes, forRes] = await Promise.allSettled([
        getCurrentXHR(city),
        getForecastFetch(city)
    ]);

    if (curRes.status === 'fulfilled') renderCurrent(curRes.value);
    else { console.error(curRes.reason); curPlaceholder.textContent = 'Błąd pobierania bieżącej pogody'; }

    if (forRes.status === 'fulfilled') renderForecast(forRes.value);
    else { console.error(forRes.reason); fPlaceholder.textContent = 'Błąd pobierania prognozy'; }

    btn.disabled = false;

    console.log('=== [INFO] Pobieranie zakończone ===');
});
