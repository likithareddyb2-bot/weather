// API Configuration (Open-Meteo - No API Key Required)
const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const weatherCard = document.getElementById('weatherCard');
const loader = document.getElementById('loader');
const errorMsg = document.getElementById('errorMsg');

// Initialize Lucide Icons
lucide.createIcons();

// Event Listeners
searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) fetchWeather(city);
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city) fetchWeather(city);
    }
});

async function fetchWeather(city) {
    // Reset UI
    weatherCard.classList.remove('active');
    errorMsg.style.display = 'none';
    loader.style.display = 'block';

    try {
        // 1. Get Coordinates for the city (Geocoding)
        const geoResponse = await fetch(`${GEO_URL}?name=${city}&count=1&language=en&format=json`);
        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error('City not found. Please check the spelling.');
        }

        const { latitude, longitude, name, country, admin1 } = geoData.results[0];

        // 2. Get Weather Data using coordinates
        const weatherResponse = await fetch(`${WEATHER_URL}?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relativehumidity_2m,windspeed_10m`);
        
        if (!weatherResponse.ok) {
            throw new Error('Failed to fetch weather data.');
        }

        const weatherData = await weatherResponse.json();
        
        // Open-Meteo returns current_weather but humidity is in hourly or needs special params
        // We'll approximate humidity from the first hourly entry or use a default if missing
        const current = weatherData.current_weather;
        const humidity = weatherData.hourly ? weatherData.hourly.relativehumidity_2m[0] : '--';

        updateUI({
            name: name,
            country: country,
            region: admin1,
            temp: current.temperature,
            windSpeed: current.windspeed,
            conditionCode: current.weathercode,
            humidity: humidity
        });

    } catch (err) {
        showError(err.message);
    } finally {
        loader.style.display = 'none';
    }
}

function updateUI(data) {
    document.getElementById('cityName').textContent = `${data.name}, ${data.country}`;
    document.getElementById('temperature').textContent = `${Math.round(data.temp)}°C`;
    document.getElementById('humidity').textContent = `${data.humidity}%`;
    document.getElementById('windSpeed').textContent = `${data.windSpeed} km/h`;
    
    const condition = getConditionDetails(data.conditionCode);
    const conditionEl = document.getElementById('condition');
    
    conditionEl.innerHTML = `<i data-lucide="${condition.icon}"></i><span>${condition.text}</span>`;
    
    lucide.createIcons(); // Refresh icons
    weatherCard.classList.add('active');
}

// Map Open-Meteo WMO Codes to Icons/Text
function getConditionDetails(code) {
    if (code === 0) return { text: 'Clear sky', icon: 'sun' };
    if (code <= 3) return { text: 'Partly cloudy', icon: 'cloud' };
    if (code <= 48) return { text: 'Foggy', icon: 'cloud-fog' };
    if (code <= 55) return { text: 'Drizzle', icon: 'cloud-drizzle' };
    if (code <= 65) return { text: 'Rainy', icon: 'cloud-rain' };
    if (code <= 77) return { text: 'Snowy', icon: 'snowflake' };
    if (code <= 82) return { text: 'Rain showers', icon: 'cloud-rain' };
    if (code <= 86) return { text: 'Snow showers', icon: 'snowflake' };
    if (code >= 95) return { text: 'Thunderstorm', icon: 'cloud-lightning' };
    return { text: 'Cloudy', icon: 'cloud' };
}

function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.style.display = 'block';
}
