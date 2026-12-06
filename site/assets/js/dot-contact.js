(() => {
  const draftFields = ['name', 'email', 'organisation', 'purpose', 'purpose_other', 'message'];
  const purposes = ['job', 'collaboration', 'projects', 'discussion', 'event', 'networking', 'other'];
  const copy = {
    en: {
      close: 'Close contact form',
      intro: 'Check the details, review your message and confirm to send.',
      reviewTitle: 'Review your message',
      check: 'Complete the required fields before reviewing your message.',
      tooLong: 'One or more details exceeded the field length. Check the draft before reviewing.',
      changed: 'Review the updated details before sending.',
      ready: 'Ready to send.',
      failed: 'Your draft is still here. Try sending it again.'
    },
    'zh-TW': {
      close: '關閉聯絡表格',
      intro: '檢查資料、覆核訊息，再確認寄出。',
      reviewTitle: '覆核訊息',
      check: '填好必填資料，再覆核訊息。',
      tooLong: '有資料超出欄位長度。覆核前請檢查草稿。',
      changed: '請覆核更新後嘅資料再寄出。',
      ready: '可以確認寄出。',
      failed: '草稿仲喺度，可以再試傳送。'
    },
    'zh-CN': {
      close: '关闭联系表单',
      intro: '检查资料、预览消息，再确认发送。',
      reviewTitle: '预览消息',
      check: '填写必填资料后再预览消息。',
      tooLong: '部分资料超出了字段长度。预览前请检查草稿。',
      changed: '请预览更新后的资料再发送。',
      ready: '可以确认发送。',
      failed: '草稿仍保留在此处，可以重试发送。'
    },
    es: {
      close: 'Cerrar formulario de contacto',
      intro: 'Comprueba tus datos, revisa el mensaje y confirma el envío.',
      reviewTitle: 'Revisa tu mensaje',
      check: 'Completa los campos obligatorios antes de revisar el mensaje.',
      tooLong: 'Algún dato excede la longitud del campo. Comprueba el borrador antes de revisarlo.',
      changed: 'Revisa los datos actualizados antes de enviar.',
      ready: 'Listo para enviar.',
      failed: 'Tu borrador sigue aquí. Puedes volver a enviarlo.'
    }
  };

  const language = () => {
    const lang = window.JasonRuntimePrefs?.language || document.documentElement.lang;
    return lang === 'zh-HK' ? 'zh-TW' : (copy[lang] ? lang : 'en');
  };
  const translation = key => window.JasonI18n?.translate(key, language()) || '';

  let panel;
  let returnFocus;
  let reviewed = null;
  let sending = false;
  let discardAfterSend = false;
  let notice = {};
  const manual = new Set();

  function renderNotice() {
    const { key, state, error } = notice;
    const strings = copy[language()];
    panel.status.dataset.state = state || '';
    panel.status.textContent = error
      ? (window.JasonSite?.contactStatus?.(error, language()) || strings.failed)
      : (strings[key] || translation(key) || '');
  }

  function setNotice(key, state = '', error = null) {
    notice = { key, state, error };
    renderNotice();
  }

  function refreshCopy() {
    const strings = copy[language()];
    for (const item of panel.dialog.querySelectorAll('[data-contact-label]')) {
      item.textContent = translation(item.dataset.contactLabel).replace(/<[^>]*>/g, '').trim();
    }
    for (const item of panel.dialog.querySelectorAll('[data-contact-placeholder]')) {
      item.placeholder = translation(item.dataset.contactPlaceholder);
    }
    panel.close.setAttribute('aria-label', strings.close);
    panel.intro.textContent = strings.intro;
    panel.reviewTitle.textContent = strings.reviewTitle;
    renderNotice();
    if (reviewed) renderReview();
  }

  function setMetadata() {
    const fields = panel.form.elements;
    const page = window.location.pathname.split('/').pop();
    fields.page.value = /^[a-z0-9-]+\.html$/i.test(page) ? page : 'index.html';
    fields.language.value = language();
    fields.return_url.value = window.location.origin + window.location.pathname;
  }

  function updateOtherPurpose() {
    const field = panel.form.elements.purpose_other;
    const isOther = panel.form.elements.purpose.value === 'other';
    field.closest('label').hidden = !isOther;
    field.required = isOther;
  }

  function readDraft() {
    const fields = panel.form.elements;
    const draft = Object.fromEntries(draftFields.map(name => [name, fields.namedItem(name).value.trim()]));
    if (draft.purpose !== 'other') draft.purpose_other = '';
    return draft;
  }

  function fillDraft(draft) {
    let tooLong = false;
    for (const name of draftFields) {
      if (manual.has(name) || !Object.hasOwn(draft, name) || typeof draft[name] !== 'string') continue;
      const value = draft[name].trim();
      if (!value || (name === 'purpose' && !purposes.includes(value))) continue;
      const field = panel.form.elements.namedItem(name);
      if (field.maxLength >= 0 && value.length > field.maxLength) {
        tooLong = true;
        continue;
      }
      field.value = value;
    }
    updateOtherPurpose();
    return tooLong;
  }

  function showDraft() {
    reviewed = null;
    panel.preview.hidden = true;
    panel.previewBody.replaceChildren();
    panel.editable.hidden = false;
    panel.confirm.disabled = true;
  }

  function reset() {
    if (!panel) return false;
    if (sending) {
      discardAfterSend = true;
      if (panel.dialog.open) panel.dialog.close();
      return false;
    }
    panel.form.reset();
    manual.clear();
    showDraft();
    updateOtherPurpose();
    setNotice('');
    return true;
  }

  function renderReview() {
    const purpose = reviewed.purpose === 'other'
      ? reviewed.purpose_other
      : panel.form.elements.purpose.selectedOptions[0].textContent;
    const summary = [
      ['contact.form.name', reviewed.name],
      ['contact.form.email', reviewed.email],
      ['contact.form.organisation', reviewed.organisation],
      ['contact.form.purpose', purpose],
      ['contact.form.message', reviewed.message]
    ];
    const list = document.createElement('dl');
    for (const [key, value] of summary) {
      if (!value) continue;
      const term = document.createElement('dt');
      term.textContent = translation(key).replace(/\s*<small>.*?<\/small>/u, '');
      const detail = document.createElement('dd');
      detail.textContent = value;
      list.append(term, detail);
    }
    panel.previewBody.replaceChildren(list);
  }

  function review() {
    if (sending || reviewed) return;
    updateOtherPurpose();
    const draft = readDraft();
    for (const [name, value] of Object.entries(draft)) panel.form.elements.namedItem(name).value = value;
    if (!panel.form.reportValidity()) {
      setNotice('check', 'error');
      return;
    }
    reviewed = draft;
    renderReview();
    panel.preview.hidden = false;
    panel.editable.hidden = true;
    panel.confirm.disabled = false;
    setNotice('ready');
    panel.reviewTitle.focus();

    if (window.JasonSite?.prepareContactChallenge) {
      window.JasonSite.prepareContactChallenge(panel.form).catch(error => {
        if (reviewed === draft && !sending) setNotice('', 'error', error);
      });
    }
  }

  function edit() {
    if (sending) return;
    showDraft();
    setNotice('');
    panel.form.elements.message.focus();
  }

  async function send() {
    if (!panel.dialog.open || !reviewed || panel.preview.hidden || sending) return;
    const fields = panel.form.elements;
    if (!draftFields.every(name => fields.namedItem(name).value === reviewed[name])) {
      edit();
      setNotice('changed', 'error');
      return;
    }
    sending = true;
    panel.confirm.disabled = true;
    panel.edit.disabled = true;
    setNotice('contact.form.status.sending', 'info');
    try {
      setMetadata();
      await window.JasonSite.submitContact(panel.form);
      if (discardAfterSend) return;
      sending = false;
      reset();
      setNotice('contact.form.status.success', 'success');
      if (panel.dialog.open) panel.status.focus();
    } catch (error) {
      if (!discardAfterSend) setNotice('', 'error', error);
    } finally {
      sending = false;
      if (discardAfterSend) {
        discardAfterSend = false;
        reset();
      }
      panel.confirm.disabled = !reviewed;
      panel.edit.disabled = false;
    }
  }

  function createPanel() {
    const dialog = document.createElement('dialog');
    dialog.id = 'jbContactSheet';
    dialog.className = 'dot-contact-dialog';
    dialog.setAttribute('aria-labelledby', 'jbContactTitle');
    dialog.innerHTML = `
      <button type="button" class="dot-contact-close" data-dot-close>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6L6 18"></path>
        </svg>
      </button>
      <div class="dot-contact-content">
        <h2 id="jbContactTitle" tabindex="-1" autofocus data-contact-label="jb.contact.title"></h2>
        <p class="dot-contact-intro" data-dot-intro></p>
        <form id="jbContactForm" method="post">
          <div class="dot-contact-fields" data-dot-fields>
            <div class="dot-contact-grid">
              <label>
                <span data-contact-label="contact.form.name"></span>
                <input name="name" type="text" autocomplete="name" maxlength="100" required data-contact-placeholder="contact.form.name.placeholder">
              </label>
              <label>
                <span data-contact-label="contact.form.email"></span>
                <input name="email" type="email" autocomplete="email" maxlength="254" required data-contact-placeholder="contact.form.email.placeholder">
              </label>
            </div>
            <div class="dot-contact-grid">
              <label>
                <span data-contact-label="contact.form.purpose"></span>
                <select name="purpose" required>
                  <option value="" data-contact-label="contact.form.purpose.placeholder"></option>
                  ${purposes.map(purpose => `<option value="${purpose}" data-contact-label="contact.form.${purpose === 'other' ? 'option' : 'purpose'}.${purpose}"></option>`).join('')}
                </select>
              </label>
              <label>
                <span data-contact-label="contact.form.organisation"></span>
                <input name="organisation" type="text" autocomplete="organization" maxlength="160" data-contact-placeholder="contact.form.organisation.placeholder">
              </label>
            </div>
            <label id="jbContactPurposeOther" hidden>
              <span data-contact-label="contact.form.purposeOther"></span>
              <input name="purpose_other" type="text" maxlength="240" data-contact-placeholder="contact.form.purposeOther.placeholder">
            </label>
            <label>
              <span data-contact-label="contact.form.message"></span>
              <textarea name="message" rows="5" maxlength="5000" required data-contact-placeholder="contact.form.message.placeholder"></textarea>
            </label>
            <button type="button" id="jbContactReview" class="dot-contact-primary" data-contact-label="jb.contact.review"></button>
          </div>
          <input name="page" type="hidden">
          <input name="language" type="hidden">
          <input name="return_url" type="hidden">
          <input name="via" type="hidden" value="chat">
          <input name="website" type="text" tabindex="-1" autocomplete="off" class="contact-honeypot" aria-hidden="true">
          <div class="dot-contact-preview" id="jbContactPreview" hidden>
            <h3 id="jbContactReviewTitle" tabindex="-1"></h3>
            <div id="jbContactPreviewBody"></div>
            <div class="contact-turnstile" aria-live="polite"></div>
            <div class="dot-contact-actions">
              <button type="button" id="jbContactEdit" data-contact-label="jb.contact.edit"></button>
              <button type="button" id="jbContactSend" class="dot-contact-primary" data-contact-label="jb.contact.send" disabled></button>
            </div>
          </div>
          <p class="dot-contact-status" id="jbContactStatus" role="status" tabindex="-1"></p>
        </form>
      </div>`;
    document.body.append(dialog);
    panel = {
      dialog,
      close: dialog.querySelector('[data-dot-close]'),
      title: dialog.querySelector('#jbContactTitle'),
      intro: dialog.querySelector('[data-dot-intro]'),
      form: dialog.querySelector('#jbContactForm'),
      editable: dialog.querySelector('[data-dot-fields]'),
      review: dialog.querySelector('#jbContactReview'),
      preview: dialog.querySelector('#jbContactPreview'),
      previewBody: dialog.querySelector('#jbContactPreviewBody'),
      reviewTitle: dialog.querySelector('#jbContactReviewTitle'),
      edit: dialog.querySelector('#jbContactEdit'),
      confirm: dialog.querySelector('#jbContactSend'),
      status: dialog.querySelector('#jbContactStatus')
    };
    bindPanel();
  }

  function bindPanel() {
    const { dialog, form } = panel;
    panel.close.addEventListener('click', () => dialog.close());
    let backdropPressed = false;
    dialog.addEventListener('pointerdown', event => { backdropPressed = event.target === dialog; });
    dialog.addEventListener('click', event => {
      if (backdropPressed && event.target === dialog) dialog.close();
      backdropPressed = false;
    });
    dialog.addEventListener('close', () => {
      document.body.classList.remove('dot-contact-open');
      const opener = returnFocus;
      returnFocus = null;
      if (opener?.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
    });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const items = [...dialog.querySelectorAll('button, input, select, textarea, iframe, a[href]')]
        .filter(item => !item.disabled && item.tabIndex >= 0 && item.getClientRects().length);
      const first = items[0];
      const last = items.at(-1);
      if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    });
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('input', event => {
      if (!draftFields.includes(event.target.name)) return;
      manual.add(event.target.name);
      if (reviewed) {
        showDraft();
        setNotice('changed', 'error');
      }
    });
    form.elements.purpose.addEventListener('change', updateOtherPurpose);
    panel.review.addEventListener('click', review);
    panel.edit.addEventListener('click', edit);
    panel.confirm.addEventListener('click', send);
    window.addEventListener('site:languagechange', refreshCopy);
  }

  function open(draft = {}, { opener = document.activeElement } = {}) {
    if (sending) return false;
    if (!panel) createPanel();
    const { dialog } = panel;
    if (typeof dialog.showModal !== 'function') return false;
    showDraft();
    const tooLong = fillDraft(draft || {});
    setNotice(tooLong ? 'tooLong' : '', tooLong ? 'error' : '');
    setMetadata();
    refreshCopy();
    if (!dialog.open) {
      returnFocus = opener;
      dialog.showModal();
      document.body.classList.add('dot-contact-open');
      panel.title.focus();
    }
    return true;
  }

  window.JasonDotContact = { open, reset };
})();
