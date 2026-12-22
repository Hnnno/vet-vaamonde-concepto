'use strict';

class FakeClassList {
    constructor(element) {
        this.element = element;
    }

    _tokens() {
        return new Set(
            String(this.element.className || '')
                .split(/\s+/)
                .filter(Boolean)
        );
    }

    _write(tokens) {
        this.element.className = [...tokens].join(' ');
    }

    add(...names) {
        const tokens = this._tokens();
        names.forEach((name) => tokens.add(name));
        this._write(tokens);
    }

    remove(...names) {
        const tokens = this._tokens();
        names.forEach((name) => tokens.delete(name));
        this._write(tokens);
    }

    contains(name) {
        return this._tokens().has(name);
    }

    toggle(name, force) {
        const has = this.contains(name);
        const shouldHave = force === undefined ? !has : Boolean(force);
        if (shouldHave) this.add(name);
        else this.remove(name);
        return shouldHave;
    }
}

class FakeElement {
    constructor(tagName, ownerDocument) {
        this.tagName = String(tagName).toUpperCase();
        this.ownerDocument = ownerDocument;
        this.children = [];
        this.parentNode = null;
        this.attributes = new Map();
        this.className = '';
        this.id = '';
        this.textContent = '';
        this.type = '';
        this.disabled = false;
        this._listeners = new Map();
        this.classList = new FakeClassList(this);
    }

    get firstChild() {
        return this.children[0] || null;
    }

    setAttribute(name, value) {
        const stringValue = String(value);
        this.attributes.set(name, stringValue);
        if (name === 'id') this.id = stringValue;
        if (name === 'class') this.className = stringValue;
        if (name === 'type') this.type = stringValue;
        if (name === 'disabled') this.disabled = true;
    }

    getAttribute(name) {
        if (name === 'id' && this.id) return this.id;
        if (name === 'class') return this.className;
        return this.attributes.has(name) ? this.attributes.get(name) : null;
    }

    hasAttribute(name) {
        if (name === 'id') return Boolean(this.id);
        if (name === 'class') return Boolean(this.className);
        return this.attributes.has(name);
    }

    removeAttribute(name) {
        this.attributes.delete(name);
        if (name === 'disabled') this.disabled = false;
    }

    appendChild(child) {
        if (child.parentNode) child.parentNode.removeChild(child);
        child.parentNode = this;
        this.children.push(child);
        return child;
    }

    removeChild(child) {
        this.children = this.children.filter((node) => node !== child);
        child.parentNode = null;
        return child;
    }

    replaceChildren(...nodes) {
        this.children.forEach((child) => {
            child.parentNode = null;
        });
        this.children = [];
        nodes.forEach((node) => this.appendChild(node));
    }

    contains(node) {
        if (!node) return false;
        if (node === this) return true;
        return this.children.some((child) => child.contains(node));
    }

    addEventListener(type, listener) {
        if (!this._listeners.has(type)) this._listeners.set(type, []);
        this._listeners.get(type).push(listener);
    }

    dispatchEvent(event) {
        event.target = event.target || this;
        event.currentTarget = this;
        const listeners = this._listeners.get(event.type) || [];
        listeners.forEach((listener) => listener.call(this, event));
        return true;
    }

    click() {
        this.dispatchEvent({ type: 'click', preventDefault() {} });
    }

    focus() {
        this.ownerDocument.activeElement = this;
        this.dispatchEvent({ type: 'focusin', relatedTarget: null });
        let parent = this.parentNode;
        while (parent) {
            parent.dispatchEvent({ type: 'focusin', relatedTarget: null, target: this });
            parent = parent.parentNode;
        }
    }

    querySelector(selector) {
        return this.querySelectorAll(selector)[0] || null;
    }

    querySelectorAll(selector) {
        const matches = [];
        const visit = (node, fromScope) => {
            node.children.forEach((child) => {
                if (matchesSelector(child, selector, fromScope ? node : this)) {
                    matches.push(child);
                }
                visit(child, false);
            });
        };

        if (selector.startsWith(':scope > ')) {
            const childSelector = selector.slice(':scope > '.length);
            this.children.forEach((child) => {
                if (matchesSelector(child, childSelector, this)) matches.push(child);
            });
            return matches;
        }

        visit(this, true);
        return matches;
    }
}

function matchesSelector(element, selector) {
    if (selector.startsWith('.')) {
        return element.classList.contains(selector.slice(1));
    }
    if (selector.startsWith('#')) {
        return element.id === selector.slice(1);
    }
    return element.tagName.toLowerCase() === selector.toLowerCase();
}

class FakeMediaQuery {
    constructor(query, matches) {
        this.media = query;
        this.matches = matches;
        this._listeners = [];
    }

    addEventListener(type, listener) {
        if (type === 'change') this._listeners.push(listener);
    }

    addListener(listener) {
        this._listeners.push(listener);
    }

    setMatches(matches) {
        this.matches = matches;
        const event = { matches, media: this.media };
        this._listeners.forEach((listener) => listener(event));
    }
}

function createFakeDom() {
    const document = {
        title: 'Veterinaria Andrés Vaamonde - Cuidado Experto y Humano',
        readyState: 'complete',
        activeElement: null,
        _listeners: new Map(),
        body: null,
        createElement(tagName) {
            return new FakeElement(tagName, document);
        },
        getElementById(id) {
            const visit = (node) => {
                if (!node) return null;
                if (node.id === id) return node;
                for (const child of node.children || []) {
                    const found = visit(child);
                    if (found) return found;
                }
                return null;
            };
            return visit(document.body);
        },
        addEventListener(type, listener) {
            if (!document._listeners.has(type)) document._listeners.set(type, []);
            document._listeners.get(type).push(listener);
        },
        dispatchEvent(event) {
            const listeners = document._listeners.get(event.type) || [];
            listeners.forEach((listener) => listener(event));
            return true;
        },
        querySelectorAll(selector) {
            return document.body.querySelectorAll(selector);
        },
    };

    document.body = document.createElement('body');

    const media = {
        '(min-width: 768px)': new FakeMediaQuery('(min-width: 768px)', false),
        '(prefers-reduced-motion: reduce)': new FakeMediaQuery('(prefers-reduced-motion: reduce)', false),
    };

    const window = {
        scrollY: 0,
        location: { href: 'https://example.test/' },
        navigator: {
            share: null,
            clipboard: {
                writeText: async () => {},
            },
        },
        matchMedia(query) {
            if (!media[query]) media[query] = new FakeMediaQuery(query, false);
            return media[query];
        },
        setInterval: (...args) => setInterval(...args),
        clearInterval: (...args) => clearInterval(...args),
        addEventListener() {},
        _media: media,
    };

    return { window, document, media };
}

function el(document, tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([key, value]) => {
        if (key === 'className') node.className = value;
        else if (key === 'id') {
            node.id = value;
            node.setAttribute('id', value);
        } else if (key === 'textContent') node.textContent = value;
        else node.setAttribute(key, value);
    });
    children.forEach((child) => node.appendChild(child));
    return node;
}

module.exports = { createFakeDom, el, FakeElement };
