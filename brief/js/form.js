(function () {
  var form = document.getElementById("lead-form");
  if (!form) return;

  var status = document.getElementById("status");
  var thanks = document.getElementById("thanks");
  var button = form.querySelector(".submit");
  var endpoint = "https://formsubmit.co/ajax/dskil.dev@gmail.com";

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
      "Пожелания": form.wishes.value.trim() || "не указано",
      "_subject": "Заявка с сайта: " + form.name.value.trim() + " — " + form.need.value,
      "_template": "table",
      "_captcha": "false"
    };

    button.disabled = true;
    status.textContent = "Отправляю…";

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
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
