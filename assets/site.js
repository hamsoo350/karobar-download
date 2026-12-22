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

  // Pictures brighten once, a little before they come into view.
  var items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || reduce) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px 6% 0px', threshold: 0 });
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
  // with a slow, soft cross-fade, as if the shop had just picked another colour; the light of the room around the
  // first picture follows (--room in site.css). Kept light on purpose: only pictures that are really on screen load
  // the next look, everything else keeps the picture it has (so nothing is ever empty when it comes back into view),
  // the next look is fully decoded before it shows, and nothing moves for visitors who ask for less motion, save
  // data or have a slow connection. Without this script every picture simply stays in its first look.
  var looking = [].slice.call(document.querySelectorAll('img[data-looks]'));
  var net = navigator.connection || {};
  var slow = net.saveData || /2g|3g/.test(net.effectiveType || '') || (net.downlink && net.downlink < 1.2);
  if (looking.length && !reduce && !slow && 'IntersectionObserver' in window && 'Promise' in window) {
    // HOLD is how long a look stays, FADE how long the change takes. FADE must be the same time as --look-fade in site.css.
    var HOLD = 2800, FADE = 1400;
    // NAME-960.webp → NAME-LOOK-960.webp (the first look keeps the plain name)
    var toLook = function (url, look) { return look ? url.replace(/-(\d+)\.(webp|avif)$/, '-' + look + '-$1.$2') : url; };
    var srcsetFor = function (set, look) {
      return set.split(',').map(function (c) { var p = c.trim().split(/\s+/); p[0] = toLook(p[0], look); return p.join(' '); }).join(', ');
    };
    var decoded = function (img) {
      // a picture is ready when its file is in and decoded; a broken one never holds up the others
      var wait = img.complete ? Promise.resolve() : new Promise(function (ok) { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', ok, { once: true }); });
      return wait.then(function () { return img.decode ? img.decode().catch(function () {}) : null; });
    };
    var pics = looking.map(function (img) {
      var pic = { img: img, layers: [], front: 0, on: 0, seen: false, room: img.closest('.counter') };
      // each program has its own colour worlds; all pictures take a step at the same moment
      pic.looks = [''].concat(img.getAttribute('data-looks').split(/\s+/).filter(function (x) { return /^[a-z0-9-]+$/.test(x); }));
      return pic;
    });
    // The two layers are made when a picture is needed for the first time. They use the same kind of file
    // (AVIF, or WebP in older browsers) that the browser has chosen for the picture itself.
    var dress = function (pic) {
      var img = pic.img;
      var source = img.parentNode.nodeName === 'PICTURE' ? img.parentNode.querySelector('source') : null;
      var from = source && /\.avif$/.test(img.currentSrc) ? source : img;
      pic.set = from.getAttribute('srcset') || img.getAttribute('src') + ' ' + img.getAttribute('width') + 'w';
      var sizes = from.getAttribute('sizes') || img.getAttribute('sizes');
      var frame = source ? img.parentNode : img;
      var box = document.createElement('span');
      box.className = 'lk';
      frame.parentNode.insertBefore(box, frame);
      box.appendChild(frame);
      for (var n = 0; n < 2; n++) {
        var layer = document.createElement('img');
        layer.className = 'lk-b';
        layer.alt = '';
        layer.setAttribute('aria-hidden', 'true');
        layer.decoding = 'async';
        ['width', 'height'].forEach(function (a) { if (img.hasAttribute(a)) layer.setAttribute(a, img.getAttribute(a)); });
        if (sizes) layer.sizes = sizes;
        box.appendChild(layer);
        pic.layers.push(layer);
      }
    };
    var setLook = function (el, pic, look) {
      var set = srcsetFor(pic.set, look);
      el.srcset = set;
      el.src = set.split(/\s/)[0];
    };
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { pics.forEach(function (pic) { if (pic.img === e.target) pic.seen = e.isIntersecting && e.intersectionRatio > 0.2; }); });
    }, { threshold: [0, 0.2, 0.21] });
    pics.forEach(function (pic) { seen.observe(pic.img); });

    var at = 0, busy = false;
    var step = function () {
      if (busy || document.hidden) return;
      var next = at + 1;
      var shown = pics.filter(function (pic) { return pic.seen && pic.img.complete && pic.img.naturalWidth; });
      if (!shown.length) return;
      busy = true;
      shown.forEach(function (pic) {
        if (!pic.layers.length) dress(pic);
        pic.front = 1 - pic.front;
        setLook(pic.layers[pic.front], pic, pic.looks[next % pic.looks.length]);
      });
      var ready = Promise.all(shown.map(function (pic) { return decoded(pic.layers[pic.front]); }));
      var late = new Promise(function (ok) { setTimeout(ok, 6000); });
      Promise.race([ready, late]).then(function () {
        requestAnimationFrame(function () {
          shown.forEach(function (pic) {
            var front = pic.layers[pic.front], back = pic.layers[1 - pic.front];
            back.classList.remove('top');
            front.classList.add('top', 'on');
            if (pic.room) pic.room.setAttribute('data-room', next % pic.looks.length);
          });
          setTimeout(function () {
            // the layer underneath is covered now: it goes without a fade and waits for the next look
            shown.forEach(function (pic) { var back = pic.layers[1 - pic.front]; back.classList.add('snap'); back.classList.remove('on'); });
            requestAnimationFrame(function () { requestAnimationFrame(function () {
              shown.forEach(function (pic) { pic.layers[1 - pic.front].classList.remove('snap'); });
              at = next;
              busy = false;
            }); });
          }, FADE + 80);
        });
      });
    };
    var start = function () { setInterval(step, HOLD + FADE); };
    if (document.readyState === 'complete') setTimeout(start, 800);
    else window.addEventListener('load', function () { setTimeout(start, 800); });
  }
})();
