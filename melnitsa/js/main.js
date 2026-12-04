(function () {
  'use strict';

  var root = document.documentElement;
  var themeToggle = document.getElementById('themeToggle');
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#1C1512' : '#F6EFE3');
    }
    try {
      localStorage.setItem('melnitsa-theme', theme);
    } catch (e) {}
    if (themeToggle) {
      themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
      themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    }
  }

  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  var header = document.getElementById('header');
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');

  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset) > 8);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function closeNav() {
    if (!header) return;
    header.classList.remove('is-open');
    if (burger) {
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Открыть меню');
    }
    document.body.style.removeProperty('overflow');
  }

  if (burger && header) {
    burger.addEventListener('click', function () {
      var open = header.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }

  if (nav) {
    nav.addEventListener('click', function (event) {
      if (event.target.tagName === 'A') closeNav();
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeNav();
  });

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  if ('IntersectionObserver' in window && !reduceMotion) {
    revealItems.forEach(function (item) {
      if (!item.parentElement) return;
      var siblings = [];
      Array.prototype.forEach.call(item.parentElement.children, function (child) {
        if (child.classList && child.classList.contains('reveal')) siblings.push(child);
      });
      var order = siblings.indexOf(item);
      if (siblings.length > 1 && order > 0) {
        item.setAttribute('data-delay', String(Math.min(order, 3)));
      }
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add('is-visible');
    });
  }

  var form = document.getElementById('orderForm');
  var submitBtn = document.getElementById('submitBtn');

  function setError(field, hasError) {
    if (!field) return;
    field.classList.toggle('has-error', hasError);
    var input = field.querySelector('input, textarea');
    if (input) input.setAttribute('aria-invalid', hasError ? 'true' : 'false');
  }

  if (form) {
    var fields = Array.prototype.slice.call(form.querySelectorAll('.field'));
    var agree = form.querySelector('input[name="agree"]');

    fields.forEach(function (field) {
      var input = field.querySelector('input, textarea');
      if (!input) return;
      input.addEventListener('input', function () {
        if (field.classList.contains('has-error') && input.value.trim() !== '') {
          setError(field, false);
        }
      });
    });

    if (agree) {
      agree.addEventListener('change', function () {
        if (agree.checked) agree.closest('.check').classList.remove('has-error');
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var valid = true;

      fields.forEach(function (field) {
        var input = field.querySelector('input, textarea');
        if (!input || !input.required) return;
        var empty = input.value.trim() === '';
        setError(field, empty);
        if (empty) valid = false;
      });

      if (agree && !agree.checked) {
        agree.closest('.check').classList.add('has-error');
        valid = false;
      }

      if (!valid) {
        var firstError = form.querySelector('.has-error input, .has-error textarea');
        if (firstError) firstError.focus();
        return;
      }

      if (submitBtn) {
        submitBtn.classList.add('is-loading');
        submitBtn.disabled = true;
        var label = submitBtn.querySelector('span');
        if (label) label.textContent = 'Отправляем…';
      }

      var hint = form.querySelector('.form__hint');
      var data = new FormData(form);
      var payload = {
        'Имя': String(data.get('name') || '').trim(),
        'Куда ответить': String(data.get('phone') || '').trim(),
        'Когда и на сколько': String(data.get('visit') || '').trim(),
        'Комментарий': String(data.get('comment') || '').trim()
      };

      function restoreButton() {
        if (!submitBtn) return;
        submitBtn.classList.remove('is-loading');
        submitBtn.disabled = false;
        var span = submitBtn.querySelector('span');
        if (span) span.textContent = submitBtn.getAttribute('data-label') || 'Отправить заявку';
      }

      function fail(text) {
        restoreButton();
        if (hint) hint.textContent = text;
      }

      var accessKey = 'f8c17ce7-04f6-42fd-ae95-2e82a31bfcfd';
      var tgToken = '9167941953:AAHiCjQgwBh3CL6jzjcur_hMJe0sgx2UriE';
      var tgChat = '8559458304';

      var lines = ['Новая заявка — Мельница', ''];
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
            subject: 'Демо «Мельница»: бронь — ' + payload['Имя'],
            from_name: 'Сайт «Мельница»'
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
        .then(function () {
          form.classList.add('is-sent');
          restoreButton();
        })
        .catch(function () {
          fail('Не получилось отправить. Напишите в Telegram: @picture_support');
        });
    });
  }

  var yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  var topLinks = document.querySelectorAll('a[href="#top"]');
  Array.prototype.forEach.call(topLinks, function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });
  });
})();
