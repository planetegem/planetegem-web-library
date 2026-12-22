import cssString from "./floating-tooltip.css?inline";

const sheet = new CSSStyleSheet();
sheet.replaceSync(cssString);

// Prepare the html template to be used by the card
const template = document.createElement("template");
template.innerHTML = `
    <button type="button">
        <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#000000"><path d="M440-280h80v-240h-80v240Zm68.5-331.5Q520-623 520-640t-11.5-28.5Q497-680 480-680t-28.5 11.5Q440-657 440-640t11.5 28.5Q463-600 480-600t28.5-11.5ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/></svg>
    </button>
    <div class="tooltip-container" popover="manual">
        <div class="tooltip-content">
            <slot></slot>
        </div>
    </div>`;

export default class FloatingTooltip extends HTMLElement {
    #hideTimeout = null;

    constructor() {
        super();

        // Attach (or identify) shadow root and css
        if (!this.shadowRoot) this.attachShadow({ mode: "open" });
        this.shadowRoot.adoptedStyleSheets = [sheet];

        // Build DOM structure
        this.shadowRoot.appendChild(template.content.cloneNode(true));
        this.icon = this.shadowRoot.querySelector("svg");

        this.trigger = this.shadowRoot.querySelector("button");
        this.popoverEl = this.shadowRoot.querySelector('[popover="manual"]');
        this.contentEl = this.shadowRoot.querySelector(".tooltip-content");

        // Event binders
        this.handleShow = () => this.show();
        this.handleScheduleHide = () => this.scheduleHide();
        this.handleCancelHide = () => this.cancelHide();
        this.handleViewportChange = () => {
            if (this.popoverEl.matches(":popover-open")) {
                this.positionTooltip();
            }
        };
        this.handleKeyDown = (event) => {
            if (event.key === "Escape") {
                this.hide();
                this.trigger.focus();
            }
        };
    }

    // Add event listeners when attaching component to the DOM
    connectedCallback() {
        this.trigger.addEventListener("pointerenter", this.handleShow);
        this.trigger.addEventListener("focus", this.handleShow);
        this.trigger.addEventListener("pointerleave", this.handleScheduleHide);
        this.trigger.addEventListener("blur", this.handleScheduleHide);
        this.trigger.addEventListener("keydown", this.handleKeyDown);

        this.popoverEl.addEventListener("pointerenter", this.handleCancelHide);
        this.popoverEl.addEventListener("pointerleave", this.handleScheduleHide);
        this.popoverEl.addEventListener("keydown", this.handleKeyDown);

        window.addEventListener("resize", this.handleViewportChange);
        window.addEventListener("scroll", this.handleViewportChange, true);
    }

    // Remove event listeners when detaching from DOM
    disconnectedCallback() {
        this.cancelHide();
        this.hide();

        this.trigger.removeEventListener("pointerenter", this.handleShow);
        this.trigger.removeEventListener("focus", this.handleShow);
        this.trigger.removeEventListener("pointerleave", this.handleScheduleHide);
        this.trigger.removeEventListener("blur", this.handleScheduleHide);
        this.trigger.removeEventListener("keydown", this.handleKeyDown);

        this.popoverEl.removeEventListener("pointerenter", this.handleCancelHide);
        this.popoverEl.removeEventListener("pointerleave", this.handleScheduleHide);
        this.popoverEl.removeEventListener("keydown", this.handleKeyDown);

        window.removeEventListener("resize", this.handleViewportChange);
        window.removeEventListener("scroll", this.handleViewportChange, true);
    }

    // Position tooltip relative to the icon
    positionTooltip() {
        const rect = this.trigger.getBoundingClientRect();
        const gap = 8;

        // Position above/aligned to the right edge of the trigger inside the top layer.
        this.popoverEl.style.top = `${Math.max(gap, rect.top)}px`;
        this.popoverEl.style.right = `${Math.max(gap, window.innerWidth - rect.right)}px`;
        this.popoverEl.style.left = "auto";
    }
    show() {
        this.cancelHide();
        if (!this.popoverEl.matches(":popover-open")) {
            this.popoverEl.showPopover();
        }
        this.positionTooltip();
    }

    hide() {
        this.cancelHide();
        if (this.popoverEl.matches(":popover-open")) {
            this.popoverEl.hidePopover();
        }
    }

    scheduleHide(delay = 120) {
        this.cancelHide();
        this.#hideTimeout = window.setTimeout(() => {
            if (
                !this.trigger.matches(":hover") &&
                !this.popoverEl.matches(":hover") &&
                !this.shadowRoot.activeElement
            ) {
                this.hide();
            }
        }, delay);
    }

    cancelHide() {
        if (this.#hideTimeout !== null) {
            clearTimeout(this.#hideTimeout);
            this.#hideTimeout = null;
        }
    }

}