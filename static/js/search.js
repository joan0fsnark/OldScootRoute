import { apiKey, updateRoute } from "./index.js";

/**
 * This code is heavily modeled on the tutorial from 
 * https://developer.here.com/tutorials/javascript-api/#enable-geocoding-and-autocomplete
 */

class Search {
  constructor(startLocation, rootElementId, active) {
    this.active = active; // The current active focus of this end of search
    this.matches = [];
    this.container = document.getElementById(rootElementId);
    this.input = this.container.getElementsByClassName("city-field")[0];
    this.suggestions = this.container.getElementsByClassName("city-field-suggestion")[0];
    this.input.innerText = startLocation;
    this.input.oninput = (evt) => this.updateField(evt);
    this.input.onkeydown = (evt) => this.onkeyinput(evt);
    this.label = this.container.getElementsByTagName("h2")[0];
  }

  //Handles events triggered by changes in the input field
  async updateField(evt) {
    if (evt.data !== null) {
      evt.preventDefault();
    
      const value = evt.target.innerText;

      //Get auto copmlete suggestions for this search field
      this.matches = await fetch(
        `https://autosuggest.search.hereapi.com/v1/autosuggest` +
          `?at=${this.active.lat},${this.active.lng}` +
          `&limit=10` +
          `&apikey=${apiKey}` +
          `&resultType=areas` +
          `&q=${value}`
      ).then((res) => res.json()).catch(err => console.warn(`ERROR(${err.code}): ${err.message}`));

      const match = this.matches.items[0];
      if (match === undefined) {// No matches
 
        this.suggestions.innerText = "";
      } else {// Matches

        this.label = match.title;
        this.active = { lat: match.position.lat, lng: match.position.lng };
        this.suggestions.innerText = value + this.label.substring(value.length, this.label.length);
      }
    }
  }

  //Handles the user hiting enter in the coresponding search box
  onkeyinput(evt) {
    const code = evt.keyCode;

    if (code === 13 || code === 9) {
      evt.preventDefault();

      this.input.innerText = this.label;
      this.suggestions.innerText = "";

      updateRoute();
    }
  }
}

export default Search;