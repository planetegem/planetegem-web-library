// Slider class generates a slider with a label above it, and a result next to it
// Use setValues to apply defaultValue, minimum and maximum
// Pass callback in the constructor (setter) to perform action when slider changes
// Return value of the setters is what's shown as result

import "./slider.css";

export default class Slider {

    // Constructor: fill div with html elements & set event listeners
    constructor(id, setter) {
        // Setter and getter hold link with controller
        this.setter = setter;

        // Create elements
        // 1. Finish container
        this.container = document.querySelector(id);
        if (!this.container)
            throw new Error(`Slider container not found for selector: "${selector}"`);
        this.container.classList.add("slider-container");

        // 2. Add label
        const initialText = this.container.textContent.trim();
        this.container.textContent = "";

        const label = document.createElement("label");
        if (initialText) {
            label.textContent = initialText;
        }
        const inputId = `slider-${Math.random().toString(36).substring(2, 9)}`;
        label.setAttribute("for", inputId);

        // 3. Add range input (slider)
        this.input = document.createElement("input");
        this.input.type = "range";
        this.input.id = inputId;
        this.input.min = 0;
        this.input.max = 100;
        this.input.value = 50;

        // 4. Add numerical result
        this.result = document.createElement("span");

        // 5. Append everything
        this.container.append(label, this.input, this.result);

        // Event listener: act when slider is moved
        // change UI state of slider; call setter; show setter response as result
        this.input.addEventListener("input", (e) => this.updateUIState());
        this.updateUIState();
    }

    // Set values of slider
    setValues(defaultValue = 50, min = 0, max = 100) {
        this.input.min = min;
        this.input.max = max;
        this.input.value = defaultValue;
        this.updateUIState();
    }

    // Update UI state of slider
    updateUIState() {
        const min = parseFloat(this.input.min);
        const max = parseFloat(this.input.max);
        const val = this.input.valueAsNumber;

        const value = ((val - min) / (max - min)) * 100;
        this.input.style.setProperty('--range-value', value + '%');
        this.result.textContent = this.setter(this.input.value).toFixed(2);
    }
}