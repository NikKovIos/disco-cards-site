(() => {
  const local = location.origin === 'http://127.0.0.1:8788';
  if (!local && location.origin !== 'https://disco.nik-kov.com') return;

  const path = '/feedback/discocards';
  const endpoint = local ? path : 'https://nikapi.mihalych-connect.ru' + path;
  const language = document.documentElement.lang === 'ru' ? 'ru' : 'en';
  const t = (ru, en) => language === 'ru' ? ru : en;
  const form = document.getElementById('feedback');
  const reply = form.querySelector('#reply');
  const message = form.querySelector('#message');
  const counter = form.querySelector('#feedback-count');
  const submit = form.querySelector('[type=submit]');
  const sendLabel = submit.textContent;
  const hint = form.querySelector('#feedback-hint');
  const fallback = form.querySelector('#feedback-fallback');
  const copyStatus = form.querySelector('#copy-status');
  let attempt;
  let sending = false;
  let delivered = false;

  function update() {
    if (sending) return;
    reply.setCustomValidity('');
    message.setCustomValidity('');
    counter.textContent = message.value.length + ' / ' + message.maxLength;
    if (delivered && attempt.email === reply.value.trim() && attempt.message === message.value.trim()) return;
    delivered = false;
    submit.disabled = false;
    submit.textContent = sendLabel;
    hint.textContent = '';
    fallback.hidden = true;
    copyStatus.textContent = '';
  }

  function showError(text) {
    hint.textContent = text;
    fallback.hidden = false;
    submit.textContent = t('Повторить отправку', 'Try again');
  }

  form.addEventListener('input', update);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || delivered) return;
    const email = reply.value.trim();
    const text = message.value.trim();
    if (!reply.validity.valid || email.length > reply.maxLength || !email.includes('.', email.lastIndexOf('@'))) {
      reply.setCustomValidity(t('Проверьте адрес электронной почты.', 'Check your email address.'));
      reply.reportValidity();
      return;
    }
    if (!text || message.value.length > message.maxLength) {
      message.setCustomValidity(t('Введите сообщение длиной до 3000 символов.', 'Enter a message of up to 3,000 characters.'));
      message.reportValidity();
      return;
    }

    sending = true;
    reply.readOnly = message.readOnly = submit.disabled = true;
    submit.textContent = t('Отправляем…', 'Sending…');
    hint.textContent = copyStatus.textContent = '';
    fallback.hidden = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      // A retry after a lost response must identify the same message.
      if (attempt?.email !== email || attempt?.message !== text) {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        const id = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
        attempt = { id, email, message: text, language };
      }
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
        body: JSON.stringify({ ...attempt, website: form.querySelector('#website').value })
      });

      if (response.status === 200 && (await response.json())?.ok === true) {
        delivered = true;
        submit.textContent = t('Отправлено', 'Sent');
        hint.textContent = t('Спасибо! Разработчик получил ваше сообщение в Telegram.', 'Thanks! Your message reached the developer via Telegram.');
      } else if (response.status === 429) {
        showError(t('Слишком много попыток. Попробуйте позже или напишите на почту.', 'Too many attempts. Try again later or send an email.'));
      } else if (response.status === 400) {
        showError(t('Проверьте адрес почты и текст сообщения.', 'Check your email address and message.'));
      } else {
        throw new Error('Unconfirmed delivery');
      }
    } catch {
      showError(t('Не удалось подтвердить отправку. Попробуйте ещё раз или напишите на почту.', 'We couldn’t confirm delivery. Try again or send an email.'));
    } finally {
      clearTimeout(timer);
      sending = false;
      reply.readOnly = message.readOnly = false;
      submit.disabled = delivered;
      hint.scrollIntoView({ block: 'nearest' });
    }
  });

  form.querySelector('#copy-message').addEventListener('click', async () => {
    const text = message.value;
    try {
      await navigator.clipboard.writeText(text);
      if (!fallback.hidden && message.value === text) {
        copyStatus.textContent = t('Сообщение скопировано.', 'Message copied.');
      }
    } catch {
      if (fallback.hidden || message.value !== text) return;
      message.focus();
      message.select();
      copyStatus.textContent = t('Скопируйте выделенный текст вручную.', 'Copy the selected text manually.');
    }
  });

  update();
  form.noValidate = true;
  form.hidden = false;
})();
