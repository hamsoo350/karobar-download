// Small enhancements; every page also works without them.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Remember the language the visitor chose.
  document.querySelectorAll('.lang-list a[data-lang], .foot-lang a[data-lang]').forEach(function (a) {
    a.addEventListener('click', function () {
      try { localStorage.setItem('site-lang', a.getAttribute('data-lang')); } catch (e) {}
    });
  });

  // After a download link is pressed: a short note says the file is on its way, and where the steps are.
  var note = document.querySelector('[data-dl-note]');
  var noteTimer = 0;
  function hideNote() {
    if (!note) return;
    note.classList.remove('show');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { note.hidden = true; }, 300);
  }
  if (note) {
    note.querySelector('.dl-note-x').addEventListener('click', hideNote);
    note.querySelector('a').addEventListener('click', hideNote);
    document.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('a[href]');
      if (e.defaultPrevented || !link || !/\/releases\/(latest\/)?download\//.test(link.getAttribute('href'))) return;
      clearTimeout(noteTimer);
      note.hidden = false;
      requestAnimationFrame(function () { note.classList.add('show'); });
      noteTimer = setTimeout(hideNote, 12000);
    });
  }

  // The language menu folds away on a click outside it or on Escape.
  var menu = document.querySelector('[data-langmenu]');
  if (menu) {
    document.addEventListener('click', function (e) {
      if (menu.open && !menu.contains(e.target)) menu.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
    menu.addEventListener('focusout', function (e) {
      if (menu.open && e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
    });
  }

  // The download button points at the file for this device.
  var ua = navigator.userAgent;
  var os = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? null : /Macintosh|Mac OS X/i.test(ua) ? 'mac' : /Windows/i.test(ua) ? 'windows' : null;
  if (os) {
    document.querySelectorAll('[data-dl]').forEach(function (b) {
      var href = b.getAttribute('data-href-' + os);
      var label = b.getAttribute('data-label-' + os);
      if (!href || !/^https:\/\/(github\.com\/|play\.google\.com\/store\/apps\/details\?id=[a-z][a-z0-9_.]*$)/.test(href)) return;
      if (b.getAttribute('href').charAt(0) === '#') b.setAttribute('href', href);
      else if (!document.getElementById('download')) b.setAttribute('href', href);
      var span = b.querySelector('span');
      if (span && label) span.textContent = label;
    });
    var row = document.querySelector('.row[data-os="' + os + '"]');
    if (row) row.classList.add('is-yours');
  }

  // On a phone or tablet the Windows and Mac files are of no use (they cannot run there, and a 200 MB download is
  // lost). Their buttons then open a short note instead: download it on the computer. The PDF guides still open.
  var pcDlg = document.querySelector('[data-pc-dlg]');
  var touchOnly = /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  if (pcDlg && touchOnly && typeof pcDlg.showModal === 'function') {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || !/^https:\/\/github\.com\/[^?#]+\/releases\/[^?#]*download\/[^?#]+\.(exe|dmg|zip)$/i.test(a.getAttribute('href'))) return;
      e.preventDefault();
      pcDlg.showModal();
    }, true);
    pcDlg.querySelector('[data-pc-x]').addEventListener('click', function () { pcDlg.close(); });
    pcDlg.addEventListener('click', function (e) { if (e.target === pcDlg) pcDlg.close(); });
  }

  // Google Play: on an Android device the button opens the store; on a computer it shows a QR code to scan with
  // the phone; on an iPhone or iPad a note that the app is for Android. Without this script the link opens the
  // store page in the browser.
  var qr = document.querySelector('[data-qr-dlg]');
  if (qr && typeof qr.showModal === 'function') {
    var android = /Android/i.test(ua);
    var apple = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    var qrImg = qr.querySelector('[data-qr-img]');
    document.querySelectorAll('a[data-play]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (android) return;
        e.preventDefault();
        var code = a.getAttribute('data-qr') || '';
        qrImg.hidden = apple;
        qr.querySelector('[data-qr-pc]').hidden = apple;
        qr.querySelector('[data-qr-ios]').hidden = !apple;
        if (!apple && /^[a-z0-9./-]+\.svg$/.test(code)) qrImg.src = code;
        qr.showModal();
      });
    });
    qr.querySelector('[data-qr-x]').addEventListener('click', function () { qr.close(); });
    // a click on the dark area around the window closes it
    qr.addEventListener('click', function (e) { if (e.target === qr) qr.close(); });
  }

  // Copy a fingerprint.
  document.querySelectorAll('.copy[data-copy]').forEach(function (btn) {
    var label = btn.querySelector('span');
    var idle = label ? label.textContent : '';
    btn.addEventListener('click', function () {
      var done = function () {
        btn.classList.add('done');
        if (label) label.textContent = btn.getAttribute('data-done');
        setTimeout(function () { btn.classList.remove('done'); if (label) label.textContent = idle; }, 1800);
      };
      var text = btn.getAttribute('data-copy');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
    });
  });

  // On a phone the menu is one row that scrolls sideways; while links are hidden at its end, the row fades out there.
  var navRow = document.querySelector('.top .nav');
  if (navRow) {
    var navEdge = function () {
      var max = navRow.scrollWidth - navRow.clientWidth;
      navRow.classList.toggle('more', max > 2 && Math.abs(navRow.scrollLeft) < max - 2);
    };
    navEdge();
    navRow.addEventListener('scroll', navEdge, { passive: true });
    window.addEventListener('resize', navEdge);
  }

  // Top bar gets its edge once the page scrolls.
  var top = document.querySelector('[data-top]');
  if (top) {
    var onScroll = function () { top.classList.toggle('is-stuck', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Staggered children get their order.
  document.querySelectorAll('.tags li, .steps li, .shot').forEach(function (el) {
    el.style.setProperty('--i', Array.prototype.indexOf.call(el.parentNode.children, el));
  });

  // Reveal once, when an item comes into view.
  var items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || reduce) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  // Gallery: previous / next, in the reading direction of the page.
  var gal = document.querySelector('[data-gallery]');
  if (gal) {
    var rtl = root.dir === 'rtl';
    var buttons = document.querySelectorAll('[data-step]');
    var stepWidth = function () {
      var first = gal.querySelector('.shot');
      return first ? first.getBoundingClientRect().width + parseFloat(getComputedStyle(gal).columnGap || '20') : gal.clientWidth;
    };
    var update = function () {
      var max = gal.scrollWidth - gal.clientWidth - 2;
      var pos = Math.abs(gal.scrollLeft);
      buttons.forEach(function (b) {
        var dir = Number(b.getAttribute('data-step'));
        b.disabled = dir < 0 ? pos <= 2 : pos >= max;
      });
    };
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        var dir = Number(b.getAttribute('data-step'));
        gal.scrollBy({ left: (rtl ? -1 : 1) * dir * stepWidth(), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    gal.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      gal.scrollBy({ left: (e.key === 'ArrowLeft' ? -1 : 1) * stepWidth(), behavior: reduce ? 'auto' : 'smooth' });
    });
    gal.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
  // Colour worlds: the pictures of a program that the app can show in several looks move through them together,
  // with a quick, soft cross-fade, as if the shop had just picked another colour. Only pictures on screen fade (the others
  // change while nobody sees them, and load only when they come near), the next look is fully decoded before it
  // shows, and nothing moves for visitors who ask for less motion or save data. Without this script every picture
  // simply stays in its first look.
  var looking = [].slice.call(document.querySelectorAll('img[data-looks]'));
  var saveData = navigator.connection && navigator.connection.saveData;
  if (looking.length && !reduce && !saveData && 'IntersectionObserver' in window && 'Promise' in window) {
    // A new colour about every 3 seconds: HOLD is how long a look stays, FADE how long the change takes.
    // FADE must be the same time as --look-fade in site.css.
    var HOLD = 2000, FADE = 900;
    // NAME-960.webp → NAME-LOOK-960.webp (the first look keeps the plain name)
    var toLook = function (url, look) { return look ? url.replace(/-(\d+)\.webp$/, '-' + look + '-$1.webp') : url; };
    var srcsetFor = function (set, look) {
      return set.split(',').map(function (c) { var p = c.trim().split(/\s+/); p[0] = toLook(p[0], look); return p.join(' '); }).join(', ');
    };
    var decoded = function (img) {
      // a picture is ready when its file is in and decoded; a broken one never holds up the others
      var wait = img.complete ? Promise.resolve() : new Promise(function (ok) { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', ok, { once: true }); });
      return wait.then(function () { return img.decode ? img.decode().catch(function () {}) : null; });
    };
    var pics = looking.map(function (img) {
      var box = document.createElement('span');
      box.className = 'lk';
      img.parentNode.insertBefore(box, img);
      box.appendChild(img);
      var twin = document.createElement('img');
      twin.className = 'lk-b';
      twin.alt = '';
      twin.setAttribute('aria-hidden', 'true');
      twin.decoding = 'async';
      ['width', 'height', 'sizes'].forEach(function (a) { if (img.hasAttribute(a)) twin.setAttribute(a, img.getAttribute(a)); });
      box.appendChild(twin);
      // each program has its own colour worlds; all pictures take a step at the same moment
      var looks = [''].concat(img.getAttribute('data-looks').split(/\s+/).filter(function (x) { return /^[a-z0-9-]+$/.test(x); }));
      return { img: img, twin: twin, src: img.getAttribute('src'), set: img.getAttribute('srcset'), looks: looks, seen: false };
    });
    var setLook = function (el, pic, look) {
      if (pic.set) el.srcset = srcsetFor(pic.set, look);
      el.src = toLook(pic.src, look);
    };
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { pics.forEach(function (pic) { if (pic.img === e.target) pic.seen = e.isIntersecting; }); });
    }, { rootMargin: '120px 0px' });
    pics.forEach(function (pic) { seen.observe(pic.img); });

    var at = 0, busy = false;
    var step = function () {
      if (busy || document.hidden) return;
      busy = true;
      var next = at + 1;
      var lookOf = function (pic) { return pic.looks[next % pic.looks.length]; };
      var shown = pics.filter(function (pic) { return pic.seen; });
      // pictures out of view take the new look without a fade
      pics.forEach(function (pic) { if (!pic.seen) setLook(pic.img, pic, lookOf(pic)); });
      shown.forEach(function (pic) { setLook(pic.twin, pic, lookOf(pic)); });
      var ready = Promise.all(shown.map(function (pic) { return decoded(pic.twin); }));
      var late = new Promise(function (ok) { setTimeout(ok, 6000); });
      Promise.race([ready, late]).then(function () {
        shown.forEach(function (pic) { pic.twin.classList.add('on'); });
        setTimeout(function () {
          // the picture under it takes the same look; then the cover goes away without a fade
          Promise.all(shown.map(function (pic) { setLook(pic.img, pic, lookOf(pic)); return decoded(pic.img); })).then(function () {
            shown.forEach(function (pic) { pic.twin.classList.add('snap'); pic.twin.classList.remove('on'); });
            requestAnimationFrame(function () { requestAnimationFrame(function () {
              shown.forEach(function (pic) { pic.twin.classList.remove('snap'); });
              at = next;
              busy = false;
            }); });
          });
        }, FADE + 80);
      });
    };
    var start = function () { setInterval(step, HOLD + FADE); };
    if (document.readyState === 'complete') setTimeout(start, 800);
    else window.addEventListener('load', function () { setTimeout(start, 800); });
  }
})();
