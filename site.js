/* Pocket Cavern: nothing here talks to anybody. It makes creatures hop and swaps the pictures' art style. */
/* The two art styles, Flat and 2.5D. The choice is kept in this browser and goes nowhere. ?look=2.5d opens the page that way. */
var look = (function () {
  "use strict";
  var root = document.documentElement, asked = /[?&]look=([^&]*)/i.exec(location.search), kept = null;
  try { kept = localStorage.getItem("look"); } catch (e) { /* no storage: nothing is kept */ }
  var tilt = /^(2\.5d|tilt)/i.test(asked ? decodeURIComponent(asked[1]) : kept || "");
  root.className = "js" + (tilt ? " tilt ledge" : "");
  /* art/floor.webp and art/floor-tilt.webp, art/way_playroom.png and art/way_playroom-tilt.webp */
  function name(url, t) {
    var bare = url.replace("-tilt.", "."), drawn = /art\/(way|r)_/.test(bare);
    if (t) return bare.replace(/\.(\w+)$/, function (m, ext) { return "-tilt." + (drawn ? "webp" : ext); });
    return drawn ? bare.replace(/\.webp$/, ".png") : bare;
  }
  /* Before anything loads: every picture of the page in the chosen style. */
  function dress(el) {
    if (el.nodeType !== 1) return;
    if (el.hasAttribute("data-two")) ["src", "poster"].forEach(function (a) {
      var v = el.getAttribute(a);
      if (v && v !== name(v, tilt)) el.setAttribute(a, name(v, tilt));
    });
    else if (tilt && /^(way|room)$/.test(el.classList[0] || "")) paint(el, name(back(el), true));
  }
  function back(el) { return /url\(["']?([^"')]+)/.exec(el.style.backgroundImage)[1]; }
  function paint(el, url) { el.style.backgroundImage = "url(" + url + ")"; }
  if ("MutationObserver" in window) {
    var eye = new MutationObserver(function (ms) {
      ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, dress); });
    });
    eye.observe(root, { childList: true, subtree: true });
    /* (A page from the cache is read in one go: what the observer was not told yet is dressed here.) */
    document.addEventListener("DOMContentLoaded", function () {
      eye.disconnect();
      Array.prototype.forEach.call(document.querySelectorAll("[data-two], .way, .room"), dress);
    });
  }
  return { tilt: tilt, name: name, back: back, paint: paint };
})();

document.addEventListener("DOMContentLoaded", function () {
  "use strict";
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var seen = function (el, fn, share) {
    if (!("IntersectionObserver" in window)) { fn(true); return; }
    new IntersectionObserver(function (es) { fn(es[es.length - 1].isIntersecting); }, { threshold: share || 0 }).observe(el);
  };

  /* The creatures at the cave mouth and on the farm: stroll, look about, hop when tapped. */
  all(".stage").forEach(function (stage) {
    var on = false, timer = 0;
    var cast = all(".critter", stage).map(function (el) {
      var x = parseFloat(el.style.getPropertyValue("--x"));
      return { el: el, sp: el.querySelector(".sprite"), home: x, x: x, to: x, wait: 10 + Math.random() * 60 };
    });
    function face(c, f) { c.sp.style.setProperty("--f", f); }
    function tick() {
      cast.forEach(function (c) {
        if (c.x !== c.to) {
          c.x += c.to > c.x ? 1 : -1;
          c.el.style.setProperty("--x", c.x);
          if (c.x === c.to) { c.wait = 20 + Math.random() * 70; c.el.classList.remove("walk"); face(c, 0); }
        } else if (--c.wait < 0) {
          var r = Math.random();
          if (r < 0.6) {
            c.to = c.home + Math.round((Math.random() * 2 - 1) * 16);
            if (c.to !== c.x) { c.el.classList.add("walk"); face(c, c.to > c.x ? 6 : 2); }
          } else { face(c, [0, 1, 7, 0, 4][Math.floor(Math.random() * 5)]); }
          c.wait = 15 + Math.random() * 50;
        }
      });
    }
    function run() {
      clearInterval(timer); timer = 0;
      if (on && !still.matches && !document.hidden) timer = setInterval(tick, 75);
    }
    seen(stage, function (v) { on = v; run(); });
    document.addEventListener("visibilitychange", run);
    if (still.addEventListener) still.addEventListener("change", run);
    cast.forEach(function (c) {
      c.el.addEventListener("click", function () {
        if (c.el.querySelector(".heart")) return;
        var h = document.createElement("i");
        h.className = "heart"; c.el.appendChild(h);
        face(c, 0); c.to = c.x; c.wait = 25; c.el.classList.remove("walk");
        c.sp.classList.add("hop");
        setTimeout(function () { h.remove(); c.sp.classList.remove("hop"); }, 900);
      });
    });
  });

  /* The clip: loads when a third of it is in view, plays only while it is in view, stops when asked to. */
  var clip = document.getElementById("clip"), pause = document.getElementById("pause");
  if (clip) {
    var wanted = !still.matches, near = false;
    clip.removeAttribute("controls");
    clip.muted = true;
    var label = function () {
      pause.textContent = clip.paused ? "Play" : "Pause";
      pause.setAttribute("aria-label", clip.paused ? "Play the clip" : "Pause the clip");
    };
    var update = function () {
      if (wanted && near) { var p = clip.play(); if (p) p.catch(function () { wanted = false; label(); }); }
      else clip.pause();
    };
    var flip = function () { wanted = clip.paused; near = true; update(); };
    ["play", "pause"].forEach(function (e) { clip.addEventListener(e, label); });
    clip.addEventListener("click", flip);
    pause.addEventListener("click", flip);
    seen(clip, function (v) { near = v; update(); }, 0.3);
    label();
  }

  /* Twelve creatures, each with one silly thing to do. */
  var row = document.getElementById("row"), told = document.getElementById("told");
  all(".room").forEach(function (room) {
    var sp = room.querySelector(".sprite"), say = room.querySelector(".say");
    room.addEventListener("click", function () {
      if (room.classList.contains("busy")) return;
      room.classList.add("busy");
      told.textContent = say.textContent;
      var looks = (room.dataset.looks || "").split(" ").filter(Boolean), i = 0;
      var turn = looks.length && setInterval(function () { sp.style.setProperty("--f", looks[i++ % looks.length]); }, 220);
      setTimeout(function () {
        clearInterval(turn); sp.style.setProperty("--f", 0);
        room.classList.remove("busy"); told.textContent = "";
      }, 1700);
    });
  });
  var arrows = all(".arrows button");
  function ends() {
    arrows[0].disabled = row.scrollLeft < 8;
    arrows[1].disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8;
  }
  arrows.forEach(function (b, i) {
    b.addEventListener("click", function () {
      var step = Math.max(290, Math.floor((row.clientWidth - 40) / 290) * 290);
      row.scrollBy({ left: i ? step : -step, behavior: still.matches ? "auto" : "smooth" });
    });
  });
  if (row) { row.addEventListener("scroll", ends, { passive: true }); addEventListener("resize", ends); ends(); }

  /* Six doors. */
  all(".doors li").forEach(function (li) {
    var b = li.querySelector(".door"), shut = b.getAttribute("aria-label"), img = b.querySelector("img"), alt = img.alt;
    function set(open) {
      li.className = open ? "open" : "shut";
      b.setAttribute("aria-expanded", open);
      b.setAttribute("aria-label", open ? alt : shut);
    }
    b.addEventListener("click", function () { set(li.className !== "open"); });
    set(false);
  });

  /* The film: the tall cut on narrow screens. Not a byte of it before somebody presses play. */
  var reel = document.getElementById("reel");
  if (reel) {
    var film = reel.querySelector("video"), go = reel.querySelector(".go");
    if (matchMedia("(max-width: 699px)").matches) {
      reel.classList.add("tall");
      film.poster = look.name("art/film-tall.webp", look.tilt);
      film.src = look.name("media/film-tall.mp4", look.tilt);
    }
    film.controls = false;
    go.addEventListener("click", function () {
      film.controls = true; go.hidden = true;
      film.focus();
      var p = film.play(); if (p) p.catch(function () {});
    });
  }

  /* The switch at the top: Flat or 2.5D. A picture changes when the other one has arrived, never before. */
  var box = document.getElementById("looks"), got = {}, turn = 0, LEDGE = "art/cave-tilt.webp";   /* the floor before the cave mouth */
  function fetched(url) {
    if (!got[url]) got[url] = new Promise(function (yes, no) {
      var im = new Image();
      im.onload = function () { if (im.decode) im.decode().then(yes, yes); else yes(); };
      im.onerror = function () { delete got[url]; no(); };
      im.src = url;
    });
    return got[url];
  }
  function inSight(el, by) {
    var b = el.getBoundingClientRect();
    return b.bottom > -by && b.top < innerHeight + by && b.width > 0;
  }
  function tip(frame) {
    var c = look.tilt ? "up" : "down";
    frame.classList.remove("up", "down");
    void frame.offsetWidth;   /* so that the movement starts again */
    frame.classList.add(c);
    clearTimeout(frame.tipping);
    frame.tipping = setTimeout(function () { frame.classList.remove(c); }, 520);
  }
  function clear(frame) { all(".over", frame).forEach(function (o) { o.remove(); }); }
  /* Lays a picture exactly over `el`. */
  function lay(el, o, kind) {
    o.className = "over " + kind;
    o.setAttribute("aria-hidden", "true");
    o.style.cssText = "left:" + el.offsetLeft + "px;top:" + el.offsetTop + "px;width:" + el.offsetWidth + "px;height:" + el.offsetHeight + "px;margin:0;max-width:none";
    el.parentNode.appendChild(o);
  }
  var moves = function (el) { return !still.matches && inSight(el, 0); };

  /* `set` puts the new picture into `el`; until the wipe is over it only lies on top. */
  function wipe(el, url, set, mine) {
    if (!moves(el)) { set(); return Promise.resolve(); }
    var o = new Image();
    o.alt = ""; o.src = url;
    lay(el, o, "new"); tip(el.parentNode);
    return new Promise(function (done) {
      setTimeout(function () {
        if (mine !== turn) { done(); return; }
        set();
        setTimeout(function () { o.remove(); done(); }, 120);
      }, 520);
    });
  }
  function swapPicture(im, mine) {
    var url = look.name(im.getAttribute("src"), look.tilt);
    clear(im.parentNode);
    if (url === im.getAttribute("src")) return Promise.resolve();
    if (!im.complete || !im.naturalWidth) { im.src = url; return Promise.resolve(); }   /* not loaded yet: it comes when its turn does */
    return fetched(url).then(function () {
      if (mine === turn) return wipe(im, url, function () { im.src = url; }, mine);
    });
  }
  function swapGround(el, mine) {
    var url = look.name(look.back(el), look.tilt);
    return fetched(url).then(function () { if (mine === turn) look.paint(el, url); });
  }
  /* A clip that has begun goes on from the same second; the last picture stays in front of it until the other one moves. */
  function swapFilm(v, mine) {
    var src = look.name(v.getAttribute("src"), look.tilt), poster = look.name(v.getAttribute("poster"), look.tilt);
    var goes = v.goes || (v.goes = null), frame = v.parentNode;
    if (!goes) goes = { at: v.currentTime, on: !v.paused };   /* (kept while a swap is under way: a second press goes on from there) */
    clear(frame);
    if (src === v.getAttribute("src") && !v.goes) return Promise.resolve();
    if (!goes.at && !goes.on && v.readyState < 2) {
      return fetched(poster).then(function () {
        if (mine !== turn) return;
        return wipe(v, poster, function () { v.poster = poster; v.src = src; }, mine);
      });
    }
    v.goes = goes;
    if (v.readyState > 1) {
      v.last = document.createElement("canvas");
      v.last.width = v.videoWidth; v.last.height = v.videoHeight;
      v.last.getContext("2d").drawImage(v, 0, 0);
    } else if (!v.last) { v.last = new Image(); v.last.alt = ""; v.last.src = v.getAttribute("poster"); }
    lay(v, v.last, "old still");
    v.poster = poster;
    return new Promise(function (done) {
      var over = false;
      function end() {
        if (over) return;
        over = true;
        ["loadedmetadata", "seeked", "error"].forEach(function (e) { v.removeEventListener(e, step); });
        done();
      }
      function step(e) {
        if (mine !== turn) { end(); return; }
        if (e.type === "error") { clear(frame); v.goes = null; end(); return; }
        if (e.type === "loadedmetadata") { v.currentTime = goes.at || 0.001; return; }
        var o = frame.querySelector(".over"), p = goes.on && v.play();
        v.goes = null; v.last = null;
        if (p) p.catch(function () {});
        if (o && moves(v)) { o.classList.remove("still"); tip(frame); setTimeout(function () { if (mine === turn) o.remove(); }, 510); }
        else if (o) o.remove();
        end();
      }
      ["loadedmetadata", "seeked", "error"].forEach(function (e) { v.addEventListener(e, step); });
      v.preload = "auto";
      v.src = src; v.load();
    });
  }
  function each(els, fn, mine) {
    return Promise.all(els.map(function (el) { return fn(el, mine).catch(function () {}); }));
  }
  var pics = all("img[data-two]"), films = all("video[data-two]"), grounds = all(".way, .room");
  function change(tilt) {
    var mine = ++turn;
    look.tilt = tilt;
    document.documentElement.classList.toggle("tilt", tilt);
    if (!tilt) document.documentElement.classList.remove("ledge");
    else fetched(LEDGE).then(function () { if (mine === turn) document.documentElement.classList.add("ledge"); }, function () {});
    try { localStorage.setItem("look", tilt ? "2.5d" : "flat"); } catch (e) { /* then it is not kept */ }
    if (/[?&]look=/i.test(location.search) && history.replaceState) history.replaceState(null, "", location.pathname + location.hash);
    var here = function (el) { return inSight(el, 100); }, far = function (el) { return !inSight(el, 100); };
    var slow = setTimeout(function () { if (mine === turn) box.classList.add("wait"); }, 250);
    Promise.all([each(pics.filter(here), swapPicture, mine), each(grounds.filter(here), swapGround, mine), each(films.filter(here), swapFilm, mine)]).then(function () {
      clearTimeout(slow);
      if (mine !== turn) return;
      box.classList.remove("wait");
      each(pics.filter(far), swapPicture, mine); each(grounds.filter(far), swapGround, mine); each(films.filter(far), swapFilm, mine);
    });
  }
  /* A finger or pointer on its way to the switch: the pictures in sight are fetched already. */
  function warm() {
    if (!look.tilt) fetched(LEDGE).catch(function () {});
    pics.concat(films, grounds).forEach(function (el) {
      if (!inSight(el, 0)) return;
      var url = el.getAttribute("poster") || el.getAttribute("src") || look.back(el);
      if (el.localName === "img" && !el.naturalWidth) return;
      fetched(look.name(url, !look.tilt)).catch(function () {});
    });
  }
  if (box) {
    all("input", box).forEach(function (i) {
      i.checked = (i.value === "2.5d") === look.tilt;
      i.addEventListener("change", function () { change(i.value === "2.5d"); });
    });
    ["pointerenter", "touchstart", "focusin"].forEach(function (e) { box.addEventListener(e, warm, { passive: true }); });
  }
});
