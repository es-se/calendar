const REGION_SELECT = document.getElementById("regionSelect");
const MONTH_LABEL = document.getElementById("monthLabel");
const CALENDAR_GRID = document.getElementById("calendarGrid");
const HOLIDAY_LIST = document.getElementById("holidayList");
const HOLIDAY_STATUS = document.getElementById("holidayStatus");
const WEATHER_STATUS = document.getElementById("weatherStatus");
const WEATHER_NOW = document.getElementById("weatherNow");
const WEATHER_TIMELINE = document.getElementById("weatherTimeline");
const POLLEN_STATUS = document.getElementById("pollenStatus");
const POLLEN_NOW = document.getElementById("pollenNow");
const POLLEN_TIMELINE = document.getElementById("pollenTimeline");
const CURRENT_DATE_TEXT = document.getElementById("currentDateText");
const CURRENT_TIME_TEXT = document.getElementById("currentTimeText");
const WEEK_HEADER = document.getElementById("weekHeader");

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const HOLIDAY_URL = "https://holidays-jp.github.io/api/v1/date.json";
const HOLIDAY_PROXY_URL = `https://api.allorigins.win/raw?url=${encodeURIComponent(HOLIDAY_URL)}`;
const WEATHER_BASE_URL = "https://api.open-meteo.com/v1/forecast";
const WEATHERNEWS_POLLEN_URL = "https://wxtech.weathernews.com/opendata/v1/pollen";

const REGIONS = [
  { name: "堺", lat: 34.5733, lon: 135.4828, citycode: "27141", pollenArea: "堺市堺区" },
  { name: "大阪", lat: 34.6937, lon: 135.5023, citycode: "27127", pollenArea: "大阪市北区" },
  { name: "京都", lat: 35.0116, lon: 135.7681, citycode: "26104", pollenArea: "京都市中京区" }
];

let holidayMap = new Map();
let viewDate = new Date();
let selectedRegion = REGIONS[0];

function init() {
  buildWeekHeader();
  buildRegionOptions();
  bindEvents();
  updateClock();
  setInterval(updateClock, 1000);
  loadHolidays().finally(() => {
    renderCalendar();
  });
  refreshAll();
}

function buildWeekHeader() {
  WEEK_HEADER.innerHTML = "";
  WEEKDAYS.forEach((day, index) => {
    const cell = document.createElement("div");
    cell.className = "weekday";
    cell.textContent = day;
    if (index === 0) {
      cell.style.color = "var(--sunday)";
    } else if (index === 6) {
      cell.style.color = "var(--saturday)";
    }
    WEEK_HEADER.appendChild(cell);
  });
}

function buildRegionOptions() {
  REGION_SELECT.innerHTML = "";
  REGIONS.forEach((region) => {
    const option = document.createElement("option");
    option.value = region.name;
    option.textContent = region.name;
    REGION_SELECT.appendChild(option);
  });
  REGION_SELECT.value = selectedRegion.name;
}

function bindEvents() {
  document.getElementById("prevMonthButton").addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
    renderCalendar();
  });

  document.getElementById("nextMonthButton").addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
    renderCalendar();
  });

  document.getElementById("todayButton").addEventListener("click", () => {
    viewDate = new Date();
    renderCalendar();
  });

  document.getElementById("reloadWeatherButton").addEventListener("click", () => {
    refreshWeather();
  });

  document.getElementById("reloadPollenButton").addEventListener("click", () => {
    refreshPollen();
  });

  REGION_SELECT.addEventListener("change", () => {
    const found = REGIONS.find((region) => region.name === REGION_SELECT.value);
    if (found) {
      selectedRegion = found;
      refreshAll();
    }
  });
}

function refreshAll() {
  refreshWeather();
  refreshPollen();
}

function updateClock() {
  const now = new Date();
  CURRENT_DATE_TEXT.textContent = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(now);

  CURRENT_TIME_TEXT.textContent = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);
}

async function loadHolidays() {
  HOLIDAY_STATUS.textContent = "祝日APIを読み込み中です。";
  HOLIDAY_STATUS.className = "status-text subtle";

  for (const url of [HOLIDAY_URL, HOLIDAY_PROXY_URL]) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      holidayMap = new Map(Object.entries(data));
      HOLIDAY_STATUS.textContent = `祝日APIを読み込みました（${holidayMap.size}件）`;
      HOLIDAY_STATUS.className = "status-text subtle ok";
      return;
    } catch (error) {
      console.warn("祝日API読み込み失敗:", url, error);
    }
  }

  HOLIDAY_STATUS.textContent = "祝日APIの取得に失敗しました。";
  HOLIDAY_STATUS.className = "status-text subtle error";
}

function renderCalendar() {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  MONTH_LABEL.textContent = `${year}年${month + 1}月`;
  CALENDAR_GRID.innerHTML = "";

  const firstDate = new Date(year, month, 1);
  const startDay = firstDate.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const todayKey = toLocalDateKey(new Date());

  for (let index = 0; index < 42; index += 1) {
    const cell = document.createElement("div");
    cell.className = "day-cell";

    let dayNumber = 0;
    let cellDate = null;
    let isCurrentMonth = true;

    if (index < startDay) {
      dayNumber = prevMonthDays - startDay + index + 1;
      cellDate = new Date(year, month - 1, dayNumber);
      isCurrentMonth = false;
    } else if (index >= startDay + daysInMonth) {
      dayNumber = index - (startDay + daysInMonth) + 1;
      cellDate = new Date(year, month + 1, dayNumber);
      isCurrentMonth = false;
    } else {
      dayNumber = index - startDay + 1;
      cellDate = new Date(year, month, dayNumber);
    }

    const dateKey = toLocalDateKey(cellDate);
    const holidayName = holidayMap.get(dateKey);

    if (!isCurrentMonth) {
      cell.classList.add("other-month");
    }
    if (dateKey === todayKey) {
      cell.classList.add("today");
    }
    if (holidayName) {
      cell.classList.add("holiday");
    }

    const dayNum = document.createElement("div");
    dayNum.className = "day-num";
    dayNum.textContent = String(dayNumber);

    const weekday = cellDate.getDay();
    if (weekday === 0 || holidayName) {
      dayNum.classList.add("sun");
    } else if (weekday === 6) {
      dayNum.classList.add("sat");
    }

    cell.appendChild(dayNum);

    if (holidayName && isCurrentMonth) {
      const holidayText = document.createElement("div");
      holidayText.className = "holiday-name";
      holidayText.textContent = holidayName;
      cell.appendChild(holidayText);
    }

    CALENDAR_GRID.appendChild(cell);
  }

  renderHolidayList(year, month);
}

function renderHolidayList(year, month) {
  HOLIDAY_LIST.innerHTML = "";
  const entries = [...holidayMap.entries()]
    .filter(([dateKey]) => {
      const date = new Date(`${dateKey}T00:00:00`);
      return date.getFullYear() === year && date.getMonth() === month;
    })
    .sort((a, b) => a[0].localeCompare(b[0]));

  if (entries.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-text";
    empty.textContent = "この月の祝日はありません。";
    HOLIDAY_LIST.appendChild(empty);
    return;
  }

  entries.forEach(([dateKey, holidayName]) => {
    const item = document.createElement("li");
    item.className = "holiday-item";
    item.innerHTML = `<span>${holidayName}</span><span class="date">${formatDateLabel(dateKey)}</span>`;
    HOLIDAY_LIST.appendChild(item);
  });
}

async function refreshWeather() {
  WEATHER_STATUS.textContent = `${selectedRegion.name} の天気を取得中です。`;
  WEATHER_STATUS.className = "status-text";

  try {
    const url = new URL(WEATHER_BASE_URL);
    url.searchParams.set("latitude", String(selectedRegion.lat));
    url.searchParams.set("longitude", String(selectedRegion.lon));
    url.searchParams.set("timezone", "Asia/Tokyo");
    url.searchParams.set("current", "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m");
    url.searchParams.set("hourly", "temperature_2m,weather_code");
    url.searchParams.set("forecast_days", "1");

    const response = await fetch(url.toString(), { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    renderWeather(data);
    WEATHER_STATUS.textContent = `${selectedRegion.name} の天気を更新しました。`;
    WEATHER_STATUS.className = "status-text ok";
  } catch (error) {
    console.error(error);
    WEATHER_STATUS.textContent = `天気の取得に失敗しました: ${error.message}`;
    WEATHER_STATUS.className = "status-text error";
    WEATHER_NOW.innerHTML = "";
    WEATHER_TIMELINE.innerHTML = "";
  }
}

function renderWeather(data) {
  const current = data.current || {};
  const currentTemp = Math.round(current.temperature_2m ?? 0);
  const humidity = current.relative_humidity_2m ?? "-";
  const wind = current.wind_speed_10m ?? "-";
  const weatherCode = current.weather_code;

  WEATHER_NOW.innerHTML = `
    <div class="weather-summary">
      <div class="icon">${getWeatherEmojiFromCode(weatherCode, false)}</div>
      <div>
        <div><strong>${selectedRegion.name}</strong> / ${getWeatherLabel(weatherCode)}</div>
        <div class="temp">${currentTemp}℃</div>
        <div>湿度 ${humidity}% ・ 風速 ${wind}km/h</div>
      </div>
    </div>
  `;

  WEATHER_TIMELINE.innerHTML = "";
  const times = data.hourly?.time || [];
  const temps = data.hourly?.temperature_2m || [];
  const codes = data.hourly?.weather_code || [];
  const startIndex = Math.max(times.findIndex((value) => value === current.time), 0);

  for (let offset = 1; offset <= 3; offset += 1) {
    const index = startIndex + offset;
    if (!times[index]) {
      continue;
    }
    const hour = new Date(times[index]).toLocaleTimeString("ja-JP", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Tokyo"
    });

    const card = document.createElement("div");
    card.className = "weather-item";
    card.innerHTML = `
      <div class="hour">${hour}</div>
      <span class="icon">${getWeatherEmojiFromCode(codes[index], false)}</span>
      <div>${getWeatherLabel(codes[index])}</div>
      <div class="temp">${Math.round(temps[index] ?? 0)}℃</div>
    `;
    WEATHER_TIMELINE.appendChild(card);
  }
}

async function refreshPollen() {
  POLLEN_STATUS.textContent = `${selectedRegion.name} の花粉観測値を取得中です。`;
  POLLEN_STATUS.className = "status-text";

  try {
    const range = getPollenRange();
    const requestUrl = buildPollenUrl(selectedRegion.citycode, range.start, range.end);
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(requestUrl)}`;
    let csvText = "";
    let lastError = null;

    for (const url of [requestUrl, proxyUrl]) {
      try {
        const response = await fetch(url, { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        csvText = await response.text();
        if (csvText.trim()) {
          break;
        }
      } catch (error) {
        lastError = error;
        console.warn("花粉API取得失敗:", url, error);
      }
    }

    if (!csvText.trim()) {
      throw lastError || new Error("CSV が空です");
    }

    const rows = parsePollenCsv(csvText);
    renderPollen(rows);
  } catch (error) {
    console.error(error);
    POLLEN_STATUS.textContent = `花粉情報の取得に失敗しました: ${error.message}`;
    POLLEN_STATUS.className = "status-text error";
    POLLEN_NOW.innerHTML = "";
    POLLEN_TIMELINE.innerHTML = "";
  }
}

function buildPollenUrl(citycode, start, end) {
  const url = new URL(WEATHERNEWS_POLLEN_URL);
  url.searchParams.set("citycode", citycode);
  url.searchParams.set("start", start);
  url.searchParams.set("end", end);
  return url.toString();
}

function getPollenRange() {
  const now = new Date();
  const end = formatCompactDate(now);
  const startDate = new Date(now);
  startDate.setDate(now.getDate() - 1);
  const start = formatCompactDate(startDate);
  return { start, end };
}

function parsePollenCsv(csvText) {
  const lines = csvText.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  if (lines.length <= 1) {
    return [];
  }

  return lines.slice(1).map((line) => {
    const parts = line.split(",");
    return {
      citycode: parts[0]?.trim() || "",
      date: parts[1]?.trim() || "",
      pollen: Number(parts[2]?.trim() || "-9999")
    };
  }).filter((item) => item.date);
}

function renderPollen(rows) {
  const validRows = rows.filter((item) => item.pollen !== -9999);
  if (validRows.length === 0) {
    POLLEN_STATUS.textContent = `${selectedRegion.name} (${selectedRegion.pollenArea}) の花粉観測値が見つかりませんでした。`;
    POLLEN_STATUS.className = "status-text error";
    POLLEN_NOW.innerHTML = "";
    POLLEN_TIMELINE.innerHTML = "";
    return;
  }

  const latest = validRows[validRows.length - 1];
  const recent = validRows.slice(-3).reverse();

  POLLEN_NOW.innerHTML = `
    <div class="weather-summary">
      <div class="icon">🤧</div>
      <div>
        <div><strong>${selectedRegion.name}</strong> / ${selectedRegion.pollenArea}</div>
        <div class="temp">${latest.pollen}</div>
        <div>最新観測 ${formatDateTimeLabel(latest.date)} ・ 単位 個/cm²</div>
      </div>
    </div>
  `;

  POLLEN_TIMELINE.innerHTML = "";
  recent.forEach((item) => {
    const card = document.createElement("div");
    card.className = "weather-item";
    card.innerHTML = `
      <div class="hour">${formatHourLabel(item.date)}</div>
      <span class="icon">${getPollenEmoji(item.pollen)}</span>
      <div>${getPollenLevel(item.pollen)}</div>
      <div class="temp">${item.pollen}</div>
    `;
    POLLEN_TIMELINE.appendChild(card);
  });

  POLLEN_STATUS.textContent = `${selectedRegion.name} の最新観測を更新しました。`;
  POLLEN_STATUS.className = "status-text ok";
}

function formatCompactDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function formatDateTimeLabel(isoText) {
  return new Date(isoText).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
}

function formatHourLabel(isoText) {
  return new Date(isoText).toLocaleTimeString("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
}

function getPollenLevel(value) {
  if (value < 10) { return "少ない"; }
  if (value < 30) { return "やや多い"; }
  if (value < 60) { return "多い"; }
  return "かなり多い";
}

function getPollenEmoji(value) {
  if (value < 10) { return "🙂"; }
  if (value < 30) { return "😷"; }
  if (value < 60) { return "🤧"; }
  return "🥵";
}

function getWeatherLabel(code) {
  if (code === 0) { return "快晴"; }
  if ([1].includes(code)) { return "晴れ"; }
  if ([2].includes(code)) { return "一部くもり"; }
  if ([3].includes(code)) { return "くもり"; }
  if ([45, 48].includes(code)) { return "霧"; }
  if ([51, 53, 55, 56, 57].includes(code)) { return "霧雨"; }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) { return "雨"; }
  if ([71, 73, 75, 77, 85, 86].includes(code)) { return "雪"; }
  if ([95, 96, 99].includes(code)) { return "雷雨"; }
  return "天気情報";
}

function getWeatherEmojiFromCode(code) {
  if (code === 0) { return "☀️"; }
  if ([1, 2].includes(code)) { return "🌤️"; }
  if ([3].includes(code)) { return "☁️"; }
  if ([45, 48].includes(code)) { return "🌫️"; }
  if ([51, 53, 55, 56, 57].includes(code)) { return "🌦️"; }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) { return "🌧️"; }
  if ([71, 73, 75, 77, 85, 86].includes(code)) { return "❄️"; }
  if ([95, 96, 99].includes(code)) { return "⛈️"; }
  return "🌈";
}

function toLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateLabel(dateKey) {
  const date = new Date(`${dateKey}T00:00:00`);
  return new Intl.DateTimeFormat("ja-JP", {
    month: "long",
    day: "numeric",
    weekday: "short"
  }).format(date);
}

init();
