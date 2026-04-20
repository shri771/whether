import { useState, useEffect, useCallback, useRef } from 'react';
import './App.css';

// ─── Constants ───────────────────────────────────────────────────────────────

const API_KEY = 'aec91c003384a234d800fb5289e9dbfb';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';
const MAX_RECENT = 8;

// ─── Helpers ─────────────────────────────────────────────────────────────────

const kelvinToCelsius = (k) => Math.round(k - 273.15);
const kelvinToFahrenheit = (k) => Math.round((k - 273.15) * 9 / 5 + 32);

const formatTemp = (kelvin, unit) =>
  unit === 'C' ? `${kelvinToCelsius(kelvin)}°C` : `${kelvinToFahrenheit(kelvin)}°F`;

const getWeatherConditionClass = (main = '') => {
  const m = main.toLowerCase();
  if (m.includes('thunder')) return 'cond-thunder';
  if (m.includes('drizzle')) return 'cond-drizzle';
  if (m.includes('rain'))    return 'cond-rain';
  if (m.includes('snow'))    return 'cond-snow';
  if (m.includes('mist') || m.includes('fog') || m.includes('haze')) return 'cond-mist';
  if (m.includes('cloud'))   return 'cond-clouds';
  if (m.includes('clear'))   return 'cond-clear';
  return '';
};

const getAppTheme = (main = '') => {
  const m = main.toLowerCase();
  if (m.includes('clear') || m.includes('sun')) return 'theme-sunny';
  if (m.includes('thunder') || m.includes('rain') || m.includes('drizzle')) return 'theme-storm';
  return '';
};

const getWindDirection = (deg) => {
  const dirs = ['N','NE','E','SE','S','SW','W','NW'];
  return dirs[Math.round(deg / 45) % 8];
};

const formatLocalTime = (timestamp, offset) => {
  const utc = timestamp * 1000 + offset * 1000;
  const d = new Date(utc + new Date().getTimezoneOffset() * 60000);
  return d.toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

// ─── Icon component (uses OpenWeatherMap icon CDN) ───────────────────────────

const WeatherIcon = ({ icon, alt }) => (
  <img
    className="weather-icon-img"
    src={`https://openweathermap.org/img/wn/${icon}@2x.png`}
    alt={alt}
    onError={(e) => { e.target.style.display = 'none'; }}
  />
);

// ─── Recent Searches ─────────────────────────────────────────────────────────

const STORAGE_KEY = 'skypulse_recent';

const loadRecent = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
};

const saveRecent = (list) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
  catch { /* ignore */ }
};

function addToRecent(city, prev) {
  const normalised = city.trim();
  const filtered = prev.filter((c) => c.toLowerCase() !== normalised.toLowerCase());
  const next = [normalised, ...filtered].slice(0, MAX_RECENT);
  saveRecent(next);
  return next;
}

// ─── WeatherCard component ────────────────────────────────────────────────────

function WeatherCard({ data, unit }) {
  const { name, sys, weather, main, wind, visibility, timezone } = data;
  const condition = weather[0];
  const condClass  = getWeatherConditionClass(condition.main);
  const localTime  = formatLocalTime(Math.floor(Date.now() / 1000), timezone);
  const uvComputed = ((main.temp_max - main.temp_min) / 10).toFixed(0);

  const tempDisplay      = formatTemp(main.temp, unit);
  const feelsDisplay     = formatTemp(main.feels_like, unit);
  const tempMinDisplay   = formatTemp(main.temp_min, unit);
  const tempMaxDisplay   = formatTemp(main.temp_max, unit);

  const tempC    = kelvinToCelsius(main.temp);
  const tempMinC = kelvinToCelsius(main.temp_min);
  const tempMaxC = kelvinToCelsius(main.temp_max);
  const rangePct = tempMaxC === tempMinC
    ? 50
    : Math.round(((tempC - tempMinC) / (tempMaxC - tempMinC)) * 100);

  return (
    <div className={`weather-card glass ${condClass}`} role="region" aria-label="Weather information">
      <div className="weather-card-inner">

        {/* Top row */}
        <div className="card-top">
          <div className="card-location">
            <h2>{name}</h2>
            <span className="country-badge">
              {sys.country && (
                <img
                  src={`https://flagcdn.com/24x18/${sys.country.toLowerCase()}.png`}
                  alt={sys.country}
                  width="16" height="12"
                  style={{ borderRadius: '2px' }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              )}
              {sys.country}
            </span>
            <p className="datetime">{localTime}</p>
          </div>
          <div className="weather-icon-wrap">
            <WeatherIcon icon={condition.icon} alt={condition.description} />
            <span className="weather-condition-label">{condition.description}</span>
          </div>
        </div>

        {/* Temperature */}
        <div className="card-temp">
          <div className="temp-main gradient-text">{tempDisplay}</div>
          <p className="temp-feels-like">Feels like {feelsDisplay}</p>
        </div>

        {/* Stats */}
        <div className="card-stats">
          <div className="stat-item">
            <span className="stat-icon">💧</span>
            <span className="stat-value">{main.humidity}%</span>
            <span className="stat-label">Humidity</span>
          </div>
          <div className="stat-item">
            <span className="stat-icon">🌬️</span>
            <span className="stat-value">
              {(wind.speed * 3.6).toFixed(1)} km/h
            </span>
            <span className="stat-label">Wind {getWindDirection(wind.deg ?? 0)}</span>
          </div>
          <div className="stat-item">
            <span className="stat-icon">👁️</span>
            <span className="stat-value">
              {visibility != null ? `${(visibility / 1000).toFixed(1)} km` : 'N/A'}
            </span>
            <span className="stat-label">Visibility</span>
          </div>
          <div className="stat-item">
            <span className="stat-icon">🔵</span>
            <span className="stat-value">{main.pressure} hPa</span>
            <span className="stat-label">Pressure</span>
          </div>
        </div>

        {/* Temp range */}
        <div className="temp-range">
          <span className="temp-min">↓ {tempMinDisplay}</span>
          <div className="temp-range-bar">
            <div className="temp-range-fill" style={{ width: `${rangePct}%` }} />
          </div>
          <span className="temp-max">↑ {tempMaxDisplay}</span>
        </div>

      </div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────

export default function App() {
  const [query,    setQuery]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);
  const [weather,  setWeather]  = useState(null);
  const [unit,     setUnit]     = useState('C');          // 'C' | 'F'
  const [recent,   setRecent]   = useState(loadRecent);
  const [theme,    setTheme]    = useState('');
  const inputRef = useRef(null);

  // Update background theme when weather changes
  useEffect(() => {
    if (weather) {
      setTheme(getAppTheme(weather.weather[0].main));
    }
  }, [weather]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const fetchWeather = useCallback(async (cityName) => {
    const city = (cityName || query).trim();
    if (!city) return;

    setLoading(true);
    setError(null);

    try {
      const url = `${BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}`;
      const res = await fetch(url);

      if (!res.ok) {
        if (res.status === 404) throw new Error(`City "${city}" not found. Check the spelling and try again.`);
        if (res.status === 401) throw new Error('Invalid API key. Please check your OpenWeatherMap key.');
        throw new Error(`Something went wrong (${res.status}). Please try again.`);
      }

      const data = await res.json();
      setWeather(data);
      setRecent((prev) => addToRecent(city, prev));
      setQuery(data.name); // Normalize with official city name
    } catch (err) {
      setError(err.message);
      setWeather(null);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchWeather();
  };

  const handleRecentClick = (city) => {
    setQuery(city);
    fetchWeather(city);
  };

  const clearRecent = () => {
    setRecent([]);
    saveRecent([]);
  };

  return (
    <div className={`app ${theme}`}>
      {/* Animated background orbs */}
      <div className="app-bg" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      <div className="app-content">

        {/* Header */}
        <header className="header">
          <div className="header-logo">
            <span className="header-icon" role="img" aria-label="Weather">🌤️</span>
            <h1 className="gradient-text">SkyPulse</h1>
          </div>
          <p className="header-tagline">Real-time weather for any city in the world</p>
        </header>

        {/* Search + Unit toggle */}
        <section className="search-section" aria-label="Search weather">
          <form className="search-form" onSubmit={handleSubmit} role="search">
            <div className="search-wrapper">
              <span className="search-icon" aria-hidden="true">🔍</span>
              <input
                ref={inputRef}
                id="city-search"
                className="search-input"
                type="text"
                placeholder="Search city… e.g. Tokyo, London"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="City name"
                autoComplete="off"
                disabled={loading}
              />
            </div>
            <button
              className="search-btn"
              type="submit"
              disabled={loading || !query.trim()}
              aria-label="Get weather"
            >
              {loading ? '⏳' : '⚡'} <span>Search</span>
            </button>
          </form>

          {/* °C / °F toggle */}
          <div className="unit-toggle-wrapper" role="group" aria-label="Temperature unit">
            <div className="unit-toggle">
              <button
                className={`unit-btn ${unit === 'C' ? 'active' : ''}`}
                onClick={() => setUnit('C')}
                aria-pressed={unit === 'C'}
                id="unit-celsius"
              >
                °C
              </button>
              <button
                className={`unit-btn ${unit === 'F' ? 'active' : ''}`}
                onClick={() => setUnit('F')}
                aria-pressed={unit === 'F'}
                id="unit-fahrenheit"
              >
                °F
              </button>
            </div>
          </div>
        </section>

        {/* Status: Loading */}
        {loading && (
          <div className="status-box loading-state" role="status" aria-live="polite">
            <div className="spinner" />
            <p className="loading-city">Fetching weather for <strong>{query}</strong>…</p>
          </div>
        )}

        {/* Status: Error */}
        {!loading && error && (
          <div className="status-box error-state" role="alert" aria-live="assertive">
            <span className="error-icon" aria-hidden="true">🌩️</span>
            <p className="error-title">Oops! Something went wrong</p>
            <p className="error-msg">{error}</p>
          </div>
        )}

        {/* Status: Empty */}
        {!loading && !error && !weather && (
          <div className="status-box empty-state" aria-live="polite">
            <span className="empty-icon" role="img" aria-label="Cloud with sun">⛅</span>
            <p className="empty-title">Check the sky anywhere</p>
            <p className="empty-sub">Type a city above to get the current weather, humidity, wind and more.</p>
          </div>
        )}

        {/* Weather Card */}
        {!loading && !error && weather && (
          <WeatherCard data={weather} unit={unit} />
        )}

        {/* Recent Searches */}
        {recent.length > 0 && (
          <section className="recent-section" aria-label="Recent searches">
            <div className="recent-header">
              <span className="recent-title">Recent searches</span>
              <button
                className="recent-clear-btn"
                onClick={clearRecent}
                aria-label="Clear search history"
              >
                Clear all
              </button>
            </div>
            <ul className="recent-list" role="list" style={{ listStyle: 'none', padding: 0 }}>
              {recent.map((city, i) => (
                <li key={`${city}-${i}`} style={{ animationDelay: `${i * 0.05}s` }}>
                  <button
                    className="recent-chip"
                    onClick={() => handleRecentClick(city)}
                    aria-label={`Search ${city}`}
                  >
                    <span className="chip-icon" aria-hidden="true">📍</span>
                    {city}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

      </div>

      {/* Footer */}
      <footer className="footer">
        <p>
          Powered by{' '}
          <a href="https://openweathermap.org" target="_blank" rel="noreferrer noopener">
            OpenWeatherMap
          </a>
          {' '}· SkyPulse © {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
}
