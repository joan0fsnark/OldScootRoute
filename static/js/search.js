// static/js/search.js
import { apiKey } from './helpers.js';

class Search {
    constructor(placeholder, elementId, setCoordCallback) {
        this.placeholder = placeholder;
        this.callback = setCoordCallback;
        this.container = document.getElementById(elementId);
        this.input = this.container.querySelector('.city-field');
        this.suggestions = this.container.querySelector('.city-field-suggestion');
        
        // FIX: Define a default location for search bias
        this.active = { lat: 37.77, lng: -122.41 };
        
        this.input.innerText = placeholder;

        this.input.onfocus = () => {
            if (this.input.innerText === this.placeholder) {
                this.input.innerText = "";
                this.suggestions.innerText = "";
            }
        };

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

        // Use this.active to prevent "undefined" errors
        const url = `https://autosuggest.search.hereapi.com/v1/autosuggest?q=${encodeURIComponent(val)}&at=${this.active.lat},${this.active.lng}&apikey=${apiKey}`;
        const resp = await fetch(url);
        const data = await resp.json();
        const match = data.items[0];

        if (match && match.position) {
            this.callback(match.position.lat, match.position.lng); 
            this.suggestions.innerText = val + match.title.substring(val.length);
        }
    }
}
export default Search;