// Secret game mode: type ↑ ↑ ↓ ↓ ← → ← → B A (or swipe it, then tap twice, on a phone).
(function () {
  var root = document.documentElement;
  var KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  var progress = 0;
  var selected = -1;
  var fontsLoaded = false;
  var audioCtx = null;

  function isOn() {
    return root.classList.contains('game-mode');
  }

  function loadFonts() {
    if (fontsLoaded) return;
    fontsLoaded = true;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600&family=Press+Start+2P&display=swap';
    document.head.appendChild(link);
  }

  function pixelatePhoto(on) {
    var img = document.querySelector('.photo');
    if (!img) return;
    if (!on) {
      if (img.dataset.src) img.src = img.dataset.src;
      return;
    }
    if (!img.dataset.pixel) {
      try {
        var size = 36;
        var canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        var side = Math.min(img.naturalWidth, img.naturalHeight);
        canvas.getContext('2d').drawImage(
          img,
          (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side,
          0, 0, size, size
        );
        img.dataset.src = img.currentSrc || img.src;
        img.dataset.pixel = canvas.toDataURL();
      } catch (e) {
        return;
      }
    }
    img.src = img.dataset.pixel;
  }

  function beep(notes) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var start = audioCtx.currentTime;
      notes.forEach(function (freq, i) {
        var t = start + i * 0.09;
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.04, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    } catch (e) {}
  }

  function toast() {
    var el = document.createElement('div');
    el.className = 'game-toast';
    el.setAttribute('role', 'status');
    el.innerHTML =
      '<span class="game-toast-icon" aria-hidden="true"></span>' +
      '<span><span class="game-toast-title">Achievement unlocked</span>' +
      '<span class="game-toast-text">Found the secret level</span></span>';
    document.body.appendChild(el);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.classList.add('is-shown');
      });
    });
    setTimeout(function () {
      el.classList.remove('is-shown');
      setTimeout(function () {
        el.remove();
      }, 500);
    }, 3200);
  }

  function items() {
    return Array.prototype.slice.call(document.querySelectorAll('.pub, .row'));
  }

  function select(index, scroll) {
    var list = items();
    list.forEach(function (el, k) {
      el.classList.toggle('is-selected', k === index);
    });
    selected = index;
    if (scroll && list[index]) list[index].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function setGameMode(on) {
    if (on === isOn()) return;
    if (on) loadFonts();
    root.classList.toggle('game-mode', on);
    pixelatePhoto(on);
    select(-1);
    if (on) {
      beep([988, 1319]);
      toast();
    } else {
      beep([659, 440]);
    }
  }

  function feed(key) {
    if (key === KONAMI[progress]) {
      progress += 1;
    } else if (!(progress === 2 && key === 'arrowup')) {
      progress = key === KONAMI[0] ? 1 : 0;
    }
    if (progress === KONAMI.length) {
      progress = 0;
      setGameMode(!isOn());
    }
  }

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var target = e.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    var key = (e.key || '').toLowerCase();

    if (isOn()) {
      var list = items();
      if (key === 'arrowdown' || key === 'arrowup') {
        e.preventDefault();
        var next = selected < 0 ? 0 : selected + (key === 'arrowdown' ? 1 : -1);
        select(Math.max(0, Math.min(list.length - 1, next)), true);
      } else if (key === 'enter' && selected >= 0 && !/^(A|BUTTON)$/.test(target.tagName)) {
        var link = list[selected].querySelector('.pub-meta a, .row-sub a, a');
        if (link) {
          e.preventDefault();
          link.click();
        }
      } else if (key === 'escape') {
        setGameMode(false);
      }
    }

    feed(key);
  });

  document.addEventListener('mouseover', function (e) {
    if (!isOn() || !e.target.closest) return;
    var item = e.target.closest('.pub, .row');
    if (item) select(items().indexOf(item), false);
  });

  var touchStart = null;
  document.addEventListener('touchstart', function (e) {
    touchStart = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });

  document.addEventListener('touchend', function (e) {
    if (!touchStart) return;
    var touch = e.changedTouches[0];
    var dx = touch.clientX - touchStart.x;
    var dy = touch.clientY - touchStart.y;
    touchStart = null;
    var key;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) {
      key = progress === 8 ? 'b' : progress === 9 ? 'a' : 'tap';
    } else if (Math.abs(dx) > Math.abs(dy)) {
      key = dx > 0 ? 'arrowright' : 'arrowleft';
    } else {
      key = dy > 0 ? 'arrowdown' : 'arrowup';
    }
    feed(key);
  }, { passive: true });

  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.hud-exit')) setGameMode(false);
  });

  if (window.console && console.log) {
    console.log('%c↑ ↑ ↓ ↓ ← → ← → B A', 'font: 600 14px monospace; color: #5ef2c4;');
  }
})();
