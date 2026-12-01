const ALIAS = { Namangan: 'Namangan', samarqand: 'Samarkand', buxoro: 'Bukhara', andijon: 'Andijan', fargona: 'Fergana', "farg'ona": 'Fergana', urganch: 'Urgench', termiz: 'Termez', navoiy: 'Navoi', jizzax: 'Jizzakh', parij: 'Paris', tokio: 'Tokyo', dubay: 'Dubai', moskva: 'Moscow', 'nyu-york': 'New York' };
const CITIES = [['Namangan', "O'zbekiston", 41.3, 69.22], ['Samarqand', "O'zbekiston", 39.65, 66.96], ['Buxoro', "O'zbekiston", 39.77, 64.42], ['London', 'Buyuk Britaniya', 51.51, -0.13], ['Dubay', 'BAA', 25.2, 55.27], ['Tokio', 'Yaponiya', 35.68, 139.69]];
const CODES = [[0, 'Ochiq osmon', 'sun', 'sky-clear'], [2, 'Biroz bulutli', 'partly', 'sky-clear'], [3, 'Bulutli', 'cloud', 'sky-cloud'], [48, 'Tuman', 'fog', 'sky-cloud'], [67, "Yomg'ir", 'rain', 'sky-rain'], [77, 'Qor', 'snow', 'sky-snow'], [82, "Yomg'ir", 'rain', 'sky-rain'], [86, 'Qor', 'snow', 'sky-snow'], [99, 'Momaqaldiroq', 'storm', 'sky-rain']];
const DAYS = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];
const state = { unit: 'C', city: 'Toshkent', data: null, grid: [] };
const $ = (id) => document.getElementById(id);
const ico = (id, cls = 'w-ico') => `<svg class="${cls}" aria-hidden="true"><use href="#ico-${id}"/></svg>`;
export const normalizeCity = (q) => ALIAS[q.trim().toLowerCase()] || q.trim();
export const fmtTemp = (c, u = 'C') => `${Math.round(u === 'F' ? c * 1.8 + 32 : c)}°${u}`;
export const codeInfo = (c) => (CODES.find(([m]) => c <= m) || CODES[8]).slice(1);

function render() {
  if (!state.data) return;
  const { data: { current: cur, hourly: hr, daily: dy, country }, unit, city, grid } = state;
  const [label, icon, sky] = codeInfo(cur.weather_code);
  $('bugun').className = `hero-card ${sky}`;
  $('city-title').textContent = city;
  $('city-meta').textContent = `${country} · Mahalliy vaqt ${cur.time.slice(11, 16)}`;
  $('hero-icon').innerHTML = ico(icon, 'hero-svg');
  $('main-temp').textContent = fmtTemp(cur.temperature_2m, unit);
  $('main-cond').textContent = label;
  $('main-range').textContent = `His qilinishi ${fmtTemp(cur.apparent_temperature, unit)} · Min ${fmtTemp(dy.temperature_2m_min[0], unit)} / Max ${fmtTemp(dy.temperature_2m_max[0], unit)}`;
  $('m-hum').textContent = `${cur.relative_humidity_2m}%`;
  $('m-wind').textContent = `${Math.round(cur.wind_speed_10m)} km/s`;
  $('m-pres').textContent = `${Math.round(cur.surface_pressure)} gPa`;
  $('m-rain').textContent = `${dy.precipitation_probability_max?.[0] ?? 0}%`;
  const hIdx = Math.max(0, hr.time.findIndex((t) => t >= cur.time.slice(0, 13)));
  $('hourly-list').innerHTML = Array.from({ length: 8 }, (_, i) => {
    const k = hIdx + i * 3;
    const [, ic] = codeInfo(hr.weather_code[k] ?? 0);
    return `<li class="hour-item"><span>${(hr.time[k] || '').slice(11, 16)}</span>${ico(ic)}<strong>${fmtTemp(hr.temperature_2m[k] ?? cur.temperature_2m, unit)}</strong></li>`;
  }).join('');
  const [wMin, wMax] = [Math.min(...dy.temperature_2m_min), Math.max(...dy.temperature_2m_max)];
  $('daily-list').innerHTML = dy.time.slice(0, 7).map((d, i) => {
    const [lbl, ic] = codeInfo(dy.weather_code[i]);
    const name = i === 0 ? 'Bugun' : i === 1 ? 'Ertaga' : DAYS[new Date(`${d}T12:00`).getDay()];
    const left = ((dy.temperature_2m_min[i] - wMin) / Math.max(1, wMax - wMin)) * 100;
    const width = Math.max(8, ((dy.temperature_2m_max[i] - dy.temperature_2m_min[i]) / Math.max(1, wMax - wMin)) * 100);
    return `<li class="day-row"><span class="day-name">${name}</span><span class="day-cond">${ico(ic)}<span>${lbl}</span></span><span class="day-rain">${dy.precipitation_probability_max?.[i] ?? 0}%</span><span class="day-min">${fmtTemp(dy.temperature_2m_min[i], unit)}</span><svg class="bar-svg" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect class="bar-bg" width="100" height="6" rx="3"/><rect class="bar-fill" x="${left.toFixed(1)}" width="${width.toFixed(1)}" height="6" rx="3"/></svg><span class="day-max">${fmtTemp(dy.temperature_2m_max[i], unit)}</span></li>`;
  }).join('');
  $('city-grid').innerHTML = grid.map((g) => {
    const [lbl, ic] = codeInfo(g.code);
    return `<button type="button" class="city-card${g.name === city ? ' active' : ''}" data-city="${g.name}"><div class="cc-top"><div><strong>${g.name}</strong><span>${g.country}</span></div>${ico(ic)}</div><div class="cc-bot"><span class="cc-temp">${fmtTemp(g.temp, unit)}</span><span class="cc-lbl">${lbl}</span></div></button>`;
  }).join('');
  document.querySelectorAll('.quick-btn').forEach((b) => b.classList.toggle('active', b.dataset.city === city));
}

async function selectCity(raw) {
  const q = raw.trim();
  if (!q) return ($('status-msg').textContent = 'Iltimos, shahar nomini kiriting.');
  $('status-msg').textContent = `${q} ob-havosi yuklanmoqda...`;
  try {
    const preset = CITIES.find((c) => c[0].toLowerCase() === q.toLowerCase());
    let [name, country, lat, lon] = preset || [q, '', 0, 0];
    if (!preset) {
      const geo = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(normalizeCity(q))}&count=1`)).json();
      if (!geo.results?.length) throw new Error('Not found');
      ({ latitude: lat, longitude: lon, name, country = '' } = geo.results[0]);
    }
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`);
    state.data = { ...(await res.json()), country };
    state.city = name;
    $('status-msg').textContent = '';
    render();
  } catch { $('status-msg').textContent = `"${q}" topilmadi. Boshqa shahar nomini kiriting.`; }
}

if (typeof document !== 'undefined') {
  $('search-form').addEventListener('submit', (e) => { e.preventDefault(); selectCity($('city-input').value); });
  $('unit-btn').addEventListener('click', () => { state.unit = state.unit === 'C' ? 'F' : 'C'; $('unit-btn').textContent = state.unit === 'C' ? '°F ga o‘tish' : '°C ga o‘tish'; render(); });
  document.body.addEventListener('click', (e) => { const b = e.target.closest('[data-city]'); if (b) selectCity(b.dataset.city); });
  fetch(`https://api.open-meteo.com/v1/forecast?latitude=${CITIES.map((c) => c[2]).join(',')}&longitude=${CITIES.map((c) => c[3]).join(',')}&current=temperature_2m,weather_code`)
    .then((r) => r.json())
    .then((res) => { state.grid = CITIES.map((c, i) => ({ name: c[0], country: c[1], temp: res[i]?.current?.temperature_2m ?? 12, code: res[i]?.current?.weather_code ?? 0 })); render(); })
    .catch(() => {});
  selectCity('Toshkent');
}