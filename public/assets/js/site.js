/* ==========================================================
   GENESIS 2.0 — shared site interactions
   Plain JavaScript only. No framework or external package.
   ========================================================== */

(() => {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // --------------------------------------------------------
  // 1. Original golden-cloud opening (homepage only)
  // --------------------------------------------------------
  const openingIntro = document.getElementById('intro');

  if (openingIntro) {
    const removeOpeningIntro = () => {
      if (openingIntro.isConnected) {
        openingIntro.remove();
      }
    };

    openingIntro.addEventListener('animationend', (event) => {
      if (
        event.target === openingIntro &&
        event.animationName === 'introFadeOut'
      ) {
        removeOpeningIntro();
      }
    });

    // Fallback in case the browser does not fire animationend.
    window.setTimeout(removeOpeningIntro, 4500);
  }

  // --------------------------------------------------------
  // 2. Mobile navigation menu
  // --------------------------------------------------------
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.main-nav');

  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const isOpen = navigation.classList.toggle('is-open');

      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.setAttribute(
        'aria-label',
        isOpen ? 'Close navigation' : 'Open navigation'
      );
    });

    navigation.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navigation.classList.remove('is-open');
        menuButton.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // --------------------------------------------------------
  // 3. Sponsor profiles: hover on desktop, tap on mobile
  // --------------------------------------------------------
  const SPONSOR_SEALS = ['壱', '弐', '参', '肆', '伍', '陸', '漆', '捌', '玖', '拾'];
  const SAFE_LINK = /^https?:\/\//i;
  const SAFE_LOGO = /^(https:\/\/|assets\/images\/)/i;

  const buildSponsorCard = (sponsor, index, isCopy, hasProfile) => {
    const card = document.createElement('div');
    card.className = 'sponsor-card';
    card.setAttribute('aria-expanded', 'false');
    if (isCopy) {
      card.setAttribute('aria-hidden', 'true');
    } else {
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `${sponsor.name} information`);
    }
    card.dataset.sponsorCard = '';

    const logo = String(sponsor.logo || '').trim();
    if (logo && SAFE_LOGO.test(logo)) {
      const image = document.createElement('img');
      image.className = 'sponsor-card__logo';
      image.src = logo;
      image.alt = isCopy ? '' : `${sponsor.name} logo`;
      image.loading = 'lazy';
      card.appendChild(image);
    } else {
      const seal = document.createElement('span');
      seal.className = 'sponsor-card__seal';
      seal.textContent = SPONSOR_SEALS[index % SPONSOR_SEALS.length];
      card.appendChild(seal);
    }

    const text = document.createElement('div');
    const name = document.createElement('b');
    const tagline = document.createElement('small');
    name.textContent = sponsor.name;
    tagline.textContent = sponsor.tagline || '';
    text.append(name, tagline);
    card.appendChild(text);

    const popover = document.createElement('span');
    popover.className = 'sponsor-popover';
    const popoverName = document.createElement('b');
    const popoverAbout = document.createElement('span');
    popoverName.textContent = sponsor.name;
    popoverAbout.textContent = sponsor.about || sponsor.tagline || '';
    popover.append(popoverName, popoverAbout);

    const website = String(sponsor.website || '').trim();
    if (website && SAFE_LINK.test(website) && hasProfile) {
      const link = document.createElement('a');
      link.href = website;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Visit website ↗';
      link.addEventListener('click', (event) => event.stopPropagation());
      popover.appendChild(link);
    }
    card.appendChild(popover);
    return card;
  };

  const sponsorList = (Array.isArray(window.GENESIS_SPONSORS) ? window.GENESIS_SPONSORS : [])
    .filter((sponsor) => sponsor && String(sponsor.name || '').trim());

  document.querySelectorAll('.sponsor-river__track').forEach((track) => {
    const section = track.closest('.sponsors');
    track.replaceChildren();

    if (!sponsorList.length) {
      if (section) section.hidden = true;
      return;
    }

    // The river scrolls by -50%, so the list is repeated to fill the strip,
    // then duplicated once more for a seamless loop.
    const repeats = Math.max(1, Math.ceil(4 / sponsorList.length));
    const firstHalf = [];
    for (let r = 0; r < repeats; r += 1) firstHalf.push(...sponsorList);

    [...firstHalf, ...firstHalf].forEach((sponsor, i) => {
      const isCopy = i >= sponsorList.length; // hidden from assistive tech
      track.appendChild(buildSponsorCard(sponsor, i % sponsorList.length, isCopy, i < firstHalf.length));
    });
  });

  const popup = document.createElement('div');
  popup.className = 'sponsor-popup';
  popup.setAttribute('role', 'tooltip');
  document.body.appendChild(popup);
  let activeCard = null;
  let hideTimer = 0;

  const placePopup = (card) => {
    const margin = 12;
    const bounds = card.getBoundingClientRect();
    const width = popup.offsetWidth;
    const height = popup.offsetHeight;
    const left = Math.min(
      window.innerWidth - width - margin,
      Math.max(margin, bounds.left + bounds.width / 2 - width / 2)
    );
    const below = bounds.bottom + 14;
    const above = bounds.top - height - 14;
    const top = below + height + margin <= window.innerHeight ? below : Math.max(margin, above);
    popup.style.left = `${Math.round(left)}px`;
    popup.style.top = `${Math.round(Math.max(margin, top))}px`;
  };

  function hidePopup() {
    window.clearTimeout(hideTimer);
    popup.classList.remove('is-open');
    if (activeCard) {
      activeCard.classList.remove('is-expanded');
      activeCard.setAttribute('aria-expanded', 'false');
    }
    activeCard = null;
  }

  function scheduleHide(card) {
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => {
      if (activeCard === card && !card.classList.contains('is-expanded')) hidePopup();
    }, 120);
  }

  function showPopup(card) {
    window.clearTimeout(hideTimer);
    if (activeCard && activeCard !== card) hidePopup();
    activeCard = card;
    card.classList.add('is-expanded');
    card.setAttribute('aria-expanded', 'true');
    popup.replaceChildren(...[...card.querySelector('.sponsor-popover').children].map((n) => n.cloneNode(true)));
    popup.classList.add('is-open');
    placePopup(card);
  }

  popup.addEventListener('pointerenter', () => window.clearTimeout(hideTimer));
  popup.addEventListener('pointerleave', (event) => {
    if (activeCard && event.pointerType === 'mouse') scheduleHide(activeCard);
  });
  popup.addEventListener('click', (event) => event.stopPropagation());
  window.addEventListener('scroll', hidePopup, { passive: true });
  window.addEventListener('resize', hidePopup);

  const sponsorCards = document.querySelectorAll('.sponsor-card[data-sponsor-card]');

  sponsorCards.forEach((card) => {
    const closeCard = () => hidePopup();

    const toggleCard = () => {
      if (card.classList.contains('is-expanded')) hidePopup();
      else showPopup(card);
    };

    card.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') showPopup(card);
    });
    card.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') scheduleHide(card);
    });
    card.addEventListener('focus', () => showPopup(card));
    card.addEventListener('blur', () => scheduleHide(card));

    card.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleCard();
    });

    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleCard();
      }

      if (event.key === 'Escape') {
        closeCard();
      }
    });
  });

  document.addEventListener('click', hidePopup);

  // --------------------------------------------------------
  // 4. Google Form links
  // --------------------------------------------------------
  // Applies the configured Google Form (from config.js) to a register link.
  // Without a link, the button switches to a non-clickable "opens soon" state.
  window.applyGenesisFormLink = (link, eventKey) => {
    const url = window.getGenesisFormLink ? window.getGenesisFormLink(eventKey) : '';
    if (!link.dataset.label) link.dataset.label = link.textContent.trim();

    if (url) {
      link.href = url;
      link.removeAttribute('aria-disabled');
      link.classList.remove('is-pending');
      link.textContent = link.dataset.label;
    } else {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.classList.add('is-pending');
      link.textContent = 'Registration opens soon';
    }
  };

  document.querySelectorAll('[data-google-form-link]').forEach((link) => {
    window.applyGenesisFormLink(link, link.dataset.event);
  });

  // --------------------------------------------------------
  // 5. Scroll reveal animation
  // --------------------------------------------------------
  const revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // --------------------------------------------------------
  // 6. Countdown to 28 January 2027, 09:00 AM IST
  // Change this date only if the organisers confirm a new time.
  // --------------------------------------------------------
  const eventDate = new Date('2027-01-28T09:00:00+05:30').getTime();

  const updateCountdown = () => {
    const timeRemaining = eventDate - Date.now();

    document.querySelectorAll('[data-countdown]').forEach((countdown) => {
      if (timeRemaining <= 0) {
        countdown.innerHTML =
          '<p class="countdown-started">GENESIS 2.0 IS HERE</p>';
        return;
      }

      const values = {
        days: Math.floor(timeRemaining / 86400000),
        hours: Math.floor((timeRemaining % 86400000) / 3600000),
        minutes: Math.floor((timeRemaining % 3600000) / 60000),
        seconds: Math.floor((timeRemaining % 60000) / 1000)
      };

      Object.entries(values).forEach(([unit, value]) => {
        const display = countdown.querySelector(`[data-${unit}]`);
        if (!display) return;

        display.textContent =
          unit === 'days' ? String(value) : String(value).padStart(2, '0');
      });
    });
  };

  if (document.querySelector('[data-countdown]')) {
    updateCountdown();
    window.setInterval(updateCountdown, 1000);
  }

  // --------------------------------------------------------
  // 7. Sakura petals on every page and selected sections
  // --------------------------------------------------------
  const petalFields = document.querySelectorAll(
    '.petal-field, .events-petal-field, .garden-petal-layer, .section-petals'
  );

  if (petalFields.length && !prefersReducedMotion) {
    petalFields.forEach((field, fieldIndex) => {
      const petalCount = fieldIndex === 0 ? 22 : 8;

      for (let index = 0; index < petalCount; index += 1) {
        const petal = document.createElement('i');
        petal.className = 'petal';
        petal.style.left = `${Math.random() * 100}%`;
        petal.style.animationDuration = `${12 + Math.random() * 17}s`;
        petal.style.animationDelay = `${-Math.random() * 25}s`;
        petal.style.opacity = `${0.25 + Math.random() * 0.55}`;
        petal.style.transform = `scale(${0.55 + Math.random() * 0.8})`;
        field.appendChild(petal);
      }
    });
  }

  // Occasional soft gusts nudge the petal layers and the kite
  if (!prefersReducedMotion) {
    const windTargets = document.querySelectorAll(
      '.petal-field, .events-petal-field, .garden-petal-layer, .section-petals'
    );
    const kite = document.querySelector('.garden-ornaments__kite');

    // Synthesised wind: filtered noise swelling with each gust. Audio only
    // starts after the first user gesture, as browsers require.
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let audioCtx = null;
    let noiseBuffer = null;

    const unlockAudio = () => {
      if (!AudioCtx || audioCtx) return;
      audioCtx = new AudioCtx();
      const length = audioCtx.sampleRate * 3;
      noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        data[i] = last * 3.5;
      }
    };
    ['pointerdown', 'keydown', 'touchend'].forEach((type) =>
      window.addEventListener(type, unlockAudio, { once: true, passive: true })
    );

    const playWind = (strength, seconds) => {
      if (!audioCtx || document.hidden) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const source = audioCtx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.9;
      filter.frequency.setValueAtTime(350, now);
      filter.frequency.linearRampToValueAtTime(700 + strength * 500, now + seconds * 0.45);
      filter.frequency.linearRampToValueAtTime(300, now + seconds);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.12 * strength, now + seconds * 0.4);
      gain.gain.linearRampToValueAtTime(0.0001, now + seconds);
      source.connect(filter).connect(gain).connect(audioCtx.destination);
      source.start(now, Math.random() * 2);
      source.stop(now + seconds + 0.1);
    };

    const gust = () => {
      const direction = Math.random() < 0.5 ? -1 : 1;
      const strength = 0.5 + Math.random() * 0.5;
      playWind(strength, 3.5 + strength * 1.5);
      windTargets.forEach((target) => {
        target.style.transition = 'translate 2s ease-in-out';
        target.style.translate = `${direction * strength * 80}px ${strength * 12}px`;
      });
      if (kite) {
        kite.style.transition = 'translate 2s ease-in-out, rotate 2s ease-in-out';
        kite.style.translate = `${direction * strength * 65}px ${-strength * 20}px`;
        kite.style.rotate = `${direction * strength * 18}deg`;
      }
      window.setTimeout(() => {
        windTargets.forEach((target) => {
          target.style.transition = 'translate 3.5s ease-in-out';
          target.style.translate = '0 0';
        });
        if (kite) {
          kite.style.transition = 'translate 3.5s ease-in-out, rotate 3.5s ease-in-out';
          kite.style.translate = '0 0';
          kite.style.rotate = '0deg';
        }
      }, 2400 + Math.random() * 1500);
      window.setTimeout(gust, 6000 + Math.random() * 7000);
    };
    window.setTimeout(gust, 3000);
  }

  // --------------------------------------------------------
  // 8. Gentle homepage parallax for the landscape and dragon
  // --------------------------------------------------------
  if (!prefersReducedMotion) {
    window.addEventListener(
      'scroll',
      () => {
        const hero = document.querySelector('.hero');
        if (!hero || window.scrollY >= hero.offsetHeight) return;

        const offset = window.scrollY * 0.16;
        const landscape = hero.querySelector('.hero__landscape');
        const dragon = hero.querySelector('.hero__dragon');

        if (landscape) {
          landscape.style.backgroundPosition =
            `center calc(58% + ${offset}px)`;
        }

        if (dragon) {
          dragon.style.translate = `0 ${offset * 0.35}px`;
        }
      },
      { passive: true }
    );
  }
})();
