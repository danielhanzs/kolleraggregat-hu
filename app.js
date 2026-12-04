(function () {
  var menuBtn = document.getElementById('mobileMenuBtn');
  var mobileNav = document.getElementById('mobileNav');

  function closeMobileMenu() {
    if (!menuBtn || !mobileNav) return;
    mobileNav.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Menü megnyitása');
  }

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () {
      var isOpen = mobileNav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', isOpen ? 'Menü bezárása' : 'Menü megnyitása');
    });

    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMobileMenu();
    });

    document.addEventListener('click', function (event) {
      if (!mobileNav.classList.contains('is-open')) return;
      if (!mobileNav.contains(event.target) && !menuBtn.contains(event.target)) {
        closeMobileMenu();
      }
    });
  }

  var powerSelect = document.getElementById('f_power');
  var selectedBanner = document.getElementById('selectedMachineBanner');
  var selectedText = document.getElementById('selectedMachineText');
  var quoteSection = document.getElementById('ajanlatkeres');
  var nameInput = document.getElementById('f_name');

  function selectPower(targetPower, shouldScroll) {
    if (!powerSelect || !targetPower) return;
    powerSelect.value = targetPower;
    if (selectedBanner && selectedText) {
      selectedText.textContent = 'Kiválasztott gép: ' + targetPower;
      selectedBanner.classList.add('is-visible');
    }
    if (shouldScroll) {
      powerSelect.classList.add('field-highlight');
      setTimeout(function () {
        powerSelect.classList.remove('field-highlight');
      }, 1800);

      if (quoteSection) {
        quoteSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      if (nameInput && !nameInput.value.trim()) {
        setTimeout(function () {
          try {
            nameInput.focus({ preventScroll: true });
          } catch (e) {
            nameInput.focus();
          }
        }, 450);
      }
    }
  }

  // Mai dátum minimum beállítása a kezdési dátum mezőn
  var startDateInput = document.getElementById('f_start_date');
  if (startDateInput && !startDateInput.getAttribute('min')) {
    var now = new Date();
    var yyyy = now.getFullYear();
    var mm = String(now.getMonth() + 1).padStart(2, '0');
    var dd = String(now.getDate()).padStart(2, '0');
    startDateInput.setAttribute('min', yyyy + '-' + mm + '-' + dd);
  }

  // Aloldali előválasztás (data-default-power a formon vagy body-n)
  var quoteForm = document.getElementById('quoteForm');
  var defaultPower = quoteForm ? quoteForm.getAttribute('data-default-power') : '';
  if (defaultPower) {
    selectPower(defaultPower, false);
  }

  // Kártya kattintás -> külön aloldal (kivéve a Kapcsolatfelvétel gomb és szövegkijelölés)
  document.querySelectorAll('[data-card-href]').forEach(function (card) {
    card.addEventListener('click', function (event) {
      if (event.target.closest('a, button')) return;
      var selection = window.getSelection ? window.getSelection().toString() : '';
      if (selection && selection.length > 0) return;
      var href = card.getAttribute('data-card-href');
      if (href) {
        window.location.href = href;
      }
    });
  });

  // Kapcsolatfelvétel gombok -> űrlap előre kitöltése és görgetés
  document.querySelectorAll('[data-select-power]').forEach(function (trigger) {
    trigger.addEventListener('click', function (event) {
      event.preventDefault();
      var targetPower = trigger.getAttribute('data-select-power');
      selectPower(targetPower, true);
    });
  });
})();

function updateCustomerType() {
  var selected = document.querySelector('input[name="customer_type"]:checked');
  var isCompany = selected && selected.value === 'Cég / Vállalkozás';
  var nameLabel = document.getElementById('f_name_label');
  var nameInput = document.getElementById('f_name');
  var taxGroup = document.getElementById('companyTaxGroup');
  var taxInput = document.getElementById('f_tax');

  if (nameLabel) {
    nameLabel.textContent = isCompany ? 'Cégnév *' : 'Név *';
  }
  if (nameInput) {
    nameInput.placeholder = isCompany ? 'Pl. Példa Kft.' : 'Pl. Kovács János';
    nameInput.setAttribute('autocomplete', isCompany ? 'organization' : 'name');
  }
  if (taxGroup) {
    taxGroup.classList.toggle('is-visible', !!isCompany);
    taxGroup.hidden = !isCompany;
  }
  if (taxInput) {
    taxInput.required = !!isCompany;
    if (!isCompany) {
      taxInput.value = '';
    }
  }
}

function formatHuDate(isoDate) {
  if (!isoDate) return '-';
  var parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return parts[0] + '. ' + parts[1] + '. ' + parts[2] + '.';
}

function buildEmailPayload() {
  var selectedType = document.querySelector('input[name="customer_type"]:checked');
  var customerType = selectedType ? selectedType.value : 'Magánszemély';
  var isCompany = customerType === 'Cég / Vállalkozás';
  var name = document.getElementById('f_name').value.trim();
  var tax = document.getElementById('f_tax').value.trim();
  var phone = document.getElementById('f_phone').value.trim();
  var email = document.getElementById('f_email').value.trim();
  var location = document.getElementById('f_location').value.trim();
  var startDate = document.getElementById('f_start_date').value;
  var days = document.getElementById('f_days').value.trim();
  var power = document.getElementById('f_power').value;
  var service = document.getElementById('f_service').value;
  var notes = document.getElementById('f_notes').value.trim();

  var subject = 'Kapcsolatfelvétel – Aggregátor bérlés ajánlatkérés (' + (location || 'Országos') + ')';
  var body =
    'Tisztelt Koller László Dávid!\n\n' +
    'Az alábbi adatokkal szeretnék aggregátor bérlésre / villamos telepítésre ajánlatot kérni:\n\n' +
    '• Megrendelő típusa: ' + customerType + '\n' +
    '• ' + (isCompany ? 'Cégnév' : 'Név') + ': ' + (name || '-') + '\n' +
    (isCompany ? '• Adószám: ' + (tax || '-') + '\n' : '') +
    '• Telefonszám: ' + (phone || '-') + '\n' +
    '• E-mail cím: ' + (email || '-') + '\n' +
    '• Munkavégzés helyszíne (település): ' + (location || '-') + '\n' +
    '• Várható kezdés: ' + formatHuDate(startDate) + '\n' +
    '• Várható időtartam: ' + (days ? days + ' nap' : '-') + '\n' +
    '• Igényelt teljesítmény: ' + power + '\n' +
    '• Kért szolgáltatások: ' + service + '\n' +
    '• Rövid leírás: ' + (notes || '-') + '\n\n' +
    'Üdvözlettel:\n' + (name || '');

  return { subject: subject, body: body, email: email };
}

function detectDesktopWebmail(email, subject, body) {
  var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  if (isMobile || !email || email.indexOf('@') === -1) {
    return null;
  }

  var domain = email.split('@').pop().toLowerCase().trim();
  var to = 'info@kolleraggregat.hu';

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    return {
      name: 'Gmail',
      url: 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(email) +
        '&view=cm&fs=1&to=' + encodeURIComponent(to) +
        '&su=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body)
    };
  }

  if (
    domain === 'outlook.com' ||
    domain === 'outlook.hu' ||
    domain === 'hotmail.com' ||
    domain === 'hotmail.hu' ||
    domain === 'live.com' ||
    domain === 'msn.com'
  ) {
    return {
      name: 'Outlook',
      url: 'https://outlook.live.com/mail/0/deeplink/compose?to=' + encodeURIComponent(to) +
        '&subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body)
    };
  }

  if (domain === 'yahoo.com' || domain === 'yahoo.hu') {
    return {
      name: 'Yahoo Mail',
      url: 'https://compose.mail.yahoo.com/?to=' + encodeURIComponent(to) +
        '&subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body)
    };
  }

  return null;
}

function sendQuoteEmail(event) {
  event.preventDefault();
  var payload = buildEmailPayload();
  var formFeedback = document.getElementById('formFeedback');
  var webmail = detectDesktopWebmail(payload.email, payload.subject, payload.body);

  if (webmail) {
    var opened = window.open(webmail.url, '_blank', 'noopener,noreferrer');
    if (formFeedback) {
      formFeedback.innerHTML =
        'A(z) <strong>' + webmail.name + '</strong> levélíró előkészítve. ' +
        (opened
          ? 'Ha nem jelent meg az új lapon, '
          : 'A böngésző blokkolta az új lapot — ') +
        '<a href="' + webmail.url + '" target="_blank" rel="noopener noreferrer" style="text-decoration: underline; font-weight: 800;">kattintson ide a megnyitáshoz ↗</a>, ' +
        'vagy használja a <strong>„Szöveg másolása vágólapra”</strong> gombot.';
      formFeedback.style.display = 'block';
    }
    return;
  }

  var mailtoUrl =
    'mailto:info@kolleraggregat.hu?subject=' +
    encodeURIComponent(payload.subject) +
    '&body=' +
    encodeURIComponent(payload.body);

  if (formFeedback) {
    formFeedback.innerHTML =
      'Az ajánlatkérő e-mail előkészítve. Ha a levelezőprogramja nem nyílt meg automatikusan, kattintson a ' +
      '<strong>„Szöveg másolása vágólapra”</strong> gombra, vagy hívjon minket a ' +
      '<a href="tel:+36304798333" style="text-decoration: underline;">+36 30 479 8333</a> számon.';
    formFeedback.style.display = 'block';
  }

  var tempLink = document.createElement('a');
  tempLink.href = mailtoUrl;
  tempLink.style.display = 'none';
  document.body.appendChild(tempLink);
  tempLink.click();
  document.body.removeChild(tempLink);
}

function showCopySuccess() {
  var feedback = document.getElementById('copyFeedback');
  if (!feedback) return;
  feedback.style.display = 'block';
  clearTimeout(window.__copyFeedbackTimer);
  window.__copyFeedbackTimer = setTimeout(function () {
    feedback.style.display = 'none';
  }, 4500);
}

function fallbackCopyText(text) {
  var temp = document.createElement('textarea');
  temp.value = text;
  temp.setAttribute('readonly', '');
  temp.style.position = 'fixed';
  temp.style.top = '0';
  temp.style.left = '0';
  temp.style.opacity = '0';
  document.body.appendChild(temp);
  temp.focus();
  temp.select();
  try {
    document.execCommand('copy');
    showCopySuccess();
  } catch (err) {
    window.prompt('Másolja ki az alábbi ajánlatkérő szöveget:', text);
  }
  document.body.removeChild(temp);
}

function copyQuoteText() {
  var payload = buildEmailPayload();
  var fullText = 'Címzett: info@kolleraggregat.hu\nTárgy: ' + payload.subject + '\n\n' + payload.body;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(fullText).then(showCopySuccess).catch(function () {
      fallbackCopyText(fullText);
    });
  } else {
    fallbackCopyText(fullText);
  }
}
