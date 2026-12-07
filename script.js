(() => {
  'use strict';

  const CONTACT_EMAIL = 'contact@lemonmusicgroup.com';
  const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${CONTACT_EMAIL}`;

  document.documentElement.classList.add('js-ready');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------------
     1. Scroll Progress & Sticky Header
     ------------------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  const progressBar = document.getElementById('scroll-progress');

  const updateScrollUI = () => {
    const scrollY = window.scrollY;
    if (header) header.classList.toggle('is-scrolled', scrollY > 12);
    if (progressBar) {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(Math.max(scrollY / scrollable, 0), 1) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    }
  };

  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', updateScrollUI, { passive: true });
  updateScrollUI();

  /* ------------------------------------------------------------------------
     2. Cursor Spotlight & Magnetic CTAs (Desktop Only)
     ------------------------------------------------------------------------ */
  const cursorGlow = document.getElementById('cursor-glow');

  if (finePointer && !prefersReducedMotion) {
    if (cursorGlow) {
      let glowVisible = false;
      window.addEventListener(
        'mousemove',
        (event) => {
          cursorGlow.style.transform = `translate3d(${event.clientX - 250}px, ${event.clientY - 250}px, 0)`;
          if (!glowVisible) {
            cursorGlow.classList.add('is-active');
            glowVisible = true;
          }
        },
        { passive: true }
      );
      document.addEventListener('mouseleave', () => {
        cursorGlow.classList.remove('is-active');
        glowVisible = false;
      });
    }

    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener(
        'mousemove',
        (event) => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
          card.style.setProperty('--my', `${event.clientY - rect.top}px`);
        },
        { passive: true }
      );
    });

    document.querySelectorAll('.magnetic-btn').forEach((btn) => {
      btn.addEventListener('mousemove', (event) => {
        const rect = btn.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.12;
        const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.18;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Mobile Navigation
     ------------------------------------------------------------------------ */
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  const setMenuState = (open) => {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    mobileMenu.hidden = !open;
  };

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      setMenuState(menuToggle.getAttribute('aria-expanded') !== 'true');
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuState(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenuState(false);
        menuToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 760) setMenuState(false);
    });
  }

  /* ------------------------------------------------------------------------
     4. Scroll Reveal Animations
     ------------------------------------------------------------------------ */
  const revealItems = document.querySelectorAll('.reveal');

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );
    revealItems.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     5. Simple Offer Selection -> Direct Email Application Form
     ------------------------------------------------------------------------ */
  const form = document.getElementById('application-form');
  const confirmation = document.getElementById('application-confirmation');
  const confirmationHeading = document.getElementById('confirmation-heading');
  const confirmationMessage = document.getElementById('confirmation-message');
  const resetBtn = document.getElementById('reset-form-btn');
  const submitBtn = document.getElementById('submit-btn');
  const submitBtnLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
  const formStatus = document.getElementById('form-status');
  const honeyInput = document.getElementById('applicant-honey');
  const offerInput = document.getElementById('applicant-offer');
  const nameInput = document.getElementById('applicant-name');
  const emailInput = document.getElementById('applicant-email');
  const bottleneckInput = document.getElementById('applicant-bottleneck');

  document.querySelectorAll('[data-select-offer]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const selected = trigger.getAttribute('data-select-offer');
      if (offerInput && selected) offerInput.value = selected;
      if (confirmation && !confirmation.hidden && form) {
        confirmation.hidden = true;
        form.hidden = false;
      }
    });
  });

  if (form && confirmation) {
    const roleInputs = form.querySelectorAll('input[name="role"]');
    const errorEls = {
      name: document.getElementById('error-name'),
      email: document.getElementById('error-email'),
      role: document.getElementById('error-role'),
      bottleneck: document.getElementById('error-bottleneck'),
    };

    const setFieldError = (fieldKey, inputEl, message) => {
      const errorEl = errorEls[fieldKey];
      if (!errorEl) return;
      if (message) {
        errorEl.textContent = message;
        errorEl.classList.add('is-visible');
        if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
      } else {
        errorEl.textContent = '';
        errorEl.classList.remove('is-visible');
        if (inputEl) inputEl.removeAttribute('aria-invalid');
      }
    };

    const clearFormStatus = () => {
      if (!formStatus) return;
      formStatus.hidden = true;
      formStatus.innerHTML = '';
    };

    const showFormFallback = (messageText, payload) => {
      if (!formStatus) return;
      formStatus.innerHTML = '';

      const subject = encodeURIComponent(
        `Lemon Music Group — ${payload.name} (${payload.role})`
      );
      const body = encodeURIComponent(
        `Name: ${payload.name}\nEmail: ${payload.email}\nProfile: ${payload.role}\nInterest: ${payload.offer}\n\nWhat they need help with:\n${payload.bottleneck}`
      );

      const link = document.createElement('a');
      link.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
      link.textContent = `Email ${CONTACT_EMAIL} directly`;

      formStatus.appendChild(document.createTextNode(`${messageText} `));
      formStatus.appendChild(link);
      formStatus.hidden = false;
    };

    const setSubmitting = (isSubmitting) => {
      if (!submitBtn) return;
      submitBtn.disabled = isSubmitting;
      if (submitBtnLabel) {
        submitBtnLabel.textContent = isSubmitting ? 'Sending...' : 'Send Application';
      }
    };

    const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

    nameInput.addEventListener('input', () => {
      setFieldError('name', nameInput, '');
      clearFormStatus();
    });
    emailInput.addEventListener('input', () => {
      setFieldError('email', emailInput, '');
      clearFormStatus();
    });
    bottleneckInput.addEventListener('input', () => {
      setFieldError('bottleneck', bottleneckInput, '');
      clearFormStatus();
    });
    roleInputs.forEach((radio) => {
      radio.addEventListener('change', () => {
        setFieldError('role', null, '');
        clearFormStatus();
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearFormStatus();

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const selectedRole = form.querySelector('input[name="role"]:checked');
      const bottleneck = bottleneckInput.value.trim();
      const offer = offerInput ? offerInput.value : 'General Inquiry';

      let valid = true;
      let firstInvalid = null;

      if (!name) {
        setFieldError('name', nameInput, 'Please enter your name.');
        valid = false;
        firstInvalid = firstInvalid || nameInput;
      }

      if (!email || !isValidEmail(email)) {
        setFieldError('email', emailInput, 'Please enter a valid email.');
        valid = false;
        firstInvalid = firstInvalid || emailInput;
      }

      if (!selectedRole) {
        setFieldError('role', null, 'Please choose Artist or Brand.');
        valid = false;
        firstInvalid = firstInvalid || roleInputs[0];
      }

      if (bottleneck.length < 5) {
        setFieldError('bottleneck', bottleneckInput, 'Please write a short note on what you need.');
        valid = false;
        firstInvalid = firstInvalid || bottleneckInput;
      }

      if (!valid) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const roleValue = selectedRole.value;

      if (honeyInput && honeyInput.value.trim() !== '') {
        confirmationHeading.textContent = `Thanks, ${name}.`;
        confirmationMessage.textContent = `We got your message. If it’s a fit, we’ll reply to ${email} within 48 hours.`;
        form.hidden = true;
        confirmation.hidden = false;
        confirmation.focus();
        return;
      }

      const payload = { name, email, role: roleValue, offer, bottleneck };
      setSubmitting(true);

      try {
        const response = await fetch(FORMSUBMIT_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            Name: name,
            Email: email,
            'Artist or Brand': roleValue,
            Interest: offer,
            Message: bottleneck,
            _subject: `New Lemon Music Group Application — ${name} (${roleValue})`,
            _replyto: email,
            _template: 'table',
            _captcha: 'false',
            _honey: '',
          }),
        });

        let data = {};
        try {
          data = await response.json();
        } catch {
          data = {};
        }

        if (response.ok && (data.success === 'true' || data.success === true)) {
          confirmationHeading.textContent = `Thanks, ${name}.`;
          confirmationMessage.textContent = `Your application went straight to ${CONTACT_EMAIL}. If it’s a fit, we’ll reply to ${email} within 48 hours.`;
          form.hidden = true;
          confirmation.hidden = false;
          confirmation.focus();
        } else {
          const msg =
            typeof data.message === 'string' && data.message.toLowerCase().includes('activat')
              ? `Check ${CONTACT_EMAIL} to click the one-time FormSubmit activation email, or:`
              : 'Could not send automatically right now. Try again or:';
          showFormFallback(msg, payload);
        }
      } catch {
        showFormFallback('Network interrupted. Try again or:', payload);
      } finally {
        setSubmitting(false);
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        clearFormStatus();
        if (offerInput) offerInput.value = 'General Inquiry';
        Object.keys(errorEls).forEach((key) => setFieldError(key, null, ''));
        [nameInput, emailInput, bottleneckInput].forEach((el) => el.removeAttribute('aria-invalid'));
        confirmation.hidden = true;
        form.hidden = false;
        nameInput.focus();
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. Minimal Footer Modal
     ------------------------------------------------------------------------ */
  const modal = document.getElementById('info-modal');
  const modalLabel = document.getElementById('modal-label');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  const modalContent = {
    privacy: {
      label: 'LEGAL',
      title: 'Privacy Policy',
      paragraphs: [
        'Controller: Lemon Music Group — Owner: Kingsley Poku (Sole Proprietorship / Einzelunternehmen, Germany, operating internationally).',
        'We only use the details you submit in our application form to review your project and reply to you. Contact us anytime to request deletion of your data.',
      ],
      email: CONTACT_EMAIL,
    },
    contact: {
      label: 'DIRECT',
      title: 'Contact',
      paragraphs: ['Use the quick form above for projects, or reach Kingsley Poku directly:'],
      phone: '+49 152 58402132',
      email: CONTACT_EMAIL,
    },
  };

  if (modal && typeof modal.showModal === 'function') {
    document.querySelectorAll('[data-modal]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const data = modalContent[trigger.getAttribute('data-modal')];
        if (!data) return;

        modalLabel.textContent = data.label;
        modalTitle.textContent = data.title;
        modalBody.innerHTML = '';
        data.paragraphs.forEach((text) => {
          const p = document.createElement('p');
          p.textContent = text;
          modalBody.appendChild(p);
        });

        if (data.phone) {
          const p = document.createElement('p');
          p.appendChild(document.createTextNode('Phone: '));
          const phoneLink = document.createElement('a');
          phoneLink.href = `tel:${data.phone.replace(/\s+/g, '')}`;
          phoneLink.textContent = data.phone;
          p.appendChild(phoneLink);
          modalBody.appendChild(p);
        }

        if (data.email) {
          const p = document.createElement('p');
          p.appendChild(document.createTextNode('Email: '));
          const link = document.createElement('a');
          link.href = `mailto:${data.email}`;
          link.textContent = data.email;
          p.appendChild(link);
          modalBody.appendChild(p);
        }

        modal.showModal();
      });
    });

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', () => modal.close());
    modal.addEventListener('click', (event) => {
      if (event.target === modal) modal.close();
    });
  }
})();
