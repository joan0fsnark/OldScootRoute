// static/js/search.js
import { apiKey } from './helpers.js'; // Import only from helpers

import { apiKey } from './helpers.js';

class Search {
    constructor(placeholder, elementId, setCoordCallback) {
        this.placeholder = placeholder; // Store the placeholder
        this.callback = setCoordCallback;
        this.container = document.getElementById(elementId);
        this.input = this.container.querySelector('.city-field');
        this.suggestions = this.container.querySelector('.city-field-suggestion');
        
        this.input.innerText = placeholder;

        // NEW: Clear text on click/focus
        this.input.onfocus = () => {
            if (this.input.innerText === this.placeholder) {
                this.input.innerText = "";
                this.suggestions.innerText = "";
            }
        };

        // NEW: Restore placeholder if left empty
        this.input.onblur = () => {
            if (this.input.innerText.trim() === "") {
                this.input.innerText = this.placeholder;
            }
        };

        this.input.oninput = (e) => this.handleInput(e);
    }

    async handleInput(e) {
        const val = e.target.innerText;
        if (val.length < 3) return;

        // Using standard HERE Autosuggest v7
        const url = `https://autosuggest.search.hereapi.com/v1/autosuggest?q=${encodeURIComponent(val)}&at=${this.active.lat},${this.active.lng}&apikey=${apiKey}`;
        const resp = await fetch(url);
        const data = await resp.json();
        const match = data.items[0];

        if (match && match.position) {
            this.callback(match.position.lat, match.position.lng); 
            this.suggestions.innerText = val + match.title.substring(val.length);
        }
    }

    onKeydown(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.input.innerText = this.suggestions.innerText;
            this.suggestions.innerText = "";
            if (this.onSelect) this.onSelect(); // Trigger the route update in index.js
        }
    }
}
export default Search;