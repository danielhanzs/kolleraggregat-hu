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

  var suppressCardClickUntil = 0;

  // Kártya kattintás -> külön aloldal (event delegation a klónozott kártyákhoz is)
  document.addEventListener('click', function (event) {
    if (Date.now() < suppressCardClickUntil) {
      if (event.target.closest('[data-fleet-carousel]')) {
        event.preventDefault();
      }
      return;
    }

    var powerTrigger = event.target.closest('[data-select-power]');
    if (powerTrigger) {
      event.preventDefault();
      var targetPower = powerTrigger.getAttribute('data-select-power');
      selectPower(targetPower, true);
      return;
    }

    var card = event.target.closest('[data-card-href]');
    if (card) {
      if (event.target.closest('a, button')) return;
      var selection = window.getSelection ? window.getSelection().toString() : '';
      if (selection && selection.length > 0) return;
      var href = card.getAttribute('data-card-href');
      if (href) {
        window.location.href = href;
      }
    }
  });

  // Géppark végtelenített carousel (hoverre megáll, görgővel, nyilakkal és húzással pörgethető)
  var carouselRoot = document.querySelector('[data-fleet-carousel]');
  if (carouselRoot) {
    var viewport = carouselRoot.querySelector('.fleet-carousel-viewport');
    var track = carouselRoot.querySelector('.fleet-carousel-track');
    var prevBtn = document.querySelector('[data-carousel-prev]');
    var nextBtn = document.querySelector('[data-carousel-next]');
    var controlsWrap = document.querySelector('.fleet-carousel-controls');

    if (viewport && track) {
      var originals = Array.prototype.slice.call(track.children);
      if (originals.length > 1) {
        var firstClone = null;
        originals.forEach(function (card, idx) {
          var clone = card.cloneNode(true);
          clone.setAttribute('aria-hidden', 'true');
          clone.setAttribute('data-carousel-clone', 'true');
          clone.querySelectorAll('a, button, input, select, textarea').forEach(function (el) {
            el.setAttribute('tabindex', '-1');
          });
          if (idx === 0) firstClone = clone;
          track.appendChild(clone);
        });

        var loopWidth = 0;
        var stepWidth = 0;
        var currentOffset = 0;
        var targetOffset = 0;
        var autoSpeed = 42; // px / másodperc
        var isHovered = false;
        var isFocused = false;
        var isDragging = false;
        var dragStartX = 0;
        var dragStartY = 0;
        var dragStartOffset = 0;
        var dragLockedHorizontal = false;
        var dragMoved = false;
        var lastTime = 0;
        var reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
        var prefersReducedMotion = reducedMotionQuery ? reducedMotionQuery.matches : false;

        if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
          reducedMotionQuery.addEventListener('change', function (e) {
            prefersReducedMotion = e.matches;
          });
        }

        function measure() {
          if (!firstClone || !originals[0]) return;
          var newLoopWidth = firstClone.offsetLeft - originals[0].offsetLeft;
          if (newLoopWidth > 0) {
            if (loopWidth > 0) {
              var ratio = currentOffset / loopWidth;
              currentOffset = ratio * newLoopWidth;
              targetOffset = currentOffset;
            }
            loopWidth = newLoopWidth;
          }
          if (originals.length > 1) {
            stepWidth = originals[1].offsetLeft - originals[0].offsetLeft;
          } else {
            stepWidth = originals[0].offsetWidth + 20;
          }
        }

        function normalizeOffsets() {
          if (loopWidth <= 0) return;
          while (currentOffset >= loopWidth) {
            currentOffset -= loopWidth;
            targetOffset -= loopWidth;
          }
          while (currentOffset < 0) {
            currentOffset += loopWidth;
            targetOffset += loopWidth;
          }
        }

        function stepBy(delta) {
          if (stepWidth <= 0) measure();
          targetOffset += delta;
        }

        function pauseHover() {
          isHovered = true;
          targetOffset = currentOffset;
        }

        function resumeHover() {
          isHovered = false;
        }

        carouselRoot.addEventListener('mouseenter', pauseHover);
        carouselRoot.addEventListener('mouseleave', resumeHover);
        if (controlsWrap) {
          controlsWrap.addEventListener('mouseenter', pauseHover);
          controlsWrap.addEventListener('mouseleave', resumeHover);
        }

        carouselRoot.addEventListener('focusin', function () {
          isFocused = true;
          targetOffset = currentOffset;
        });
        carouselRoot.addEventListener('focusout', function (e) {
          if (!carouselRoot.contains(e.relatedTarget)) {
            isFocused = false;
          }
        });

        if (prevBtn) {
          prevBtn.addEventListener('click', function () {
            stepBy(-stepWidth);
          });
        }
        if (nextBtn) {
          nextBtn.addEventListener('click', function () {
            stepBy(stepWidth);
          });
        }

        viewport.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stepBy(-stepWidth);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepBy(stepWidth);
          }
        });

        viewport.addEventListener('wheel', function (e) {
          var rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          if (!rawDelta) return;
          e.preventDefault();
          isDragging = false;
          viewport.classList.remove('is-dragging');
          var multiplier = e.deltaMode === 1 ? 36 : (e.deltaMode === 2 ? 260 : 1.15);
          targetOffset += rawDelta * multiplier;
        }, { passive: false });

        viewport.addEventListener('dragstart', function (e) {
          e.preventDefault();
        });

        // Egér / érintés húzás (swipe)
        viewport.addEventListener('pointerdown', function (e) {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          if (e.target.closest('button')) return;
          isDragging = true;
          dragLockedHorizontal = false;
          dragMoved = false;
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          dragStartOffset = currentOffset;
          targetOffset = currentOffset;
        });

        window.addEventListener('pointermove', function (e) {
          if (!isDragging) return;
          if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
            endDrag();
            return;
          }
          var dx = e.clientX - dragStartX;
          var dy = e.clientY - dragStartY;
          if (!dragLockedHorizontal) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            if (Math.abs(dy) > Math.abs(dx)) {
              isDragging = false;
              viewport.classList.remove('is-dragging');
              return;
            }
            dragLockedHorizontal = true;
            viewport.classList.add('is-dragging');
          }
          dragMoved = true;
          currentOffset = dragStartOffset - dx;
          targetOffset = currentOffset;
          normalizeOffsets();
          track.style.transform = 'translate3d(' + (-currentOffset) + 'px, 0, 0)';
        });

        function endDrag() {
          if (!isDragging) return;
          isDragging = false;
          viewport.classList.remove('is-dragging');
          if (dragMoved) {
            suppressCardClickUntil = Date.now() + 260;
          }
        }

        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
        window.addEventListener('blur', endDrag);

        window.addEventListener('resize', measure);
        measure();

        function tick(now) {
          if (!lastTime) lastTime = now;
          var dt = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;

          if (loopWidth <= 0) {
            measure();
          }

          if (loopWidth > 0 && !isDragging) {
            if (!isHovered && !isFocused && !prefersReducedMotion && !document.hidden) {
              targetOffset += autoSpeed * dt;
            }
            var diff = targetOffset - currentOffset;
            if (Math.abs(diff) < 0.15) {
              currentOffset = targetOffset;
            } else {
              var ease = 1 - Math.exp(-10 * dt);
              currentOffset += diff * ease;
            }
            normalizeOffsets();
            track.style.transform = 'translate3d(' + (-currentOffset) + 'px, 0, 0)';
          }

          window.requestAnimationFrame(tick);
        }

        window.requestAnimationFrame(tick);
      }
    }
  }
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
