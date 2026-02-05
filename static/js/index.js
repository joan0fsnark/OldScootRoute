// static/js/index.js
import Search from './search.js';
import { apiKey, formatDuration } from './helpers.js';

// Initialize the HERE Platform and Routing Service v8
const platform = new H.service.Platform({ apikey: apiKey });
const defaultLayers = platform.createDefaultLayers();
const router = platform.getRoutingService(null, 8); 

// Initialize the Map
var map = new H.Map(document.getElementById('map'), defaultLayers.vector.normal.map, {
  center: { lat: 37.7749, lng: -122.4194 },
  zoom: 12,
  pixelRatio: window.devicePixelRatio || 1
});

// Ensure the map is interactive and responsive
window.addEventListener('resize', () => map.getViewPort().resize());
const behavior = new H.mapevents.Behavior(new H.mapevents.MapEvents(map));
var ui = H.ui.UI.createDefault(map, defaultLayers);

// Global state for origin and destination
var origin = { lat: 37.7749, lng: -122.4194 };
var destination = { lat: 37.7889, lng: -122.4116 };

/**
 * Setters used by Search.js callbacks to update coordinates
 */
export function setOrigin(lat, lng) { origin = { lat, lng }; }
export function setDestination(lat, lng) { destination = { lat, lng }; }

/**
 * Updates the summary panel with total distance and time.
 */
function addSummaryToPanel(route) {
  let duration = 0;
  let distance = 0;

  route.sections.forEach((section) => {
    distance += section.travelSummary.length;
    duration += section.travelSummary.duration;
  });

  const directionsContainer = document.getElementById('directions');
  const summaryDiv = document.createElement('div');
  const miles = (distance / 1609.34).toFixed(2);
  
  summaryDiv.style.margin = '10px';
  summaryDiv.style.padding = '10px';
  summaryDiv.style.borderBottom = '2px solid rgba(255,255,255,0.2)';
  summaryDiv.innerHTML = `<b>Total Distance:</b> ${miles} miles <br/>` +
                         `<b>Travel Time:</b> ${formatDuration(duration)}`;

  directionsContainer.appendChild(summaryDiv);
}

/**
 * Clears the map and calculates a new route based on origin/destination.
 */
export function updateRoute() {
  const params = {
    'routingMode': 'fast',
    'transportMode': 'scooter', // Support for motorcycles in v8
    'origin': `${origin.lat},${origin.lng}`,
    'destination': `${destination.lat},${destination.lng}`,
    'return': 'polyline,turnByTurnActions,actions,instructions,travelSummary',
    'scooter[allowHighway]': 'true' // Vital for motorcycle-style routing
  };

  router.calculateRoute(params, (result) => {
      // Clear old route lines and instructions
      map.removeObjects(map.getObjects());
      const directionsContainer = document.getElementById('directions');
      directionsContainer.innerHTML = ""; 

      const route = result.routes[0];
      
      // Add text summary
      addSummaryToPanel(route);

      // Draw route on map and add turn-by-turn text
      route.sections.forEach((section) => {
          let linestring = H.geo.LineString.fromFlexiblePolyline(section.polyline);
          let polyline = new H.map.Polyline(linestring, {
              style: { lineWidth: 5, strokeColor: 'rgba(0, 128, 255, 0.7)' }
          });
          map.addObject(polyline);

          // Render Turn-by-Turn Instructions in the sidebar
          section.actions.forEach((action) => {
              const step = document.createElement('div');
              step.style.padding = '8px';
              step.style.fontSize = '14px';
              step.style.borderBottom = '1px solid rgba(255,255,255,0.1)';
              step.innerHTML = action.instruction;
              directionsContainer.appendChild(step);
          });

          // Adjust map view to fit the route
          map.getViewModel().setLookAtData({bounds: polyline.getBoundingBox()});
      });
  }, (error) => {
      console.error("Routing Error:", error);
  });
}

/**
 * Initialize searches and button listeners once the page loads.
 */
document.addEventListener('DOMContentLoaded', () => {
  // Initialize search logic for From and To fields
  new Search("From?", 'origin', setOrigin);
  new Search("To?", 'destination', setDestination);
  
  // Bind the "Get Route" button
  const scootBtn = document.getElementById('scoot');
  if (scootBtn) {
    scootBtn.onclick = updateRoute;
  }
});