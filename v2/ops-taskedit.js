// Task editing model for the Operations Dashboard (v01.00.39). Release 4.01 adds the Business field for a new task. Plain functions, no page or database code.
// A Dashboard task is edited as a draft, summarised in a Review Your Changes window, and saved on confirm.
// Every confirmed change writes one history entry that lists each field with its old and new value.
(function (root) {
  var FIELD_LABEL = { title: 'Title', desc: 'Description', owner: 'Owner', due: 'Due Date', status: 'Status', cid: 'Linked Contact', biz: 'Business' };
  var ORDER = ['title', 'desc', 'owner', 'due', 'status', 'cid', 'biz'];
  var US = '\u001F';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var CLIP = 300;

  function dueText(ymd) {
    if (!ymd) return 'No due date';
    var p = String(ymd).split('-');
    if (p.length !== 3) return String(ymd);
    return MON[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0];
  }
  function clip(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); n = n || CLIP; return s.length > n ? s.slice(0, n) + '...' : s; }
  function shown(field, v, n, ctx) {
    if (field === 'cid') return v ? ((ctx && ctx.contactName && ctx.contactName(v)) || 'A contact') : 'No contact';
    if (field === 'due') return dueText(v);
    if (field === 'desc') return v ? clip(v, n) : 'No description';
    if (field === 'title') return v ? clip(v, n) : 'No title';
    if (field === 'owner') return v ? String(v) : 'No owner';
    return v == null || v === '' ? 'None' : String(v);
  }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o || {}, k); }

  // Only the fields that differ from the saved task count as changes.
  function changes(task, draft) {
    var out = {};
    ORDER.forEach(function (k) {
      if (has(draft, k) && String(draft[k] == null ? '' : draft[k]) !== String(task[k] == null ? '' : task[k])) out[k] = draft[k];
    });
    return out;
  }

  // Returns '' when the draft can be saved, or the message to show. statuses is the list of allowed statuses (optional).
  function validate(task, ch, statuses) {
    if (has(ch, 'title') && !String(ch.title).trim()) return 'The title cannot be empty.';
    if (has(ch, 'due') && ch.due && !/^\d{4}-\d{2}-\d{2}$/.test(ch.due)) return 'Enter the due date as a full date.';
    if (has(ch, 'status') && statuses && statuses.indexOf(ch.status) < 0) return 'Choose a status from the list.';
    return '';
  }

  // The rows of the Review Your Changes window. The window shows 200 characters of long text. The history keeps 300.
  function rows(task, ch, n, ctx) {
    return ORDER.filter(function (k) { return has(ch, k); }).map(function (k) { return { field: FIELD_LABEL[k], from: shown(k, task[k], n || 200, ctx), to: shown(k, ch[k], n || 200, ctx) }; });
  }

  // A history entry is text with one line for the action, then one line for each changed field: Field, then the old value, then the new value,
  // joined by the unit separator character. The page splits the lines into rows. flat() turns any entry into a plain sentence for the Change Log.
  function lines(head, rs) {
    return [head].concat((rs || []).map(function (r) { return [r.field, clip(r.from), clip(r.to)].join(US); })).join('\n');
  }
  function saveText(who, title, rs) { return lines(who + ' saved changes to "' + clip(title, 120) + '" in the dashboard', rs); }
  function sentText(who, subject, rs, showFrom) {
    return lines(who + ' sent a change to GoHighLevel: ' + clip(subject, 160), (rs || []).map(function (r) { return showFrom === false || r.from === '' ? { field: r.field, from: '', to: r.to } : r; }));
  }

  // The history entry for an edit that saves at once (a subtask, a note, a board move, a bulk edit).
  function changeText(who, verb, task, ch) {
    var head = who + ' ' + verb + ' "' + clip(task.title, 120) + '"', rs = rows(task, ch, CLIP);
    if (rs.length) return lines(head, rs);
    if (has(ch, 'subs')) {
      var a = task.subs || [], b = ch.subs || [];
      if (b.length > a.length) return lines(head, [{ field: 'Subtask', from: '', to: b[b.length - 1].text }]);
      for (var i = 0; i < b.length; i++) if (a[i] && a[i].done !== b[i].done) return lines(head, [{ field: 'Subtask "' + clip(b[i].text, 60) + '"', from: a[i].done ? 'Done' : 'Open', to: b[i].done ? 'Done' : 'Open' }]);
    }
    if (has(ch, 'notes')) {
      var n = (ch.notes || [])[(ch.notes || []).length - 1];
      var tx = n && typeof n === 'object' ? n.text : n;
      if (tx) return lines(head, [{ field: 'Note', from: '', to: tx }]);
    }
    return head;
  }

  function fieldBase(f) { return String(f).replace(/ (added|removed)$/, ''); }
  function nameList(rs) {
    var seen = {}, out = [];
    rs.forEach(function (r) { var b = fieldBase(r.field); if (!seen[b]) { seen[b] = 1; out.push(b); } });
    return out;
  }
  // A short header that says what changed (release 2.02): "Changed Title, Owner, Status". More than four fields read "Changed 5 fields".
  function summaryOf(head, rs) {
    if (!rs.length) return head;
    var f = rs[0].field, ns = nameList(rs), list = ns.length > 4 ? ns.length + ' fields' : ns.join(', ');
    if (rs.length === 1 && rs[0].added && f === 'Note') return 'Added a note';
    if (rs.length === 1 && rs[0].added && f === 'Subtask') return 'Added a subtask';
    if (/^Subtask "/.test(f)) return 'Updated a subtask';
    if (/ sent a change to GoHighLevel: New task/.test(head)) return 'Created a task in GoHighLevel';
    if (/ sent a change to GoHighLevel/.test(head)) return 'Sent to GoHighLevel: ' + list;
    if (/ created ".*" in the dashboard/.test(head)) return 'Created a task';
    if (/ added access for /.test(head)) return 'Added access';
    if (/ changed access for /.test(head)) return 'Changed access: ' + list;
    return 'Changed ' + list;
  }

  // Splits a history entry into { head, who, task, summary, rows: [{ field, from, to, long, short, added }], quote }. An old one line entry keeps its head as the summary.
  function parse(text) {
    var parts = String(text == null ? '' : text).split('\n'), out = { head: parts[0], rows: [], quote: '' };
    out.who = (/^(\S+)\s/.exec(out.head) || [])[1] || '';
    out.task = (/"([^"]*)"/.exec(out.head) || [])[1] || '';
    parts.slice(1).forEach(function (ln) {
      var f = ln.split(US);
      if (f.length < 3) { out.head += ' ' + ln; return; }
      var added = f[1] === '', quoted = added && (f[0] === 'Note' || f[0] === 'Subtask');
      if (added) { out.rows.push({ field: f[0], from: '', to: f[2], long: false, short: false, added: true, quoted: quoted, plain: !quoted }); return; }
      var longv = f[1].length > 34 || f[2].length > 34;
      out.rows.push({ field: f[0], from: f[1], to: f[2], long: longv, short: !longv, added: false, quoted: false, plain: false });
    });
    out.summary = summaryOf(out.head, out.rows);
    return out;
  }

  // The Change Log sentence: the summary, then the task (or the person for an access change), as one sentence.
  function sentence(text) {
    var p = parse(text);
    if (!p.rows.length) return p.head;
    var tail = p.task ? (/ (added|changed) access for /.test(p.head) ? ' for ' + p.task : ' on "' + p.task + '"') : '';
    return p.summary + tail + '.';
  }

  // The plain sentence form, for the Change Log and anywhere that shows one line.
  function flat(text) {
    var p = parse(text);
    if (!p.rows.length) return p.head;
    return p.head + '. ' + p.rows.map(function (r) {
      return r.added ? (r.quoted ? r.field + ' "' + r.to + '"' : r.field + ' ' + r.to) : r.field + ' from ' + r.from + ' to ' + r.to;
    }).join('; ') + '.';
  }

  var api = { FIELD_LABEL: FIELD_LABEL, dueText: dueText, clip: clip, changes: changes, validate: validate, rows: rows, lines: lines, saveText: saveText, sentText: sentText, changeText: changeText, parse: parse, flat: flat, sentence: sentence, US: US };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OpsTaskEdit = api;
})(typeof window !== 'undefined' ? window : this);
