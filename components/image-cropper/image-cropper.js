import cssString from "./image-cropper.css?inline";

const sheet = new CSSStyleSheet();
sheet.replaceSync(cssString);

// Prepare the html template to be used by the card
const template = document.createElement("template");
template.innerHTML = `
    <div class="image-offsetter">
        <div class="card-preview"></div>
        <img loading="lazy" />
    </div>`

export class ImageCropper extends HTMLElement {
    static observedAttributes = [
        "image-src", "zoom"
    ];

    constructor() {
        super();

        // Attach (or identify) shadow root and css
        if (!this.shadowRoot) this.attachShadow({ mode: "open" });
        this.shadowRoot.adoptedStyleSheets = [sheet];

        // DOM structure
        this.shadowRoot.appendChild(template.content.cloneNode(true));
        this.container = this.shadowRoot.querySelector(".image-offsetter");
        this.preview = this.shadowRoot.querySelector(".card-preview");
        this.image = this.shadowRoot.querySelector("img");

        // STATE VARIABLES
        this.isDragging = false;

        // Mouse/pointer coordinates when drag starts
        this.startPointerX = 0;
        this.startPointerY = 0;

        // Image center offset when drag starts
        this.startCenterX = 0;
        this.startCenterY = 0;

        // Current coords of the center of the image relative to the center of the container
        this.centerX = 0;
        this.centerY = 0;

        // Width and height the image is rendered at
        this.renderWidth = 0;
        this.renderHeight = 0;

        this.image.addEventListener("load", () => {
            // Reset to center only when a brand-new image loads
            this.centerX = 0;
            this.centerY = 0;
            this.resizeImage();
        });

        this.setupDragListeners();
    }

    // Add event listeners to handle drag & drop mechanics
    setupDragListeners() {
        // 1. Mouse / touch down => record starting pointer and starting image center
        this.container.addEventListener("pointerdown", (e) => {
            e.preventDefault();

            this.isDragging = true;
            this.startPointerX = e.clientX;
            this.startPointerY = e.clientY;
            this.startCenterX = this.centerX;
            this.startCenterY = this.centerY;

            this.container.setPointerCapture(e.pointerId);
        });

        // 2. Mouse / touch move => apply pointer delta to starting image center
        this.container.addEventListener("pointermove", (e) => {
            if (!this.isDragging) return;

            this.centerX = this.startCenterX + (e.clientX - this.startPointerX);
            this.centerY = this.startCenterY + (e.clientY - this.startPointerY);
            this.placeImage();
        });

        // 3. Release => stop dragging
        const stopDrag = (e) => {
            if (this.isDragging) {
                this.isDragging = false;
                this.announceOffsets();

                try {
                    this.container.releasePointerCapture(e.pointerId);
                } catch (err) {
                    console.warn(`Error while stopping drag: ${err}.`);
                }
            }
        };

        this.container.addEventListener("pointerup", stopDrag);
        this.container.addEventListener("pointercancel", stopDrag);
    }

    // Handle cached images that may already be complete before listener attached
    connectedCallback() {
        if (this.image.complete && this.image.naturalWidth > 0) {
            this.resizeImage();
        }
    }
    disconnectedCallback() {
        this.isDragging = false;
    }

    // Attribute handlers
    attributeChangedCallback(name, oldValue, newValue) {
        // Return early if nothing changed
        if (oldValue === newValue) return;

        switch (name) {
            case "image-src":
                this.image.src = this.getAttribute("image-src") || "";
                break;
            case "zoom":
                this.resizeImage();
                break;
        }
        this.announceOffsets();
    }

    // Allow other elements to listen for changes in cropping
    announceOffsets() {
        this.dispatchEvent(new CustomEvent("crop-change", {
            detail: {
                image: this.image.src,
                offsets: this.offsets
            },
            bubbles: true,
            composed: true
        }));
    }

    getZoom() {
        const val = parseFloat(this.getAttribute("zoom"));
        return isNaN(val) || val < 1 ? 1 : Math.min(val, 3);
    }

    resizeImage() {
        // Calculate cover dimensions
        this.previewWidth = this.preview.offsetWidth || 100;
        this.previewHeight = this.preview.offsetHeight || 150;
        const { naturalWidth, naturalHeight } = this.image;

        if (!naturalWidth || !naturalHeight) return;
        const previewRatio = this.previewWidth / this.previewHeight;
        const imageRatio = naturalWidth / naturalHeight;

        let baseWidth, baseHeight;

        if (imageRatio > previewRatio) {
            // Image is wider than preview
            baseHeight = this.previewHeight;
            baseWidth = this.previewHeight * imageRatio;
        } else {
            // Image is taller than preview
            baseWidth = this.previewWidth;
            baseHeight = this.previewWidth / imageRatio;
        }

        // Apply zoom factor
        const zoom = this.getZoom();
        this.renderWidth = baseWidth * zoom;
        this.renderHeight = baseHeight * zoom;

        // Apply the size
        this.image.style.width = `${this.renderWidth}px`;
        this.image.style.height = `${this.renderHeight}px`;

        this.placeImage();
        this.announceOffsets();
    }

    placeImage() {
        const containerWidth = this.container.clientWidth || 300;
        const containerHeight = this.container.clientHeight || 300;

        const containerCenterX = containerWidth / 2;
        const containerCenterY = containerHeight / 2;

        // Calculate clamping bounds relative to the center (0,0)
        const maxOffsetX = (this.renderWidth - this.previewWidth) / 2;
        const maxOffsetY = (this.renderHeight - this.previewHeight) / 2;

        // Clamp the current offset so preview remains covered
        this.centerX = Math.max(-maxOffsetX, Math.min(maxOffsetX, this.centerX));
        this.centerY = Math.max(-maxOffsetY, Math.min(maxOffsetY, this.centerY));

        // Convert center-relative coords to CSS left and top
        const imageLeft = containerCenterX - (this.renderWidth / 2) + this.centerX;
        const imageTop = containerCenterY - (this.renderHeight / 2) + this.centerY;

        this.image.style.left = `${imageLeft}px`;
        this.image.style.top = `${imageTop}px`;
    }

    // Returns offsets in % (relative to size of preview)
    // So preview height * (1 + top offset + bottom offset) = image height 
    get offsets() {
        if (!this.previewWidth || !this.previewHeight)
            return [0, 0, 0, 0];

        return [
            ((this.renderWidth / 2) - (this.previewWidth / 2) - this.centerX) / this.previewWidth,
            ((this.renderHeight / 2) - (this.previewHeight / 2) - this.centerY) / this.previewHeight,
            ((this.renderWidth / 2) - (this.previewWidth / 2) + this.centerX) / this.previewWidth,
            ((this.renderHeight / 2) - (this.previewHeight / 2) + this.centerY) / this.previewHeight
        ]
    }

}