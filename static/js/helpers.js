// static/js/helpers.js
export const apiKey = "REMOVED_API_KEY";

export function formatDuration(seconds) {
   const minutes = Math.floor(seconds / 60);
   const remainingSeconds = seconds % 60;
   return `${minutes} minutes ${remainingSeconds} seconds.`;
}

export const $ = q => document.querySelector(q);