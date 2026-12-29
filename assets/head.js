// Runs before the page is drawn: marks that scripts work, and opens the visitor's language once.
(function () {
  var root = document.documentElement;
  root.classList.add('js');

  // Phone or computer? A phone or tablet is shown the phone apps, a computer the programs for Windows and Mac (.on-phone,
  // .on-pc in site.css). Tablets like to call themselves computers: an iPad says Mac, an Android tablet says Linux.
  var ua = navigator.userAgent || '', touch = navigator.maxTouchPoints > 1;
  var sys = /Android/i.test(ua) || (/X11; Linux/i.test(ua) && touch && window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 'android'
    : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touch) ? 'iphone'
    : /Macintosh/i.test(ua) ? 'mac' : /Windows/i.test(ua) ? 'windows' : 'other';
  root.setAttribute('data-sys', sys);
  root.classList.add(sys === 'android' || sys === 'iphone' ? 'on-phone' : 'on-pc');

  // The site is never shown inside another site's frame: a fake page could lay its own buttons over ours.
  // (Only the preview build, marked data-embed, may be framed.)
  var framed = false;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed && !root.hasAttribute('data-embed')) {
    root.classList.add('framed');
    try { window.top.location.replace(window.location.href); } catch (e) {}
    return;
  }

  try {
    if (!root.hasAttribute('data-entry')) return;
    var pick = localStorage.getItem('site-lang');
    if (!pick) {
      // Dari is the default; Pashto and German browsers go to their language on the first visit.
      var nav = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
      pick = /^ps/.test(nav) ? 'ps' : /^de/.test(nav) ? 'de' : '';
    }
    // Only a language this site has; anything else in storage is ignored.
    if (!/^(fa|ps|en|de)$/.test(pick) || pick === root.getAttribute('data-l')) return;
    var link = document.querySelector('link[rel="alternate"][hreflang^="' + pick + '"]');
    if (link && /^https?:\/\//.test(link.href)) location.replace(link.href + (/^#[a-z-]+$/.test(location.hash) ? location.hash : ''));
  } catch (e) {}
})();
