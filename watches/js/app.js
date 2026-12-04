(function () {
  "use strict";

  var FAV_KEY = "nordwerk:fav";
  var FRAMES = 121;
  var FRAME_PATH = "img/scene/f";

  function qs(selector, root) {
    return (root || document).querySelector(selector);
  }

  function qsa(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function readFav() {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) || "[]").filter(function (id) {
        return typeof id === "string";
      });
    } catch (error) {
      return [];
    }
  }

  function writeFav(list) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(list));
    } catch (error) {
      return;
    }
  }

  function initClock() {
    var logo = qs("[data-brand]");
    var hour = qs('[data-hand="hour"]');
    var minute = qs('[data-hand="minute"]');
    var second = qs('[data-hand="second"]');
    if (!logo || !hour || !minute || !second) {
      return;
    }

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var timer = null;
    var spin = null;
    var cancelled = false;
    var offset = 0;

    function realAngles() {
      var now = new Date();
      var s = now.getSeconds() + now.getMilliseconds() / 1000;
      var m = now.getMinutes() + s / 60;
      var h = (now.getHours() % 12) + m / 60;
      return {
        s: s * 6,
        m: m * 6,
        h: h * 30
      };
    }

    function paint(h, m, s) {
      hour.style.transform = "rotate(" + h + "deg)";
      minute.style.transform = "rotate(" + m + "deg)";
      second.style.transform = "rotate(" + s + "deg)";
    }

    function tick() {
      if (cancelled || spin) {
        return;
      }
      var a = realAngles();
      paint(a.h, a.m, a.s + offset);
    }

    function startClock() {
      if (reduced) {
        var a = realAngles();
        paint(a.h, a.m, a.s);
        return;
      }
      tick();
      timer = window.setInterval(tick, 1000);
    }

    function rewind() {
      if (spin || reduced) {
        return;
      }
      spin = true;
      window.clearInterval(timer);
      timer = null;

      var from = realAngles();
      var startOffset = offset;
      var turns = -720;
      var start = null;
      var duration = 1400;

      function frame(now) {
        if (start === null) {
          start = now;
        }
        var t = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        var extra = turns * eased;
        paint(from.h, from.m, from.s + startOffset + extra);
        if (t < 1) {
          window.requestAnimationFrame(frame);
          return;
        }
        offset = startOffset + turns;
        spin = false;
        startClock();
      }

      window.requestAnimationFrame(frame);
    }

    logo.addEventListener("click", rewind);

    startClock();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        window.clearInterval(timer);
        timer = null;
        cancelled = true;
      } else {
        cancelled = false;
        if (!timer && !spin) {
          startClock();
        }
      }
    });
  }

  function initFav() {
    var saved = readFav();
    qsa("[data-fav]").forEach(function (button) {
      var id = button.getAttribute("data-fav");
      var isOn = saved.indexOf(id) !== -1;
      button.setAttribute("aria-pressed", isOn ? "true" : "false");
      button.addEventListener("click", function () {
        var list = readFav();
        var index = list.indexOf(id);
        if (index === -1) {
          list.push(id);
        } else {
          list.splice(index, 1);
        }
        writeFav(list);
        button.setAttribute("aria-pressed", index === -1 ? "true" : "false");
      });
    });
  }

  function initBurger() {
    var burger = qs("[data-burger]");
    var panel = qs("[data-mobile-nav]");
    if (!burger || !panel) {
      return;
    }
    function setOpen(open) {
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      panel.hidden = !open;
      panel.style.display = open ? "grid" : "none";
    }
    setOpen(false);
    burger.addEventListener("click", function () {
      setOpen(burger.getAttribute("aria-expanded") !== "true");
    });
    qsa("a", panel).forEach(function (link) {
      link.addEventListener("click", function () {
        setOpen(false);
      });
    });
    window.addEventListener("resize", function () {
      if (window.matchMedia("(min-width: 880px)").matches) {
        setOpen(false);
      }
    });
  }

  function initHeader() {
    var header = qs("[data-header]");
    if (!header) {
      return;
    }
    var ticking = false;
    function update() {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function initFilters() {
    var root = qs("[data-filters]");
    var track = qs("[data-track]");
    if (!root || !track) {
      return;
    }
    var chips = qsa(".chip", root);
    var models = qsa(".model", track);
    var count = qs("[data-filter-count]");
    var reset = qs("[data-filter-reset]");
    var empty = qs("[data-filter-empty]");
    var state = { case: [], size: [], bracelet: [] };

    function matches(model) {
      return ["case", "size", "bracelet"].every(function (key) {
        var chosen = state[key];
        if (!chosen.length) {
          return true;
        }
        return chosen.indexOf(model.getAttribute("data-" + key)) !== -1;
      });
    }

    function sync() {
      var shown = 0;
      models.forEach(function (model) {
        var visible = matches(model);
        model.hidden = !visible;
        if (visible) {
          shown += 1;
        }
      });
      chips.forEach(function (chip) {
        var key = chip.getAttribute("data-filter");
        var value = chip.getAttribute("data-value");
        chip.setAttribute("aria-pressed", state[key].indexOf(value) !== -1 ? "true" : "false");
      });
      var active = state.case.length + state.size.length + state.bracelet.length > 0;
      if (reset) {
        reset.hidden = !active;
      }
      if (empty) {
        empty.hidden = shown !== 0;
      }
      if (count) {
        if (!active) {
          count.textContent = "Все " + models.length + " моделей";
        } else if (shown) {
          count.textContent = "Найдено: " + shown + " из " + models.length;
        } else {
          count.textContent = "Ничего не найдено";
        }
      }
      track.scrollTo({ left: 0, behavior: "smooth" });
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var key = chip.getAttribute("data-filter");
        var value = chip.getAttribute("data-value");
        var list = state[key];
        var index = list.indexOf(value);
        if (index === -1) {
          list.push(value);
        } else {
          list.splice(index, 1);
        }
        sync();
      });
    });

    if (reset) {
      reset.addEventListener("click", function () {
        state = { case: [], size: [], bracelet: [] };
        sync();
      });
    }
  }

  function initWheelGuard() {
    var track = qs("[data-track]");
    if (!track) {
      return;
    }
    track.addEventListener("mousedown", function () {
      var active = document.activeElement;
      if (active && track.contains(active) && active !== document.body) {
        active.blur();
      }
    }, true);
  }
  function initTrack() {
    var track = qs("[data-track]");
    if (!track) {
      return;
    }
    var models = qsa(".model", track).filter(function (model) {
      return !model.hidden;
    });
    var prev = qs("[data-slide-prev]");
    var next = qs("[data-slide-next]");
    var dots = qs("[data-dots]");

    if (dots) {
      var slot = qsa(".model", track);
      slot.forEach(function (model, i) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "collection__dot";
        dot.setAttribute("aria-label", "Модель " + (i + 1));
        dot.addEventListener("click", function () {
          var first = qsa(".model", track)[i];
          if (first) {
            track.scrollTo({ left: first.offsetLeft - track.offsetLeft, behavior: "smooth" });
          }
        });
        dots.appendChild(dot);
      });
    }

    if (prev) {
      prev.addEventListener("click", function () {
        track.scrollBy({ left: -track.clientWidth * 0.7, behavior: "smooth" });
      });
    }

    if (next) {
      next.addEventListener("click", function () {
        track.scrollBy({ left: track.clientWidth * 0.7, behavior: "smooth" });
      });
    }

    function syncDots() {
      if (!dots) {
        return;
      }
      var visible = qsa(".model", track).filter(function (model) {
        return !model.hidden;
      });
      var index = 0;
      var best = Infinity;
      visible.forEach(function (model, i) {
        var distance = Math.abs(model.offsetLeft - track.offsetLeft - track.scrollLeft);
        if (distance < best) {
          best = distance;
          index = i;
        }
      });
      qsa(".collection__dot", dots).forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === index);
      });
      if (prev) {
        prev.disabled = track.scrollLeft < 8;
      }
      if (next) {
        next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
      }
    }

    track.addEventListener("scroll", syncDots, { passive: true });
    window.addEventListener("resize", syncDots);
    syncDots();
  }

  function initForm() {
    var form = qs("[data-form]");
    if (!form) {
      return;
    }
    var fields = qs("[data-form-fields]");
    var success = qs("[data-form-success]");
    var again = qs("[data-form-again]");
    var status = qs("[data-form-status]");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var contact = qs("#contact", form);
      var value = contact ? contact.value.trim() : "";
      if (value.length < 3) {
        if (status) {
          status.textContent = "Напишите контакт — телефон, Telegram или почту";
          status.classList.add("is-error");
        }
        if (contact) {
          contact.focus();
        }
        return;
      }
      if (status) {
        status.textContent = "";
        status.classList.remove("is-error");
      }
      if (!fields || !success) {
        return;
      }

      var nameInput = qs("#name", form);
      var messageInput = qs("#message", form);
      var submitButton = qs("button[type='submit']", form);
      var payload = {
        "Имя": nameInput ? nameInput.value.trim() : "",
        "Контакт": value,
        "Что важно": messageInput ? messageInput.value.trim() : ""
      };

      var accessKey = "f8c17ce7-04f6-42fd-ae95-2e82a31bfcfd";
      var tgToken = "9167941953:AAHiCjQgwBh3CL6jzjcur_hMJe0sgx2UriE";
      var tgChat = "8559458304";

      if (submitButton) {
        submitButton.disabled = true;
      }
      if (status) {
        status.textContent = "Отправляю…";
      }

      var lines = ["Новая заявка — NORDWERK", ""];
      Object.keys(payload).forEach(function (key) {
        lines.push(key + ": " + payload[key]);
      });
      var message = lines.join("\n");

      function sendTelegram() {
        if (!tgChat) return Promise.reject(new Error("no chat"));
        return fetch("https://api.telegram.org/bot" + tgToken + "/sendMessage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: tgChat, text: message, disable_web_page_preview: true })
        })
          .then(function (response) {
            if (!response.ok) throw new Error("HTTP " + response.status);
            return response.json();
          })
          .then(function (result) {
            if (!result || !result.ok) throw new Error("rejected");
            return true;
          });
      }

      function sendEmail() {
        if (!accessKey) return Promise.reject(new Error("no key"));
        var controller = new AbortController();
        var timer = window.setTimeout(function () { controller.abort(); }, 15000);
        return fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(Object.assign({
            access_key: accessKey,
            subject: "Демо NORDWERK: заявка — " + payload["Имя"],
            from_name: "Сайт NORDWERK"
          }, payload)),
          signal: controller.signal
        })
          .then(function (response) {
            if (!response.ok) throw new Error("HTTP " + response.status);
            return response.json();
          })
          .then(function (result) {
            window.clearTimeout(timer);
            if (!result || result.success !== true) throw new Error("rejected");
            return true;
          })
          .catch(function (error) {
            window.clearTimeout(timer);
            throw error;
          });
      }

      sendTelegram()
        .catch(function () { return sendEmail(); })
        .then(function () {
          fields.hidden = true;
          success.hidden = false;
          var first = qs("button", success);
          if (first) {
            first.focus({ preventScroll: true });
          }
        })
        .catch(function () {
          if (submitButton) submitButton.disabled = false;
          if (status) {
            status.textContent = "Не получилось отправить. Напишите в Telegram: @picture_support";
            status.classList.add("is-error");
          }
        });
    });

    if (again) {
      again.addEventListener("click", function () {
        form.reset();
        success.hidden = true;
        if (fields) {
          fields.hidden = false;
        }
        var name = qs("#name", form);
        if (name) {
          name.focus({ preventScroll: true });
        }
      });
    }
  }

  function markReveal() {
    qsa(".section-title, .section-lead, .detail, .model, .about__text, .about__visual, .form, .order__text, .author__main, .author__card, .proof__item, .specs__row li").forEach(function (el) {
      if (el.closest("[data-scene]")) {
        return;
      }
      if (!el.hasAttribute("data-reveal")) {
        el.setAttribute("data-reveal", "");
      }
    });
    qsa(".detail, .model, .proof__item, .specs__row li").forEach(function (el, index) {
      el.style.setProperty("--reveal-delay", (index % 4) * 70 + "ms");
    });
  }

  function initReveal() {
    var items = qsa("[data-reveal]");
    if (!items.length || !("IntersectionObserver" in window)) {
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  function initScene() {
    var scene = qs("[data-scene]");
    var image = qs("[data-frame]");
    if (!scene || !image) {
      return;
    }
    var stage = qs(".hero__stage", scene);
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mobile = window.matchMedia("(max-width: 879px)").matches;
    var frames = new Array(FRAMES);
    var current = -1;
    var loaded = 0;

    function pad(n) {
      return (n < 10 ? "00" : n < 100 ? "0" : "") + n;
    }

    function show(index) {
      if (index === current) {
        return;
      }
      var pick = index;
      while (pick >= 0 && !frames[pick]) {
        pick -= 1;
      }
      if (pick < 0) {
        return;
      }
      current = pick;
      image.src = FRAME_PATH + pad(pick) + ".webp";
    }

    if (mobile || reduced) {
      frames[0] = false;
      var still = new Image();
      still.onload = function () {
        frames[0] = true;
        show(0);
      };
      still.src = FRAME_PATH + pad(0) + ".webp";
      initPhoneBreak(scene);
      if (stage) {
        stage.setAttribute("data-step", "2");
      }
      return;
    }

    for (var i = 0; i < FRAMES; i += 1) {
      frames[i] = false;
      (function (index) {
        var loader = new Image();
        loader.onload = function () {
          frames[index] = true;
          loaded += 1;
          if (loaded === 1) {
            show(0);
          }
        };
        loader.src = FRAME_PATH + pad(index) + ".webp";
      })(i);
    }

    var ticking = false;
    var smooth = 0;

    function update() {
      var progress = smooth;
      var eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      show(Math.round(eased * (FRAMES - 1)));
      if (stage) {
        var lines = qsa(".hero__line", scene);
      if (lines.length) {
        var count = lines.length;
        var segment = 1 / count;
        var index = Math.min(count - 1, Math.floor(progress / segment));
        var local = (progress - index * segment) / segment;
        lines.forEach(function (line, k) {
          line.style.transform = "";
          line.style.opacity = "";
          line.style.visibility = "";
          line.classList.toggle("is-in", k === index);
          line.classList.toggle("is-out", k < index);
        });
      }
      }
      ticking = false;
    }

    function loop() {
      var raw = progressRaw();
      if (raw === smooth) {
        ticking = false;
        return;
      }
      smooth += (raw - smooth) * 0.2;
      if (Math.abs(raw - smooth) < 0.0006) {
        smooth = raw;
      }
      update();
      window.requestAnimationFrame(loop);
    }

    function progressRaw() {
      var rect = scene.getBoundingClientRect();
      var travel = scene.offsetHeight - window.innerHeight;
      return travel > 0 ? Math.max(0, Math.min(1, -rect.top / travel)) : 1;
    }

    var inHero = false;

    function syncHero() {
      inHero = progressRaw() < 0.999 && progressRaw() > 0;
    }

    window.addEventListener("scroll", function () {
      if (progressRaw() >= 0.999) {
        smooth = 1;
        return;
      }
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(loop);
      }
    }, { passive: true });
    window.addEventListener("resize", update);
    smooth = progressRaw();
    update();
  }

  function initNav() {
    var header = qs("[data-header]");
    if (!header || !("IntersectionObserver" in window)) {
      return;
    }
    var links = qsa('a[href^="#"]', header).filter(function (link) {
      return link.getAttribute("href").length > 1;
    });
    var map = {};
    links.forEach(function (link) {
      var id = link.getAttribute("href").slice(1);
      if (!document.getElementById(id)) {
        return;
      }
      if (!map[id]) {
        map[id] = [];
      }
      map[id].push(link);
    });
    var targets = Object.keys(map).map(function (id) {
      return document.getElementById(id);
    });
    if (!targets.length) {
      return;
    }
    var visible = {};

    function paint() {
      var best = null;
      var bestValue = 0;
      targets.forEach(function (target) {
        var value = visible[target.id] || 0;
        if (value > bestValue) {
          bestValue = value;
          best = target.id;
        }
      });
      Object.keys(map).forEach(function (id) {
        map[id].forEach(function (link) {
          if (best === id) {
            link.setAttribute("aria-current", "true");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      });
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
      });
      paint();
    }, { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.05, 0.2, 0.5, 1] });
    targets.forEach(function (target) {
      observer.observe(target);
    });
  }

  function initParts() {
    var root = qs("[data-parts]");
    if (!root) {
      return;
    }
    var buttons = qsa("[data-part]", root);
    var image = qs("[data-parts-img]", root);
    var num = qs("[data-parts-num]", root);
    var caption = qs("[data-parts-caption]", root);
    var railFill = qs("[data-parts-rail-fill]", root);
    if (!buttons.length || !image) {
      return;
    }
    var labels = buttons.map(function (button) {
      return button.getAttribute("data-part-name");
    });
    var frames = buttons.map(function (button) {
      return parseInt(button.getAttribute("data-part"), 10);
    });

    function pad(n) {
      return (n < 10 ? "00" : n < 100 ? "0" : "") + n;
    }

    function source(frame) {
      return "img/scene/f" + pad(frame) + ".webp";
    }

    frames.forEach(function (frame) {
      var loader = new Image();
      loader.src = source(frame);
    });

    function setImage(button) {
      var index = buttons.indexOf(button);
      var frame = frames[index];
      image.src = source(frame);
      image.alt = labels[index] + " — вид в разборе часов NORDWERK";
      if (num) {
        num.textContent = ("0" + (index + 1)).slice(-2);
      }
      if (caption) {
        caption.textContent = labels[index];
      }
      if (railFill) {
        railFill.style.width = ((frame / 120) * 100).toFixed(1) + "%";
      }
    }

    function select(button) {
      buttons.forEach(function (item) {
        var active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", active ? "true" : "false");
      });
      setImage(button);
    }

    var hoverCapable = window.matchMedia("(hover: hover)").matches;
    var active = qs(".part.is-active", root) || buttons[0];

    buttons.forEach(function (button) {
      if (hoverCapable) {
        button.addEventListener("mouseenter", function () {
          setImage(button);
        });
        button.addEventListener("focus", function () {
          setImage(button);
        });
      }
      button.addEventListener("pointerdown", function () {
        active = button;
        select(button);
      });
      button.addEventListener("click", function () {
        active = button;
        select(button);
      });
    });

    select(active);
  }

  function initAboutBars() {
    var card = qs(".about__log");
    if (!card || !("IntersectionObserver" in window)) {
      return;
    }
    var bars = qsa(".about__log-line", card);
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fills = bars.map(function (bar) {
      var fill = document.createElement("span");
      fill.className = "about__log-fill";
      bar.appendChild(fill);
      return fill;
    });
    if (reduced) {
      bars.forEach(function (bar) {
        bar.classList.add("is-in");
      });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }
        observer.unobserve(entry.target);
        bars.forEach(function (bar, index) {
          window.setTimeout(function () {
            bar.classList.add("is-in");
          }, index * 120);
        });
      });
    }, { threshold: 0.3 });
    observer.observe(card);
  }

  function initPhoneBreak(scene) {
    var holder = qs("[data-scene-frame]", scene);
    var button = qs("[data-phone-break]", scene);
    if (!holder || !button) {
      return;
    }
    var frames = new Array(FRAMES);
    var current = 0;
    var running = false;
    var parked = false;

    function pad(n) {
      return (n < 10 ? "00" : n < 100 ? "0" : "") + n;
    }

    function preload(index) {
      if (frames[index] === true) {
        return true;
      }
      if (frames[index] === "loading") {
        return false;
      }
      frames[index] = "loading";
      var loader = new Image();
      loader.onload = function () {
        frames[index] = true;
      };
      loader.onerror = function () {
        frames[index] = false;
      };
      loader.src = FRAME_PATH + pad(index) + ".webp";
      return false;
    }

    function paint(index) {
      current = index;
      var layers = qsa("img", holder);
      if (layers.length < 2) {
        return;
      }
      var front = parked ? layers[1] : layers[0];
      var back = parked ? layers[0] : layers[1];
      front.src = FRAME_PATH + pad(index) + ".webp";
      back.style.display = "none";
      front.style.display = "";
      front.hidden = false;
      back.hidden = true;
      parked = !parked;
      holder.classList.toggle("is-parked", parked);
    }

    function warm() {
      for (var i = 0; i < FRAMES; i += 1) {
        preload(i);
      }
    }

    preload(0);
    paint(0);

    button.addEventListener("click", function () {
      if (running) {
        return;
      }
      warm();
      running = true;
      var from = current;
      var to = from > 0 ? 0 : FRAMES - 1;
      var started = 0;
      var duration = 1600;
      button.disabled = true;
      function step(now) {
        if (!started) {
          started = now;
        }
        var t = Math.min(1, (now - started) / duration);
        var eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        var target = Math.round(from + (to - from) * eased);
        preload(target);
        if (target !== current && frames[target] === true) {
          paint(target);
        }
        if (t < 1) {
          window.requestAnimationFrame(step);
          return;
        }
        running = false;
        button.disabled = false;
        button.textContent = to > 0 ? "Собрать обратно" : "Разобрать на части";
      }
      window.requestAnimationFrame(step);
    });
  }

  function init() {
    initClock();
    initFav();
    initBurger();
    initHeader();
    initFilters();
    initTrack();
    initWheelGuard();
    initForm();
    markReveal();
    initReveal();
    initScene();
    initNav();
    initParts();
    initAboutBars();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
