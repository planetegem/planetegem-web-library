import cssString from "./custom-select-element.css?inline";

const sheet = new CSSStyleSheet();
sheet.replaceSync(cssString);

// Prepare the html template to be used by the card
const template = document.createElement("template");
template.innerHTML = `
    <button type="button" class="trigger" aria-haspopup="listbox" aria-expanded="false">
        <span class="trigger-content">
            <slot name="selected"></slot>
        </span>
        <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M6 9l6 6 6-6"/>
        </svg>
      </button>

      <div class="dropdown" role="listbox">
        <slot></slot>
      </div>`;

export class CustomSelectElement extends HTMLElement {
    static formAssociated = true;
    static observedAttributes = ['placeholder'];

    constructor() {
        super();

        this._internals = this.attachInternals ? this.attachInternals() : null;
        this._open = false;
        this._selectedIndex = -1;
        this._options = [];

        // Attach (or identify) shadow root and css
        if (!this.shadowRoot) this.attachShadow({ mode: "open" });
        this.shadowRoot.adoptedStyleSheets = [sheet];

        // DOM
        this.shadowRoot.appendChild(template.content.cloneNode(true));
        this._trigger = this.shadowRoot.querySelector('.trigger');
        this._dropdown = this.shadowRoot.querySelector('.dropdown');
        this._slot = this.shadowRoot.querySelector('slot:not([name])');
        this._preview = this._clearSelectedPreview();

        // Event listeners
        // Close dropdown if clicking outside it
        document.addEventListener('click', (e) => {
            if (!this.contains(e.target)) this.close();
        });

        // Keyboard navigation
        this.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.close();
                this._trigger.focus();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (!this._open) return this.open();
                this._selectOption((this._selectedIndex + 1) % this._options.length, true);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (!this._open) return this.open();
                this._selectOption((this._selectedIndex - 1 + this._options.length) % this._options.length, true);
            }
        });

        // Toggle the dropdown
        this._trigger.addEventListener('click', () => this.toggle());

        // Detect changes to the slot
        this._slot.addEventListener('slotchange', () => this._setupOptions());
    }

    attributeChangedCallback(name) {
        if (name === 'placeholder' && this._selectedIndex === -1) {
            this._renderPlaceholder();
        }
    }

    // Main getter and setter for selected value
    get value() {
        return this._options[this._selectedIndex]?.dataset.value || '';
    }

    set value(val) {
        const idx = this._options.findIndex(opt => opt.dataset.value === val);
        if (idx !== -1) this._selectOption(idx, false);
    }

    // Getter and setter for a placeholder (if nothing was selected)
    get placeholder() {
        return this.getAttribute('placeholder') || '';
    }

    set placeholder(val) {
        if (val) {
            this.setAttribute('placeholder', val);
        } else {
            this.removeAttribute('placeholder');
        }
    }

    // Open and close methods
    toggle() {
        this._open ? this.close() : this.open();
    }

    open() {
        this._open = true;
        this.setAttribute('open', '');
        this._trigger.setAttribute('aria-expanded', 'true');
    }

    close() {
        this._open = false;
        this.removeAttribute('open');
        this._trigger.setAttribute('aria-expanded', 'false');
    }

    // Main select logic
    _clearSelectedPreview() {
        let preview = this.querySelector('[data-select-preview]');
        if (!preview) {
            preview = document.createElement('span');
            preview.slot = 'selected';
            preview.dataset.selectPreview = '';
            this.prepend(preview);
        }
        return preview;
    }

    _setupOptions() {
        this._options = this._slot
            .assignedElements()
            .filter((el) => el !== this._preview && el.getAttribute('slot') !== 'selected');

        this._options.forEach((opt, index) => {
            opt.setAttribute('role', 'option');
            opt.onclick = (e) => {
                e.stopPropagation();
                this._selectOption(index, true);
                this.close();
                this._trigger.focus();
            };
        });

        const defaultIndex = this._options.findIndex(opt => opt.hasAttribute('selected'));
        if (defaultIndex !== -1) {
            this._selectOption(defaultIndex, false);
        } else {
            this._selectedIndex = -1;
            this._renderPlaceholder();
            if (this._internals) {
                this._internals.setFormValue('');
            }
        }
    }
    
    _renderPlaceholder() {
        this._preview.dataset.placeholder = '';
        this._preview.textContent = this.placeholder;
    }

    _selectOption(index, emitEvent = true) {
        const selectedOpt = this._options[index];
        if (!selectedOpt) return;

        this._selectedIndex = index;
        this._options.forEach((opt, i) => {
            opt.setAttribute('aria-selected', i === index ? 'true' : 'false');
        });

        // Mirror into light DOM so external stylesheets apply to the preview
        this._preview.replaceChildren(
            ...Array.from(selectedOpt.childNodes, (node) => node.cloneNode(true))
        );

        if (this._internals) {
            this._internals.setFormValue(selectedOpt.dataset.value ?? '');
        }

        if (emitEvent) {
            this.dispatchEvent(new CustomEvent('change', {
                detail: { value: this.value },
                bubbles: true
            }));
        }
    }
}