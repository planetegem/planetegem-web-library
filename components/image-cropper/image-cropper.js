import cssString from "./image-cropper.css?inline";

const sheet = new CSSStyleSheet();
sheet.replaceSync(cssString);

// Prepare the html template to be used by the card
const template = document.createElement("template");
template.innerHTML = `
    <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="#000000"><path d="M5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H19q0.83,0 1.41,0.59T21,5V19q0,0.82-0.59,1.41T19,21H5Zm1-8.43l4-4l4,4l4-4l1,1V5H5v6.57l1,1ZM5,19H19V12.4l-1-1l-4,4l-4-4l-4,4l-1-1V19Zm0,0V12.4v2V11.58v-2V5v6.57V14.4V19Z"/></svg>
        <span>No image to crop</span>
    </div>
    <div class="image-cropper">
        <div class="crop-mask"></div>
        <img />
    </div>`

export default class ImageCropper extends HTMLElement {
    static observedAttributes = [
        "image-src",
        "zoom",
        "mask-width",
        "mask-height"
    ];

    constructor() {
        super();

        // Attach (or identify) shadow root and css
        if (!this.shadowRoot) this.attachShadow({ mode: "open" });
        this.shadowRoot.adoptedStyleSheets = [sheet];

        // DOM structure
        this.shadowRoot.appendChild(template.content.cloneNode(true));
        this.emptyState = this.shadowRoot.querySelector(".empty-state");
        this.container = this.shadowRoot.querySelector(".image-cropper");
        this.mask = this.shadowRoot.querySelector(".crop-mask");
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
        this._maskWidth = 0;
        this._maskHeight = 0;

        this.image.addEventListener("load", () => {
            // Reset to center only when a brand-new image loads
            this.centerX = 0;
            this.centerY = 0;
            this.setEmpty(false);
            this.resizeImage();
        });

        this.image.addEventListener("error", () => {
            this.setEmpty(true);
        });

        this.setupDragListeners();
        this.setEmpty(true);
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
        this.updateMaskSize();

        const hasImage = Boolean(this.image.complete && this.image.naturalWidth > 0);
        const hasSrcAttr = Boolean((this.getAttribute("image-src") || "").trim());

        if (hasImage) {
            this.setEmpty(false);
            this.resizeImage();
        } else if (!hasSrcAttr) {
            this.setEmpty(true);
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
                const src = (this.getAttribute("image-src") || "").trim();
                if (!src) {
                    this.image.removeAttribute("src");
                    this.renderWidth = 0;
                    this.renderHeight = 0;
                    this.setEmpty(true);
                } else {
                    this.image.src = src;
                }
                break;
            case "zoom":
                this.resizeImage();
                break;
            case "mask-width":
            case "mask-height":
                this.updateMaskSize();
                this.resizeImage();
                break;
        }
        this.announceOffsets();
    }

    // SETTERS AND GETTERS
    get imageSrc() {
        return this.getAttribute("image-src") || "";
    }

    set imageSrc(value) {
        const src = value ? String(value).trim() : "";
        if (src) {
            this.setAttribute("image-src", src);
        } else {
            this.removeAttribute("image-src");
        }
    }

    get zoom() {
        const val = parseFloat(this.getAttribute("zoom"));
        return isNaN(val) || val < 1 ? 1 : Math.min(val, 3);
    }

    set zoom(value) {
        const num = parseFloat(value);
        if (isNaN(num)) {
            this.removeAttribute("zoom");
        } else {
            const clamped = Math.max(1, Math.min(num, 3));
            this.setAttribute("zoom", String(clamped));
        }
    }

    get maskWidth() {
        const val = parseFloat(this.getAttribute("mask-width"));
        return !isNaN(val) && val > 0 ? val : (this.mask.offsetWidth || 100);
    }

    set maskWidth(value) {
        const num = parseFloat(value);
        if (!isNaN(num) && num > 0) {
            this.setAttribute("mask-width", String(num));
        } else {
            this.removeAttribute("mask-width");
        }
    }

    get maskHeight() {
        const val = parseFloat(this.getAttribute("mask-height"));
        return !isNaN(val) && val > 0 ? val : (this.mask.offsetHeight || 150);
    }

    set maskHeight(value) {
        const num = parseFloat(value);
        if (!isNaN(num) && num > 0) {
            this.setAttribute("mask-height", String(num));
        } else {
            this.removeAttribute("mask-height");
        }
    }

    // Manage UI shift to empty or not
    setEmpty(isEmpty) {
        this.emptyState.hidden = !isEmpty;
        this.container.hidden = isEmpty;
        this.toggleAttribute("empty", isEmpty);

        if (isEmpty) {
            this.isDragging = false;
        }
    }

    // Set the size of the crop mask
    updateMaskSize() {
        const width = parseFloat(this.getAttribute("mask-width"));
        const height = parseFloat(this.getAttribute("mask-height"));

        this.mask.style.width = !isNaN(width) && width > 0 ? `${width}px` : "";
        this.mask.style.height = !isNaN(height) && height > 0 ? `${height}px` : "";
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

    resizeImage() {
        // Calculate cover dimensions
        this._maskWidth = this.mask.offsetWidth || 100;
        this._maskHeight = this.mask.offsetHeight || 150;
        const { naturalWidth, naturalHeight } = this.image;

        if (!naturalWidth || !naturalHeight) return;
        const previewRatio = this._maskWidth / this._maskHeight;
        const imageRatio = naturalWidth / naturalHeight;

        let baseWidth, baseHeight;

        if (imageRatio > previewRatio) {
            // Image is wider than preview
            baseHeight = this._maskHeight;
            baseWidth = this._maskHeight * imageRatio;
        } else {
            // Image is taller than preview
            baseWidth = this._maskWidth;
            baseHeight = this._maskWidth / imageRatio;
        }

        // Apply zoom factor
        const zoom = this.zoom;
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
        const maxOffsetX = (this.renderWidth - this._maskWidth) / 2;
        const maxOffsetY = (this.renderHeight - this._maskHeight) / 2;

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
        if (!this._maskWidth || !this._maskHeight)
            return [0, 0, 0, 0];

        return [
            ((this.renderWidth / 2) - (this.maskWidth / 2) - this.centerX) / this.maskWidth,
            ((this.renderHeight / 2) - (this.maskHeight / 2) - this.centerY) / this.maskHeight,
            ((this.renderWidth / 2) - (this.maskWidth / 2) + this.centerX) / this.maskWidth,
            ((this.renderHeight / 2) - (this.maskHeight / 2) + this.centerY) / this.maskHeight
        ]
    }

    set offsets(value) {
        if (!Array.isArray(value) || value.length !== 4) {
            console.warn("offsets must be an array of 4 numbers: [left, top, right, bottom]");
            return;
        }

        const [left, top, right, bottom] = value.map(Number);
        if ([left, top, right, bottom].some(Number.isNaN)) {
            console.warn("offsets values must all be valid numbers");
            return;
        }

        const maskWidth = this._maskWidth || this.maskWidth;
        const maskHeight = this._maskHeight || this.maskHeight;

        // 1. Restore center position from the difference between opposite sides
        this.centerX = ((right - left) / 2) * maskWidth;
        this.centerY = ((bottom - top) / 2) * maskHeight;

        // 2. Determine zoom using the constrained axis (smaller total span)
        const { naturalWidth, naturalHeight } = this.image;
        let nextZoom;

        if (naturalWidth && naturalHeight && maskWidth && maskHeight) {
            const previewRatio = maskWidth / maskHeight;
            const imageRatio = naturalWidth / naturalHeight;
            nextZoom = imageRatio > previewRatio
                ? 1 + top + bottom
                : 1 + left + right;
        } else {
            // Fallback before image finishes loading
            nextZoom = Math.min(1 + left + right, 1 + top + bottom);
        }

        // 3. Apply zoom
        this.zoom = nextZoom;

        // 4. Announce that zoom was calculated
        this.dispatchEvent(new CustomEvent("calculated-zoom", {
            detail: {
                zoom: this.zoom,
            },
            bubbles: true,
            composed: true
        }));

        // Replace and announce manually
        this.placeImage();
        this.announceOffsets();
    }
}