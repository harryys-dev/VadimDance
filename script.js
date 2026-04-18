const player = document.getElementById("player");
const gif = document.getElementById("gif");
const titleEl = document.getElementById("title");
const artistEl = document.getElementById("artist");
const progressEl = document.getElementById("progress");
const timeEl = document.getElementById("time");
const playBtn = document.getElementById("play-btn");

const API_URL = "https://demo.azuracast.com/api/nowplaying/1";

let isPlaying = false;
let updateTimer = null;
let failCount = 0;
let currentSongId = null;

let localElapsed = 0;
let localDuration = 0;
let secondTimer = null;

const chars =
  "!@#$%^&*()_+-=[]{}|;:',.<>?/~0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// --- SCRAMBLE ANIMATION ---
function scrambleText(element, newText) {
  if (element.innerText === newText) return;
  const oldLength = element.innerText.length;
  const newLength = newText.length;
  const maxLength = Math.max(oldLength, newLength);
  let iteration = 0;

  const interval = setInterval(() => {
    let displayText = "";
    for (let i = 0; i < maxLength; i++) {
      if (i < newLength) {
        displayText +=
          i < iteration
            ? newText[i]
            : chars[Math.floor(Math.random() * chars.length)];
      } else {
        displayText += " ";
      }
    }
    element.innerText = displayText;
    if (iteration >= newLength) {
      clearInterval(interval);
      element.innerText = newText;
    }
    iteration += 0.1;
  }, 30);
}

// --- DYNAMIC THEME ---
function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return hash;
}

function setDynamicTheme(title, artist, songId) {
  if (songId === currentSongId) return;
  currentSongId = songId;
  const combinedString = (title + artist).toLowerCase();
  const hash = hashCode(combinedString);
  const hue = Math.abs(hash) % 360;

  const base = `hsl(${hue}, 100%, 60%)`;
  const shade = `hsl(${hue}, 80%, 25%)`;
  const glow = `hsla(${hue}, 100%, 50%, 0.2)`;

  const root = document.documentElement;
  root.style.setProperty("--color-base", base);
  root.style.setProperty("--color-shade", shade);
  root.style.setProperty("--color-glow", glow);
}

// --- TIMER LOGIC ---
function updateUI() {
  if (localDuration <= 0) return;
  if (localElapsed > localDuration) localElapsed = localDuration;
  const progress = (localElapsed / localDuration) * 100;
  progressEl.style.width = `${progress}%`;
  timeEl.textContent = `${formatTime(localElapsed)} / ${formatTime(localDuration)}`;
}

function tickTimer() {
  if (isPlaying && localDuration > 0) {
    localElapsed++;
    updateUI();
  }
}

function startSecondTimer() {
  if (secondTimer) clearInterval(secondTimer);
  secondTimer = setInterval(tickTimer, 1000);
}

function stopSecondTimer() {
  if (secondTimer) {
    clearInterval(secondTimer);
    secondTimer = null;
  }
}

// --- API FETCH ---
async function fetchNowPlaying() {
  try {
    const res = await fetch(`${API_URL}?_=${Date.now()}`);
    if (!res.ok) throw new Error("HTTP Error");
    const data = await res.json();
    failCount = 0;

    const station = Array.isArray(data) ? data[0] : data;

    if (!station || !station.is_online) {
      stopSecondTimer();
      scrambleText(titleEl, "STATION OFFLINE");
      scrambleText(artistEl, "Waiting for reset...");
      return;
    }

    const streamUrl = station.station.listen_url;
    if (streamUrl && player.src !== streamUrl) {
      player.src = streamUrl;
      if (isPlaying) player.play().catch(() => {});
    }

    if (station.now_playing && station.now_playing.song) {
      const song = station.now_playing.song;
      scrambleText(titleEl, song.title || "---");
      scrambleText(artistEl, song.artist || "---");

      setDynamicTheme(song.title, song.artist, song.id);

      const newElapsed = Math.floor(station.now_playing.elapsed);
      const newDuration = Math.floor(station.now_playing.duration);

      if (
        newDuration !== localDuration ||
        Math.abs(newElapsed - localElapsed) > 2
      ) {
        localElapsed = newElapsed;
        localDuration = newDuration;
        updateUI();
      }
    }
  } catch (error) {
    failCount++;
    if (failCount > 1) {
      stopSecondTimer();
      scrambleText(titleEl, "CONNECTION LOST");
      scrambleText(artistEl, "Reconnecting...");
    }
    clearInterval(updateTimer);
    setTimeout(() => {
      updateTimer = setInterval(fetchNowPlaying, 15000);
      fetchNowPlaying();
    }, 30000);
  }
}

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${sec}`;
}

// --- PLAY BUTTON ---
playBtn.addEventListener("click", () => {
  if (isPlaying) {
    player.pause();
    stopSecondTimer();
    gif.classList.remove("playing");
    playBtn.textContent = "▶ PLAY";
  } else {
    player
      .play()
      .then(() => {
        startSecondTimer();
        gif.classList.add("playing");
        playBtn.textContent = "⏸ PAUSE";
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          console.log("Браузер заблокировал автозапуск");
      });
  }
  isPlaying = !isPlaying;
});

// ==========================================
// НОВЫЕ ФИЧИ: ДОЖДЬ И ZA WARUDO
// ==========================================

// 1. ДОЖДЬ ИЗ СИМВОЛОВ (ゴ)
// 1. ДОЖДЬ ИЗ СИМВОЛОВ (ゴ)
function spawnMenacingChar() {
  const container = document.getElementById("menacing-container");
  if (!container) return;

  // Ограничение, чтобы не лагало (увеличил до 25)
  if (container.children.length > 25) return;

  const char = document.createElement("span");
  char.innerText = "ゴ";
  char.className = "menicing-char";

  // Рандомная позиция по горизонтали
  char.style.left = Math.random() * 100 + "%";

  // Рандомная скорость падения (от 2 до 5 секунд)
  char.style.animationDuration = Math.random() * 3 + 2 + "s";

  // УБРАЛ СТРОКУ С opacity, теперь используется красивое значение из CSS

  container.appendChild(char);

  // Удаляем символ из DOM, когда он упадет
  setTimeout(() => {
    char.remove();
  }, 5000);
}

// Запускаем генератор дождя
setInterval(spawnMenacingChar, 300); // Каждые 0.3 секунды

// 2. ПАСХАЛКА: ZA WARUDO (ЖЕСТКИЙ ВАРИАНТ ЧЕРЕЗ JS)
const terminal = document.querySelector(".terminal");
const zaSound = document.getElementById("za-sound");
let timeIsStopped = false;

terminal.addEventListener("dblclick", () => {
  if (timeIsStopped) return;

  timeIsStopped = true;

  // 1. Играем звук
  if (zaSound) {
    zaSound.currentTime = 0;
    zaSound.play().catch((e) => console.log("Файл za-warudo.mp3 не найден!"));
  }

  // 2. ЖЕСТКО убиваем таймер и музыку
  stopSecondTimer();
  player.pause();

  // 3. НАКЛАДЫВАЕМ ФИЛЬТР НАПРЯМУЮ ЧЕРЕЗ JS (мимо CSS классов!)
  terminal.style.filter =
    "grayscale(100%) contrast(1.5) brightness(0.9) sepia(40%)";
  terminal.style.boxShadow = "0 0 60px rgba(0, 0, 0, 0.9)";
  terminal.style.transition = "filter 0.2s ease-out, box-shadow 0.2s ease-out";

  // 4. Меняем кнопку
  playBtn.textContent = "⏳ TIME STOP";
  playBtn.style.color = "#fff";
  playBtn.style.borderColor = "#fff";

  // 5. Экран с надписью
  const overlay = document.createElement("div");
  overlay.id = "za-warudo-overlay";
  overlay.innerHTML = `
        <div style="font-size: 64px; margin-bottom: 20px; color: #d4af37; text-shadow: 2px 2px 0px #000;">ZA WARUDO!</div>
        <div style="font-size: 24px; color: #ccc; text-shadow: 1px 1px 0px #000;">TOKI WO TOMARE</div>
        <div style="font-size: 14px; color: #666; margin-top: 40px;">[ CLICK TO RESUME ]</div>
    `;
  document.body.appendChild(overlay);

  overlay.addEventListener("click", resumeTime);
});

function resumeTime() {
  timeIsStopped = false;

  // Убираем экран
  const overlay = document.getElementById("za-warudo-overlay");
  if (overlay) overlay.remove();

  // УБИРАЕМ ФИЛЬТР НАПРЯМУЮ ЧЕРЕЗ JS
  terminal.style.filter = "";
  terminal.style.boxShadow = "";
  terminal.style.transition = "";

  // Возвращаем кнопку
  playBtn.style.color = "";
  playBtn.style.borderColor = "";
  playBtn.textContent = "⏸ PAUSE";

  // Возобновляем время
  isPlaying = true;
  player.play();
  startSecondTimer();
}

// ИНИЦИАЛИЗАЦИЯ
fetchNowPlaying();
updateTimer = setInterval(fetchNowPlaying, 15000);
