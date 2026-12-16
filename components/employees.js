/*
 * NEXEmployees — the employees' library, for "Add Member" on a community's
 * Setting (community-setting.js).
 *
 * SAMPLE DATA for now: none of these people, numbers (nopeg) or e-mail
 * addresses are real. GMF has a real library; when it is connected only
 * search() and get() change (they already answer as a server would, with a
 * Promise), the rest keeps working.
 *
 * A nopeg has six digits and begins with 581 or 781.
 *
 * An employee is one entity: { id (nopeg), name, email, unit, photo }.
 * photo: a picture's address; the real library has them, the sample people
 * don't ("": a grey silhouette).
 *
 *   await NEXEmployees.search("andi", 6)  → those whose nopeg starts with it
 *                                           or whose name has it, at most 6
 *   await NEXEmployees.get("581101")      → one employee, or undefined
 *
 * Needs components/communities.js first (its placeholder members are
 * employees here too).
 */
window.NEXEmployees = (() => {
  const NAMES = [
    ["Andi Contoh", "TBH"], ["Anisa Contoh", "TCE"], ["Bagus Contoh", "THB"], ["Bella Contoh", "TER"], ["Candra Contoh", "TLC"],
    ["Citra Contoh", "THB"], ["Dewi Contoh", "TQY"], ["Dimas Contoh", "TBH"], ["Eka Contoh", "TER"], ["Fajar Contoh", "TLC"],
    ["Fitri Contoh", "TCE"], ["Gilang Contoh", "THB"], ["Hana Contoh", "TQY"], ["Indra Contoh", "TBH"], ["Joko Contoh", "TER"],
    ["Kartika Contoh", "TLC"], ["Lukman Contoh", "THB"], ["Maya Contoh", "TCE"], ["Nanda Contoh", "TQY"], ["Putri Contoh", "TBH"],
    ["Rizky Contoh", "THB"], ["Sari Contoh", "TER"], ["Taufik Contoh", "TLC"], ["Wulan Contoh", "TCE"],
  ];
  const PEOPLE = [
    ...NAMES.map(([name, unit], i) => ({ id: (i % 2 ? "781" : "581") + (101 + i), name, unit, email: name.toLowerCase().replace(/\s+/g, ".") + "@gmf-aeroasia.co.id", photo: "" })),
    ...window.NEXCommunities.DUMMIES.map(({ id, name, unit, email, photo }) => ({ id, name, unit, email, photo })),
  ];
  const search = async (text, most = 6) => {
    const q = String(text || "").trim().toLowerCase().replace(/\s+/g, " ");
    if (!q) return [];
    return PEOPLE.filter((p) => p.id.startsWith(q) || p.name.toLowerCase().includes(q)).slice(0, most);
  };
  const get = async (id) => PEOPLE.find((p) => p.id === String(id));
  return { search, get };
})();
