/**
 * delboy.codes — site script
 * Sections: typing effect, mobile nav, music player, activity log
 */

/**
 * Types text into an element character by character.
 * @param {HTMLElement} el - target element
 * @param {string} text - text to type
 * @param {number} speed - delay between characters, ms
 * @param {Function} [callback] - called once typing completes
 */
function typeText(el, text, speed, callback) {
  let i = 0;
  function tick() {
    if (i < text.length) {
      el.textContent += text.charAt(i);
      i++;
      setTimeout(tick, speed);
    } else if (callback) {
      callback();
    }
  }
  tick();
}

document.addEventListener('DOMContentLoaded', function () {
  initHeroTyping();
  initMobileNav();
  const player = initMusicPlayer();
  initActivityLog(player);
});

/* ---------------------------------------------------------------- */
/* Hero typing effect                                                */
/* ---------------------------------------------------------------- */

function initHeroTyping() {
  const line1 = document.getElementById('type-line1');
  const line2 = document.getElementById('type-line2');
  const line3 = document.getElementById('type-line3');
  const cursor1 = document.getElementById('cursor1');
  const cursor2 = document.getElementById('cursor2');
  const speed = 110;

  cursor2.style.display = 'none';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    line1.textContent = 'Building things';
    line2.textContent = 'that ';
    line3.textContent = 'actually ship';
    cursor1.style.display = 'none';
    cursor2.style.display = 'inline-block';
    return;
  }

  typeText(line1, 'Building things', speed, function () {
    cursor1.style.display = 'none';
    cursor2.style.display = 'inline-block';
    typeText(line2, 'that ', speed, function () {
      typeText(line3, 'actually ship', speed);
    });
  });
}

/* ---------------------------------------------------------------- */
/* Mobile nav toggle                                                 */
/* ---------------------------------------------------------------- */

function initMobileNav() {
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('navlinks');

  navToggle.addEventListener('click', function () {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', isOpen);
  });

  navLinks.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ---------------------------------------------------------------- */
/* Music player                                                      */
/* ---------------------------------------------------------------- */

const PLAYLIST = [
  { title: 'Dave, Central Cee - Trojan Horse', src: 'assets/dave-central-cee-trojan-horse.mp3' },
  { title: 'ENNY - Champagne Problems', src: 'assets/enny-champagne-problems.mp3' },
  { title: 'Greentea Peng - Stuck In The Middle', src: 'assets/greentea-peng-stuck-in-the-middle.mp3' },
  { title: 'Jelani Blackman - Hello', src: 'assets/jelani-blackman-hello.mp3' },
  { title: 'K15, Lex Amor, Karun - Hold On', src: 'assets/k15-lex-amor-karun-hold-on.mp3' },
  { title: 'Knucks, Venna - Alpha House', src: 'assets/knucks-venna-alpha-house.mp3' },
  { title: 'Lobé - Running...', src: 'assets/lobe-running.mp3' },
  { title: 'Lord Apex - Em3', src: 'assets/lord-apex-em3.mp3' },
  { title: 'Louis Culture - Naked', src: 'assets/louis-culture-naked.mp3' },
  { title: 'Paul Stephan - Bye', src: 'assets/paul-stephan-bye.mp3' },
  { title: 'Sainté - Champagne Shots', src: 'assets/sainte-champagne-shots.mp3' }
  // Add more tracks here, e.g.:
  // { title: 'Track 12', src: 'assets/track-12.mp3' }
];

const MARQUEE_PADDING_PX = 10;
const MARQUEE_PX_PER_SEC = 20;

function initMusicPlayer() {
  const audio = document.getElementById('audio-el');
  const playBtn = document.getElementById('play-btn');
  const playIcon = document.getElementById('play-icon');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const trackTitle = document.getElementById('track-title');
  const trackTitleWrap = trackTitle.parentElement;
  const trackIndex = document.getElementById('track-index');
  const progressBar = document.getElementById('progress-bar');
  const progressFill = document.getElementById('progress-fill');
  const currentTimeEl = document.getElementById('current-time');
  const durationEl = document.getElementById('duration');
  const playlistEl = document.getElementById('playlist');
  const playlistToggle = document.getElementById('playlist-toggle');
  const playlistPanel = document.getElementById('music-playlist-panel');

  const PLAY_ICON = '<path d="M8 5v14l11-7z"/>';
  const PAUSE_ICON = '<path d="M6 5h4v14H6zm8 0h4v14h-4z"/>';

  let currentTrack = 0;
  const marqueeState = { trackIndex: -1, needsMarquee: false };

  function formatTime(sec) {
    if (isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function renderPlaylist() {
    playlistEl.innerHTML = '';
    PLAYLIST.forEach(function (track, i) {
      const item = document.createElement('div');
      item.className = 'player-playlist-item' + (i === currentTrack ? ' active' : '');
      item.innerHTML = '<span>' + track.title + '</span>';
      item.addEventListener('click', function () {
        loadTrack(i);
        playAudio();
      });
      playlistEl.appendChild(item);
    });
  }

  /**
   * Ensures trackTitle contains exactly two padded spans (needed for a
   * seamless looping marquee) with the given text. Single source of truth
   * for this DOM shape — previously this logic was duplicated in both
   * loadTrack() and updateMarquee(), which could drift out of sync.
   */
  function ensureMarqueeSpans(text) {
    const hasCorrectShape =
      trackTitle.children.length === 2 &&
      trackTitle.children[0].tagName === 'SPAN' &&
      trackTitle.children[1].tagName === 'SPAN';

    if (!hasCorrectShape) {
      trackTitle.innerHTML =
        '<span></span><span></span>';
    }

    trackTitle.children[0].textContent = text;
    trackTitle.children[1].textContent = text;
    trackTitle.children[0].style.paddingRight = MARQUEE_PADDING_PX + 'px';
    trackTitle.children[1].style.paddingRight = MARQUEE_PADDING_PX + 'px';
  }

  /**
   * Measures the current track title against its container and enables/
   * disables the scrolling marquee animation as needed.
   */
  function updateMarquee() {
    if (!trackTitle || !trackTitleWrap) return;

    const containerWidth = trackTitleWrap.clientWidth;
    const originalText = PLAYLIST[currentTrack] ? PLAYLIST[currentTrack].title : '';

    if (containerWidth <= 0 || !originalText) {
      disableMarquee();
      return;
    }

    ensureMarqueeSpans(originalText);

    const spanWidth = trackTitle.children[0].offsetWidth;
    const textWidth = spanWidth - MARQUEE_PADDING_PX;
    const needsMarquee = textWidth > containerWidth;

    if (needsMarquee) {
      const distance = Math.max(1, textWidth + MARQUEE_PADDING_PX);
      const duration = Math.max(0.1, distance / MARQUEE_PX_PER_SEC);
      trackTitle.style.setProperty('--marquee-distance', distance + 'px');
      trackTitle.style.setProperty('--marquee-duration', duration + 's');
      trackTitle.classList.add('marquee');
    } else {
      disableMarquee();
    }

    marqueeState.trackIndex = currentTrack;
    marqueeState.needsMarquee = needsMarquee;
  }

  function disableMarquee() {
    if (trackTitle.classList.contains('marquee')) {
      trackTitle.classList.remove('marquee');
      trackTitle.style.removeProperty('--marquee-distance');
      trackTitle.style.removeProperty('--marquee-duration');
    }
  }

  function loadTrack(i) {
    currentTrack = i;
    audio.src = PLAYLIST[i].src;
    trackIndex.textContent = (i + 1) + ' of ' + PLAYLIST.length;
    renderPlaylist();
    requestAnimationFrame(updateMarquee);
  }

  function playAudio() {
    const playPromise = audio.play();
    playIcon.innerHTML = PAUSE_ICON;
    if (playPromise !== undefined) {
      playPromise.catch(function () {
        // Autoplay blocked by the browser (expected without user
        // interaction) — reflect actual paused state in the icon.
        playIcon.innerHTML = PLAY_ICON;
      });
    }
  }

  function pauseAudio() {
    audio.pause();
    playIcon.innerHTML = PLAY_ICON;
  }

  playBtn.addEventListener('click', function () {
    if (audio.paused) { playAudio(); } else { pauseAudio(); }
  });

  prevBtn.addEventListener('click', function () {
    const i = (currentTrack - 1 + PLAYLIST.length) % PLAYLIST.length;
    loadTrack(i);
    playAudio();
  });

  nextBtn.addEventListener('click', function () {
    const i = (currentTrack + 1) % PLAYLIST.length;
    loadTrack(i);
    playAudio();
  });

  audio.addEventListener('timeupdate', function () {
    if (audio.duration) {
      progressFill.style.width = (audio.currentTime / audio.duration * 100) + '%';
      currentTimeEl.textContent = formatTime(audio.currentTime);
    }
  });

  audio.addEventListener('loadedmetadata', function () {
    durationEl.textContent = formatTime(audio.duration);
  });

  audio.addEventListener('ended', function () {
    nextBtn.click();
  });

  progressBar.addEventListener('click', function (e) {
    const rect = progressBar.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    audio.currentTime = ratio * audio.duration;
  });

  let resizeTimeout = null;
  window.addEventListener('resize', function () {
    if (resizeTimeout) return;
    resizeTimeout = requestAnimationFrame(function () {
      updateMarquee();
      resizeTimeout = null;
    });
  });

  playlistToggle.addEventListener('click', function () {
    playlistPanel.classList.toggle('open');
  });

  loadTrack(0);
  // playAudio(); // attempts autoplay; safely no-ops via .catch() if blocked
  // Disabled autoplay to show play button on load as requested

  return {
    audio: audio,
    playBtn: playBtn,
    getCurrentTrack: function () { return currentTrack; }
  };
}

/* ---------------------------------------------------------------- */
/* Activity log                                                      */
/* ---------------------------------------------------------------- */

const MAX_LOG_LINES = 40;

function initActivityLog(player) {
  const logToggle = document.getElementById('log-toggle');
  const logBody = document.getElementById('log-body');
  const logLines = [];

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function dateTimeStamp() {
    const d = new Date();
    return d.getFullYear() + '-' +
      pad2(d.getMonth() + 1) + '-' +
      pad2(d.getDate()) + ' ' +
      pad2(d.getHours()) + ':' +
      pad2(d.getMinutes()) + ':' +
      pad2(d.getSeconds());
  }

  /**
   * Weighted random response time for log lines: mostly fast, occasionally
   * slower, rarely slow — mimics realistic server log timing distribution.
   */
  function randMs() {
    const r = Math.random();
    if (r < 0.75) return Math.floor(Math.random() * 25) + 8;
    if (r < 0.95) return Math.floor(Math.random() * 80) + 30;
    return Math.floor(Math.random() * 250) + 100;
  }

  function statusLabel(status) {
    if (status >= 200 && status < 300) return 'OK';
    if (status >= 300 && status < 400) return 'REDIRECT';
    if (status >= 400 && status < 500) return 'CLIENT ERROR';
    if (status >= 500) return 'SERVER ERROR';
    return '';
  }

  function addLog(method, path, status) {
    const line = document.createElement('div');
    line.className = 'log-line';
    line.innerHTML =
      '<span class="log-time">[' + dateTimeStamp() + ']</span> ' +
      '<span class="log-method">' + method + '</span> ' +
      path + ' ' +
      '<span class="log-status">' + status + ' ' + statusLabel(status) + '</span> ' +
      '<span class="log-ms">(' + randMs() + 'ms)</span>';

    logBody.appendChild(line);
    logLines.push(line);

    if (logLines.length > MAX_LOG_LINES) {
      logLines.shift().remove();
    }

    logBody.scrollTop = logBody.scrollHeight;
  }

  logToggle.addEventListener('click', function () {
    const isOpen = logBody.classList.toggle('open');
    logToggle.setAttribute('aria-expanded', isOpen);
  });

  addLog('GET', '/', 200);

  // Real section-view tracking via IntersectionObserver
  const observedSections = document.querySelectorAll('main section[id]');
  const sectionVisible = {};
  let isNavigating = false;

  observedSections.forEach(function (sec) { sectionVisible[sec.id] = false; });

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(function (entries) {
      if (isNavigating) return;
      entries.forEach(function (entry) {
        const id = entry.target.id;
        if (entry.isIntersecting && !sectionVisible[id]) {
          sectionVisible[id] = true;
          addLog('GET', '/' + id, 200);
        }
        if (!entry.isIntersecting) {
          sectionVisible[id] = false;
        }
      });
    }, { threshold: 0.4 });

    observedSections.forEach(function (sec) { sectionObserver.observe(sec); });
  }

  // In-page nav clicks
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function () {
      const targetId = link.getAttribute('href').substring(1);
      if (!targetId) return;

      isNavigating = true;
      addLog('GET', '/' + targetId, 200);

      setTimeout(function () {
        isNavigating = false;
        observedSections.forEach(function (sec) {
          sectionVisible[sec.id] = sec.id === targetId;
        });
      }, 800);
    });
  });

  // External link clicks (GitHub, LinkedIn, Instagram, Calendly, company links, etc.)
  document.querySelectorAll('a[target="_blank"]').forEach(function (link) {
    link.addEventListener('click', function () {
      try {
        const url = new URL(link.href);
        const host = url.hostname.replace(/^www\./, '');
        addLog('GET', '/redirect/' + host.split('.')[0], 302);
      } catch (e) {
        addLog('GET', '/redirect/external', 302);
      }
    });
  });

  // Track plays
  player.audio.addEventListener('play', function () {
    addLog('GET', '/music/' + (player.getCurrentTrack() + 1), 200);
  });
}
