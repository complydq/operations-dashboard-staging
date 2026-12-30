// Clean Up findings model for the Operations Dashboard (release 4.03). Plain functions, no page or database code.
// The page calls OpsCleanup.build(...) with the tasks, contacts, and opportunities it already holds, and shows the result.
// Findings only. Nothing here changes data. Every threshold is one value in THRESHOLDS.
(function (root) {
  var THRESHOLDS = { overdueDays: 30, staleDays: 90, dormantMonths: 24, oppStageDays: 90, minPhoneDigits: 7 };
  var ACCOUNTS = { OSAGE: 'Osage Orange', COMPLYDQ: 'ComplyDQ', MAGIS: 'Magis Courts' };
  var GENERIC = ['follow up', 'followup', 'call', 'email', 'task', 'todo', 'to do', 'reminder', 'check', 'check in', 'new task', 'untitled', 'misc'];

  // group: Tasks, Contacts, or Opportunities. needs: which lists must be loaded before the rule can count.
  var RULES = [
    { id: 'taskEmpty', group: 'Tasks', label: 'Empty Tasks', help: 'Open tasks with no title, or a title with no description and no due date.', needs: ['tasks'] },
    { id: 'taskOverdue', group: 'Tasks', label: 'Overdue Tasks', help: 'Open tasks due more than 30 days ago.', needs: ['tasks'] },
    { id: 'taskStale', group: 'Tasks', label: 'Stale Open Tasks', help: 'Open tasks with no due date, created more than 90 days ago.', needs: ['tasks'] },
    { id: 'taskDup', group: 'Tasks', label: 'Duplicate Tasks', help: 'Open tasks with the same title, contact, and due date. The first copy stays out of the list.', needs: ['tasks'] },
    { id: 'taskOrphan', group: 'Tasks', label: 'Tasks With A Missing Contact', help: 'Tasks that name a contact that is not in the account.', needs: ['tasks', 'contacts'] },
    { id: 'taskTest', group: 'Tasks', label: 'Test Tasks', help: 'Titles that start with Dashboard Test or Test.', needs: ['tasks'] },
    { id: 'taskGeneric', group: 'Tasks', label: 'Generic Titles With No Description', help: 'Open tasks titled Follow Up, Call, Task, and similar, with no description.', needs: ['tasks'] },
    { id: 'conDup', group: 'Contacts', label: 'Duplicate Contacts', help: 'Contacts that share an email, a phone number, or a name and company. GoHighLevel merges them, not the dashboard.', needs: ['contacts'] },
    { id: 'conEmpty', group: 'Contacts', label: 'Empty Contacts', help: 'No name, or no email and no phone.', needs: ['contacts'] },
    { id: 'conTest', group: 'Contacts', label: 'Test Contacts', help: 'Names that hold the word test or dummy (the Dashboard Test Contact stays out).', needs: ['contacts'] },
    { id: 'conDormant', group: 'Contacts', label: 'Dormant Contacts', help: 'No activity for 24 months, with no open task and no opportunity.', needs: ['contacts', 'tasks', 'deals'] },
    { id: 'conBadContact', group: 'Contacts', label: 'Invalid Email Or Short Phone', help: 'An email that is not a full address, or a phone with fewer than 7 digits.', needs: ['contacts'] },
    { id: 'conNoSource', group: 'Contacts', label: 'No Source And No Tags', help: 'Contacts that name no source and carry no tag.', needs: ['contacts'] },
    { id: 'conTagMess', group: 'Contacts', label: 'Tag Mess', help: 'Tags that differ only in capital letters, or that only one contact holds. Report only.', needs: ['contacts'] },
    { id: 'oppNoValue', group: 'Opportunities', label: 'Open With No Value', help: 'Open opportunities with a value of zero.', needs: ['deals'] },
    { id: 'oppStale', group: 'Opportunities', label: 'Untouched For 90 Days', help: 'Open opportunities with no update for 90 days.', needs: ['deals'] },
    { id: 'oppDup', group: 'Opportunities', label: 'Duplicates On One Contact', help: 'Open opportunities with the same name on the same contact.', needs: ['deals'] },
    { id: 'oppNoContact', group: 'Opportunities', label: 'Missing Contact', help: 'Opportunities with no contact, or a contact that is not in the account.', needs: ['deals', 'contacts'] }
  ];

  function lc(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  function digits(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
  function dayMs(ymd) { var p = String(ymd || '').split('-'); return p.length === 3 ? Date.UTC(+p[0], +p[1] - 1, +p[2]) : NaN; }
  function toMs(v) { if (!v) return NaN; if (typeof v === 'number') return v; var n = Date.parse(v); return isNaN(n) ? NaN : n; }
  function acctOf(x) { return String(x.account || '').toUpperCase(); }
  function nice(ymd) { var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], p = String(ymd || '').split('-'); return p.length === 3 ? M[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0] : 'No due date'; }
  function when(ms) { var d = new Date(ms); return isNaN(d.getTime()) ? 'No date' : d.toISOString().slice(0, 10); }

  // o: { tasks, people, deals, today ('YYYY-MM-DD'), loaded: { tasks, contacts, deals }, thresholds (optional) }
  function build(o) {
    var T = Object.assign({}, THRESHOLDS, o.thresholds || {}), loaded = Object.assign({ tasks: true, contacts: true, deals: true }, o.loaded || {});
    var todayMs = dayMs(o.today), nowMs = todayMs + 12 * 3600000;
    var tasks = (o.tasks || []).filter(function (t) { return t.src === 'GHL'; }), people = o.people || [], deals = o.deals || [];
    var out = {}, rows = {};
    RULES.forEach(function (r) { rows[r.id] = []; });
    function add(rule, x, kind, title, detail) { rows[rule].push({ id: x.id, kind: kind, account: acctOf(x), accountName: ACCOUNTS[acctOf(x)] || x.account || '', title: title, detail: detail }); }

    var peopleBy = {}; people.forEach(function (c) { peopleBy[acctOf(c) + '|' + c.id] = c; });
    var openByCid = {}; tasks.forEach(function (t) { if (t.status !== 'Done' && t.cid) openByCid[acctOf(t) + '|' + t.cid] = true; });
    var dealByCid = {}; deals.forEach(function (d) { if (d.contactId) dealByCid[acctOf(d) + '|' + d.contactId] = true; });

    // ---- Tasks ----
    var seenTask = {};
    tasks.slice().sort(function (a, b) { return String(a.ghlCreated || '').localeCompare(String(b.ghlCreated || '')) || String(a.id).localeCompare(String(b.id)); }).forEach(function (t) {
      var open = t.status !== 'Done', title = String(t.title || '').trim(), hasDesc = !!String(t.desc || '').trim(), label = title || 'No title';
      if (open && (!title || (!hasDesc && !t.due))) add('taskEmpty', t, 'task', label, 'No description and no due date.');
      if (open && t.due) { var late = Math.floor((todayMs - dayMs(t.due)) / 86400000); if (late > T.overdueDays) add('taskOverdue', t, 'task', label, 'Due ' + nice(t.due) + ', ' + late + ' days ago.'); }
      if (open && !t.due && t.ghlCreated) { var age = Math.floor((nowMs - toMs(t.ghlCreated)) / 86400000); if (age > T.staleDays) add('taskStale', t, 'task', label, 'Created ' + when(toMs(t.ghlCreated)) + ', ' + age + ' days ago, no due date.'); }
      if (open && title) { var key = acctOf(t) + '|' + lc(title) + '|' + (t.cid || '') + '|' + (t.due || ''); if (seenTask[key]) add('taskDup', t, 'task', label, 'Same title, contact, and due date as an earlier task.'); else seenTask[key] = true; }
      if (t.cid && peopleBy[acctOf(t) + '|' + t.cid] === undefined) add('taskOrphan', t, 'task', label, 'The contact is not in the ' + (ACCOUNTS[acctOf(t)] || 'account') + ' list.');
      if (/^(dashboard test|test)\b/i.test(title)) add('taskTest', t, 'task', label, 'The title starts with a test word.');
      if (open && title && !hasDesc && GENERIC.indexOf(lc(title)) >= 0) add('taskGeneric', t, 'task', label, 'A generic title with no description.');
    });

    // ---- Contacts ----
    var byEmail = {}, byPhone = {}, byName = {}, tagUse = {}, tagCase = {};
    people.forEach(function (c) {
      var acct = acctOf(c), name = String(c.name || '').trim(), email = lc(c.email), ph = digits(c.phone), label = name || email || ph || 'No name';
      var detail = [c.company, c.email, c.phone].filter(Boolean).join(', ') || 'No company, email, or phone.';
      if (!name || (!email && !ph)) add('conEmpty', c, 'contact', label, !name ? 'No name.' : 'No email and no phone.');
      if (/\b(test|dummy)\b/i.test(name) && lc(name) !== 'dashboard test contact') add('conTest', c, 'contact', label, 'The name holds the word test or dummy.');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) add('conBadContact', c, 'contact', label, 'The email is not a full address: ' + c.email + '.');
      else if (ph && ph.length < T.minPhoneDigits) add('conBadContact', c, 'contact', label, 'The phone has only ' + ph.length + ' digits.');
      if (c.source !== undefined && !String(c.source || '').trim() && !(c.tags || []).length) add('conNoSource', c, 'contact', label, detail);
      var last = toMs(c.lastActivityAt) || toMs(c.lastUpdatedAt) || toMs(c.dateAdded);
      if (!isNaN(last)) {
        var months = (nowMs - last) / (30.44 * 86400000);
        if (months > T.dormantMonths && !openByCid[acct + '|' + c.id] && !dealByCid[acct + '|' + c.id]) add('conDormant', c, 'contact', label, 'Last activity ' + when(last) + ', about ' + Math.floor(months) + ' months ago.');
      }
      if (email) (byEmail[acct + '|' + email] = byEmail[acct + '|' + email] || []).push(c);
      if (ph.length >= T.minPhoneDigits) (byPhone[acct + '|' + ph] = byPhone[acct + '|' + ph] || []).push(c);
      if (name && c.company) (byName[acct + '|' + lc(name) + '|' + lc(c.company)] = byName[acct + '|' + lc(name) + '|' + lc(c.company)] || []).push(c);
      (c.tags || []).forEach(function (g) { var k = acct + '|' + lc(g); tagUse[k] = (tagUse[k] || 0) + 1; (tagCase[k] = tagCase[k] || {})[g] = true; });
    });
    var dupSeen = {};
    [['email', byEmail], ['phone', byPhone], ['name and company', byName]].forEach(function (pair) {
      Object.keys(pair[1]).forEach(function (k) { var g = pair[1][k]; if (g.length < 2) return; g.forEach(function (c) { var key = c.id + '|' + acctOf(c); if (dupSeen[key]) return; dupSeen[key] = true; add('conDup', c, 'contact', String(c.name || c.email || 'No name').trim(), 'Shares the ' + pair[0] + ' with ' + (g.length - 1) + (g.length === 2 ? ' other contact.' : ' other contacts.')); }); });
    });
    Object.keys(tagUse).forEach(function (k) {
      var variants = Object.keys(tagCase[k]), acct = k.split('|')[0];
      if (variants.length > 1) rows.conTagMess.push({ id: '', kind: 'tag', account: acct, accountName: ACCOUNTS[acct] || acct, title: variants.join(' / '), detail: 'The same tag in different capital letters.' });
      else if (tagUse[k] === 1) rows.conTagMess.push({ id: '', kind: 'tag', account: acct, accountName: ACCOUNTS[acct] || acct, title: variants[0], detail: 'Only one contact holds this tag.' });
    });

    // ---- Opportunities ----
    var oppSeen = {};
    deals.forEach(function (d) {
      var open = String(d.status || 'open') === 'open', label = String(d.name || '').trim() || 'No name';
      if (open && !(Number(d.value) > 0)) add('oppNoValue', d, 'deal', label, 'A value of zero.');
      if (open) { var up = toMs(d.updatedAt) || toMs(d.createdAt); if (!isNaN(up)) { var age = Math.floor((nowMs - up) / 86400000); if (age > T.oppStageDays) add('oppStale', d, 'deal', label, 'Last update ' + when(up) + ', ' + age + ' days ago.'); } }
      if (open && d.contactId) { var k = acctOf(d) + '|' + d.contactId + '|' + lc(label); if (oppSeen[k]) add('oppDup', d, 'deal', label, 'Same name as another open opportunity on this contact.'); else oppSeen[k] = true; }
      if (!d.contactId || peopleBy[acctOf(d) + '|' + d.contactId] === undefined) add('oppNoContact', d, 'deal', label, d.contactId ? 'The contact is not in the account list.' : 'No contact.');
    });

    var rules = RULES.map(function (r) {
      var ready = r.needs.every(function (n) { return loaded[n]; });
      var by = { OSAGE: 0, COMPLYDQ: 0, MAGIS: 0 };
      (ready ? rows[r.id] : []).forEach(function (x) { if (by[x.account] !== undefined) by[x.account]++; });
      return { id: r.id, group: r.group, label: r.label, help: r.help, ready: ready, total: ready ? rows[r.id].length : 0, byAccount: by, rows: ready ? rows[r.id] : [] };
    });
    return { rules: rules, thresholds: T, accounts: ACCOUNTS };
  }

  var api = { build: build, RULES: RULES, THRESHOLDS: THRESHOLDS, ACCOUNTS: ACCOUNTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OpsCleanup = api;
})(typeof window !== 'undefined' ? window : this);
