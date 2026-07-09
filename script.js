
// ── Playlist Data (8 sample songs with placeholder MP3s) ──
const playlistData = [
  {
    title: "Neon Dreams",
    artist: "Synthwave Collective",
    cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&h=200&fit=crop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    duration: "6:12"
  },
  {
    title: "Midnight City",
    artist: "Lunar Echoes",
    cover: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=200&h=200&fit=crop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    duration: "7:05"
  },
  {
    title: "Ocean Breeze",
    artist: "Coastal Vibes",
    cover: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&h=200&fit=crop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    duration: "5:44"
  },
  {
    title: "Electric Soul",
    artist: "Voltage Band",
    cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&h=200&fit=crop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
    duration: "6:22"
  },
  {
    title: "Golden Hour",
    artist: "Sunset Orchestra",
    cover: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=200&h=200&fit=crop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
    duration: "7:38"
  },
  {
    title: "Urban Pulse",
    artist: "Metro Beats",
    cover: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=200&h=200&fit=crop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
    duration: "6:48"
  },
  {
    title: "Starlight",
    artist: "Cosmic Drift",
    cover: "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=200&h=200&fit=crop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3",
    duration: "5:56"
  },
  {
    title: "Forest Rain",
    artist: "Nature Sounds",
    cover: "https://images.unsplash.com/photo-1446057032654-9d8885db76c6?w=200&h=200&fit=crop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
    duration: "6:33"
  }
];

// ── State Management ──
let currentIndex = 0;          // Index of currently playing song
let isPlaying = false;         // Playback state
let isShuffle = false;         // Shuffle mode toggle
let repeatMode = 0;            // 0 = off, 1 = repeat all, 2 = repeat one
let favorites = new Set();     // Set of favorited song indices
let filteredPlaylist = [...playlistData]; // For search filtering
let isDragging = false;        // Progress bar drag state

// ── Audio Element ──
const audio = new Audio();
audio.crossOrigin = "anonymous";

// ── DOM Element References ──
const el = {
  albumArt: document.getElementById('albumArt'),
  albumArtWrapper: document.getElementById('albumArtWrapper'),
  songTitle: document.getElementById('songTitle'),
  songArtist: document.getElementById('songArtist'),
  currentTime: document.getElementById('currentTime'),
  totalDuration: document.getElementById('totalDuration'),
  progressBarContainer: document.getElementById('progressBarContainer'),
  progressBarFill: document.getElementById('progressBarFill'),
  playPauseBtn: document.getElementById('playPauseBtn'),
  playIcon: document.getElementById('playIcon'),
  pauseIcon: document.getElementById('pauseIcon'),
  prevBtn: document.getElementById('prevBtn'),
  nextBtn: document.getElementById('nextBtn'),
  shuffleBtn: document.getElementById('shuffleBtn'),
  repeatBtn: document.getElementById('repeatBtn'),
  volumeSlider: document.getElementById('volumeSlider'),
  volIcon: document.getElementById('volIcon'),
  playlistContainer: document.getElementById('playlistContainer'),
  searchInput: document.getElementById('searchInput'),
  toast: document.getElementById('toast')
};

// ═══════════════════════════════════════════════════════════════
//  UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Formats seconds into MM:SS display string
 */
function formatTime(seconds) {
  if (isNaN(seconds) || seconds === Infinity) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Shows a temporary toast notification
 */
function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('show');
  setTimeout(() => el.toast.classList.remove('show'), 2000);
}

/**
 * Saves player state to localStorage
 */
function saveState() {
  try {
    localStorage.setItem('musicPlayerState', JSON.stringify({
      currentIndex,
      volume: audio.volume,
      favorites: Array.from(favorites)
    }));
  } catch (e) {
    // localStorage not available (private mode)
  }
}

/**
 * Loads player state from localStorage
 */
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem('musicPlayerState'));
    if (saved) {
      currentIndex = saved.currentIndex || 0;
      if (saved.volume !== undefined) audio.volume = saved.volume;
      if (saved.favorites) favorites = new Set(saved.favorites);
    }
  } catch (e) {
    // No saved state or localStorage unavailable
  }
}

// ═══════════════════════════════════════════════════════════════
//  PLAYLIST RENDERING
// ═══════════════════════════════════════════════════════════════

/**
 * Renders the playlist with current filtering and active highlighting
 */
function renderPlaylist() {
  el.playlistContainer.innerHTML = '';

  if (filteredPlaylist.length === 0) {
    el.playlistContainer.innerHTML = `
      <div class="empty-playlist">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
        </svg>
        <p>No songs found</p>
      </div>`;
    return;
  }

  filteredPlaylist.forEach((song) => {
    const originalIdx = playlistData.indexOf(song);
    const isActive = originalIdx === currentIndex;
    const isFav = favorites.has(originalIdx);

    const item = document.createElement('div');
    item.className = `song-item${isActive ? ' active' : ''}`;
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');
    item.setAttribute('aria-label', `${song.title} by ${song.artist}`);

    item.innerHTML = `
      <div class="playing-indicator" aria-hidden="true"></div>
      <img class="song-item-thumb" src="${song.cover}" alt="" loading="lazy">
      <div class="song-item-info">
        <div class="song-item-title">${song.title}</div>
        <div class="song-item-artist">${song.artist}</div>
      </div>
      <span class="song-item-duration">${song.duration}</span>
      <button class="song-item-fav${isFav ? ' favorited' : ''}" 
              data-idx="${originalIdx}" 
              aria-label="${isFav ? 'Remove from favorites' : 'Add to favorites'}"
              title="${isFav ? 'Remove from favorites' : 'Add to favorites'}">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      </button>
    `;

    // Click to play (but not when clicking favorite button)
    item.addEventListener('click', (e) => {
      if (e.target.closest('.song-item-fav')) return;
      currentIndex = originalIdx;
      loadSong(currentIndex);
      playAudio();
    });

    // Keyboard accessibility for playlist items
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        currentIndex = originalIdx;
        loadSong(currentIndex);
        playAudio();
      }
    });

    // Favorite button handler
    const favBtn = item.querySelector('.song-item-fav');
    favBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavorite(originalIdx);
    });

    el.playlistContainer.appendChild(item);
  });
}

/**
 * Toggles favorite status for a song
 */
function toggleFavorite(index) {
  if (favorites.has(index)) {
    favorites.delete(index);
    showToast('Removed from favorites');
  } else {
    favorites.add(index);
    showToast('Added to favorites');
  }
  renderPlaylist();
  saveState();
}

// ═══════════════════════════════════════════════════════════════
//  SONG LOADING
// ═══════════════════════════════════════════════════════════════

/**
 * Loads a song by index and updates the UI
 */
function loadSong(index) {
  const song = playlistData[index];
  if (!song) return;

  // Update audio source
  audio.src = song.src;

  // Update visual elements
  el.albumArt.src = song.cover;
  el.songTitle.textContent = song.title;
  el.songArtist.textContent = song.artist;
  el.totalDuration.textContent = song.duration;
  el.currentTime.textContent = "0:00";
  el.progressBarFill.style.width = "0%";
  el.progressBarContainer.setAttribute('aria-valuenow', '0');

  // Update page title
  document.title = `${song.title} — ${song.artist}`;

  // Refresh playlist to show active state
  renderPlaylist();
  saveState();
}

// ═══════════════════════════════════════════════════════════════
//  PLAYBACK CONTROLS
// ═══════════════════════════════════════════════════════════════

/**
 * Starts playback
 */
function playAudio() {
  const playPromise = audio.play();
  if (playPromise !== undefined) {
    playPromise
      .then(() => {
        isPlaying = true;
        updatePlayPauseUI();
        el.albumArtWrapper.classList.add('playing');
      })
      .catch(() => {
        // Autoplay blocked or network error — stay paused
      });
  }
}

/**
 * Pauses playback
 */
function pauseAudio() {
  audio.pause();
  isPlaying = false;
  updatePlayPauseUI();
  el.albumArtWrapper.classList.remove('playing');
}

/**
 * Toggles between play and pause
 */
function togglePlayPause() {
  if (isPlaying) {
    pauseAudio();
  } else {
    playAudio();
  }
}

/**
 * Updates the play/pause button icon and label
 */
function updatePlayPauseUI() {
  if (isPlaying) {
    el.playIcon.style.display = 'none';
    el.pauseIcon.style.display = 'block';
    el.playPauseBtn.setAttribute('aria-label', 'Pause');
    el.playPauseBtn.setAttribute('title', 'Pause');
  } else {
    el.playIcon.style.display = 'block';
    el.pauseIcon.style.display = 'none';
    el.playPauseBtn.setAttribute('aria-label', 'Play');
    el.playPauseBtn.setAttribute('title', 'Play');
  }
}

/**
 * Plays the next song (respects shuffle mode)
 */
function nextSong() {
  if (isShuffle) {
    let nextIdx;
    do {
      nextIdx = Math.floor(Math.random() * playlistData.length);
    } while (nextIdx === currentIndex && playlistData.length > 1);
    currentIndex = nextIdx;
  } else {
    currentIndex = (currentIndex + 1) % playlistData.length;
  }
  loadSong(currentIndex);
  playAudio();
}

/**
 * Plays the previous song (or restarts if > 3s in)
 */
function prevSong() {
  // If more than 3 seconds in, restart current song
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }

  if (isShuffle) {
    let prevIdx;
    do {
      prevIdx = Math.floor(Math.random() * playlistData.length);
    } while (prevIdx === currentIndex && playlistData.length > 1);
    currentIndex = prevIdx;
  } else {
    currentIndex = (currentIndex - 1 + playlistData.length) % playlistData.length;
  }
  loadSong(currentIndex);
  playAudio();
}

// ═══════════════════════════════════════════════════════════════
//  PROGRESS BAR
// ═══════════════════════════════════════════════════════════════

/**
 * Updates the progress bar and time display during playback
 */
function updateProgress() {
  if (!audio.duration) return;
  const percent = (audio.currentTime / audio.duration) * 100;
  el.progressBarFill.style.width = percent + '%';
  el.progressBarContainer.setAttribute('aria-valuenow', Math.round(percent));
  el.currentTime.textContent = formatTime(audio.currentTime);
}

/**
 * Seeks to a position based on click/touch coordinates
 */
function seek(clientX) {
  const rect = el.progressBarContainer.getBoundingClientRect();
  const x = clientX - rect.left;
  const percent = Math.max(0, Math.min(1, x / rect.width));
  if (audio.duration) {
    audio.currentTime = percent * audio.duration;
  }
}

// Mouse drag for progress bar
el.progressBarContainer.addEventListener('mousedown', (e) => {
  isDragging = true;
  seek(e.clientX);
});

document.addEventListener('mousemove', (e) => {
  if (isDragging) seek(e.clientX);
});

document.addEventListener('mouseup', () => {
  isDragging = false;
});

// Touch drag for progress bar (mobile)
el.progressBarContainer.addEventListener('touchstart', (e) => {
  isDragging = true;
  seek(e.touches[0].clientX);
}, { passive: true });

document.addEventListener('touchmove', (e) => {
  if (isDragging) seek(e.touches[0].clientX);
}, { passive: true });

document.addEventListener('touchend', () => {
  isDragging = false;
});

// ═══════════════════════════════════════════════════════════════
//  SHUFFLE & REPEAT
// ═══════════════════════════════════════════════════════════════

/**
 * Toggles shuffle mode
 */
function toggleShuffle() {
  isShuffle = !isShuffle;
  el.shuffleBtn.classList.toggle('active', isShuffle);
  showToast(isShuffle ? 'Shuffle On' : 'Shuffle Off');
}

/**
 * Cycles through repeat modes: Off → All → One → Off
 */
function toggleRepeat() {
  repeatMode = (repeatMode + 1) % 3;
  const labels = ['Repeat Off', 'Repeat All', 'Repeat One'];
  el.repeatBtn.classList.toggle('active', repeatMode > 0);
  showToast(labels[repeatMode]);
}

// ═══════════════════════════════════════════════════════════════
//  VOLUME CONTROL
// ═══════════════════════════════════════════════════════════════

/**
 * Sets volume and updates the volume icon
 */
function setVolume(value) {
  const vol = parseInt(value) / 100;
  audio.volume = vol;
  saveState();

  // Update volume icon based on level
  if (vol === 0) {
    // Muted
    el.volIcon.innerHTML = '<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>';
  } else if (vol < 0.5) {
    // Low
    el.volIcon.innerHTML = '<path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z"/>';
  } else {
    // High
    el.volIcon.innerHTML = '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>';
  }
}

// ═══════════════════════════════════════════════════════════════
//  SEARCH
// ═══════════════════════════════════════════════════════════════

/**
 * Filters the playlist based on search input
 */
function handleSearch() {
  const query = el.searchInput.value.toLowerCase().trim();
  if (!query) {
    filteredPlaylist = [...playlistData];
  } else {
    filteredPlaylist = playlistData.filter(song =>
      song.title.toLowerCase().includes(query) ||
      song.artist.toLowerCase().includes(query)
    );
  }
  renderPlaylist();
}

// ═══════════════════════════════════════════════════════════════
//  KEYBOARD SHORTCUTS
// ═══════════════════════════════════════════════════════════════

document.addEventListener('keydown', (event) => {
  // Skip if user is typing in an input field
  if (document.activeElement.tagName === 'INPUT') {
    if (event.key === 'Escape') document.activeElement.blur();
    return;
  }

  switch (event.key) {
    case ' ':
      event.preventDefault();
      togglePlayPause();
      break;
    case 'ArrowLeft':
      event.preventDefault();
      prevSong();
      break;
    case 'ArrowRight':
      event.preventDefault();
      nextSong();
      break;
    case 'ArrowUp':
      event.preventDefault();
      el.volumeSlider.value = Math.min(100, parseInt(el.volumeSlider.value) + 5);
      setVolume(el.volumeSlider.value);
      break;
    case 'ArrowDown':
      event.preventDefault();
      el.volumeSlider.value = Math.max(0, parseInt(el.volumeSlider.value) - 5);
      setVolume(el.volumeSlider.value);
      break;
  }
});

// ═══════════════════════════════════════════════════════════════
//  EVENT LISTENERS
// ═══════════════════════════════════════════════════════════════

// Button controls
el.playPauseBtn.addEventListener('click', togglePlayPause);
el.nextBtn.addEventListener('click', nextSong);
el.prevBtn.addEventListener('click', prevSong);
el.shuffleBtn.addEventListener('click', toggleShuffle);
el.repeatBtn.addEventListener('click', toggleRepeat);

// Volume slider
el.volumeSlider.addEventListener('input', (e) => setVolume(e.target.value));

// Search input
el.searchInput.addEventListener('input', handleSearch);

// Audio events
audio.addEventListener('timeupdate', updateProgress);

audio.addEventListener('loadedmetadata', () => {
  el.totalDuration.textContent = formatTime(audio.duration);
});

audio.addEventListener('ended', () => {
  if (repeatMode === 2) {
    // Repeat One: restart same song
    audio.currentTime = 0;
    playAudio();
  } else if (repeatMode === 1 || currentIndex < playlistData.length - 1) {
    // Repeat All or just next
    nextSong();
  } else {
    // End of playlist, no repeat
    pauseAudio();
    audio.currentTime = 0;
    updateProgress();
  }
});

// ═══════════════════════════════════════════════════════════════
//  INITIALIZATION
// ═══════════════════════════════════════════════════════════════

function init() {
  loadState();
  loadSong(currentIndex);
  setVolume(el.volumeSlider.value);
  renderPlaylist();
}

init();