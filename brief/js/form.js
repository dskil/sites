(function () {
  var form = document.getElementById("lead-form");
  if (!form) return;

  var ACCESS_KEY = "f8c17ce7-04f6-42fd-ae95-2e82a31bfcfd";
  var TG_TOKEN = "9167941953:AAHiCjQgwBh3CL6jzjcur_hMJe0sgx2UriE";
  var TG_CHAT = "8559458304";

  var status = document.getElementById("status");
  var thanks = document.getElementById("thanks");
  var button = form.querySelector(".submit");

  function setError(name, text) {
    var el = form.querySelector('.err[data-for="' + name + '"]');
    if (el) el.textContent = text || "";
  }

  function digits(value) {
    return (value.match(/\d/g) || []).length;
  }

  function validate() {
    var ok = true;
    var name = form.name.value.trim();
    var phone = form.phone.value.trim();
    var agree = form.agree.checked;

    setError("name", "");
    setError("phone", "");
    setError("agree", "");

    if (name.length < 2) {
      setError("name", "Напишите, как к вам обращаться");
      ok = false;
    }
    if (digits(phone) < 10) {
      setError("phone", "Нужен номер целиком, с кодом");
      ok = false;
    }
    if (!agree) {
      setError("agree", "Без согласия отправить не получится");
      ok = false;
    }
    return ok;
  }

  function sendTelegram(message) {
    if (!TG_CHAT) return Promise.reject(new Error("no chat"));
    return fetch("https://api.telegram.org/bot" + TG_TOKEN + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TG_CHAT, text: message, disable_web_page_preview: true })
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

  function sendEmail(data) {
    if (!ACCESS_KEY) return Promise.reject(new Error("no key"));
    var controller = new AbortController();
    var timer = window.setTimeout(function () { controller.abort(); }, 15000);
    return fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(Object.assign({
        access_key: ACCESS_KEY,
        subject: "Заявка с сайта: " + data["Имя"] + " — " + data["Что нужно"],
        from_name: "Страница заявки dskil"
      }, data)),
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

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    status.className = "note";

    if (form._honey.value) return;
    if (!validate()) {
      status.textContent = "Проверьте поля с пометкой.";
      status.className = "note bad";
      return;
    }

    var data = {
      "Имя": form.name.value.trim(),
      "Телефон": form.phone.value.trim(),
      "Telegram или почта": form.contact.value.trim() || "не указан",
      "Чем занимается": form.business.value.trim() || "не указано",
      "Что нужно": form.need.value,
      "Бюджет": form.budget.value,
      "Пожелания": form.wishes.value.trim() || "не указано"
    };

    var lines = ["Новая заявка с сайта dskil", ""];
    Object.keys(data).forEach(function (key) {
      lines.push(key + ": " + data[key]);
    });

    button.disabled = true;
    status.textContent = "Отправляю…";

    sendTelegram(lines.join("\n"))
      .catch(function () { return sendEmail(data); })
      .then(function () {
        form.hidden = true;
        thanks.hidden = false;
        thanks.scrollIntoView({ block: "center", behavior: "smooth" });
      })
      .catch(function () {
        button.disabled = false;
        status.textContent = "Не получилось отправить. Напишите в Telegram: @picture_support";
        status.className = "note bad";
      });
  });
})();
