/* Jungle Fishing · homepage water widgets
   Updates the hero river level (label, number, 30-day line, status) and the
   small Water Tracker chart on the homepage from data.json (refreshed every morning by the
   GitHub job). Loaded from the homepage footer code via GitHub Pages. If the
   data can't load, the numbers typed into Webflow stay as they are. */
(function () {
  var URL = 'https://raw.githubusercontent.com/JungleFishing/jungle-fishing-data/main/data.json';
  // Which gauge the homepage shows. To switch rivers, change these two lines
  // (ids are in data.json: manaus, barcelos, saogabriel, santamaria).
  var STATION = 'barcelos';
  var LABEL = 'Rio Negro · Barcelos';
  function day(t) { return Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10)) / 864e5; }
  function fmt(t) { return new Date(day(t) * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); }

  function hero(m) {
    var last = m[m.length - 1], lt = day(last[0]);
    var wk = m.filter(function (q) { var g = lt - day(q[0]); return g >= 5 && g <= 9; })
      .sort(function (a, b) { return Math.abs(lt - day(a[0]) - 7) - Math.abs(lt - day(b[0]) - 7); })[0];
    var label = document.querySelector('.hero_water-widget .hero_water-label');
    if (label) label.textContent = LABEL;
    spark(m);
    var unit = document.querySelector('.hero_water-widget .hero_water-stat-unit');
    if (unit && unit.previousElementSibling) unit.previousElementSibling.textContent = last[1].toFixed(1);
    var status = document.querySelector('.hero_water-widget .hero_water-status');
    if (status && wk) {
      var ch = last[1] - wk[1];
      status.textContent = ch <= -0.15 ? '▼ Falling' : ch >= 0.15 ? '▲ Rising' : '■ Steady';
    }
    var note = document.querySelector('.hero_water-widget .hero_water-status-note');
    if (note) note.textContent = 'As of ' + fmt(last[0]);
  }

  // small line next to the hero number: the last 30 days, 110 x 30 box
  function spark(m) {
    var svg = document.querySelector('.hero_water-widget svg');
    var line = svg && svg.querySelector('polyline'), dot = svg && svg.querySelector('circle');
    var lt = day(m[m.length - 1][0]);
    var rows = m.filter(function (q) { return lt - day(q[0]) <= 30; });
    if (!line || rows.length < 2) return;
    var v = rows.map(function (q) { return q[1]; });
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    var span = Math.max(hi - lo, 0.3), mid = (hi + lo) / 2; // a near-flat month stays near flat
    var p = rows.map(function (q) {
      return [(8 + (30 - (lt - day(q[0]))) / 30 * 94).toFixed(1), (15 - (q[1] - mid) / span * 20).toFixed(1)];
    });
    line.setAttribute('points', p.map(function (q) { return q.join(','); }).join(' '));
    if (dot) { dot.setAttribute('cx', p[p.length - 1][0]); dot.setAttribute('cy', p[p.length - 1][1]); }
  }

  function panel(m) {
    var name = document.querySelector('.water-tracker_panel .water-tracker_panel-head span');
    if (name) name.textContent = LABEL;
    var lines = document.querySelectorAll('.water-tracker_panel svg polyline');
    if (lines.length < 2) return;
    // gold: the 365 days up to the latest reading. dashed: the 365 before that.
    // 460 x 170 box; height fits this gauge's range over both years
    var end = day(m[m.length - 1][0]), SPAN = 365;
    var rows = m.map(function (q) { return [end - day(q[0]), q[1]]; }).filter(function (q) { return q[0] < 2 * SPAN; });
    var v = rows.map(function (q) { return q[1]; });
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    function pts(back) { // back = how many years ago the window ends
      return rows.filter(function (q) { return Math.floor(q[0] / SPAN) === back; })
        .filter(function (q, i, a) { return i % 5 === 0 || i === a.length - 1; })
        .map(function (q) {
          return (10.2 + (SPAN - 1 - (q[0] - back * SPAN)) / (SPAN - 1) * 438.7).toFixed(1) + ',' +
            (150 - (q[1] - lo) / (hi - lo || 1) * 130).toFixed(1);
        }).join(' ');
    }
    var cur = pts(0), prev = pts(1);
    if (cur) lines[0].setAttribute('points', cur);
    if (prev) lines[1].setAttribute('points', prev);
    var range = document.querySelector('.water-tracker_panel .water-tracker_panel-range');
    var mon = function (n) { return new Date(n * 864e5).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }); };
    if (range) range.textContent = mon(end - SPAN + 2) + ' — ' + mon(end);
    var lg = document.querySelectorAll('.water-tracker_panel .water-tracker_legend-item');
    if (lg.length > 1) { lg[0].textContent = '▮ Last 12 months'; lg[1].textContent = 'Year before'; }
  }

  fetch(URL + '?h=' + Math.floor(Date.now() / 36e5))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      var m = d && d.stations && d.stations[STATION] && d.stations[STATION].daily;
      if (!m || !m.length) return;
      hero(m); panel(m);
    })
    .catch(function () {});
})();
