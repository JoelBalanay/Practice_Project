(() => {
  const params = new URLSearchParams(window.location.search);
  const screenshotMode = params.get('screenshot') === '1';
  const reducedMotionParam = params.get('reducedMotion') === '1';
  const explicitP = params.has('p') ? Number(params.get('p')) : null;
  const reducedMotion =
    reducedMotionParam ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer =
    !reducedMotion &&
    !screenshotMode &&
    window.matchMedia('(pointer: fine)').matches;

  const loader = document.getElementById('stage-loader');
  const cornerHeader = document.getElementById('corner-header');
  const brandHome = document.getElementById('brand-home');
  const chapterRail = document.getElementById('chapter-rail');
  const chapterDots = Array.from(document.querySelectorAll('.chapter-dot'));

  const scenes = {
    1: document.getElementById('scene-1'),
    2: document.getElementById('scene-2'),
    3: document.getElementById('scene-3'),
    4: document.getElementById('scene-4'),
    5: document.getElementById('scene-5'),
  };

  const layers = {
    s1Base: document.querySelector('[data-layer="s1-base"]'),
    s2Base: document.querySelector('[data-layer="s2-base"]'),
    s3Base: document.querySelector('[data-layer="s3-base"]'),
    s4Base: document.querySelector('[data-layer="s4-base"]'),
    s5Base: document.querySelector('[data-layer="s5-base"]'),
  };

  const copies = {
    1: document.querySelector('[data-copy="1"]'),
    2: document.querySelector('[data-copy="2"]'),
    3: document.querySelector('[data-copy="3"]'),
    4: document.querySelector('[data-copy="4"]'),
    5: document.querySelector('[data-copy="5"]'),
  };

  const wipe1 = document.getElementById('wipe-1');
  const shutterLeft = wipe1.querySelector('.shutter--left');
  const shutterRight = wipe1.querySelector('.shutter--right');
  const wipe2 = document.getElementById('wipe-2');
  const wipe3 = document.getElementById('wipe-3');
  const wipe4 = document.getElementById('wipe-4');

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };

  let targetP = 0;
  let currentP = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;

  const getMaxScroll = () =>
    Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  const getScrollP = () => clamp01(window.scrollY / getMaxScroll());

  const jumpToP = (p) => {
    window.scrollTo({
      top: Math.round(clamp01(p) * getMaxScroll()),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const setSceneActive = (el, active) => {
    el.classList.toggle('is-active', active);
    if (!active) el.style.clipPath = '';
  };

  const render = (p) => {
    const px = finePointer ? smoothPointerX : 0;
    const py = finePointer ? smoothPointerY : 0;

    // Corner header hidden at p = 0, revealed cleanly once scrolling begins
    const headerVisible = p >= 0.04;
    cornerHeader.classList.toggle('is-visible', headerVisible);
    cornerHeader.inert = !headerVisible;
    const darkTheme = p >= 0.83;
    cornerHeader.classList.toggle('is-light', darkTheme);
    chapterRail.classList.toggle('is-light', darkTheme);

    // Sync right-edge chapter indicator
    const activeIdx =
      p < 0.195 ? 0 : p < 0.405 ? 1 : p < 0.615 ? 2 : p < 0.825 ? 3 : 4;
    chapterDots.forEach((dot, idx) => {
      dot.classList.toggle('is-current', idx === activeIdx);
    });

    // Tight, seamless transition windows:
    // T1 (Shutters): 0.16 -> 0.23 (swap behind closed shutters at 0.195)
    // T2 (Pier R->L): 0.37 -> 0.44
    // T3 (Awning B->T): 0.58 -> 0.65
    // T4 (Column L->R): 0.79 -> 0.86
    const s1Active = p < 0.195;
    const s2Active = p >= 0.195 && p < 0.44;
    const s3Active = p >= 0.37 && p < 0.65;
    const s4Active = p >= 0.58 && p < 0.86;
    const s5Active = p >= 0.79;

    setSceneActive(scenes[1], s1Active);
    setSceneActive(scenes[2], s2Active);
    setSceneActive(scenes[3], s3Active);
    setSceneActive(scenes[4], s4Active);
    setSceneActive(scenes[5], s5Active);

    // Scene 1: Unified single-plate cover with smooth cinematic zoom (zero duplicate walls)
    if (s1Active) {
      const t1 = clamp01(p / 0.195);
      const scale1 = lerp(1.01, 1.08, t1);
      const y1 = lerp(0, -1.6, t1);
      layers.s1Base.style.transform = `translate3d(${(px * -12).toFixed(2)}px, calc(${y1.toFixed(2)}% + ${(py * -7).toFixed(2)}px), 0) scale(${scale1.toFixed(4)})`;

      const c1Out = 1 - smoothstep(0.06, 0.155, p);
      const c1Y = lerp(0, -18, 1 - c1Out);
      copies[1].style.opacity = c1Out.toFixed(3);
      copies[1].style.visibility = c1Out > 0.01 ? 'visible' : 'hidden';
      copies[1].style.transform = `translate3d(0, ${c1Y.toFixed(1)}px, 0)`;
      copies[1].classList.toggle('is-interactive', c1Out > 0.5);
    } else {
      copies[1].style.opacity = '0';
      copies[1].style.visibility = 'hidden';
      copies[1].classList.remove('is-interactive');
    }

    // Transition 1: Symmetrical sage-green louvered shutters
    if (p >= 0.16 && p <= 0.23) {
      wipe1.style.visibility = 'visible';
      const closeT = smoothstep(0.16, 0.193, p);
      const openT = smoothstep(0.197, 0.23, p);
      const offset = p < 0.195 ? lerp(-102, 0, closeT) : lerp(0, -102, openT);
      shutterLeft.style.transform = `translate3d(${offset.toFixed(2)}%, 0, 0)`;
      shutterRight.style.transform = `translate3d(${(-offset).toFixed(2)}%, 0, 0)`;
    } else {
      wipe1.style.visibility = 'hidden';
    }

    // Scene 2: The Salon
    if (s2Active) {
      const t2 = clamp01((p - 0.195) / (0.44 - 0.195));
      const scale2 = lerp(1.06, 1.01, t2);
      const x2 = lerp(1.4, -1.4, t2);
      layers.s2Base.style.transform = `translate3d(calc(${x2.toFixed(2)}% + ${(px * -12).toFixed(2)}px), ${(py * -7).toFixed(2)}px, 0) scale(${scale2.toFixed(4)})`;

      const c2In = smoothstep(0.215, 0.25, p);
      const c2Out = 1 - smoothstep(0.34, 0.375, p);
      const c2Op = Math.min(c2In, c2Out);
      const c2Y = lerp(12, 0, c2In) - lerp(0, 10, 1 - c2Out);
      copies[2].style.opacity = c2Op.toFixed(3);
      copies[2].classList.toggle('is-visible', c2Op > 0.01);
      copies[2].style.transform = `translate3d(0, ${c2Y.toFixed(1)}px, 0)`;
    } else {
      copies[2].style.opacity = '0';
      copies[2].classList.remove('is-visible');
    }

    // Transition 2: Sunlit limestone pier right-to-left wipe
    if (p >= 0.37 && p <= 0.44) {
      wipe2.style.visibility = 'visible';
      const w2 = smoothstep(0.37, 0.44, p);
      const pierLeftVw = lerp(100, -34, w2);
      wipe2.style.transform = `translate3d(${pierLeftVw.toFixed(2)}vw, 0, 0)`;
      const revealLeftPct = clamp01((pierLeftVw + 17) / 100) * 100;
      scenes[3].style.clipPath = `inset(0 0 0 ${revealLeftPct.toFixed(2)}%)`;
    } else {
      wipe2.style.visibility = 'hidden';
      if (s3Active) scenes[3].style.clipPath = '';
    }

    // Scene 3: The Canopy Suite
    if (s3Active) {
      const t3 = clamp01((p - 0.37) / (0.65 - 0.37));
      const scale3 = lerp(1.01, 1.07, t3);
      const x3 = lerp(-1.2, 1.2, t3);
      layers.s3Base.style.transform = `translate3d(calc(${x3.toFixed(2)}% + ${(px * -12).toFixed(2)}px), ${(py * -7).toFixed(2)}px, 0) scale(${scale3.toFixed(4)})`;

      const c3In = smoothstep(0.425, 0.46, p);
      const c3Out = 1 - smoothstep(0.55, 0.585, p);
      const c3Op = Math.min(c3In, c3Out);
      const c3Y = lerp(12, 0, c3In) - lerp(0, 10, 1 - c3Out);
      copies[3].style.opacity = c3Op.toFixed(3);
      copies[3].classList.toggle('is-visible', c3Op > 0.01);
      copies[3].style.transform = `translate3d(0, ${c3Y.toFixed(1)}px, 0)`;
    } else {
      copies[3].style.opacity = '0';
      copies[3].classList.remove('is-visible');
    }

    // Transition 3: Sunlit linen veranda awning rising bottom-to-top
    if (p >= 0.58 && p <= 0.65) {
      wipe3.style.visibility = 'visible';
      const w3 = smoothstep(0.58, 0.65, p);
      const awningTopVh = lerp(100, -36, w3);
      wipe3.style.transform = `translate3d(0, ${awningTopVh.toFixed(2)}dvh, 0)`;
      const revealTopPct = clamp01((awningTopVh + 18) / 100) * 100;
      scenes[4].style.clipPath = `inset(${revealTopPct.toFixed(2)}% 0 0 0)`;
    } else {
      wipe3.style.visibility = 'hidden';
      if (s4Active) scenes[4].style.clipPath = '';
    }

    // Scene 4: The Pool & Table
    if (s4Active) {
      const t4 = clamp01((p - 0.58) / (0.86 - 0.58));
      const scale4 = lerp(1.06, 1.01, t4);
      const y4 = lerp(1.4, -1.0, t4);
      layers.s4Base.style.transform = `translate3d(${(px * -12).toFixed(2)}px, calc(${y4.toFixed(2)}% + ${(py * -7).toFixed(2)}px), 0) scale(${scale4.toFixed(4)})`;

      const c4In = smoothstep(0.635, 0.67, p);
      const c4Out = 1 - smoothstep(0.76, 0.795, p);
      const c4Op = Math.min(c4In, c4Out);
      const c4Y = lerp(12, 0, c4In) - lerp(0, 10, 1 - c4Out);
      copies[4].style.opacity = c4Op.toFixed(3);
      copies[4].classList.toggle('is-visible', c4Op > 0.01);
      copies[4].style.transform = `translate3d(0, ${c4Y.toFixed(1)}px, 0)`;
    } else {
      copies[4].style.opacity = '0';
      copies[4].classList.remove('is-visible');
    }

    // Transition 4: Twilight limestone column left-to-right wipe
    if (p >= 0.79 && p <= 0.86) {
      wipe4.style.visibility = 'visible';
      const w4 = smoothstep(0.79, 0.86, p);
      const colLeftVw = lerp(-34, 100, w4);
      wipe4.style.transform = `translate3d(${colLeftVw.toFixed(2)}vw, 0, 0)`;
      const revealRightPct = clamp01(1 - (colLeftVw + 17) / 100) * 100;
      scenes[5].style.clipPath = `inset(0 ${revealRightPct.toFixed(2)}% 0 0)`;
    } else {
      wipe4.style.visibility = 'hidden';
      if (s5Active) scenes[5].style.clipPath = '';
    }

    // Scene 5: Dusk Finale & Interactive Stay Window Picker
    if (s5Active) {
      const t5 = clamp01((p - 0.79) / 0.21);
      const scale5 = lerp(1.06, 1.01, t5);
      const x5 = lerp(-1.2, 0.8, t5);
      layers.s5Base.style.transform = `translate3d(calc(${x5.toFixed(2)}% + ${(px * -10).toFixed(2)}px), ${(py * -6).toFixed(2)}px, 0) scale(${scale5.toFixed(4)})`;

      const c5In = smoothstep(0.845, 0.885, p);
      const c5Y = lerp(12, 0, c5In);
      copies[5].style.opacity = c5In.toFixed(3);
      copies[5].classList.toggle('is-visible', c5In > 0.01);
      copies[5].style.transform = `translate3d(0, ${c5Y.toFixed(1)}px, 0)`;
      copies[5].classList.toggle('is-interactive', c5In > 0.5);
    } else {
      copies[5].style.opacity = '0';
      copies[5].classList.remove('is-visible', 'is-interactive');
    }
  };

  // Snappy, responsive scroll & pointer loop
  const tick = () => {
    if (screenshotMode || reducedMotion) {
      currentP = targetP;
    } else {
      currentP += (targetP - currentP) * 0.22;
      if (Math.abs(targetP - currentP) < 0.0002) currentP = targetP;
    }

    if (finePointer) {
      smoothPointerX += (pointerX - smoothPointerX) * 0.1;
      smoothPointerY += (pointerY - smoothPointerY) * 0.1;
    }

    render(currentP);
    if (!screenshotMode) requestAnimationFrame(tick);
  };

  window.addEventListener(
    'scroll',
    () => {
      if (explicitP === null) targetP = getScrollP();
    },
    { passive: true }
  );

  if (finePointer) {
    window.addEventListener(
      'pointermove',
      (e) => {
        pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
        pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
  }

  brandHome.addEventListener('click', (e) => {
    e.preventDefault();
    jumpToP(0);
  });

  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => jumpToP(Number(btn.dataset.jump)));
  });

  // Local-timezone weekday-aligned date helpers
  const nextWeekday = (targetDay) => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    const diff = (targetDay - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + diff);
    return d;
  };

  const formatLocalIso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const formatPretty = (d) =>
    d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const getWindowDates = (kind) => {
    const cfg =
      kind === 'week'
        ? { day: 6, nights: 7 }
        : kind === 'midweek'
          ? { day: 1, nights: 4 }
          : { day: 4, nights: 3 };
    const start = nextWeekday(cfg.day);
    const end = new Date(start);
    end.setDate(end.getDate() + cfg.nights);
    return { start, end, nights: cfg.nights };
  };

  // Sync Scene 5 interactive stay picker & Booking Modal
  const finaleTabs = Array.from(document.querySelectorAll('.finale-tab'));
  const finaleDatesEl = document.getElementById('finale-dates');
  const bookingForm = document.getElementById('booking-form');
  const checkin = document.getElementById('checkin');
  const checkout = document.getElementById('checkout');
  const modalSummary = document.getElementById('modal-stay-summary');
  const stayRadios = document.querySelectorAll('#booking-form input[name="stay"]');

  const syncStayWindow = (kind) => {
    const { start, end, nights } = getWindowDates(kind);
    finaleTabs.forEach((tab) => {
      const sel = tab.dataset.window === kind;
      tab.classList.toggle('is-selected', sel);
      tab.setAttribute('aria-pressed', String(sel));
    });
    if (finaleDatesEl) {
      finaleDatesEl.textContent = `Next window: ${formatPretty(start)} to ${formatPretty(end)} (${nights} nights)`;
    }
    if (checkin) checkin.value = formatLocalIso(start);
    if (checkout) checkout.value = formatLocalIso(end);
    const radio = document.getElementById(`stay-${kind}`);
    if (radio) radio.checked = true;
    if (modalSummary) {
      modalSummary.textContent = `${nights} nights, ${formatPretty(start)} to ${formatPretty(end)}`;
    }
  };

  syncStayWindow('weekend');

  finaleTabs.forEach((tab) => {
    tab.addEventListener('click', () => syncStayWindow(tab.dataset.window));
  });

  stayRadios.forEach((radio) => {
    radio.addEventListener('change', () => syncStayWindow(radio.value));
  });

  // Native <dialog> modal controls
  const openDialog = (id) => {
    const dlg = document.getElementById(id);
    if (dlg && !dlg.open) dlg.showModal();
  };

  document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => openDialog(btn.dataset.openDialog));
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('dialog')?.close());
  });

  document.querySelectorAll('[data-switch-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.closest('dialog')?.close();
      openDialog(btn.dataset.switchDialog);
    });
  });

  document.querySelectorAll('dialog.modal').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  // Booking form validation & honest endpoint handling
  const help = document.getElementById('booking-help');
  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = Array.from(bookingForm.querySelectorAll('input[required]'));
    let firstInvalid = null;

    fields.forEach((field) => {
      const valid = field.checkValidity();
      field.setAttribute('aria-invalid', String(!valid));
      if (!valid && !firstInvalid) firstInvalid = field;
    });

    if (!firstInvalid && checkin.value && checkout.value && checkout.value <= checkin.value) {
      checkout.setAttribute('aria-invalid', 'true');
      help.textContent = 'Departure must be after the arrival date.';
      checkout.focus();
      return;
    }

    if (firstInvalid) {
      help.textContent =
        firstInvalid.type === 'email'
          ? 'That email address looks incomplete. Write it as name@example.com.'
          : 'Complete the arrival, departure, name, and email fields to request dates.';
      firstInvalid.focus();
      return;
    }

    if (!bookingForm.dataset.endpoint) {
      help.textContent = 'Nothing was sent: this reservation sheet is not connected to an endpoint yet.';
      return;
    }

    fetch(bookingForm.dataset.endpoint, { method: 'POST', body: new FormData(bookingForm) })
      .then((r) => {
        help.textContent = r.ok
          ? 'Your date enquiry was received by Casa Sorel.'
          : 'That enquiry did not go through. Try again in a minute.';
      })
      .catch(() => {
        help.textContent = 'That enquiry did not go through. Try again in a minute.';
      });
  });

  // Boot gating & deterministic screenshot readiness
  const waitForImage = (img) =>
    new Promise((resolve) => {
      if (!img || (img.complete && img.naturalWidth > 0)) return resolve();
      const done = () => resolve();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 4000);
    });

  const boot = async () => {
    if (explicitP !== null && Number.isFinite(explicitP)) {
      targetP = clamp01(explicitP);
      currentP = targetP;
    } else {
      targetP = getScrollP();
      currentP = targetP;
    }

    render(currentP);

    const visibleImgs = Array.from(document.querySelectorAll('.scene.is-active img'));
    await Promise.all([
      ...visibleImgs.map(waitForImage),
      document.fonts ? document.fonts.ready : Promise.resolve(),
    ]);

    if (screenshotMode) {
      loader.style.display = 'none';
      render(currentP);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = 'screenshot-ready';
        });
      });
      return;
    }

    loader.classList.add('is-ready');
    requestAnimationFrame(tick);

    document.querySelectorAll('.scene:not(.is-active) img').forEach((img) => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  };

  boot();
})();
