# 🌤️ SkyPulse — Real-Time Weather Checker

A premium weather app built with React + Vite. Search any city and get live temperature, conditions, wind, humidity, visibility, and pressure — all in a sleek dark UI.

## Features

- 🔍 City search with live fetch from OpenWeatherMap API
- 🌡️ °C / °F unit toggle (instant conversion, no re-fetch)
- 📍 Recent searches saved to `localStorage` (up to 8 cities)
- 🎨 Conditional card styling based on weather condition (rain, snow, sunny, storm, etc.)
- 🌍 Country flag + local city time displayed on the card
- 💨 Stats: humidity, wind speed & direction, visibility, pressure
- 📊 Min/Max temperature range bar
- ⚠️ Full UI states: loading spinner, error message, empty prompt
- 🌊 Animated background orbs that shift with weather theme

## Run Locally

```bash
npm install
npm run dev
```

Open **http://localhost:5173**

## API Key Setup

This app uses the [OpenWeatherMap](https://openweathermap.org/api) free tier.

1. Sign up at openweathermap.org
2. Copy your API key from **My API Keys**
3. Paste it in `src/App.jsx`:

```js
const API_KEY = 'your_key_here';
```

> ⚠️ New keys take up to 2 hours to activate after account creation.

## Concepts Demonstrated

- Controlled inputs & form handling
- `useEffect` with fetch + dependency tracking
- `useCallback` for stable async handlers
- Error handling (404 city not found, 401 invalid key)
- Conditional rendering & CSS class-based theming
- `localStorage` for persistent recent search history

## Stack

React · Vite · Vanilla CSS · OpenWeatherMap API
