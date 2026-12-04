(function () {
  var header = document.querySelector('.header');
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  var form = document.getElementById('orderForm');
  var logoMark = document.getElementById('logoMark');
  var brandHome = document.getElementById('brandHome');
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('a')) : [];
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function onScroll() {
    if (header) header.classList.toggle('is-stuck', window.scrollY > 4);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }

  function spinLogo() {
    if (!logoMark) return;
    logoMark.classList.remove('is-spinning');
    void logoMark.offsetWidth;
    logoMark.classList.add('is-spinning');
  }

  function closeMenuLater() {
    if (nav && nav.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      document.body.classList.remove('menu-open');
      if (burger) burger.setAttribute('aria-expanded', 'false');
    }
  }

  if (logoMark && brandHome) {
    logoMark.addEventListener('animationend', function () {
      logoMark.classList.remove('is-spinning');
    });

    brandHome.addEventListener('click', function (event) {
      event.preventDefault();
      closeMenuLater();
      spinLogo();
      scrollToTop();
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });
  }

  function closeMenu() {
    if (!nav) return;
    nav.classList.remove('is-open');
    document.body.classList.remove('menu-open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
  }

  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('menu-open', open);
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMenu();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMenu();
    });
  }

  var sections = navLinks
    .map(function (link) {
      var id = link.getAttribute('href');
      var node = id && id.length > 1 ? document.querySelector(id) : null;
      return node ? { link: link, node: node } : null;
    })
    .filter(Boolean);

  var activeLink = null;
  var scrollTicking = false;

  function setActive(link) {
    if (activeLink === link) return;
    navLinks.forEach(function (item) {
      item.classList.remove('is-active');
      item.removeAttribute('aria-current');
    });
    activeLink = link;
    if (link) {
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'true');
    }
  }

  function updateActive() {
    scrollTicking = false;
    if (!sections.length) return;
    var probe = window.scrollY + window.innerHeight * 0.35;
    var current = null;
    sections.forEach(function (item) {
      var top = item.node.getBoundingClientRect().top + window.scrollY;
      if (top <= probe) current = item;
    });
    if (window.scrollY < 120) current = null;
    setActive(current ? current.link : null);
  }

  window.addEventListener(
    'scroll',
    function () {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(updateActive);
    },
    { passive: true }
  );
  updateActive();

  var reveals = document.querySelectorAll('.section__head, .hero__text, .hero__media, .pick, .about__media, .about__text, .choose__text, .choose__media, .step, .review, .delivery__inner, .builder__stage, .case, .proof__figure, .order__text, .form');

  if ('IntersectionObserver' in window && reveals.length) {
    var revealer = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var items = Array.prototype.slice.call(entry.target.parentElement.children);
          var index = Math.min(items.indexOf(entry.target), 5);
          entry.target.style.transitionDelay = index * 60 + 'ms';
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.1 }
    );
    reveals.forEach(function (el) {
      el.setAttribute('data-reveal', '');
      revealer.observe(el);
    });
  }

  var bouquetOrder = [
    { name: 'Ромашка', group: 'Полевые', reason: 'просто так', price: 2200 },
    { name: 'Crush', group: 'Полевые', reason: 'свидание', price: 2900 },
    { name: 'Пудра', group: 'Розы и классика', reason: 'день рождения', price: 3400 },
    { name: 'Бордо', group: 'Розы и классика', reason: 'свадьба', price: 4800 },
    { name: 'Терракота', group: 'Со вкусом', reason: 'открытие', price: 5200 },
    { name: 'Лён и лёд', group: 'Со вкусом', reason: 'день рождения', price: 6900 }
  ];

  var nameField = form ? form.querySelector('[name="name"]') : null;
  var contactField = form ? form.querySelector('[name="contact"]') : null;
  var reasonField = form ? form.querySelector('[name="reason"]') : null;
  var budgetInputs = form ? Array.prototype.slice.call(form.querySelectorAll('[name="budget"]')) : [];
  var bouquetSelect = form ? form.querySelector('[name="bouquet"]') : null;
  var formTotal = document.getElementById('formTotal');
  var builder = document.getElementById('builder');
  var builderStep = document.getElementById('builderStep');
  var builderNext = document.getElementById('builderNext');
  var builderGo = document.getElementById('builderGo');
  var builderReset = document.getElementById('builderReset');
  var builderList = document.getElementById('builderList');
  var builderPicked = { reason: '', budget: '', bouquet: '' };

  function budgetIndex(value) {
    if (value === 'до 3 000 ₽') return 0;
    if (value === '3 000–5 000 ₽') return 1;
    if (value === 'от 5 000 ₽') return 2;
    return -1;
  }

  function matchBouquets(reason, budget) {
    var bi = budgetIndex(budget);
    return bouquetOrder
      .map(function (item) {
        var score = bi < 0 ? 0 : item.price <= (bi === 0 ? 3000 : bi === 1 ? 5000 : Infinity) ? 2 : 0;
        if (reason && item.reason === reason) score += 1;
        return { item: item, score: score };
      })
      .filter(function (row) {
        return row.score > 0;
      })
      .sort(function (a, b) {
        return b.score - a.score || a.item.price - b.item.price;
      })
      .slice(0, 3)
      .map(function (row) {
        return row.item;
      });
  }

  function fillSelect(select, index) {
    Array.prototype.forEach.call(select.options, function (option) {
      option.selected = option.index === index;
    });
  }

  function priceOf(name) {
    if (!bouquetSelect || !name) return null;
    var option = Array.prototype.find.call(bouquetSelect.options, function (item) {
      return item.value === name;
    });
    return option ? Number(option.getAttribute('data-price')) : null;
  }

  function syncTotal() {
    if (!formTotal) return;
    var value = bouquetSelect ? bouquetSelect.value : '';
    var price = priceOf(value);
    var label = formTotal.querySelector('b');
    if (!label) return;
    if (price) {
      label.textContent = price.toLocaleString('ru-RU') + ' ₽';
    } else {
      label.textContent = '—';
    }
  }

  function setBouquet(name) {
    if (!bouquetSelect) return;
    var found = Array.prototype.some.call(bouquetSelect.options, function (item) {
      return item.value === name;
    });
    bouquetSelect.value = found ? name : '';
    syncTotal();
  }

  function syncForm() {
    if (!form) return;
    if (reasonField && builderPicked.reason) {
      reasonField.value = builderPicked.reason.charAt(0).toUpperCase() + builderPicked.reason.slice(1);
    }
    if (builderPicked.budget) {
      budgetInputs.forEach(function (input) {
        input.checked = input.value === builderPicked.budget;
      });
    }
    if (builderPicked.bouquet) {
      setBouquet(builderPicked.bouquet);
    }
  }

  if (bouquetSelect) {
    bouquetSelect.addEventListener('change', syncTotal);
    syncTotal();
  }

  function renderResult() {
    if (!builderList) return;
    builderList.innerHTML = '';
    if (builderGo) builderGo.hidden = true;
    if (!builderPicked.reason && !builderPicked.budget) {
      var empty = document.createElement('li');
      empty.className = 'builder__item is-empty';
      empty.textContent = 'Выберите повод и бюджет';
      builderList.appendChild(empty);
      return;
    }
    var found = matchBouquets(builderPicked.reason, builderPicked.budget);
    if (!found.length) {
      var none = document.createElement('li');
      none.className = 'builder__item is-empty';
      none.textContent = 'Под этот повод соберём под ваш бюджет — напишите нам';
      builderList.appendChild(none);
      return;
    }
    found.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'builder__item';
      var name = document.createElement('b');
      name.textContent = item.name + ' · ' + item.group;
      var price = document.createElement('span');
      price.textContent = item.price.toLocaleString('ru-RU') + ' ₽';
      li.appendChild(name);
      li.appendChild(price);
      li.addEventListener('click', function () {
        builderPicked.bouquet = item.name;
        Array.prototype.forEach.call(builderList.children, function (row) {
          row.classList.remove('is-picked');
        });
        li.classList.add('is-picked');
        if (builderGo) builderGo.hidden = false;
        syncForm();
      });
      builderList.appendChild(li);
    });
    if (builderGo) builderGo.hidden = !builderPicked.bouquet;
    var first = builderList.querySelector('.builder__item:not(.is-empty)');
    if (first && !builderPicked.bouquet) {
      first.click();
    } else if (builderPicked.bouquet) {
      Array.prototype.forEach.call(builderList.children, function (row) {
        if (row.textContent.indexOf(builderPicked.bouquet) === 0) row.classList.add('is-picked');
      });
    }
  }

  function showStep(n) {
    if (!builder) return;
    Array.prototype.forEach.call(builder.querySelectorAll('[data-builder-panel]'), function (panel) {
      panel.hidden = panel.getAttribute('data-builder-panel') !== String(n);
    });
    if (builderStep) builderStep.textContent = n + ' из 2';
    if (n === 2) renderResult();
  }

  if (builder) {
    builder.addEventListener('click', function (event) {
      var chip = event.target.closest('[data-builder]');
      if (!chip) return;
      var key = chip.getAttribute('data-builder');
      var value = chip.getAttribute('data-value');
      builderPicked[key] = builderPicked[key] === value ? '' : value;
      var siblings = chip.parentElement.querySelectorAll('[data-builder]');
      Array.prototype.forEach.call(siblings, function (other) {
        other.classList.remove('is-picked');
      });
      if (builderPicked[key]) chip.classList.add('is-picked');
      if (key === 'reason') builderPicked.bouquet = '';
      syncForm();
    });

    if (builderNext) {
      builderNext.addEventListener('click', function () {
        showStep(2);
      });
    }

    if (builderGo) {
      builderGo.addEventListener('click', function () {
        syncForm();
        var order = document.getElementById('order');
        if (order) order.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (nameField) {
          window.setTimeout(function () {
            nameField.focus({ preventScroll: true });
          }, 400);
        }
      });
    }

    if (builderReset) {
      builderReset.addEventListener('click', function () {
        builderPicked = { reason: '', budget: '', bouquet: '' };
        Array.prototype.forEach.call(builder.querySelectorAll('.chip'), function (chip) {
          chip.classList.remove('is-picked');
        });
        if (form) {
          if (reasonField) reasonField.value = '';
          budgetInputs.forEach(function (input) {
            input.checked = false;
          });
          setBouquet('');
        }
        showStep(1);
      });
    }
  }

  if (form) {
    document.querySelectorAll('.bouquet__pick').forEach(function (button) {
      button.addEventListener('click', function () {
        builderPicked.bouquet = button.dataset.pick;
        setBouquet(builderPicked.bouquet);
        closeMenu();
        var order = document.getElementById('order');
        if (order) order.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.setTimeout(function () {
          if (nameField) nameField.focus({ preventScroll: true });
        }, 500);
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var valid = true;

      [nameField, contactField].forEach(function (input) {
        if (!input) return;
        var field = input.closest('.field');
        var filled = input.value.trim().length > 0;
        field.classList.toggle('is-invalid', !filled);
        if (!filled) valid = false;
      });

      if (!valid) {
        var firstInvalid = form.querySelector('.field.is-invalid input');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (form.classList.contains('is-submitting') || form.classList.contains('is-sent')) return;

      var submitButton = form.querySelector('[type="submit"]');
      if (submitButton) submitButton.disabled = true;
      form.classList.add('is-submitting');

      var data = new FormData(form);
      var payload = {
        'Имя': String(data.get('name') || '').trim(),
        'Контакт': String(data.get('contact') || '').trim(),
        'Повод': String(data.get('reason') || '').trim(),
        'Дата': String(data.get('date') || '').trim(),
        'Букет': String(data.get('bouquet') || '').trim(),
        'Бюджет': String(data.get('budget') || '').trim(),
        'Комментарий': String(data.get('comment') || '').trim()
      };

      var defaultLabel = submitButton ? submitButton.textContent : '';

      function finish() {
        form.classList.remove('is-submitting');
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = defaultLabel;
        }
      }

      function showSuccess() {
        form.classList.add('is-sent');
        finish();
        var success = form.querySelector('.form__success');
        if (success) {
          success.style.scrollMarginTop = '96px';
          success.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }

      var accessKey = 'f8c17ce7-04f6-42fd-ae95-2e82a31bfcfd';
      var tgToken = '9167941953:AAHiCjQgwBh3CL6jzjcur_hMJe0sgx2UriE';
      var tgChat = '8559458304';

      var lines = ['Новая заявка — Wild & Mild', ''];
      Object.keys(payload).forEach(function (key) {
        lines.push(key + ': ' + payload[key]);
      });
      var message = lines.join('\n');

      function sendTelegram() {
        if (!tgChat) return Promise.reject(new Error('no chat'));
        return fetch('https://api.telegram.org/bot' + tgToken + '/sendMessage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: tgChat, text: message, disable_web_page_preview: true })
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.json();
          })
          .then(function (result) {
            if (!result || !result.ok) throw new Error('rejected');
            return true;
          });
      }

      function sendEmail() {
        if (!accessKey) return Promise.reject(new Error('no key'));
        var controller = new AbortController();
        var timer = window.setTimeout(function () { controller.abort(); }, 15000);
        return fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(Object.assign({
            access_key: accessKey,
            subject: 'Демо Wild & Mild: заявка — ' + payload['Имя'],
            from_name: 'Сайт Wild & Mild'
          }, payload)),
          signal: controller.signal
        })
          .then(function (response) {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.json();
          })
          .then(function (result) {
            window.clearTimeout(timer);
            if (!result || result.success !== true) throw new Error('rejected');
            return true;
          })
          .catch(function (error) {
            window.clearTimeout(timer);
            throw error;
          });
      }

      sendTelegram()
        .catch(function () { return sendEmail(); })
        .then(function () { showSuccess(); })
        .catch(function () {
          finish();
          if (submitButton) submitButton.textContent = 'Не отправилось — попробовать ещё';
        });
    });

    var sendAgain = document.getElementById('sendAgain');
    if (sendAgain) {
      sendAgain.addEventListener('click', function () {
        form.classList.remove('is-sent', 'is-submitting');
        form.querySelectorAll('.field.is-invalid').forEach(function (field) {
          field.classList.remove('is-invalid');
        });
        var submitButton = form.querySelector('[type="submit"]');
        if (submitButton) submitButton.disabled = false;
        var first = form.querySelector('input[name="name"]');
        if (first) {
          first.scrollIntoView({ behavior: 'smooth', block: 'center' });
          window.setTimeout(function () {
            first.focus({ preventScroll: true });
          }, 350);
        }
      });
    }

    form.addEventListener('input', function (event) {
      var field = event.target.closest('.field');
      if (field && event.target.value.trim()) field.classList.remove('is-invalid');
    });
  }
})();
