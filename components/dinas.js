/*
 * NEXDinas — the divisions ("Dinas") that share Employee Activities on NEX
 * Community. Each activity belongs to one; the Employee Activities list
 * (employee.html) filters on them.
 *
 * The list given by the user (2026-12-23), by code. An activity keeps the
 * name it was saved with, also if the list changes later.
 *
 *   NEXDinas.all  → ["TA", …], in the order shown in forms and filters
 */
(function () {
  const all = Object.freeze(["TA", "TB", "TC", "TD", "TE", "TF", "TH", "TI", "TJ", "TL", "TM", "TN", "TP", "TQ", "TR", "TS", "TU", "TV", "TX", "TZ"]);
  window.NEXDinas = { all };
})();
