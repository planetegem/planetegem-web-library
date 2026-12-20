import cssString from "./horizontal-slider.css?inline";

const sheet = new CSSStyleSheet();
sheet.replaceSync(cssString);

const template = document.createElement("template");
template.innerHTML = `
    <div class="slider-container">
        <label for="slider"><slot></slot></label>
        <input id="slider" type="range">
        <span></span>
    </div>`;

export default class HorizontalSlider extends HTMLElement {
    static observedAttributes = [
        "min",
        "max",
        "step",
        "value",
        "disabled"
    ];

    constructor() {
        super();
        this._formatter = null;

        // Attach (or identify) shadow root and css
        if (!this.shadowRoot) this.attachShadow({ mode: "open" });
        this.shadowRoot.adoptedStyleSheets = [sheet];

        // Set up DOM structure
        this.shadowRoot.appendChild(template.content.cloneNode(true));

        this.input = this.shadowRoot.querySelector("input");
        this.result = this.shadowRoot.querySelector("span");

        this.input.addEventListener("input", () => {
            if (this.disabled) return;

            this.updateUIState();
            this.emitSlide();
        });
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (oldValue === newValue) return;

        if (name === "disabled") {
            this.input.disabled = newValue !== null;
            return;
        }

        this.input[name] = newValue;
        this.updateUIState();
    }

    connectedCallback() {
        this.input.min = this.getAttribute("min") ?? 0;
        this.input.max = this.getAttribute("max") ?? 100;
        this.input.step = this.getAttribute("step") ?? 1;
        this.input.value = this.getAttribute("value") ?? 50;
        this.input.disabled = this.hasAttribute("disabled");

        this.updateUIState();
    }

    // Getters and setters
    // 1. Base props
    get value() {
        return this.input ? this.input.valueAsNumber : parseFloat(this.getAttribute("value") ?? 50);
    }

    set value(val) {
        this.setAttribute("value", val);
    }
    get min() {
        return this.input ? parseFloat(this.input.min) : parseFloat(this.getAttribute("min") ?? 0);
    }

    set min(val) {
        this.setAttribute("min", val);
    }

    get max() {
        return this.input ? parseFloat(this.input.max) : parseFloat(this.getAttribute("max") ?? 100);
    }

    set max(val) {
        this.setAttribute("max", val);
    }

    get step() {
        return this.input ? parseFloat(this.input.step) : parseFloat(this.getAttribute("step") ?? 1);
    }

    set step(val) {
        this.setAttribute("step", val);
    }


    // 2. Custom formatter (allows formatting the result to a string)
    set formatter(fn) {
        this._formatter = typeof fn === "function" ? fn : null;
        this.updateUIState();
    }

    // 3. Allow disabling the slider
    get disabled() {
        return this.hasAttribute("disabled");
    }

    set disabled(val) {
        this.toggleAttribute("disabled", Boolean(val));
    }

    // UI handlers
    updateUIState() {
        const min = parseFloat(this.input.min);
        const max = parseFloat(this.input.max);
        const val = this.input.valueAsNumber;

        const percent = max === min ? 0 : ((val - min) / (max - min)) * 100;
        this.input.style.setProperty("--range-value", `${percent}%`);
        this.result.textContent = this._formatter ? String(this._formatter(val)) : String(val);
    }

    // Event emission
    emitSlide() {
        const val = this.input.valueAsNumber;
        this.dispatchEvent(new CustomEvent("slide", {
            detail: {
                value: val,
            },
            bubbles: true,
            composed: true
        }));
    }

}