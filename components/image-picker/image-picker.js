import cssString from "./image-picker.css?inline";
const sheet = new CSSStyleSheet();
sheet.replaceSync(cssString);

const template = document.createElement("template");
template.innerHTML = `
    <button class="open-picker" type="button">
        <span>Select Image</span>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="#000000"><path d="M6,17H18l-3.07-4.1q-0.28-0.05-0.56-0.13T13.8,12.6L11.25,16L9,13L6,17ZM5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3h5q0,0.45 0,0.95T10,5H5V19H19V13.68l2,2V19q0,0.82-0.59,1.41T19,21H5Zm7-9Zm9.55,1.4l-3.1-3.1q-0.52,0.35-1.13,0.53Q16.73,11 16.05,11Q14.2,11 12.9,9.69T11.6,6.5t1.31-3.19T16.1,2t3.19,1.31T20.6,6.5q0,0.68-0.2,1.3q-0.2,0.62-0.5,1.15L22.95,12l-1.4,1.4ZM16.1,9q1.05,0 1.77-0.73T18.6,6.5T17.88,4.72T16.1,4T14.33,4.72T13.6,6.5t0.72,1.77T16.1,9Z"/></svg>
    </button>
    <div class="selection-summary" hidden></div>
    <dialog class="image-picker-dialog">
        <form method="dialog" class="x-button" aria-label="Close">
            <button>X</button>
        </form>
        <header>
            <p>Image Picker</p>
        </header>
        <label for="image-file-input" class="file-input-container">
            <span class="file-input-feedback">Upload a file</span>
            <input type="file" accept="image/*" id="image-file-input">
        </label>
        <p>OR</p>
        <label for="image-url-input" class="url-input-container">
            <input type="url" class="url-input" id="image-url-input" placeholder="Enter a URL...">
        </label>
        <div role="separator" class="image-picker-separator"></div>
        <figure class="image-picker-preview">
        </figure>
        <button class="confirm-button" type="button" disabled>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="#000000"><path d="M10.6,16.6l7.05-7.05l-1.4-1.4L10.6,13.8L7.75,10.95l-1.4,1.4L10.6,16.6ZM12,22q-2.07,0-3.9-0.79q-1.82-0.79-3.17-2.14Q3.58,17.73 2.79,15.9T2,12Q2,9.92 2.79,8.1Q3.58,6.27 4.93,4.93Q6.28,3.57 8.1,2.79Q9.93,2 12,2t3.9,0.79t3.17,2.14q1.35,1.35 2.14,3.17Q22,9.92 22,12t-0.79,3.9t-2.14,3.17q-1.35,1.35-3.17,2.14T12,22Zm0-2q3.35,0 5.68-2.32T20,12T17.68,6.32T12,4T6.33,6.32T4,12t2.33,5.68T12,20Zm0-8Z"/></svg>
            <span>Confirm Selection</span>
        </button>
    </dialog>`;

const previewTemplate = document.createElement("template");
previewTemplate.innerHTML = `
    <div class="placeholder">
        <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#000000"><path d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm0-80h560v-560H200v560Zm40-80h480L570-480 450-320l-90-120-120 160Zm-40 80v-560 560Z"/></svg>
        <span>No image selected</span>
    </div>`;

const errorTemplate = document.createElement("template");
errorTemplate.innerHTML = `
    <div class="placeholder">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="#000000"><path d="M5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H19q0.83,0 1.41,0.59T21,5V19q0,0.82-0.59,1.41T19,21H5Zm1-8.43l4-4l4,4l4-4l1,1V5H5v6.57l1,1ZM5,19H19V12.4l-1-1l-4,4l-4-4l-4,4l-1-1V19Zm0,0V12.4v2V11.58v-2V5v6.57V14.4V19Z"/></svg>
        <span>Error loading your image</span>
    </div>`;

const loadingTemplate = document.createElement("template");
loadingTemplate.innerHTML = `
    <div class="placeholder">
        <div class="spinner">
        </div>
    </div>`;

export default class ImagePicker extends HTMLElement {
    constructor() {
        super();

        // Create shadow root
        this.attachShadow({ mode: "open" });
        this.shadowRoot.adoptedStyleSheets = [sheet];
        this.shadowRoot.appendChild(template.content.cloneNode(true));

        // State and input handlers
        this.selectedType = null;
        this.selection = null;
        this.internalUrl = null;
        this.objectUrl = null;
        this.urlDebounceTimer = null;
        this.loadVersion = 0;

        // DOM handlers
        this.openButton = this.shadowRoot.querySelector("button.open-picker");
        this.openButtonLabel = this.openButton.querySelector("span");
        this.summary = this.shadowRoot.querySelector(".selection-summary");
        this.modal = this.shadowRoot.querySelector("dialog");
        this.openButton.addEventListener("click", () => {
            this.modal.showModal();
        });
        this.fileInputContainer = this.modal.querySelector(".file-input-container");
        this.fileInputFeedback = this.fileInputContainer.querySelector(".file-input-feedback");
        this.urlInputContainer = this.modal.querySelector(".url-input-container");
        this.previewFigure = this.modal.querySelector("figure.image-picker-preview");
        this.confirmButton = this.modal.querySelector(".confirm-button");

        // Confirm button logic
        this.confirmButton.addEventListener("click", (e) => {
            if (this.confirmButton.disabled || this.selection === null) return;

            this.dispatchEvent(new CustomEvent("confirm", {
                detail: {
                    type: this.selectedType,
                    selection: this.selection
                },
                bubbles: true,
                composed: true,
            }));
            this.updateSummary();
            this.modal.close();
        });

        // Input event listeners
        const fileInput = this.modal.querySelector("#image-file-input");
        const urlInput = this.modal.querySelector("#image-url-input");

        fileInput.addEventListener("change", (e) => {
            const file = e.target.files?.[0];

            this.clearDebounce();

            if (!file) return;

            // Clear the opther input
            urlInput.value = "";

            // Apply selection
            this.selectedType = "file";
            this.selection = file;
            this.fileInputFeedback.textContent = `Uploaded ${file.name}`;

            // Create internal URL to show preview
            this.revokeObjectUrl();
            this.objectUrl = URL.createObjectURL(file);
            this.internalUrl = this.objectUrl;

            // Update UI state
            this.updateUI();
        });

        urlInput.addEventListener("input", (e) => {
            const url = e.target.value.trim();

            this.clearDebounce();

            if (!url) {
                this.revokeObjectUrl();
                this.selectedType = null;
                this.selection = null;
                this.internalUrl = null;
                this.updateUI();
                return;
            }

            // Clear other input
            fileInput.value = "";
            this.selectedType = "url";
            this.internalUrl = null;
            this.revokeObjectUrl();
            this.selection = url;

            // Wait a bit for user to complete typing URL
            this.urlDebounceTimer = setTimeout(() => {
                // Apply selection
                this.selectedType = "url";

                // Create internal URL to show preview
                this.revokeObjectUrl();
                this.internalUrl = url;

                this.updateUI();
            }, 1000);

            this.updateUI();
        });
        this.updateUI();
    }

    // Clean up methods
    revokeObjectUrl() {
        if (this.objectUrl) {
            URL.revokeObjectURL(this.objectUrl);
            this.objectUrl = null;
        }
    }
    clearDebounce() {
        clearTimeout(this.urlDebounceTimer);
        this.urlDebounceTimer = null;
    }
    disconnectedCallback() {
        this.clearDebounce();
        this.revokeObjectUrl();
        this.loadVersion++;
    }

    // UI mechanics
    updateUI() {
        // Failsafe versioner: to prevent overfiring on load and error events
        const version = ++this.loadVersion;

        // 1. Clear everything back to base state
        this.previewFigure.classList.remove("selected");
        this.confirmButton.disabled = true;
        this.fileInputContainer.classList.remove("selected", "not-selected");
        this.urlInputContainer.classList.remove("selected", "not-selected");

        // 1b. Only reset the file input label if no file was selected
        if (this.selectedType != "file") this.fileInputFeedback.textContent = "Upload a file";

        // 2. Set correct template depending on current state
        // 2a. Keep the spinner running seamlessly while waiting for URL input to settle
        const isAlreadyLoadingUrl =
            this.selectedType === "url" &&
            !this.internalUrl &&
            this.previewFigure.querySelector(".spinner") !== null;

        if (isAlreadyLoadingUrl) return;

        // Else apply either the empty preview or the spinner
        this.previewFigure.replaceChildren();

        if (!this.internalUrl) {
            if (!this.selectedType) {
                this.previewFigure.appendChild(previewTemplate.content.cloneNode(true));
            } else {
                this.previewFigure.appendChild(loadingTemplate.content.cloneNode(true));
            }
            return;
        }

        // 3. Attempt to create the preview
        const img = new Image();

        // 3a. Url is invalid, show error in preview; inputs are left as is
        img.addEventListener("error", (e) => {
            if (version !== this.loadVersion) return;

            this.confirmButton.disabled = true;
            this.previewFigure.replaceChildren();
            this.previewFigure.appendChild(errorTemplate.content.cloneNode(true));
        });

        // 3b. Url is valid: show preview and apply classes to inputs and confirm button
        img.addEventListener("load", (e) => {
            if (version !== this.loadVersion) return;

            this.previewFigure.replaceChildren();
            this.previewFigure.appendChild(img);
            this.confirmButton.disabled = false;
            this.previewFigure.classList.add("selected");

            if (this.selectedType === "file") {
                this.fileInputContainer.classList.add("selected");
                this.urlInputContainer.classList.add("not-selected");
            } else if (this.selectedType === "url") {
                this.urlInputContainer.classList.add("selected");
                this.fileInputContainer.classList.add("not-selected");
            }
        });
        img.src = this.internalUrl;
    }

    // Update summary after confirming
    updateSummary() {
        this.openButton.classList.add("has-selection");
        this.openButtonLabel.textContent = "Change Image";

        this.summary.hidden = false;
        this.summary.replaceChildren();

        const typeLine = document.createElement("div");
        typeLine.className = "selection-meta";
        typeLine.textContent = `Source: ${this.selectedType === "file" ? "File" : "URL"}`;

        const detailLine = document.createElement("div");
        detailLine.className = "selection-detail";

        if (this.selectedType === "file" && this.selection instanceof File) {
            const sizeKb = (this.selection.size / 1024).toFixed(1);
            detailLine.textContent = `${this.selection.name} (${sizeKb} KB)`;
            detailLine.title = this.selection.name;
        } else {
            detailLine.textContent = String(this.selection);
            detailLine.title = String(this.selection);
        }

        this.summary.append(typeLine, detailLine);
    }

    // Getters and setters (for now only getters for selected type and file/url)
    get type() {
        return this.selectedType;
    }
    set type(val) {
        if (!val) {
            this.selectedType = null;
            this.selection = null;
        } else {
            const normalized = String(val).toLowerCase();
            if (normalized !== "file" && normalized !== "url") {
                console.warn(`Invalid image-picker type "${val}". Expected "file", "url", or null.`);
                return;
            }
            if (this.selectedType !== normalized) {
                this.selectedType = normalized;
                this.selection = null;
            }
        }
        this.updateSummary();
    }

    get value() {
        return this.selection;
    }

    set value(val) {
        this.clearDebounce();
        this.revokeObjectUrl();

        if (!val) {
            this.selectedType = null;
            this.selection = null;
        } else if (val instanceof File) {
            this.selectedType = "file";
            this.selection = val;
        } else if (typeof val === "string" && val.trim()) {
            this.selectedType = "url";
            this.selection = val.trim();
        } else {
            console.warn("image-picker value must be a File, a URL string, or null.");
            return;
        }

        this.updateSummary();
    }
}