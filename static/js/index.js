// static/js/index.js
import Search from './search.js';
import { apiKey, formatDuration } from './helpers.js';

const platform = new H.service.Platform({ apikey: apiKey });
const defaultLayers = platform.createDefaultLayers();
const router = platform.getRoutingService(null, 8);

// CITED: Fixed map height and initialization
var map = new H.Map(document.getElementById('map'), defaultLayers.vector.normal.map, {
  center: { lat: 37.7749, lng: -122.4194 },
  zoom: 12,
  pixelRatio: window.devicePixelRatio || 1
});
window.addEventListener('resize', () => map.getViewPort().resize());
new H.mapevents.Behavior(new H.mapevents.MapEvents(map));
var ui = H.ui.UI.createDefault(map, defaultLayers);

var origin = { lat: 37.7749, lng: -122.4194 };
var destination = { lat: 37.7889, lng: -122.4116 };

export function setOrigin(lat, lng) { origin = { lat, lng }; }
export function setDestination(lat, lng) { destination = { lat, lng }; }

export function updateRoute() {
  console.log("Calculating route...");
  const params = {
    'routingMode': 'fast',
    'transportMode': 'scooter', // CORRECTED v8 mode
    'origin': `${origin.lat},${origin.lng}`,
    'destination': `${destination.lat},${destination.lng}`,
    'return': 'polyline,turnByTurnActions,actions,instructions,travelSummary',
    'scooter[allowHighway]': 'true' 
  };

  router.calculateRoute(params, (result) => {
      map.removeObjects(map.getObjects()); // Clear previous lines
      const route = result.routes[0];
      route.sections.forEach((section) => {
          let linestring = H.geo.LineString.fromFlexiblePolyline(section.polyline);
          let polyline = new H.map.Polyline(linestring, {
              style: { lineWidth: 4, strokeColor: 'rgba(0, 128, 255, 0.7)' }
          });
          map.addObject(polyline);
          map.getViewModel().setLookAtData({bounds: polyline.getBoundingBox()});
      });
  }, (error) => console.error("Routing Error:", error));
}

document.addEventListener('DOMContentLoaded', () => {
  // Pass the setOrigin and setDestination functions as callbacks
  new Search("From?", 'origin', setOrigin);
  new Search("To?", 'destination', setDestination);
  
  const scootBtn = document.getElementById('scoot');
  if (scootBtn) {
    scootBtn.onclick = updateRoute;
  }
});
