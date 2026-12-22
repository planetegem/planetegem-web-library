import cssString from "./flippable-card.css?inline";

const sheet = new CSSStyleSheet();
sheet.replaceSync(cssString);

// Prepare the html template to be used by the card
const template = document.createElement("template");
template.innerHTML = `
    <div class="card">
        <figure class="card-face front">
            <img loading="lazy" alt="Front of the card">
        </figure>
        <figure class="card-face back">
            <img loading="lazy" alt="Back of the card">
        </figure>
    </div>`

export class FlippableCard extends HTMLElement {
    static observedAttributes = [
        "front-src",
        "front-alt",
        "back-src",
        "back-alt",
        "width",
        "height",
        "offset",
        "flipped"
    ];

    constructor() {
        super();

        // Attach (or identify) shadow root and css
        if (!this.shadowRoot) this.attachShadow({ mode: "open" });
        this.shadowRoot.adoptedStyleSheets = [sheet];

        // Build DOM structure
        this.shadowRoot.appendChild(template.content.cloneNode(true));
        this.content = this.shadowRoot.querySelector(".card");
        this.frontFace = this.shadowRoot.querySelector(".front img");
        this.backFace = this.shadowRoot.querySelector(".back img");

        this.addEventListener("click", () => {
            this.toggleAttribute("flipped");
        });
    }

    connectedCallback() {
        // Make sure that the element has an explicit width and height on connection
        if (!this.hasAttribute("width")) this.style.width = "100px";
        if (!this.hasAttribute("height")) this.style.height = "150px";
    }

    attributeChangedCallback(name, oldValue, newValue) {
        // Return early if nothing changed
        if (oldValue === newValue) return;

        switch (name) {
            case "front-src":
                this.frontFace.src = this.getAttribute("front-src") || "";
                break;
            case "front-alt":
                this.frontFace.alt = this.getAttribute("front-alt") || "Front of the card";
                break;
            case "back-src":
                this.backFace.src = this.getAttribute("back-src") || "";
                break;
            case "back-alt":
                this.backFace.alt = this.getAttribute("back-alt") || "Back of the card";
                break;
            case "width":
            case "height":
            case "offset":
                this.updateDimensions();
                break;
            case "flipped":
                this.playFlipAnimation(newValue !== null);
                break;
        }
    }

    playFlipAnimation(toFlipped) {
        const figure = this.content;

        figure.animate([
            { transform: toFlipped ? 'rotateY(0deg) scale(1)' : 'rotateY(180deg) scale(1)' },
            { transform: 'rotateY(90deg) scale(1.12)' },
            { transform: toFlipped ? 'rotateY(180deg) scale(1)' : 'rotateY(0deg) scale(1)' }
        ], {
            duration: 600,
            easing: 'cubic-bezier(0.4, 0.2, 0.2, 1)',
            fill: 'forwards'
        });
    }

    parseOffset(rawOffset) {
        const defaultVal = 0;
        if (!rawOffset) return { left: defaultVal, top: defaultVal, right: defaultVal, bottom: defaultVal };

        const parts = rawOffset.trim().split(/[\s,]+/).map(val => {
            const num = parseFloat(val) || 0;
            return num;
        });

        let left, top, right, bottom;

        switch (parts.length) {
            case 1:
                // 1 offset: applied everywhere
                left = top = right = bottom = parts[0];
                break;
            case 2:
                // 2 offsets: [horizontal, vertical]
                left = right = parts[0];
                top = bottom = parts[1];
                break;
            case 4:
                // 4 offsets: [left, top, right, bottom]
                [left, top, right, bottom] = parts;
                break;
            default:
                // Fallback for 3 or invalid lengths
                left = top = right = bottom = parts[0] || defaultVal;
                break;
        }
        return { left, top, right, bottom };
    }

    updateDimensions() {
        const cardWidth = this.getAttribute("width") || "100";
        const cardHeight = this.getAttribute("height") || "150";
        const { left, top, right, bottom } = this.parseOffset(this.getAttribute('offset'));

        this.style.width = cardWidth + "px";
        this.style.height = cardHeight + "px";

        this.frontFace.width = (1 + left * 0.01 + right * 0.01) * cardWidth;
        this.frontFace.height = (1 + top * 0.01 + bottom * 0.01) * cardHeight;
        this.frontFace.style.left = `-${left}%`;
        this.frontFace.style.top = `-${top}%`;
    }

    // GETTERS AND SETTERS
    get frontSrc() {
        return this.getAttribute("front-src") || "";
    }

    set frontSrc(value) {
        if (value === null || value === undefined) {
            this.removeAttribute("front-src");
        } else {
            this.setAttribute("front-src", value);
        }
    }

    get offset() {
        const { left, top, right, bottom } = this.parseOffset(this.getAttribute("offset"));
        return [left, top, right, bottom];
    }

    set offset(value) {
        if (Array.isArray(value)) {
            this.setAttribute("offset", value.join(" "));
        } else if (value === null || value === undefined) {
            this.removeAttribute("offset");
        } else {
            // Fallback in case someone passes a string or single number
            this.setAttribute("offset", String(value));
        }
    }
}