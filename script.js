(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js-ready');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------------
     1. Scroll Progress Razor + Sticky Header State
     ------------------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  const progressBar = document.getElementById('scroll-progress');

  const updateScrollUI = () => {
    const scrollY = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 12);
    }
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
     2. Tactile Cursor Spotlight & Subtle Magnetic CTAs (Desktop Only)
     ------------------------------------------------------------------------ */
  const cursorGlow = document.getElementById('cursor-glow');

  if (finePointer && !prefersReducedMotion) {
    if (cursorGlow) {
      let glowVisible = false;
      window.addEventListener(
        'mousemove',
        (event) => {
          cursorGlow.style.transform = `translate3d(${event.clientX - 270}px, ${event.clientY - 270}px, 0)`;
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
        const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.14;
        const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.2;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Mobile Navigation Toggle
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
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuState(!isOpen);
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
      if (window.innerWidth >= 820) setMenuState(false);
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
      {
        threshold: 0.1,
        rootMargin: '0px 0px -32px 0px',
      }
    );

    revealItems.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     5. Interactive Signal Diagnostic -> Auto-Prefills Application Form
     ------------------------------------------------------------------------ */
  const diagnosticData = {
    Artist: [
      {
        code: 'SIGNAL AUDIT // 01-A',
        symptom: 'The music is undeniable, yet people scroll past before pressing play.',
        diagnosis: 'Perceived Value Deficit — Your packaging undercuts your talent.',
        reality:
          'Listeners judge sound with their eyes first. When your framing feels familiar or inconsistent, people subconsciously classify you as "upcoming" instead of culturally inevitable—no matter how strong the record is.',
        fix:
          'We rebuild the visual, sonic, and psychological world around your music so the first 0.5 seconds signal authority before a single bar drops.',
        recommended: 'Artist & Brand Architecture',
        recommendedLabel: 'Artist & Brand Architecture',
        prefill:
          'My music is strong, but my visual world and positioning do not command instant attention before people press play.',
      },
      {
        code: 'SIGNAL AUDIT // 02-A',
        symptom: 'Every release gets brief hype, then feels like starting from zero.',
        diagnosis: 'No World Lock — You are dropping songs instead of building mythology.',
        reality:
          'Algorithms reward momentary spikes, not permanence. Without a cohesive aesthetic code and psychological through-line, listeners enjoy a track and forget the name behind it a week later.',
        fix:
          'We lock your sound, narrative, and rollout psychology into one recognizable universe that compounds status with every single release.',
        recommended: 'Artist & Brand Architecture',
        recommendedLabel: 'Artist & Brand Architecture',
        prefill:
          'Each release gets short-term traction, then momentum resets because my releases are not locked into one cohesive world.',
      },
      {
        code: 'SIGNAL AUDIT // 03-A',
        symptom: 'I have strong ideas, but my sound, visuals, and story feel fragmented.',
        diagnosis: 'Signal Dilution — Too many directions cancel each other out.',
        reality:
          'When an audience cannot summarize your aura in one sharp instinct, they feel friction and move on. Clarity beats volume every single time.',
        fix:
          'We cut the noise in a focused Strategic Sparring—stripping away what dilutes you and locking a sharp creative & sonic blueprint you can execute immediately.',
        recommended: 'Strategic Sparring',
        recommendedLabel: 'Strategic Sparring & Custom Work',
        prefill:
          'My sound, visuals, and story feel disconnected—I need sharp direction to unify them into one unmistakable identity.',
      },
    ],
    Brand: [
      {
        code: 'SIGNAL AUDIT // 01-B',
        symptom: 'Our product is superior, yet weaker competitors steal the spotlight.',
        diagnosis: 'Status Blindspot — You are selling features while they own perception.',
        reality:
          'Markets rarely reward the best product; they reward the sharpest cultural signal. When your brand feels safe or corporate, buyers feel zero emotional urgency to choose you.',
        fix:
          'We engineer a distinct creative direction and brand psychology that turns your product into a status marker—making competitors look generic overnight.',
        recommended: 'Artist & Brand Architecture',
        recommendedLabel: 'Artist & Brand Architecture',
        prefill:
          'Our product outperforms competitors, yet weaker brands capture more cultural attention and perceived status.',
      },
      {
        code: 'SIGNAL AUDIT // 02-B',
        symptom: 'Campaigns look clean and expensive—and get ignored within 48 hours.',
        diagnosis: 'Aesthetic Wallpaper — Polished execution with zero psychological tension.',
        reality:
          'Looking "professional" is now the fastest way to become invisible. Without sonic identity and emotional friction, your ad spend rents fleeting impressions instead of building cultural memory.',
        fix:
          'We audit your creative and sonic touchpoints, then build high-tension concepts engineered to stop scrolls and linger in memory.',
        recommended: 'Strategic Sparring',
        recommendedLabel: 'Strategic Sparring & Custom Work',
        prefill:
          'Our campaigns look polished but fail to stick culturally or create real desire—we need sharper creative and sonic direction.',
      },
      {
        code: 'SIGNAL AUDIT // 03-B',
        symptom: 'We constantly have to explain our value or defend our pricing.',
        diagnosis: 'Authority Gap — Your identity invites comparison instead of conviction.',
        reality:
          'Premium brands never beg to be understood. The moment buyers compare you line-by-line on price, your brand identity has already lost the psychological frame.',
        fix:
          'We re-architect your positioning, aesthetic restraint, and sonic signature so high-value buyers feel drawn to work with you before price even enters the room.',
        recommended: 'Artist & Brand Architecture',
        recommendedLabel: 'Artist & Brand Architecture',
        prefill:
          'We want to stop competing on explanation or price and build a high-status brand identity that commands immediate conviction.',
      },
    ],
  };

  const roleTabs = document.querySelectorAll('[data-diag-role]');
  const symptomListEl = document.getElementById('diag-symptom-list');
  const outputEl = document.getElementById('diagnostic-output');
  const diagCodeEl = document.getElementById('diag-code');
  const diagDiagnosisEl = document.getElementById('diag-diagnosis');
  const diagRealityEl = document.getElementById('diag-reality');
  const diagFixEl = document.getElementById('diag-fix');
  const diagRecEl = document.getElementById('diag-recommended');
  const diagApplyBtn = document.getElementById('diag-apply-btn');

  let activeRole = 'Artist';
  let activeIndex = 0;

  const renderDiagnosticOutput = (animate = true) => {
    const item = diagnosticData[activeRole][activeIndex];
    if (!item || !outputEl) return;

    if (animate && !prefersReducedMotion) {
      outputEl.classList.remove('is-switching');
      // Force reflow for crisp switch micro-animation
      void outputEl.offsetWidth;
      outputEl.classList.add('is-switching');
    }

    diagCodeEl.textContent = item.code;
    diagDiagnosisEl.textContent = item.diagnosis;
    diagRealityEl.textContent = item.reality;
    diagFixEl.textContent = item.fix;
    diagRecEl.textContent = item.recommendedLabel;
  };

  const renderSymptoms = () => {
    if (!symptomListEl) return;
    const list = diagnosticData[activeRole];
    symptomListEl.innerHTML = '';

    list.forEach((item, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `diag-symptom-btn${index === activeIndex ? ' is-active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(index === activeIndex));

      const numSpan = document.createElement('span');
      numSpan.className = 'diag-symptom-num';
      numSpan.textContent = `0${index + 1}`;

      const textSpan = document.createElement('span');
      textSpan.textContent = item.symptom;

      btn.appendChild(numSpan);
      btn.appendChild(textSpan);

      btn.addEventListener('click', () => {
        activeIndex = index;
        symptomListEl.querySelectorAll('.diag-symptom-btn').forEach((el, idx) => {
          const isSelected = idx === activeIndex;
          el.classList.toggle('is-active', isSelected);
          el.setAttribute('aria-checked', String(isSelected));
        });
        renderDiagnosticOutput(true);
      });

      symptomListEl.appendChild(btn);
    });
  };

  if (roleTabs.length && symptomListEl) {
    roleTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const nextRole = tab.getAttribute('data-diag-role');
        if (!nextRole || nextRole === activeRole) return;
        activeRole = nextRole;
        activeIndex = 0;

        roleTabs.forEach((t) => {
          const selected = t === tab;
          t.classList.toggle('is-active', selected);
          t.setAttribute('aria-selected', String(selected));
        });

        renderSymptoms();
        renderDiagnosticOutput(true);
      });
    });

    renderSymptoms();
    renderDiagnosticOutput(false);
  }

  /* ------------------------------------------------------------------------
     6. Pre-Fill Helpers (From Diagnostic or Offer Cards -> Application Form)
     ------------------------------------------------------------------------ */
  const form = document.getElementById('application-form');
  const confirmation = document.getElementById('application-confirmation');
  const nameInput = document.getElementById('applicant-name');
  const emailInput = document.getElementById('applicant-email');
  const bottleneckInput = document.getElementById('applicant-bottleneck');

  const preselectApplication = ({ role, engagement, bottleneck } = {}) => {
    if (!form) return;

    if (confirmation && !confirmation.hidden) {
      confirmation.hidden = true;
      form.hidden = false;
    }

    if (role) {
      const roleRadio = form.querySelector(`input[name="role"][value="${role}"]`);
      if (roleRadio) {
        roleRadio.checked = true;
        roleRadio.dispatchEvent(new Event('change'));
      }
    }

    if (engagement) {
      const engagementRadio = form.querySelector(`input[name="engagement"][value="${engagement}"]`);
      if (engagementRadio) engagementRadio.checked = true;
    }

    if (bottleneck && bottleneckInput) {
      bottleneckInput.value = bottleneck;
      bottleneckInput.dispatchEvent(new Event('input'));
    }
  };

  if (diagApplyBtn) {
    diagApplyBtn.addEventListener('click', () => {
      const item = diagnosticData[activeRole][activeIndex];
      preselectApplication({
        role: activeRole,
        engagement: item.recommended,
        bottleneck: item.prefill,
      });

      const applySection = document.getElementById('apply');
      if (applySection) {
        applySection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
      if (nameInput) {
        setTimeout(() => nameInput.focus({ preventScroll: true }), 450);
      }
    });
  }

  document.querySelectorAll('[data-preselect-offer]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const offer = trigger.getAttribute('data-preselect-offer');
      preselectApplication({ engagement: offer });
    });
  });

  /* ------------------------------------------------------------------------
     7. Selective Application Form Validation & No-Reload Confirmation
     ------------------------------------------------------------------------ */
  const CONTACT_EMAIL = 'contact@lemonmusicgroup.com';
  const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${CONTACT_EMAIL}`;

  const confirmationHeading = document.getElementById('confirmation-heading');
  const confirmationMessage = document.getElementById('confirmation-message');
  const resetBtn = document.getElementById('reset-form-btn');
  const submitBtn = document.getElementById('submit-btn');
  const submitBtnLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
  const formStatus = document.getElementById('form-status');
  const honeyInput = document.getElementById('applicant-honey');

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

      const textNode = document.createTextNode(`${messageText} `);
      const subject = encodeURIComponent(
        `Lemon Music Group Application — ${payload.name} (${payload.role})`
      );
      const body = encodeURIComponent(
        `Name: ${payload.name}\nEmail: ${payload.email}\nProfile: ${payload.role}\nEngagement: ${payload.engagement}\n\nBiggest Bottleneck:\n${payload.bottleneck}`
      );

      const mailLink = document.createElement('a');
      mailLink.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
      mailLink.textContent = `Send directly via email to ${CONTACT_EMAIL}`;

      formStatus.appendChild(textNode);
      formStatus.appendChild(mailLink);
      formStatus.hidden = false;
    };

    const setSubmitting = (isSubmitting) => {
      if (!submitBtn) return;
      submitBtn.disabled = isSubmitting;
      if (submitBtnLabel) {
        submitBtnLabel.textContent = isSubmitting ? 'Sending Application...' : 'Submit Application';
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
      const selectedEngagement = form.querySelector('input[name="engagement"]:checked');
      const bottleneck = bottleneckInput.value.trim();

      let valid = true;
      let firstInvalidEl = null;

      if (!name) {
        setFieldError('name', nameInput, 'Please enter your name.');
        valid = false;
        firstInvalidEl = firstInvalidEl || nameInput;
      } else {
        setFieldError('name', nameInput, '');
      }

      if (!email || !isValidEmail(email)) {
        setFieldError('email', emailInput, 'Please enter a valid email address.');
        valid = false;
        firstInvalidEl = firstInvalidEl || emailInput;
      } else {
        setFieldError('email', emailInput, '');
      }

      if (!selectedRole) {
        setFieldError('role', null, 'Please select whether you are an Artist or a Brand.');
        valid = false;
        firstInvalidEl = firstInvalidEl || roleInputs[0];
      } else {
        setFieldError('role', null, '');
      }

      if (bottleneck.length < 10) {
        setFieldError(
          'bottleneck',
          bottleneckInput,
          'Please share a brief overview of your current bottleneck.'
        );
        valid = false;
        firstInvalidEl = firstInvalidEl || bottleneckInput;
      } else {
        setFieldError('bottleneck', bottleneckInput, '');
      }

      if (!valid) {
        if (firstInvalidEl) firstInvalidEl.focus();
        return;
      }

      const roleValue = selectedRole.value;
      const focusLabel = selectedEngagement ? selectedEngagement.value : 'Selective Inquiry';

      // Silently absorb bot submissions if honeypot was filled
      if (honeyInput && honeyInput.value.trim() !== '') {
        confirmationHeading.textContent = `Application received, ${name}.`;
        confirmationMessage.textContent = `Your ${roleValue.toLowerCase()} inquiry (${focusLabel}) is now in direct review. If it’s a fit, we’ll reply to ${email} within 48 hours.`;
        form.hidden = true;
        confirmation.hidden = false;
        confirmation.focus();
        return;
      }

      const payload = {
        name,
        email,
        role: roleValue,
        engagement: focusLabel,
        bottleneck,
      };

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
            'Engagement Focus': focusLabel,
            'Biggest Bottleneck': bottleneck,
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

        const delivered = response.ok && (data.success === 'true' || data.success === true);

        if (delivered) {
          confirmationHeading.textContent = `Application received, ${name}.`;
          confirmationMessage.textContent = `Your ${roleValue.toLowerCase()} inquiry (${focusLabel}) has been sent directly to ${CONTACT_EMAIL}. If it’s a fit, we’ll reply to ${email} within 48 hours.`;

          form.hidden = true;
          confirmation.hidden = false;
          confirmation.focus();
        } else {
          const serverMsg =
            typeof data.message === 'string' && data.message.toLowerCase().includes('activat')
              ? `One-time form activation email sent to ${CONTACT_EMAIL}. Click the activation link in that inbox once to enable instant web delivery, or:`
              : 'Could not deliver automatically right now. Please try again or:';
          showFormFallback(serverMsg, payload);
        }
      } catch {
        showFormFallback(
          'Network delivery was interrupted. Please try again or:',
          payload
        );
      } finally {
        setSubmitting(false);
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        clearFormStatus();
        Object.keys(errorEls).forEach((key) => setFieldError(key, null, ''));
        [nameInput, emailInput, bottleneckInput].forEach((el) => el.removeAttribute('aria-invalid'));
        confirmation.hidden = true;
        form.hidden = false;
        nameInput.focus();
      });
    }
  }

  /* ------------------------------------------------------------------------
     8. Minimal Footer Modal
     ------------------------------------------------------------------------ */
  const modal = document.getElementById('info-modal');
  const modalLabel = document.getElementById('modal-label');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  const modalContent = {
    imprint: {
      label: 'LEGAL',
      title: 'Imprint',
      paragraphs: [
        'Lemon Music Group — International Creative Direction, Executive Production & Brand Psychology Studio.',
        'Placeholder imprint details. Insert registered business entity name, address, managing director, and registration details prior to production launch.',
      ],
    },
    privacy: {
      label: 'LEGAL',
      title: 'Privacy Policy',
      paragraphs: [
        'We collect only the information you explicitly submit via our application form to evaluate potential collaborations and reply to your inquiry.',
        'Placeholder privacy notice. Replace with your full GDPR / international privacy policy prior to production launch.',
      ],
    },
    contact: {
      label: 'DIRECT',
      title: 'Contact',
      paragraphs: [
        'For project inquiries, use the selective application form above so we can review your context directly.',
      ],
      email: CONTACT_EMAIL,
    },
  };

  const openModal = (key) => {
    if (!modal || typeof modal.showModal !== 'function') return;
    const data = modalContent[key];
    if (!data) return;

    modalLabel.textContent = data.label;
    modalTitle.textContent = data.title;
    modalBody.innerHTML = '';
    data.paragraphs.forEach((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      modalBody.appendChild(p);
    });

    if (data.email) {
      const p = document.createElement('p');
      p.appendChild(document.createTextNode('Direct email: '));
      const link = document.createElement('a');
      link.href = `mailto:${data.email}`;
      link.textContent = data.email;
      p.appendChild(link);
      modalBody.appendChild(p);
    }

    modal.showModal();
  };

  if (modal && typeof modal.showModal === 'function') {
    document.querySelectorAll('[data-modal]').forEach((trigger) => {
      trigger.addEventListener('click', () => openModal(trigger.getAttribute('data-modal')));
    });

    if (modalCloseBtn) {
      modalCloseBtn.addEventListener('click', () => modal.close());
    }

    modal.addEventListener('click', (event) => {
      if (event.target === modal) modal.close();
    });
  }
})();
