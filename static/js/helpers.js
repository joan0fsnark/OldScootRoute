// static/js/helpers.js
export const apiKey = "iYezGIw8NtRnTrtO74CQBDIekMI9JS_kHtzQPxopvIE";

export function formatDuration(seconds) {
   const minutes = Math.floor(seconds / 60);
   const remainingSeconds = seconds % 60;
   return `${minutes} minutes ${remainingSeconds} seconds.`;
}

export const $ = q => document.querySelector(q);