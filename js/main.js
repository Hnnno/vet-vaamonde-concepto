'use strict';

function initNavbarScroll(win, doc) {
    win.addEventListener('scroll', () => {
        const nav = doc.getElementById('navbar');
        if (!nav) return;
        if (win.scrollY > 50) {
            nav.classList.add('shadow-md');
            nav.classList.remove('shadow-sm');
        } else {
            nav.classList.add('shadow-sm');
            nav.classList.remove('shadow-md');
        }
    });
}

function initMobileMenu(win, doc) {
    const mobileBtn = doc.getElementById('mobile-menu-btn');
    const mobileMenu = doc.getElementById('mobile-menu');
    if (!mobileBtn || !mobileMenu) return null;

    const desktopQuery = win.matchMedia('(min-width: 768px)');

    function isOpen() {
        return !mobileMenu.classList.contains('hidden');
    }

    function setOpen(open) {
        mobileMenu.classList.toggle('hidden', !open);
        mobileBtn.setAttribute('aria-expanded', String(open));
        mobileBtn.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
    }

    function closeMenu({ restoreFocus = false } = {}) {
        if (!isOpen()) return;
        setOpen(false);
        if (restoreFocus) mobileBtn.focus();
    }

    mobileBtn.addEventListener('click', () => {
        setOpen(!isOpen());
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            const href = link.getAttribute('href') || '';
            closeMenu();
            if (href.startsWith('#')) {
                const target = doc.getElementById(href.slice(1));
                if (target) {
                    if (!target.hasAttribute('tabindex')) {
                        target.setAttribute('tabindex', '-1');
                    }
                    target.focus();
                    return;
                }
            }
            mobileBtn.focus();
        });
    });

    doc.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen()) {
            event.preventDefault();
            closeMenu({ restoreFocus: true });
        }
    });

    const onDesktopChange = (event) => {
        if (event.matches) closeMenu();
    };

    if (typeof desktopQuery.addEventListener === 'function') {
        desktopQuery.addEventListener('change', onDesktopChange);
    } else if (typeof desktopQuery.addListener === 'function') {
        desktopQuery.addListener(onDesktopChange);
    }

    setOpen(false);

    return { closeMenu, setOpen, isOpen };
}

function initShareButton(win, doc) {
    const shareBtn = doc.getElementById('share-page');
    const feedback = doc.getElementById('share-feedback');
    if (!shareBtn) return;

    shareBtn.addEventListener('click', async () => {
        const shareData = {
            title: doc.title,
            text: 'Veterinaria Andrés Vaamonde en Villa Luzuriaga',
            url: win.location.href,
        };

        try {
            if (win.navigator.share) {
                await win.navigator.share(shareData);
                if (feedback) feedback.textContent = 'Página compartida.';
                return;
            }

            if (win.navigator.clipboard && win.navigator.clipboard.writeText) {
                await win.navigator.clipboard.writeText(shareData.url);
                if (feedback) feedback.textContent = 'Enlace copiado al portapapeles.';
                return;
            }

            if (feedback) feedback.textContent = 'Copiá el enlace desde la barra de direcciones.';
        } catch (error) {
            if (error && error.name === 'AbortError') return;
            if (feedback) feedback.textContent = 'No se pudo compartir. Copiá el enlace desde la barra de direcciones.';
        }
    });
}

function initCarousel(win, doc) {
    const carousel = doc.getElementById('testimonial-carousel');
    if (!carousel) return null;

    const slides = carousel.querySelectorAll(':scope > .testimonial-slide');
    const indicatorContainer = doc.getElementById('carousel-indicators');
    const pauseBtn = doc.getElementById('carousel-pause');
    const pauseLabel = doc.getElementById('carousel-pause-label');
    const pauseIcon = doc.getElementById('carousel-pause-icon');
    if (!indicatorContainer || slides.length === 0) return null;

    let slideInterval = null;
    let currentSlide = [...slides].findIndex((slide) => slide.classList.contains('active'));
    if (currentSlide < 0) currentSlide = 0;

    let userPaused = false;
    let hoverPaused = false;
    let focusPaused = false;
    const motionQuery = win.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    slides.forEach((slide, index) => {
        slide.classList.toggle('active', index === currentSlide);
    });

    indicatorContainer.replaceChildren();

    slides.forEach((_, index) => {
        const dot = doc.createElement('button');
        dot.type = 'button';
        dot.className = 'carousel-indicator';
        dot.setAttribute('aria-label', `Ir al testimonio ${index + 1}`);
        const visual = doc.createElement('span');
        visual.className = 'carousel-indicator-dot';
        visual.setAttribute('aria-hidden', 'true');
        dot.appendChild(visual);
        dot.addEventListener('click', () => {
            goToSlide(index);
            startInterval();
        });
        indicatorContainer.appendChild(dot);
    });

    const dots = indicatorContainer.querySelectorAll('button');

    function updateIndicators() {
        dots.forEach((dot, index) => {
            const active = index === currentSlide;
            dot.classList.toggle('is-active', active);
            if (active) {
                dot.setAttribute('aria-current', 'true');
            } else {
                dot.removeAttribute('aria-current');
            }
        });
    }

    function goToSlide(index) {
        slides.forEach((slide) => slide.classList.remove('active'));
        currentSlide = index;
        slides[currentSlide].classList.add('active');
        updateIndicators();
    }

    function nextSlide() {
        const next = (currentSlide + 1) % slides.length;
        goToSlide(next);
    }

    function shouldAutoplay() {
        return !userPaused && !hoverPaused && !focusPaused && !reducedMotion;
    }

    function isControlPaused() {
        return userPaused || reducedMotion;
    }

    function stopInterval() {
        if (slideInterval !== null) {
            win.clearInterval(slideInterval);
            slideInterval = null;
        }
    }

    function startInterval() {
        stopInterval();
        if (!shouldAutoplay()) return;
        slideInterval = win.setInterval(nextSlide, 5000);
    }

    function updatePauseButton() {
        if (!pauseBtn) return;
        const paused = isControlPaused();
        pauseBtn.removeAttribute('aria-pressed');
        pauseBtn.disabled = reducedMotion;
        if (reducedMotion) {
            pauseBtn.setAttribute(
                'aria-label',
                'Reproducción automática desactivada por preferencia de movimiento reducido'
            );
            if (pauseLabel) pauseLabel.textContent = 'Movimiento reducido';
            if (pauseIcon) pauseIcon.textContent = 'pause';
            return;
        }
        pauseBtn.setAttribute(
            'aria-label',
            paused ? 'Reanudar reproducción automática de testimonios' : 'Pausar reproducción automática de testimonios'
        );
        if (pauseLabel) {
            pauseLabel.textContent = paused ? 'Reanudar testimonios' : 'Pausar testimonios';
        }
        if (pauseIcon) {
            pauseIcon.textContent = paused ? 'play_arrow' : 'pause';
        }
    }

    function isMousePointer(event) {
        return !event.pointerType || event.pointerType === 'mouse';
    }

    function pauseHover() {
        hoverPaused = true;
        stopInterval();
    }

    function resumeHover() {
        hoverPaused = false;
        startInterval();
    }

    function pauseFocus() {
        focusPaused = true;
        stopInterval();
    }

    function resumeFocusIfOutside(event) {
        const next = event.relatedTarget;
        if (carousel.contains(next) || indicatorContainer.contains(next)) return;
        focusPaused = false;
        startInterval();
    }

    function bindHoverAndFocus(element) {
        element.addEventListener('pointerenter', (event) => {
            if (isMousePointer(event)) pauseHover();
        });
        element.addEventListener('pointerleave', (event) => {
            if (isMousePointer(event)) resumeHover();
        });
        element.addEventListener('focusin', pauseFocus);
        element.addEventListener('focusout', resumeFocusIfOutside);
    }

    bindHoverAndFocus(carousel);
    bindHoverAndFocus(indicatorContainer);

    if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
            if (reducedMotion) return;
            userPaused = !userPaused;
            updatePauseButton();
            if (userPaused) {
                stopInterval();
            } else {
                startInterval();
            }
        });
    }

    const onMotionChange = (event) => {
        reducedMotion = event.matches;
        updatePauseButton();
        if (reducedMotion) {
            stopInterval();
        } else {
            startInterval();
        }
    };

    if (typeof motionQuery.addEventListener === 'function') {
        motionQuery.addEventListener('change', onMotionChange);
    } else if (typeof motionQuery.addListener === 'function') {
        motionQuery.addListener(onMotionChange);
    }

    updateIndicators();
    updatePauseButton();
    startInterval();

    return {
        goToSlide,
        nextSlide,
        getCurrentSlide: () => currentSlide,
        isAutoplayRunning: () => slideInterval !== null,
        isUserPaused: () => userPaused,
    };
}

function initApp(win, doc) {
    initNavbarScroll(win, doc);
    initMobileMenu(win, doc);
    initShareButton(win, doc);
    initCarousel(win, doc);
}

if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => initApp(window, document));
    } else {
        initApp(window, document);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initApp,
        initNavbarScroll,
        initMobileMenu,
        initShareButton,
        initCarousel,
    };
}
