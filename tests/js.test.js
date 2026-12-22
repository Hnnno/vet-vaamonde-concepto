'use strict';

const { describe, it, beforeEach, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { createFakeDom, el } = require('./helpers/fake-dom');
const { initMobileMenu, initCarousel } = require('../js/main.js');

function buildMenuDom() {
    const env = createFakeDom();
    const { document } = env;
    const button = el(document, 'button', {
        id: 'mobile-menu-btn',
        'aria-expanded': 'false',
        'aria-controls': 'mobile-menu',
        'aria-label': 'Abrir menú de navegación',
    });
    const linkInicio = el(document, 'a', { href: '#inicio', textContent: 'Inicio' });
    const linkServicios = el(document, 'a', { href: '#services', textContent: 'Servicios' });
    const menu = el(document, 'div', { id: 'mobile-menu', className: 'hidden md:hidden' }, [
        el(document, 'nav', {}, [linkInicio, linkServicios]),
    ]);
    document.body.appendChild(button);
    document.body.appendChild(menu);
    return { ...env, button, menu, linkInicio };
}

function buildCarouselDom() {
    const env = createFakeDom();
    const { document } = env;
    const slides = [0, 1, 2].map((index) =>
        el(document, 'div', {
            className: index === 0 ? 'testimonial-slide active' : 'testimonial-slide',
            textContent: `Slide ${index + 1}`,
        })
    );
    const carousel = el(document, 'div', { id: 'testimonial-carousel' }, slides);
    const indicators = el(document, 'div', { id: 'carousel-indicators' });
    const pauseLabel = el(document, 'span', { id: 'carousel-pause-label', textContent: 'Pausar testimonios' });
    const pauseIcon = el(document, 'span', { id: 'carousel-pause-icon', className: 'material-symbols-outlined', textContent: 'pause' });
    const pauseBtn = el(
        document,
        'button',
        { id: 'carousel-pause', type: 'button', 'aria-pressed': 'false' },
        [pauseIcon, pauseLabel]
    );
    document.body.appendChild(carousel);
    document.body.appendChild(indicators);
    document.body.appendChild(pauseBtn);
    return { ...env, carousel, indicators, pauseBtn, slides };
}

describe('Menú móvil', () => {
    it('abre y cierra sincronizando aria-expanded', () => {
        const { window, document, button, menu } = buildMenuDom();
        initMobileMenu(window, document);

        assert.equal(button.getAttribute('aria-expanded'), 'false');
        assert.equal(menu.classList.contains('hidden'), true);

        button.click();
        assert.equal(button.getAttribute('aria-expanded'), 'true');
        assert.equal(menu.classList.contains('hidden'), false);

        button.click();
        assert.equal(button.getAttribute('aria-expanded'), 'false');
        assert.equal(menu.classList.contains('hidden'), true);
    });

    it('cierra el menú al hacer click en un enlace interno', () => {
        const { window, document, button, menu, linkInicio } = buildMenuDom();
        initMobileMenu(window, document);
        button.click();
        linkInicio.click();
        assert.equal(menu.classList.contains('hidden'), true);
        assert.equal(button.getAttribute('aria-expanded'), 'false');
    });

    it('cierra con Escape y devuelve el foco al botón', () => {
        const { window, document, button, menu } = buildMenuDom();
        initMobileMenu(window, document);
        button.click();
        document.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {} });
        assert.equal(menu.classList.contains('hidden'), true);
        assert.equal(button.getAttribute('aria-expanded'), 'false');
        assert.equal(document.activeElement, button);
    });

    it('cierra el menú al pasar a escritorio', () => {
        const { window, document, button, menu, media } = buildMenuDom();
        initMobileMenu(window, document);
        button.click();
        media['(min-width: 768px)'].setMatches(true);
        assert.equal(menu.classList.contains('hidden'), true);
        assert.equal(button.getAttribute('aria-expanded'), 'false');
    });
});

describe('Carrusel de testimonios', () => {
    beforeEach(() => {
        mock.timers.enable({ apis: ['setInterval'] });
    });

    afterEach(() => {
        mock.timers.reset();
    });

    it('crea indicadores con replaceChildren y navega entre slides', () => {
        const { window, document, indicators, slides } = buildCarouselDom();
        const api = initCarousel(window, document);

        assert.equal(indicators.children.length, 3);
        assert.equal(indicators.children[0].classList.contains('carousel-indicator'), true);
        assert.equal(api.getCurrentSlide(), 0);

        indicators.children[2].click();
        assert.equal(api.getCurrentSlide(), 2);
        assert.equal(slides[2].classList.contains('active'), true);
        assert.equal(slides[0].classList.contains('active'), false);
    });

    it('avanza solo con autoplay y se pausa al pasar el mouse o el foco', () => {
        const { window, document, carousel } = buildCarouselDom();
        const api = initCarousel(window, document);

        assert.equal(api.isAutoplayRunning(), true);
        mock.timers.tick(5000);
        assert.equal(api.getCurrentSlide(), 1);

        carousel.dispatchEvent({ type: 'mouseenter' });
        assert.equal(api.isAutoplayRunning(), false);
        mock.timers.tick(5000);
        assert.equal(api.getCurrentSlide(), 1);

        carousel.dispatchEvent({ type: 'mouseleave' });
        assert.equal(api.isAutoplayRunning(), true);
        mock.timers.tick(5000);
        assert.equal(api.getCurrentSlide(), 2);

        carousel.dispatchEvent({ type: 'focusin' });
        assert.equal(api.isAutoplayRunning(), false);
        carousel.dispatchEvent({ type: 'focusout', relatedTarget: null });
        assert.equal(api.isAutoplayRunning(), true);
    });

    it('el botón visible pausa y reanuda la reproducción', () => {
        const { window, document, pauseBtn } = buildCarouselDom();
        const api = initCarousel(window, document);

        pauseBtn.click();
        assert.equal(api.isUserPaused(), true);
        assert.equal(pauseBtn.getAttribute('aria-pressed'), 'true');
        assert.equal(api.isAutoplayRunning(), false);

        pauseBtn.click();
        assert.equal(api.isUserPaused(), false);
        assert.equal(pauseBtn.getAttribute('aria-pressed'), 'false');
        assert.equal(api.isAutoplayRunning(), true);

        pauseBtn.focus();
        pauseBtn.click();
        pauseBtn.click();
        assert.equal(api.isUserPaused(), false);
        assert.equal(api.isAutoplayRunning(), true);
    });

    it('respeta prefers-reduced-motion al inicio y ante cambios dinámicos', () => {
        const { window, document, media } = buildCarouselDom();
        media['(prefers-reduced-motion: reduce)'].matches = true;
        const api = initCarousel(window, document);
        assert.equal(api.isAutoplayRunning(), false);

        media['(prefers-reduced-motion: reduce)'].setMatches(false);
        assert.equal(api.isAutoplayRunning(), true);

        media['(prefers-reduced-motion: reduce)'].setMatches(true);
        assert.equal(api.isAutoplayRunning(), false);
    });
});
