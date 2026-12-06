/* GeoCalc – question bank source. EDIT baseUrl after you push question-bank/ to a PUBLIC GitHub repository:
     baseUrl: 'https://raw.githubusercontent.com/YOUR-USER/YOUR-REPO/main/question-bank/'
   Leave it empty to use only the built-in questions (the app then makes no network requests for them).
   Never put a token, password or key in this file or anywhere else in the app: the repository is public
   and raw.githubusercontent.com needs no authentication. */
(function (root) {
  'use strict';
  var GC = root.GC = root.GC || {};
  GC.QBankConfig = {
    baseUrl: 'https://raw.githubusercontent.com/a31729935-del/geocalc/main/question-bank/',
    checkIntervalHours: 12,   /* automatic update check at most this often */
    retryAfterMinutes: 5,     /* after a failure, wait before checking again automatically */
    timeoutMs: 12000,
    secondsPerQuestion: 45    /* timed quiz */
  };
})(typeof window !== 'undefined' ? window : globalThis);
