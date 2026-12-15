// Proper case for contact names, shown in the Operations Dashboard (release 2.01). Display only: the name stored in GoHighLevel never changes.
//
// Adapted from "namecase" by FounderNest (https://github.com/foundernest/namecase, MIT license, Copyright (c) 2021 FounderNest),
// a TypeScript port of the PHP package by Yuri Tkachenko, which ports the Perl library Lingua::EN::NameCase by Mark Summerfield and Barbie
// (Ruby version by Aaron Patterson). The full notice sits in NOTICE-namecase.txt in this folder.
//
// Changes from the original, because contact lists hold first names and companies as well as surnames:
//   - A name that already has mixed case is kept as typed (the original "lazy" rule). A name with a lowercase first letter is recased.
//   - A particle (van, von, de, del, della, da, di, du, la, le, al, ben, bat, bin, ap, el) is lowercased only after the first word,
//     so the first names Ben, Van, Al, Di, and La keep their capital.
//   - Post-nominals are limited to a short safe list, because "Ed" is a first name but "ED" is a post-nominal in the original list.
//   - Roman numerals count only as a suffix on the last word (II, III, IV, VII, VIII, IX), so the surnames Li, Xi, and Vi stay as they are.
//   - The Spanish conjunction rule is off, because it lowercases the initials E and Y.
//   - The curly apostrophe counts like the straight apostrophe (O’Connor). Mc and Mac apply to every word, hyphen parts included.
//   - Small words (of, the, and, for, at, in, on, to, by) stay lowercase after the first word, and acronyms in brackets and a few
//     company endings (LLC, LLP, PLLC, USA, DBA) go uppercase, for contacts that are organisations.
(function (root) {
  var MAC_EXCEPTIONS = ['Macedo', 'Macevicius', 'Machado', 'Machar', 'Machin', 'Machlin', 'Macias', 'Maciulis', 'Mackie', 'Mackle', 'Macklin', 'Mackmin', 'Macquarie',
    'Macomber', 'Macin', 'Mackintosh', 'Macken', 'Machen', 'Machiel', 'Maciol', 'Mackell', 'Macklem', 'Mackrell', 'Maclin', 'Mackey', 'Mackley', 'Machell', 'Machon'];
  var PARTICLES = { al: 1, ap: 1, bin: 1, binti: 1, binte: 1, da: 1, das: 1, dos: 1, de: 1, del: 1, della: 1, dell: 1, delle: 1, der: 1, den: 1, di: 1, du: 1, el: 1, la: 1, le: 1, lo: 1, ten: 1, ter: 1, van: 1, von: 1, ben: 1, bat: 1 };
  var SMALL = { of: 1, the: 1, and: 1, for: 1, at: 1, in: 1, on: 1, to: 1, by: 1 };
  var UPPER = { llc: 1, llp: 1, pllc: 1, usa: 1, dba: 1 };
  var POST = { phd: 'PhD', mba: 'MBA', cpa: 'CPA', dds: 'DDS', dvm: 'DVM', cfp: 'CFP', pmp: 'PMP', esq: 'Esq' };
  var ROMAN = /^(ii|iii|iv|vii|viii|ix)$/i;
  var SEP = /([\s,.:;"'’(\-]|^)([^\s,.:;"'’(\-])/g;

  function skipMixed(name) {
    var first = name.charAt(0);
    var firstLower = first === first.toLowerCase();
    var allCase = name.toLowerCase() === name || name.toUpperCase() === name;
    return !(firstLower || allCase);
  }

  function capitalize(name) {
    return name.toLowerCase().replace(SEP, function (m, a, b) { return a + b.toUpperCase(); });
  }

  // Lowercase 's after an apostrophe (Smith's) and cap the letter after Mc or Mac.
  function fixApostropheS(name) {
    return name.replace(/(['’])([^\s,.:;"'’(\-])(?=[\s,.:;"'’(\-]|$)/g, function (m, q, l) { return q + l.toLowerCase(); });
  }

  function fixMac(word) {
    var m = /^(Mc)([A-Za-z]+)$/.exec(word);
    if (m) return m[1] + m[2].charAt(0).toUpperCase() + m[2].substring(1);
    if (word === 'Macmurdo') return 'MacMurdo';
    if (word === 'Macisaac') return 'MacIsaac';
    if (/^Mac[A-Za-z]{2,}[^aciozj]$/.test(word)) {
      var out = 'Mac' + word.charAt(3).toUpperCase() + word.substring(4);
      for (var i = 0; i < MAC_EXCEPTIONS.length; i++) {
        var ex = MAC_EXCEPTIONS[i];
        if (out.toLowerCase().indexOf(ex.toLowerCase()) === 0) return ex + out.substring(ex.length);
      }
      return out;
    }
    return word;
  }

  // Splits on spaces. Hyphen parts of one word are handled one by one.
  function nameCase(name) {
    name = String(name == null ? '' : name);
    if (!name.trim()) return name;
    if (skipMixed(name)) return name;
    var cap = fixApostropheS(capitalize(name));
    var words = cap.split(/(\s+)/), last = -1, wi = 0, i;
    for (i = 0; i < words.length; i++) if (!/^\s*$/.test(words[i])) last = i;
    for (i = 0; i < words.length; i++) {
      var w = words[i];
      if (/^\s*$/.test(w)) continue;
      var first = wi === 0;
      var parts = w.split('-');
      for (var p = 0; p < parts.length; p++) {
        var part = parts[p], core = part.replace(/^[(]+|[),.:;]+$/g, ''), low = core.toLowerCase();
        if (!core) continue;
        var inBrackets = /^\(/.test(part) && /[A-Za-z]/.test(core) && core.length <= 5 && /^[A-Za-z]+$/.test(core);
        if (inBrackets) part = part.replace(core, core.toUpperCase());
        else if (UPPER[low]) part = part.replace(core, core.toUpperCase());
        else if (POST[low] && !first) part = part.replace(core, POST[low]);
        else if (ROMAN.test(low) && i === last && !first) part = part.replace(core, core.toUpperCase());
        else if (!first && PARTICLES[low] && parts.length === 1) part = part.replace(core, low);
        else if (!first && SMALL[low] && parts.length === 1) part = part.replace(core, low);
        else part = part.replace(core, fixMac(core));
        parts[p] = part;
      }
      words[i] = parts.join('-');
      wi++;
    }
    return words.join('');
  }

  // A person or company name from a record: uses the stored name, and builds one from first and last name when the name is missing.
  function person(rec) {
    if (!rec) return '';
    var n = rec.name || [rec.firstName, rec.lastName].filter(Boolean).join(' ');
    return nameCase(n);
  }

  var api = { nameCase: nameCase, person: person };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OpsNameCase = api;
})(typeof window !== 'undefined' ? window : this);
