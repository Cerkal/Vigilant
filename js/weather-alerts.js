/* ============================================
   Vigilant Horticultural Group - Weather Alert System
   Fetches Open-Meteo forecast for Treasure Coast, FL
   and highlights relevant services when conditions warrant.
   ============================================ */

(function () {
  'use strict';

  var LATITUDE = 27.2;
  var LONGITUDE = -80.3;
  var FORECAST_DAYS = 3;

  var API_URL =
    'https://api.open-meteo.com/v1/forecast' +
    '?latitude=' + LATITUDE +
    '&longitude=' + LONGITUDE +
    '&hourly=temperature_2m,precipitation_probability,windspeed_10m,relative_humidity_2m' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max' +
    '&forecast_days=' + FORECAST_DAYS +
    '&timezone=America/New_York' +
    '&temperature_unit=fahrenheit' +
    '&windspeed_unit=mph' +
    '&precipitation_unit=inch';

  var SERVICE_MAP = {
    freeze: {
      icon: '&#10052;&#65039;',
      title: 'Freeze & Frost Alert',
      service: 'Freeze Damage Landscape Assessment',
      description: 'Near-freezing temperatures are in the forecast for the Treasure Coast. Cold stress can damage palms, tropicals, and ornamentals — sometimes in ways that aren\'t visible for weeks.',
      cta: 'Schedule a Freeze Damage Assessment',
      link: 'services.html',
      priority: 1
    },
    wind: {
      icon: '&#127744;',
      title: 'High Wind Advisory',
      service: 'Plant Health Diagnostics',
      description: 'Strong winds are expected in the Treasure Coast region. High winds can cause structural damage to trees, break limbs, and stress root systems — leading to decline if not assessed.',
      cta: 'Request a Plant Health Evaluation',
      link: 'services.html',
      priority: 2
    },
    heavyRain: {
      icon: '&#127783;&#65039;',
      title: 'Heavy Rainfall Expected',
      service: 'Irrigation Observation & Reporting',
      description: 'Significant rainfall is forecast for the Treasure Coast. Oversaturation can cause root rot, fungal issues, and expose irrigation inefficiencies across your landscape.',
      cta: 'Schedule an Irrigation Evaluation',
      link: 'services.html',
      priority: 3
    },
    heat: {
      icon: '&#9728;&#65039;',
      title: 'Extreme Heat Warning',
      service: 'Plant Health Diagnostics',
      description: 'Extreme heat is forecast for the Treasure Coast. Prolonged high temperatures stress plants, accelerate moisture loss, and can cause irreversible damage without proper care.',
      cta: 'Request a Plant Health Evaluation',
      link: 'services.html',
      priority: 4
    },
    humidity: {
      icon: '&#129440;',
      title: 'Fungal Risk — High Humidity',
      service: 'Plant Health Diagnostics',
      description: 'Hot, humid conditions are forecast for the Treasure Coast. These conditions create ideal environments for fungal disease, mold, and pest outbreaks in your landscape.',
      cta: 'Schedule a Plant Health Diagnostic',
      link: 'services.html',
      priority: 5
    }
  };

  var THRESHOLDS = {
    freezeTemp: 36,
    windSpeed: 30,
    heavyRainInches: 2,
    heatTemp: 95,
    humidityPct: 90,
    humidityHeatTemp: 80
  };

  function analyzeWeather(data) {
    var alerts = [];
    var hourly = data.hourly;
    var daily = data.daily;
    var hoursToCheck = Math.min(hourly.time.length, 72);

    var minTemp = Infinity;
    var maxWind = 0;
    var humidHeatHours = 0;
    var maxTemp = -Infinity;

    for (var i = 0; i < hoursToCheck; i++) {
      var temp = hourly.temperature_2m[i];
      var wind = hourly.windspeed_10m[i];
      var humidity = hourly.relative_humidity_2m[i];

      if (temp < minTemp) minTemp = temp;
      if (temp > maxTemp) maxTemp = temp;
      if (wind > maxWind) maxWind = wind;
      if (humidity >= THRESHOLDS.humidityPct && temp >= THRESHOLDS.humidityHeatTemp) {
        humidHeatHours++;
      }
    }

    var maxDailyRain = 0;
    for (var d = 0; d < daily.precipitation_sum.length; d++) {
      if (daily.precipitation_sum[d] > maxDailyRain) {
        maxDailyRain = daily.precipitation_sum[d];
      }
    }

    if (minTemp <= THRESHOLDS.freezeTemp) {
      alerts.push(buildAlert('freeze', minTemp));
    }
    if (maxWind >= THRESHOLDS.windSpeed) {
      alerts.push(buildAlert('wind', maxWind));
    }
    if (maxDailyRain >= THRESHOLDS.heavyRainInches) {
      alerts.push(buildAlert('heavyRain', maxDailyRain));
    }
    if (maxTemp >= THRESHOLDS.heatTemp) {
      alerts.push(buildAlert('heat', maxTemp));
    }
    if (humidHeatHours >= 6) {
      alerts.push(buildAlert('humidity', humidHeatHours));
    }

    alerts.sort(function (a, b) { return a.priority - b.priority; });
    return alerts;
  }

  function buildAlert(type, value) {
    var info = SERVICE_MAP[type];
    var detail = '';

    switch (type) {
      case 'freeze':
        detail = 'Forecast low: ' + Math.round(value) + '°F';
        break;
      case 'wind':
        detail = 'Wind gusts up to ' + Math.round(value) + ' mph expected';
        break;
      case 'heavyRain':
        detail = 'Up to ' + value.toFixed(1) + '" of rain forecast';
        break;
      case 'heat':
        detail = 'Temperatures reaching ' + Math.round(value) + '°F';
        break;
      case 'humidity':
        detail = value + '+ hours of high-humidity heat expected';
        break;
    }

    return {
      type: type,
      priority: info.priority,
      icon: info.icon,
      title: info.title,
      service: info.service,
      description: info.description,
      detail: detail,
      cta: info.cta,
      link: info.link
    };
  }

  function renderAlerts(alerts) {
    var container = document.getElementById('weather-alert-banner');
    if (!container) return;
    if (alerts.length === 0) {
      container.style.display = 'none';
      return;
    }

    var html = '';
    alerts.forEach(function (alert) {
      html +=
        '<div class="weather-alert weather-alert--' + alert.type + '">' +
          '<div class="container">' +
            '<div class="weather-alert__inner">' +
              '<div class="weather-alert__icon">' + alert.icon + '</div>' +
              '<div class="weather-alert__content">' +
                '<div class="weather-alert__badge">' + alert.detail + '</div>' +
                '<h3 class="weather-alert__title">' + alert.title + '</h3>' +
                '<p class="weather-alert__desc">' + alert.description + '</p>' +
                '<p class="weather-alert__service">Recommended service: <strong>' + alert.service + '</strong></p>' +
              '</div>' +
              '<div class="weather-alert__action">' +
                '<a href="' + alert.link + '" class="btn btn-primary">' + alert.cta + '</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
    });

    container.innerHTML = html;
    container.style.display = 'block';
  }

  var CACHE_KEY = 'vhg_weather_cache';
  var CACHE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

  function loadCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var entry = JSON.parse(raw);
      if (Date.now() - entry.ts > CACHE_TTL_MS) return null;
      return entry.data;
    } catch (e) {
      return null;
    }
  }

  function saveCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: data }));
    } catch (e) {
      // localStorage unavailable or full — silently skip
    }
  }

  function init() {
    var cached = loadCache();
    if (cached) {
      renderAlerts(analyzeWeather(cached));
      return;
    }

    fetch(API_URL)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        saveCache(data);
        renderAlerts(analyzeWeather(data));
      })
      .catch(function (err) {
        console.warn('Weather alert fetch failed:', err);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
