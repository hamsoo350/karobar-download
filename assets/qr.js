// Draws a QR code in the page itself: no picture files, no outside service. hamsooQr(text) gives an <svg>, or null
// when the text is too long (more than 106 bytes). ISO/IEC 18004, bytes, error correction M, versions 1 to 6.
window.hamsooQr = (function () {
  // version: bytes of data in a block, bytes of correction in a block, blocks, place of the small square
  var SIZES = [[16, 10, 1, 0], [28, 16, 1, 18], [44, 26, 1, 22], [32, 18, 2, 26], [43, 24, 2, 30], [27, 16, 4, 34]];

  // Reed-Solomon over GF(256) with 0x11d
  var EXP = [], LOG = [];
  for (var i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  function mul(a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; }
  function correction(data, n) {
    var gen = [1], rest = [], i, j;
    for (i = 0; i < n; i++) {
      gen.push(0);
      for (j = gen.length - 1; j > 0; j--) gen[j] ^= mul(gen[j - 1], EXP[i]);
    }
    for (i = 0; i < n; i++) rest.push(0);
    data.forEach(function (d) {
      var f = d ^ rest.shift();
      rest.push(0);
      for (j = 0; j < n; j++) rest[j] ^= mul(gen[j + 1], f);
    });
    return rest;
  }

  function bytesOf(text) {
    return unescape(encodeURIComponent(text)).split('').map(function (c) { return c.charCodeAt(0); });
  }

  // all bytes of the code, the blocks woven into each other
  function words(bytes, size) {
    var total = size[0] * size[2], bits = [], put = function (v, n) { while (n--) bits.push((v >> n) & 1); };
    put(4, 4); put(bytes.length, 8);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, total * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    var data = [], i, b;
    for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (i = 0; data.length < total; i++) data.push(i % 2 ? 17 : 236);
    var blocks = [], out = [];
    for (b = 0; b < size[2]; b++) blocks.push(data.slice(b * size[0], (b + 1) * size[0]));
    var fixes = blocks.map(function (d) { return correction(d, size[1]); });
    for (i = 0; i < size[0]; i++) blocks.forEach(function (d) { out.push(d[i]); });
    for (i = 0; i < size[1]; i++) fixes.forEach(function (d) { out.push(d[i]); });
    return out;
  }

  var MASKS = [
    function (r, c) { return (r + c) % 2; }, function (r) { return r % 2; }, function (r, c) { return c % 3; },
    function (r, c) { return (r + c) % 3; }, function (r, c) { return ((r >> 1) + Math.floor(c / 3)) % 2; },
    function (r, c) { return (r * c) % 2 + (r * c) % 3; }, function (r, c) { return ((r * c) % 2 + (r * c) % 3) % 2; },
    function (r, c) { return ((r + c) % 2 + (r * c) % 3) % 2; }
  ];

  function draw(version, data, mask) {
    var n = 17 + 4 * version, small = SIZES[version - 1][3], m = [], fixed = [], r, c, k;
    for (r = 0; r < n; r++) { m.push([]); fixed.push([]); for (c = 0; c < n; c++) { m[r].push(0); fixed[r].push(0); } }
    var set = function (r, c, v) { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = v ? 1 : 0; fixed[r][c] = 1; } };
    // three big squares with their white edge, the small one, the two dotted lines
    [[3, 3], [3, n - 4], [n - 4, 3]].forEach(function (p) {
      for (r = -4; r <= 4; r++) for (c = -4; c <= 4; c++) { k = Math.max(Math.abs(r), Math.abs(c)); set(p[0] + r, p[1] + c, k !== 2 && k !== 4); }
    });
    if (small) for (r = -2; r <= 2; r++) for (c = -2; c <= 2; c++) set(small + r, small + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
    for (k = 8; k < n - 8; k++) { set(6, k, k % 2 === 0); set(k, 6, k % 2 === 0); }
    // which mask and correction were used, twice
    var info = mask, rem = mask << 10;
    for (k = 4; k >= 0; k--) if (rem & (1 << (k + 10))) rem ^= 0x537 << k;
    info = ((info << 10) | rem) ^ 0x5412;
    for (k = 0; k < 15; k++) {
      var bit = (info >> k) & 1;
      set(k < 6 ? k : k < 8 ? k + 1 : n - 15 + k, 8, bit);
      set(8, k < 8 ? n - 1 - k : k < 9 ? 7 : 14 - k, bit);
    }
    set(n - 8, 8, 1);
    // the data in columns of two, from the right, up and down
    var at = 0, up = true;
    for (var right = n - 1; right > 0; right -= 2) {
      if (right === 6) right = 5;
      for (k = 0; k < n; k++) {
        r = up ? n - 1 - k : k;
        for (c = right; c > right - 2; c--) if (!fixed[r][c]) {
          var on = at < data.length * 8 ? (data[at >> 3] >> (7 - (at & 7))) & 1 : 0;
          m[r][c] = on ^ (MASKS[mask](r, c) ? 0 : 1);
          at++;
        }
      }
      up = !up;
    }
    return m;
  }

  // how hard a pattern is to read (the four rules of the standard); the easiest one is taken
  function trouble(m) {
    var n = m.length, sum = 0, dark = 0, r, c;
    var line = function (get) {
      var run = 0, last = -1, s = '';
      for (var i = 0; i < n; i++) {
        var v = get(i);
        s += v;
        if (v === last) { run++; if (run === 5) sum += 3; else if (run > 5) sum++; } else { run = 1; last = v; }
      }
      for (i = 0; i + 11 <= n; i++) { var p = s.substr(i, 11); if (p === '10111010000' || p === '00001011101') sum += 40; }
    };
    for (r = 0; r < n; r++) {
      line(function (i) { return m[r][i]; });
      line(function (i) { return m[i][r]; });
      for (c = 0; c < n; c++) {
        dark += m[r][c];
        if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) sum += 3;
      }
    }
    return sum + 10 * Math.floor(Math.abs(dark * 20 / (n * n) - 10));
  }

  function matrix(text) {
    var bytes = bytesOf(text), v = 0;
    while (v < SIZES.length && bytes.length > SIZES[v][0] * SIZES[v][2] - 2) v++;
    if (v === SIZES.length) return null;
    var data = words(bytes, SIZES[v]), best = null, least = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var m = draw(v + 1, data, mask), t = trouble(m);
      if (t < least) { least = t; best = m; }
    }
    return best;
  }

  function code(text) {
    var m = matrix(text);
    if (!m) return null;
    var n = m.length, d = '', NS = 'http://www.w3.org/2000/svg';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) {
      var from = c;
      while (c + 1 < n && m[r][c + 1]) c++;
      d += 'M' + (from + 4) + ' ' + (r + 4) + 'h' + (c - from + 1) + 'v1h-' + (c - from + 1) + 'z';
    }
    var svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 ' + (n + 8) + ' ' + (n + 8));
    svg.setAttribute('shape-rendering', 'crispEdges');
    path.setAttribute('d', d);
    svg.appendChild(path);
    return svg;
  }
  code.matrix = matrix;
  return code;
})();
