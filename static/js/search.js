// static/js/search.js
import { apiKey } from './helpers.js'; // REMOVE index.js from here

class Search {
    constructor(placeholder, elementId, setCoordCallback) {
        this.placeholder = placeholder;
        this.callback = setCoordCallback;
        this.container = document.getElementById(elementId);
        this.input = this.container.querySelector('.city-field');
        this.suggestions = this.container.querySelector('.city-field-suggestion');
        
        this.input.innerText = placeholder;

        // Clear text when user clicks into the box
        this.input.onfocus = () => {
            if (this.input.innerText === this.placeholder) {
                this.input.innerText = "";
                this.suggestions.innerText = "";
            }
        };

        // Restore "From?" if they click away without typing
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

        const url = `https://autosuggest.search.hereapi.com/v1/autosuggest?q=${encodeURIComponent(val)}&at=37.7,-122.4&apikey=${apiKey}`;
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