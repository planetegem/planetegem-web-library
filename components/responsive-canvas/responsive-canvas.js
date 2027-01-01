export default class ResponsiveCanvas {
    constructor(container) {
        if (new.target === ResponsiveCanvas)
            throw new TypeError("ResponsiveCanvas is abstract and cannot be instantiated directly.");

        if (!container)
            throw new TypeError("ResponsiveCanvas requires a container element.");

        // Create the responsive canvas inside its container
        this.container = container;
        this.canvas = document.createElement("canvas");
        this.canvas.style.display = "block";
        this.canvas.style.width = "100%";
        this.canvas.style.height = "100%";
        this.container.appendChild(this.canvas);

        // Prepare render context
        this.ctx = this.canvas.getContext("2d");
        if (!this.ctx)
            throw new Error("Could not acquire 2D rendering context.");

        // Size props
        this.width = 0;
        this.height = 0;
        this.dpr = 1;

        this._ac = new AbortController();
        this._observer = new ResizeObserver(this.resize);
        this._observer.observe(this.container);
        window.addEventListener("resize", this.resize, { signal: this._ac.signal });

        this.resize();
    }

    resize = () => {
        const rect = this.container.getBoundingClientRect();
        this.width = Math.max(1, rect.width);
        this.height = Math.max(1, rect.height);
        this.dpr = window.devicePixelRatio || 1;

        const targetWidth = Math.round(this.width * this.dpr);
        const targetHeight = Math.round(this.height * this.dpr);

        if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
            this.canvas.width = targetWidth;
            this.canvas.height = targetHeight;
        }

        // Reset any prior transform, then map 1 unit = 1 CSS pixel
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.draw();
    };

    destroy() {
        this._ac.abort();
        this._observer.disconnect();
    }

    // Implement this method in your extended class
    draw() {
        throw new Error("Subclasses must implement draw().");
    }
}