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
  var inApp = /Android/i.test(navigator.userAgent) && /; wv\)|FBAN|FBAV|FB_IAB|Instagram|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\//i.test(navigator.userAgent);
  var started = {};   // Windows files that are on their way, by address
  var texts = note ? { h: note.querySelector('strong').textContent, p: note.querySelector('p').textContent, a: note.querySelector('a').textContent, href: note.querySelector('a').getAttribute('href'), way: null } : null;
  // The size as it stands beside the file on this page; the start page does not name it.
  function sizeOf(href) {
    var size = '';
    document.querySelectorAll('.fname').forEach(function (el) {
      var b = el.querySelector('bdi'), s = el.querySelector('.fsize');
      if (b && s && href.slice(-b.textContent.length) === b.textContent) size = s.textContent;
    });
    return size;
  }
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
      // The window of another app (Facebook, Instagram, TikTok …) cannot save files: nothing would happen. Say so, and
      // offer to open the page in Chrome.
      if (inApp && note.hasAttribute('data-in-h')) {
        e.preventDefault();
        note.querySelector('.dl-note-ic').style.display = 'none';
        note.querySelector('strong').textContent = note.getAttribute('data-in-h');
        note.querySelector('p').textContent = note.getAttribute('data-in-p');
        var go = note.querySelector('a');
        go.textContent = note.getAttribute('data-in-a');
        go.setAttribute('href', 'intent://' + location.host + location.pathname + '#Intent;scheme=https;package=com.android.chrome;end');
        note.hidden = false;
        requestAnimationFrame(function () { note.classList.add('show'); });
        return;
      }
      // Windows checks a new program for minutes, and the browser says little about it
      var href = link.getAttribute('href'), more = note.querySelector('a');
      var win = note.querySelector('[data-dl-win]'), exe = /\.exe$/.test(href), head = note.querySelector('strong'), text = note.querySelector('p');
      // A second click starts a second download beside the first, and both take twice as long: say that it is on its way.
      var again = exe && note.hasAttribute('data-again-h') && link !== more && Date.now() - (started[href] || 0) < 3600000;
      if (win) win.hidden = !exe || again;
      if (again) {
        e.preventDefault();
        head.textContent = note.getAttribute('data-again-h');
        text.textContent = note.getAttribute('data-again-p');
        more.textContent = note.getAttribute('data-again-a');
        more.setAttribute('href', href);
        more.hidden = false;
      } else {
        if (exe) started[href] = Date.now();
        var size = exe ? sizeOf(href) : '';
        head.textContent = size && note.hasAttribute('data-win-h') ? note.getAttribute('data-win-h').replace('{mb}', size) : texts.h;
        text.textContent = texts.p;
        if (link !== more) texts.way = link.getAttribute('data-steps');
        // when the link of the note itself was pressed ("download again"), it is being followed right now: change it only afterwards
        setTimeout(function () {
          more.textContent = texts.a;
          more.setAttribute('href', texts.way || texts.href);
          more.hidden = texts.way === '';
        }, 0);
      }
      note.hidden = false;
      requestAnimationFrame(function () { note.classList.add('show'); });
      noteTimer = setTimeout(hideNote, win && exe ? 90000 : 12000);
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

  // Devices. A computer offers Windows and Mac; its Android and iPhone buttons open a window with a QR code for the phone.
  // A phone or tablet offers only Android and iPhone and goes straight to the store. head.js has already told the two
  // apart; which app is in which store stands in apps.js, the one place to change.
  var sys = root.getAttribute('data-sys');
  var onPhone = root.classList.contains('on-phone');
  var STORES = {
    android: { key: 'play', name: 'Google Play', ok: /^https:\/\/play\.google\.com\/store\/apps\/details\?id=[A-Za-z][\w.]+(?:&[\w=&-]*)?$/ },
    iphone: { key: 'appstore', name: 'App Store', ok: /^https:\/\/apps\.apple\.com\/(?:[a-z]{2}\/)?app\/(?:[^\/?#]+\/)?id\d+(?:\?[\w=&%.-]*)?$/ }
  };
  var storeLink = function (app, os) {
    var link = ((window.hamsooApps || {})[app] || {})[STORES[os].key] || '';
    if (link && !STORES[os].ok.test(link)) { console.warn('apps.js: this is not an address in ' + STORES[os].name + ': ' + link); return ''; }
    return link;
  };

  // The visitor's own device stands out.
  document.querySelectorAll('.os[data-os="' + sys + '"], .row[data-os="' + sys + '"]').forEach(function (el) { el.classList.add('is-yours'); });
  // Once an app is in Google Play, its file stays for devices without the store (Sunmi, Huawei): a line says so.
  document.querySelectorAll('[data-live]').forEach(function (el) { el.hidden = !storeLink(el.getAttribute('data-live'), 'android'); });
  // The steps on a phone: Android sees its own, already open as long as they are the only way. Without any, the heading goes, too.
  var steps = document.querySelector('.hows');
  if (onPhone && steps) {
    var mine = sys === 'android' ? steps.querySelector('.how[data-os="android"]') : null;
    if (mine) mine.open = !mine.querySelector('[data-live]:not([hidden])');
    else {
      steps.parentNode.removeChild(steps.previousElementSibling);
      steps.parentNode.removeChild(steps);
    }
  }

  var win = document.querySelector('[data-qr-dlg]');
  document.querySelectorAll('a[data-app]').forEach(function (a) {
    var os = a.getAttribute('data-os');
    var link = storeLink(a.getAttribute('data-app'), os);
    var page = os === 'android' ? a.getAttribute('data-page') : '';   // until the app is in the store
    var site = link ? '' : a.getAttribute('data-site');               // what an iPhone can open until then
    var line = a.querySelector('small');
    if (link) a.setAttribute('href', link);
    if (link && onPhone) line.textContent = STORES[os].name;
    a.classList.toggle('is-soon', !link && !page);

    // straight to the store, or to the file on an Android phone; everything else needs the window
    if (!win || typeof win.showModal !== 'function' || (onPhone && (link || (page && sys === 'android')))) return;
    var target = link || page || (onPhone ? '' : site);
    if (target && !onPhone && (link || page)) line.textContent = win.getAttribute('data-code');
    a.classList.toggle('has-code', !!target);
    a.setAttribute('aria-haspopup', 'dialog');
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var svg = target && window.hamsooQr ? window.hamsooQr(target) : null;
      var box = win.querySelector('[data-qr-code]'), go = win.querySelector('[data-qr-go]');
      box.textContent = '';
      if (svg) box.appendChild(svg);
      box.hidden = !svg;
      win.querySelector('[data-qr-h]').textContent = a.getAttribute('data-title');
      win.querySelector('[data-qr-tx]').textContent = link || page ? win.getAttribute('data-' + (link ? STORES[os].key : 'page')) : a.getAttribute('data-soon');
      win.querySelector('[data-qr-or]').hidden = !svg || onPhone || !(link || page);
      if (go) go.hidden = !(site && onPhone);
      win.showModal();
    });
  });
  if (win) {
    win.querySelector('[data-qr-x]').addEventListener('click', function () { win.close(); });
    // a click on the dark area around the window closes it
    win.addEventListener('click', function (e) { if (e.target === win) win.close(); });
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
