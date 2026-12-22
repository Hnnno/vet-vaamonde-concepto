'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function count(pattern) {
    return (html.match(pattern) || []).length;
}

function tags(name) {
    const re = new RegExp(`<${name}\\b[^>]*>`, 'gi');
    return html.match(re) || [];
}

describe('HTML de la landing', () => {
    it('tiene un único documento HTML válido', () => {
        assert.equal(count(/<head\b/gi), 1);
        assert.equal(count(/<\/head>/gi), 1);
        assert.equal(count(/<body\b/gi), 1);
        assert.equal(count(/<\/body>/gi), 1);
        assert.equal(count(/<html\b/gi), 1);
        assert.equal(count(/<\/html>/gi), 1);
        assert.equal(count(/<title\b/gi), 1);
        assert.equal(count(/cdn\.tailwindcss\.com/gi), 1);
        assert.equal(count(/Material\+Symbols\+Outlined/gi), 1);
        assert.doesNotMatch(html, /<\/script>\s*<\/body>\s*<\/html>\s*<main>/i);
        assert.match(html, /<header[\s\S]*id="navbar"/);
        assert.match(html, /<nav[\s\S]*aria-label="Navegación principal"/);
        assert.match(html, /<main id="contenido-principal"/);
    });

    it('cierra la estructura del carrusel de testimonios', () => {
        const section = html.match(/<section[^>]*id="testimonios"[\s\S]*?<\/section>/);
        assert.ok(section, 'No se encontró la sección de testimonios');
        const openDivs = (section[0].match(/<div\b/g) || []).length;
        const closeDivs = (section[0].match(/<\/div>/g) || []).length;
        assert.equal(openDivs, closeDivs);
        assert.match(section[0], /id="testimonial-carousel"/);
        assert.match(section[0], /id="carousel-indicators"/);
        assert.match(section[0], /id="carousel-pause"/);
    });

    it('usa details/summary en el FAQ y no checkboxes ocultos', () => {
        assert.equal(count(/<details\b/gi), 2);
        assert.equal(count(/<summary\b/gi), 2);
        assert.doesNotMatch(html, /<input[^>]*type="checkbox"/i);
        assert.doesNotMatch(html, /class="hidden"[^>]*id="faq-/);
    });

    it('no deja enlaces muertos href="#"', () => {
        assert.equal(count(/href="#"/g), 0);
        assert.match(html, /href="#inicio"/);
        assert.match(html, /wa\.me\/5491154974154/);
    });

    it('agrega noopener noreferrer a todos los target="_blank"', () => {
        const blanks = html.match(/<a\b[^>]*target="_blank"[^>]*>/gi) || [];
        assert.ok(blanks.length > 0);
        blanks.forEach((tag) => {
            assert.match(tag, /rel="[^"]*noopener[^"]*noreferrer[^"]*"|rel="[^"]*noreferrer[^"]*noopener[^"]*"/);
        });
    });

    it('el iframe del mapa tiene title y los íconos decorativos están ocultos', () => {
        const iframes = tags('iframe');
        assert.equal(iframes.length, 1);
        assert.match(iframes[0], /title="Ubicación de Veterinaria Andrés Vaamonde en Google Maps"/);

        const icons = html.match(/<span\b[^>]*material-symbols-outlined[^>]*>/gi) || [];
        assert.ok(icons.length > 0);
        icons.forEach((icon) => {
            assert.match(icon, /aria-hidden="true"/);
        });
    });

    it('los botones o enlaces de solo ícono tienen aria-label', () => {
        const iconOnly = [
            /id="mobile-menu-btn"[^>]*aria-label="[^"]+"/,
            /id="share-page"[^>]*aria-label="[^"]+"/,
            /aria-label="Reservar turno por WhatsApp"/,
            /aria-label="Contactar por WhatsApp"/,
            /aria-label="Escribir por WhatsApp"/,
        ];
        iconOnly.forEach((pattern) => assert.match(html, pattern));
    });

    it('las imágenes existentes tienen alt, width y height', () => {
        const images = html.match(/<img\b[^>]*>/gi) || [];
        assert.ok(images.length >= 5);
        images.forEach((img) => {
            assert.match(img, /\balt="/);
            assert.match(img, /\bwidth="\d+"/);
            assert.match(img, /\bheight="\d+"/);
            const src = img.match(/\bsrc="([^"]+)"/);
            assert.ok(src, `Imagen sin src: ${img}`);
            const filePath = path.join(root, src[1].replace(/^\.\//, ''));
            assert.equal(fs.existsSync(filePath), true, `No existe ${src[1]}`);
        });
    });

    it('unifica teléfono, WhatsApp y horarios', () => {
        assert.doesNotMatch(html, /11-7369-8488/);
        assert.doesNotMatch(html, /15-5497-4154/);
        assert.doesNotMatch(html, /549111554974154/);
        assert.doesNotMatch(html, /Lunes - Miércoles/);
        assert.doesNotMatch(html, /Viernes - Sábados/);
        assert.doesNotMatch(html, /09:00 - 14:00/);

        const phoneDisplays = html.match(/11 5497-4154/g) || [];
        assert.ok(phoneDisplays.length >= 3);
        assert.match(html, /tel:\+5491154974154/);
        assert.match(html, /wa\.me\/5491154974154/);
        assert.match(html, /Lun - Sáb: 10-14hs/);
        assert.match(html, /Lunes a sábado/);
        assert.match(html, /16:00 - 19:00|16-19hs/);
    });

    it('incluye skip link, SEO y correcciones de contenido', () => {
        assert.match(html, /Saltar al contenido principal/);
        assert.match(html, /href="#contenido-principal"/);
        assert.match(html, /<main id="contenido-principal" tabindex="-1">/);
        assert.doesNotMatch(html, /<meta name="keywords"/);
        assert.match(html, /name="twitter:card"/);
        assert.match(html, /"@type": "VeterinaryCare"/);
        assert.match(html, /cada detalle/);
        assert.doesNotMatch(html, /cada detail/);
        assert.match(html, /© 2026/);
        assert.match(html, /rel="preconnect" href="https:\/\/fonts\.googleapis\.com"/);
        assert.match(html, /rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin/);
        assert.match(html, /loading="lazy"/);
        assert.doesNotMatch(html, /<h4\b/i);
        assert.match(html, /id="mobile-menu-btn"[^>]*aria-expanded="false"[^>]*aria-controls="mobile-menu"/);
    });

    it('el botón flotante de WhatsApp usa un verde con contraste suficiente', () => {
        const css = fs.readFileSync(path.join(root, 'assets/css/styles.css'), 'utf8');
        assert.match(html, /whatsapp-float/);
        assert.match(css, /#0e7a6d/i);
        assert.match(css, /#0b6358/i);
        assert.doesNotMatch(html, /#25D366/i);
    });

    it('el CSS respeta prefers-reduced-motion', () => {
        const css = fs.readFileSync(path.join(root, 'assets/css/styles.css'), 'utf8');
        assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
        assert.match(css, /scroll-behavior:\s*auto\s*!important/);
        assert.match(css, /\.animate-bounce/);
        assert.match(css, /animation:\s*none\s*!important/);
        assert.match(css, /transition-duration:\s*0\.01ms\s*!important/);
    });
});
