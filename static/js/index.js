import Search from "./search.js";

/**
 * This code is heavily modeled on the tutorial from 
 * https://developer.here.com/tutorials/javascript-api/#enable-geocoding-and-autocomplete
 */

//Key for hereapoi
const apiKey = "DHpePUwM9TPEpJa9v4b35M171mOzu6RlOf6j3V-8w3g";

//The platform for the map we display everything on
const platform = new H.service.Platform({
  apikey: apiKey,
});

//Hereapi pieces
const defaultLayers = platform.createDefaultLayers();
const router = platform.getRoutingService(null, 8);

//Create Map and set it to center above the USA
var map = new H.Map(
  document.getElementById("map"),
  defaultLayers.vector.normal.map,
  {
    center: { lat: 39.8283, lng: -98.5795 },
    zoom: 3.5,
    pixelRatio: window.devicePixelRatio || 1,
  }
);

//So the map resizes with the browser window
window.addEventListener("resize", () => map.getViewPort().resize());

//Add listeners and wire up the direcstions
const behavior = new H.mapevents.Behavior(new H.mapevents.MapEvents(map));
const provider = map.getBaseLayer().getProvider();
var ui = H.ui.UI.createDefault(map, defaultLayers);
var routeInstructionsContainer = document.getElementById("directions");

// Reference to any infobubble or polygon opened on the map
var bubble;
let polygon;

// To and from searches
var origin = new Search("From?", "origin", { lat: 39.8283, lng: -98.5795 }); // Middle of the US by default
var destination = new Search("To?", "destination", { lat: 37.773972, lng: -122.431297}); //HB by default

function success(pos) {
  const latitude = pos.coords.latitude;
  const longitude = pos.coords.longitude;

  //change the active focus of the origin search
  origin.active = { lat: latitude, lng: longitude };

  map.setCenter({
    lat: latitude,
    lng: longitude,
  });

  map.setZoom(13);
}

function error(err) {
  console.warn(`ERROR(${err.code}): ${err.message}`);
}

var options = {
  enableHighAccuracy: true,
  timeout: 5000,
  maximumAge: 0,
};

// Get current posisition of the user
navigator.geolocation.getCurrentPosition(success, error, options);

/**
 * @param  {Object} result 
 */
function onSuccess(result) {
  var route = result.routes[0];

  if (route != undefined) {

    //Clear the map
    map.removeObjects(map.getObjects());

    //Add the route to the map
    addRouteShapeToMap(route);
    addManueversToMap(route);
    
    //Clear the panel
    while (routeInstructionsContainer.firstChild) {
      routeInstructionsContainer.removeChild(routeInstructionsContainer.firstChild);
    }
  
    //Add directions to the panel
    addWaypointsToPanel(route);
    addDirectionsToPanel(route);
    addSummaryToPanel(route);
  }
}

/**
 * @param  {Object} error
 */
function onError(error) {
  alert("Can't reach the remote routing server");
}

function updateRoute() {
  var routeRequestParams = {
    routingMode: "fast",
    transportMode: "scooter",
    origin: origin.active.lat + "," + origin.active.lng,
    destination: destination.active.lat + "," + destination.active.lng,
    return: "polyline,turnByTurnActions,actions,instructions,travelSummary",
  };

  //Try to get the route
  router.calculateRoute(routeRequestParams, onSuccess, onError);
}

/**
 * Opens/Closes a infobubble
 * @param  {H.geo.Point} position     The location on the map.
 * @param  {String} text              The contents of the infobubble.
 */
function openBubble(position, text) {
  if (!bubble) {
    bubble = new H.ui.InfoBubble(
      position,
      // The FO property holds the province name.
      { content: text }
    );
    ui.addBubble(bubble);
  } else {
    bubble.setPosition(position);
    bubble.setContent(text);
    bubble.open();
  }
}

/**
 * @param {Object} route A route as received from the H.service.RoutingService
 */
function addRouteShapeToMap(route) {
  route.sections.forEach((section) => {
    // decode LineString from the flexible polyline
    let linestring = H.geo.LineString.fromFlexiblePolyline(section.polyline);

    // Create a polyline to display the route:
    let polyline = new H.map.Polyline(linestring, {
      style: {
        lineWidth: 4,
        strokeColor: "rgba(0, 128, 255, 0.7)",
      },
    });

    // Add the polyline to the map
    map.addObject(polyline);
    // And zoom to its bounding rectangle
    map.getViewModel().setLookAtData({
      bounds: polyline.getBoundingBox(),
    });
  });
}

/**
 * @param {Object} route  A route as received from the H.service.RoutingService
 */
function addManueversToMap(route) {
  var svgMarkup =
      '<svg width="18" height="18" ' +
      'xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="8" cy="8" r="8" ' +
      'fill="#1b468d" stroke="white" stroke-width="1"  />' +
      "</svg>",
    dotIcon = new H.map.Icon(svgMarkup, { anchor: { x: 8, y: 8 } }),
    group = new H.map.Group(),
    i,
    j;
  route.sections.forEach((section) => {
    let poly = H.geo.LineString.fromFlexiblePolyline(
      section.polyline
    ).getLatLngAltArray();

    let actions = section.actions;
    // Add a marker for each maneuver
    for (i = 0; i < actions.length; i += 1) {
      let action = actions[i];
      var marker = new H.map.Marker(
        {
          lat: poly[action.offset * 3],
          lng: poly[action.offset * 3 + 1],
        },
        { icon: dotIcon }
      );
      marker.instruction = action.instruction;
      group.addObject(marker);
    }

    group.addEventListener(
      "tap",
      function (evt) {
        map.setCenter(evt.target.getGeometry());
        openBubble(evt.target.getGeometry(), evt.target.instruction);
      },
      false
    );

    // Add the maneuvers group to the map
    map.addObject(group);
  });
}

/**
 * @param {Object} route  A route as received from the H.service.RoutingService
 */
function addWaypointsToPanel(route) {
  var nodeH3 = document.createElement("h3"),
    labels = [];

  route.sections.forEach((section) => {
    labels.push(section.turnByTurnActions[0].nextRoad.name[0].value);

    //Some of the json doesn't have this attribute
    if (
      section.turnByTurnActions[section.turnByTurnActions.length - 1]
        .currentRoad !== undefined
    ) {
      labels.push(
        section.turnByTurnActions[section.turnByTurnActions.length - 1]
          .currentRoad.name[0].value
      );
    }
  });

  nodeH3.textContent = labels.join(" - ");
  routeInstructionsContainer.innerHTML = "";
  routeInstructionsContainer.appendChild(nodeH3);
}

/**
 * @param {Object} route  A route as received from the H.service.RoutingService
 */
function addSummaryToPanel(route) {
  let duration = 0,
    distance = 0;

  route.sections.forEach((section) => {
    distance += section.travelSummary.length;
    duration += section.travelSummary.duration;
  });

  var summaryDiv = document.createElement("div"),
    content = "";
  content += "<b>Total distance</b>: " + distance + "m. <br/>";
  content +=
    "<b>Travel Time</b>: " + duration.toMMSS() + " (in current traffic)";

  summaryDiv.style.fontSize = "small";
  summaryDiv.style.marginLeft = "5%";
  summaryDiv.style.marginRight = "5%";
  summaryDiv.innerHTML = content;
  routeInstructionsContainer.appendChild(summaryDiv);
}

/**
 * @param {Object} route  A route as received from the H.service.RoutingService
 */
function addDirectionsToPanel(route) {
  var nodeOL = document.createElement("ol");

  nodeOL.style.fontSize = "small";
  nodeOL.style.marginLeft = "5%";
  nodeOL.style.marginRight = "5%";
  nodeOL.className = "directions";

  route.sections.forEach((section) => {
    section.actions.forEach((action, idx) => {
      var li = document.createElement("li"),
        spanArrow = document.createElement("span"),
        spanInstruction = document.createElement("span");

      spanArrow.className = "arrow " + (action.direction || "") + action.action;
      spanInstruction.innerHTML = section.actions[idx].instruction;
      li.appendChild(spanArrow);
      li.appendChild(spanInstruction);

      nodeOL.appendChild(li);
    });
  });

  routeInstructionsContainer.appendChild(nodeOL);
}

//For formating the distance and tim
Number.prototype.toMMSS = function () {
  return Math.floor(this / 60) + " minutes " + (this % 60) + " seconds.";
};

//Get current center of the map
const center = () => {
  return map.center;
};

// When the document is ready add the listener to the scoot button
document.addEventListener("DOMContentLoaded", function () {
  // Add listener for the scoot button
  document.getElementById("scoot").addEventListener("click", (evt) => {
    evt.preventDefault();

    //Update the route
    updateRoute();
  });
});

export { apiKey, updateRoute };