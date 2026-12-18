# 🌤️ Skyline Weather

A responsive weather app built with plain **HTML, CSS and JavaScript**. Search any city or use your current location to see real-time weather, an hourly forecast and a 5-day forecast.

**🔗 Live demo:** [https://aa-darshsingh-01.github.io/Skyline-Weather](https://aa-darshsingh-01.github.io/Skyline-Weather)

![Light mode screenshot](screenshots/light.png)
![Dark mode screenshot](screenshots/dark.png)

## Features

- 🔍 Search weather by city name
- 📍 Weather for your current location (Geolocation API)
- 🌡️ Temperature, condition, humidity, wind speed, pressure and "feels like"
- ⬇️⬆️ Min / max temperature, sunrise and sunset, and local date and time
- 🕒 Hourly forecast for the next 24 hours
- 📅 5-day forecast
- ⭐ Save favorite cities and see their weather at a glance
- 🕘 Recent search history
- 🔄 °C / °F and km/h / mph toggles
- 🌙 Dark mode
- 🎨 Background changes with the weather and time of day
- ⚠️ Friendly error messages (empty input, city not found, no internet, API errors)
- 📱 Works on desktop, tablet and mobile

## Built with

- HTML5
- CSS3 (Flexbox, Grid, CSS variables)
- JavaScript (ES6+, async/await, Fetch API, localStorage)

## APIs used

| API | Purpose |
| --- | --- |
| [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) | City name → latitude and longitude |
| [Open-Meteo Forecast](https://open-meteo.com/en/docs) | Current, hourly and daily weather |
| [BigDataCloud Reverse Geocoding](https://www.bigdatacloud.com/free-api/free-reverse-geocode-to-city-api) | Coordinates → city name |

No API key is required.

## Project structure

```text
skyline-weather/
├── index.html    # page structure
├── style.css     # styling, dark mode, weather backgrounds
├── script.js     # API calls, DOM updates, features
└── README.md
```

## Run locally

```bash
git clone https://github.com/aa-darshsingh-01/Skyline-Weather.git
cd Skyline-Weather
```

Then open `index.html` in your browser. No installation is needed.

## What I learned

- Fetching data from REST APIs with `async/await`
- Handling errors and loading states
- Updating the DOM dynamically
- Using `localStorage` to save user settings
- Building a responsive layout and a dark mode with CSS variables

## Possible improvements

- City name suggestions while typing
- Air Quality Index (AQI)
- Weather alerts
- Animated weather icons

## Author

**Adarsh Singh**
GitHub: [@aa-darshsingh-01](https://github.com/aa-darshsingh-01)

## Acknowledgements

- Weather data by [Open-Meteo](https://open-meteo.com/)
- Built as part of the WnCC at NIT Patna