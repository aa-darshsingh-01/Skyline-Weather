// Skyline Weather - uses the free Open-Meteo API (no API key)

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
const REVERSE_GEO_URL = "https://api.bigdatacloud.net/data/reverse-geocode-client";

// Get elements from the page 
const form = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const locateBtn = document.getElementById("locate-btn");
const searchBtn = document.querySelector("#search-form button[type='submit']");
const loader = document.getElementById("loader");
const errorBox = document.getElementById("error");
const emptyMsg = document.getElementById("empty");
const weatherSection = document.getElementById("weather");

const placeEl = document.getElementById("place");
const datetimeEl = document.getElementById("datetime");
const iconEl = document.getElementById("icon");
const tempEl = document.getElementById("temp");
const conditionEl = document.getElementById("condition");
const feelsEl = document.getElementById("feels");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const minmaxEl = document.getElementById("minmax");
const sunriseEl = document.getElementById("sunrise");
const sunsetEl = document.getElementById("sunset");
const pressureEl = document.getElementById("pressure");
const hourlyEl = document.getElementById("hourly");
const dailyEl = document.getElementById("daily");
const favBtn = document.getElementById("fav-btn");

const historyBox = document.getElementById("history");
const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history");

const favoritesSection = document.getElementById("favorites-section");
const favoritesEl = document.getElementById("favorites");

const btnC = document.getElementById("btn-c");
const btnF = document.getElementById("btn-f");
const btnKmh = document.getElementById("btn-kmh");
const btnMph = document.getElementById("btn-mph");
const themeBtn = document.getElementById("theme-btn");

// Data we keep track of 
let currentPlace = null; // { name, country, lattitude, longitude }
let currentData = null;  // weather data from the API (always in °C and km/h)
let tempUnit = localStorage.getItem("tempUnit") || "C";
let windUnit = localStorage.getItem("windUnit") || "kmh";
let searchHistory = JSON.parse(localStorage.getItem("history")) || [];
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
let favWeather = {}; // temperature + icon of each saved city

// Weather code -> text, icon and background 
const getWeatherInfo = (code, isDay) => {
  if (code === 0) {
    if (isDay) return { text: "Clear sky", icon: "☀️", sky: "clear-day" };
    return { text: "Clear sky", icon: "🌙", sky: "clear-night" };
  }
  if (code === 1) {
    if (isDay) return { text: "Mainly clear", icon: "🌤️", sky: "clear-day" };
    return { text: "Mainly clear", icon: "🌙", sky: "clear-night" };
  }
  if (code === 2) {
    if (isDay) return { text: "Partly cloudy", icon: "⛅", sky: "cloudy" };
    return { text: "Partly cloudy", icon: "☁️", sky: "cloudy" };
  }
  if (code === 3) return { text: "Overcast", icon: "☁️", sky: "cloudy" };
  if (code === 45 || code === 48) return { text: "Fog", icon: "🌫️", sky: "fog" };
  if (code >= 51 && code <= 57) return { text: "Drizzle", icon: "🌦️", sky: "rain" };
  if (code >= 61 && code <= 67) return { text: "Rain", icon: "🌧️", sky: "rain" };
  if (code >= 71 && code <= 77) return { text: "Snow", icon: "❄️", sky: "snow" };
  if (code >= 80 && code <= 82) return { text: "Rain showers", icon: "🌧️", sky: "rain" };
  if (code === 85 || code === 86) return { text: "Snow showers", icon: "🌨️", sky: "snow" };
  if (code >= 95) return { text: "Thunderstorm", icon: "⛈️", sky: "storm" };
  return { text: "Unknown", icon: "🌡️", sky: "cloudy" };
};

// Unit conversion 
const formatTemp = (celsius) => {
  if (tempUnit === "F") {
    return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(celsius)}°C`;
};

const formatWind = (kmh) => {
  if (windUnit === "mph") {
    return `${Math.round(kmh * 0.621371)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
};

const formatTimeOnly = (text) => {
  return new Date(text).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};

// Show / hide messages
const showLoader = (show) => {
  loader.hidden = !show;
  searchBtn.disabled = show;
  locateBtn.disabled = show;
};

const showError = (message) => {
  errorBox.textContent = message;
  errorBox.hidden = false;
};

const clearError = () => {
  errorBox.textContent = "";
  errorBox.hidden = true;
};

// API calls 

// Gets data from a URL. Throws a clear message if something goes wrong.
const fetchData = async (url, failMessage) => {
  let response;

  try {
    response = await fetch(url);
  } catch (error) {
    // fetch fails like this when there is no internet
    throw new Error("Network error. Please check your internet connection and try again.");
  }

  if (!response.ok) {
    throw new Error(failMessage);
  }

  return await response.json();
};

// City name -> latitude and longitude
const getCoordinates = async (city) => {
  const url = `${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const data = await fetchData(url, "Could not search for that city. Please try again later.");

  if (!data.results) {
    throw new Error("City not found. Please try again.");
  }

  const result = data.results[0];
  return {
    name: result.name,
    country: result.country || "",
    lat: result.latitude,
    lon: result.longitude,
  };
};

// Latitude and longitude -> weather data
const getWeather = async (lat, lon) => {
  const url =
    `${WEATHER_URL}?latitude=${lat}&longitude=${lon}` +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,pressure_msl" +
    "&hourly=temperature_2m,weather_code,is_day" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset" +
    "&timezone=auto&forecast_days=6";

  const data = await fetchData(url, "Weather service is unavailable right now. Please try again later.");

  if (!data.current || !data.daily) {
    throw new Error("Weather data is unavailable for this location.");
  }

  return data;
};

// Latitude and longitude -> city name (used for "My location")
const getPlaceName = async (lat, lon) => {
  try {
    const response = await fetch(`${REVERSE_GEO_URL}?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
    const data = await response.json();
    return {
      name: data.city || data.locality || "Your location",
      country: data.countryName || "",
      lat: lat,
      lon: lon,
    };
  } catch (error) {
    return { name: "Your location", country: "", lat: lat, lon: lon };
  }
};

// Load weather and show it 
const loadWeather = async (place) => {
  clearError();
  showLoader(true);

  try {
    currentData = await getWeather(place.lat, place.lon);
    currentPlace = place;
    renderWeather();
  } catch (error) {
    showError(error.message);
  }

  showLoader(false);
};

const searchCity = async (city) => {
  if (city.trim() === "") {
    showError("Please enter a city name.");
    return;
  }

  clearError();
  showLoader(true);

  try {
    const place = await getCoordinates(city);
    addToHistory(place.name);
    loadWeather(place);
  } catch (error) {
    showError(error.message);
    showLoader(false);
  }
};

// Show data on the page 
const renderWeather = () => {
  const current = currentData.current;
  const daily = currentData.daily;
  const info = getWeatherInfo(current.weather_code, current.is_day === 1);

  emptyMsg.hidden = true;
  weatherSection.hidden = false;
  document.body.setAttribute("data-sky", info.sky); // changes the background

  if (currentPlace.country) {
    placeEl.textContent = `${currentPlace.name}, ${currentPlace.country}`;
  } else {
    placeEl.textContent = currentPlace.name;
  }

  const date = new Date(current.time).toLocaleString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  datetimeEl.textContent = `${date} (local time)`;

  iconEl.textContent = info.icon;
  tempEl.textContent = formatTemp(current.temperature_2m);
  conditionEl.textContent = info.text;
  feelsEl.textContent = `Feels like ${formatTemp(current.apparent_temperature)}`;

  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  windEl.textContent = formatWind(current.wind_speed_10m);
  minmaxEl.textContent = `${formatTemp(daily.temperature_2m_min[0])} / ${formatTemp(daily.temperature_2m_max[0])}`;
  sunriseEl.textContent = formatTimeOnly(daily.sunrise[0]);
  sunsetEl.textContent = formatTimeOnly(daily.sunset[0]);
  pressureEl.textContent = `${Math.round(current.pressure_msl)} hPa`;

  renderHourly();
  renderDaily();
  updateFavButton();
};

const renderHourly = () => {
  const hourly = currentData.hourly;

  // find where the current hour is in the list
  const nowHour = currentData.current.time.slice(0, 13) + ":00";
  let start = hourly.time.findIndex((time) => time >= nowHour);
  if (start === -1) start = 0;

  let html = "";

  for (let i = start; i < start + 24; i++) {
    const info = getWeatherInfo(hourly.weather_code[i], hourly.is_day[i] === 1);

    let label = "Now";
    if (i !== start) {
      label = new Date(hourly.time[i]).toLocaleTimeString("en-US", { hour: "numeric" });
    }

    html += `
      <div class="hour">
        <div class="hour-time">${label}</div>
        <div class="hour-icon">${info.icon}</div>
        <div class="hour-temp">${formatTemp(hourly.temperature_2m[i])}</div>
      </div>
    `;
  }

  hourlyEl.innerHTML = html;
};

const renderDaily = () => {
  const daily = currentData.daily;
  let html = "";

  // index 0 is today, so we show the next 5 days (1 to 5)
  for (let i = 1; i <= 5; i++) {
    const info = getWeatherInfo(daily.weather_code[i], true);
    const dayName = new Date(daily.time[i] + "T00:00").toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });

    html += `
      <div class="day">
        <span class="day-name">${dayName}</span>
        <span class="day-icon" title="${info.text}">${info.icon}</span>
        <span class="day-temps">${formatTemp(daily.temperature_2m_max[i])} <span>/ ${formatTemp(daily.temperature_2m_min[i])}</span></span>
      </div>
    `;
  }

  dailyEl.innerHTML = html;
};

// Recent searches 
const addToHistory = (name) => {
  // remove the same city if it is already there, then add it to the front
  searchHistory = searchHistory.filter((item) => item.toLowerCase() !== name.toLowerCase());
  searchHistory.unshift(name);

  // keep only the latest 5
  if (searchHistory.length > 5) {
    searchHistory.pop();
  }

  localStorage.setItem("history", JSON.stringify(searchHistory));
  renderHistory();
};

const renderHistory = () => {
  historyList.innerHTML = "";
  historyBox.hidden = searchHistory.length === 0;

  searchHistory.forEach((name) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = name;
    chip.addEventListener("click", () => searchCity(name));
    historyList.appendChild(chip);
  });
};

// Saved (favorite) cities 
const placeKey = (place) => `${place.lat},${place.lon}`;

// returns the position of the current city in the favorites list, or -1
const findFavorite = () => {
  return favorites.findIndex((fav) => placeKey(fav) === placeKey(currentPlace));
};

const updateFavButton = () => {
  if (findFavorite() === -1) {
    favBtn.textContent = "☆";
    favBtn.setAttribute("aria-label", "Save city");
  } else {
    favBtn.textContent = "★";
    favBtn.setAttribute("aria-label", "Remove from saved cities");
  }
};

const saveFavorites = () => {
  localStorage.setItem("favorites", JSON.stringify(favorites));
  updateFavButton();
  renderFavorites();
};

const toggleFavorite = () => {
  if (!currentPlace) return;

  const index = findFavorite();
  if (index === -1) {
    favorites.push(currentPlace);
  } else {
    favorites.splice(index, 1);
  }
  saveFavorites();
};

const removeFavorite = (index) => {
  favorites.splice(index, 1);
  saveFavorites();
};

// gets the temperature of a saved city for its small card
const loadFavoriteWeather = async (place) => {
  const key = placeKey(place);
  favWeather[key] = null; // null means "loading", so we don't ask twice

  try {
    const data = await getWeather(place.lat, place.lon);
    const info = getWeatherInfo(data.current.weather_code, data.current.is_day === 1);
    favWeather[key] = { temp: data.current.temperature_2m, icon: info.icon };
  } catch (error) {
    delete favWeather[key];
    return;
  }

  renderFavorites();
};

const renderFavorites = () => {
  favoritesEl.innerHTML = "";
  favoritesSection.hidden = favorites.length === 0;

  favorites.forEach((fav, index) => {
    const w = favWeather[placeKey(fav)];
    const icon = w ? w.icon : "…";
    const temp = w ? formatTemp(w.temp) : "Loading…";

    const card = document.createElement("div");
    card.className = "fav";
    card.innerHTML = `
      <span class="fav-icon">${icon}</span>
      <button type="button" class="chip fav-open" style="border:none;background:none;text-align:left;padding:0">
        <span class="fav-name">${fav.name}</span>
        <span class="fav-temp">${temp}</span>
      </button>
      <button type="button" class="fav-remove" aria-label="Remove ${fav.name}">×</button>
    `;

    card.querySelector(".fav-open").addEventListener("click", () => loadWeather(fav));
    card.querySelector(".fav-remove").addEventListener("click", () => removeFavorite(index));
    favoritesEl.appendChild(card);

    // if we don't have this city's weather yet, go and get it
    if (favWeather[placeKey(fav)] === undefined) {
      loadFavoriteWeather(fav);
    }
  });
};

// My location 
const useMyLocation = () => {
  if (!navigator.geolocation) {
    showError("Your browser does not support location access.");
    return;
  }

  clearError();
  showLoader(true);

  navigator.geolocation.getCurrentPosition(
    // success
    async (position) => {
      const place = await getPlaceName(position.coords.latitude, position.coords.longitude);
      loadWeather(place);
    },
    // error (1 = permission denied, 3 = timeout)
    (error) => {
      showLoader(false);
      if (error.code === 1) {
        showError("Location access was denied. Allow it in your browser, or search for a city.");
      } else if (error.code === 3) {
        showError("Finding your location took too long. Please try again.");
      } else {
        showError("Could not find your location. Please search for a city instead.");
      }
    },
    { timeout: 10000 }
  );
};

// Units and theme 
const updateUnitButtons = () => {
  btnC.classList.toggle("active", tempUnit === "C");
  btnF.classList.toggle("active", tempUnit === "F");
  btnKmh.classList.toggle("active", windUnit === "kmh");
  btnMph.classList.toggle("active", windUnit === "mph");
};

const setTempUnit = (unit) => {
  tempUnit = unit;
  localStorage.setItem("tempUnit", unit);
  updateUnitButtons();
  if (currentData) renderWeather();
  renderFavorites();
};

const setWindUnit = (unit) => {
  windUnit = unit;
  localStorage.setItem("windUnit", unit);
  updateUnitButtons();
  if (currentData) renderWeather();
};

const setTheme = (mode) => {
  document.documentElement.setAttribute("data-mode", mode);
  localStorage.setItem("mode", mode);
  themeBtn.textContent = mode === "dark" ? "☀️" : "🌙";
};

// Button clicks 
form.addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity(cityInput.value);
  cityInput.value = "";
});

locateBtn.addEventListener("click", useMyLocation);
favBtn.addEventListener("click", toggleFavorite);

btnC.addEventListener("click", () => setTempUnit("C"));
btnF.addEventListener("click", () => setTempUnit("F"));
btnKmh.addEventListener("click", () => setWindUnit("kmh"));
btnMph.addEventListener("click", () => setWindUnit("mph"));

themeBtn.addEventListener("click", () => {
  const mode = document.documentElement.getAttribute("data-mode");
  setTheme(mode === "dark" ? "light" : "dark");
});

clearHistoryBtn.addEventListener("click", () => {
  searchHistory = [];
  localStorage.removeItem("history");
  renderHistory();
});

// Start the app 
setTheme(localStorage.getItem("mode") || "light");
updateUnitButtons();
renderHistory();
renderFavorites();