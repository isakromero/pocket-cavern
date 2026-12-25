/* Pocket Cavern: nothing here talks to anybody. It only makes creatures hop. */
document.documentElement.className = "js";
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
      film.poster = "art/film-tall.webp";
      film.src = "media/film-tall.mp4";
    }
    film.controls = false;
    go.addEventListener("click", function () {
      film.controls = true; go.hidden = true;
      film.focus();
      var p = film.play(); if (p) p.catch(function () {});
    });
  }
});
