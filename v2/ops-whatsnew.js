// What's New window (release 3.01). Entries are plain sentences for the people who use the dashboard.
// catchUp covers everything since v01.00.28. releases holds one entry for each later release, newest last.
// A browser that has never closed the window is treated as sitting on v01.00.28 and sees the catch up plus every release entry.
// Every staging build adds an entry whose id equals the build number. A production release shows the entries up to its own number.
(function () {
  var ORDER = ['Tasks', 'Contacts and Opportunities', 'Navigation and Look', 'Settings and Access', 'Speed and Privacy'];
  var catchUp = [
    { name: 'Tasks', items: [
      'Dashboard tasks save in three steps: Save, Review Your Changes, then Confirm And Save.',
      'Every change writes a History entry that says what changed, with who and when, and a From and To for each field.',
      'Task Details has a new layout with a Linked Contact, a GoHighLevel account band, and a highlight on the task you opened.',
      'Add Task filters contacts by business, supports search, and shows names in proper case.',
      'Edits to GoHighLevel tasks stay in the dashboard. People with GHL Write Access can send them to GoHighLevel after the review step.',
      'The Conflict card shows the real dashboard and GoHighLevel dates.'
    ] },
    { name: 'Contacts and Opportunities', items: [
      'The contact record follows the GoHighLevel layout: Details, Activity, and a right panel for Tasks, Notes, Opportunities, and Appointments.',
      'Edit a contact with one Edit, one Save, and one review window (GHL Write Access).',
      'Jump To A Contact searches across contacts from the record.',
      'Deals are now called Opportunities. Edit Opportunity changes stage, status, and value (GHL Write Access).',
      'Magis Courts joins Osage and ComplyDQ as a GoHighLevel account.'
    ] },
    { name: 'Navigation and Look', items: [
      'The Businesses group is now Tasks, with a colour dot beside each business name.',
      'Content Review has a dropdown: ComplyDQ, and Magis Courts (Pending integration).',
      'The Change Log reads as one sentence per change, with a Details button that opens the full change.',
      'Overview shows open Opportunities by stage.'
    ] },
    { name: 'Settings and Access', items: [
      'Settings has three tabs: General, User Management (Admins), and Usage.',
      'Your Settings, time zone, and start page save for you and apply to every date and time.',
      'The Usage tab shows reads, writes, and sync health.',
      'User Management has a side panel, a Businesses grid, and a task scope that can include selected people.'
    ] },
    { name: 'Speed and Privacy', items: [
      'Pages load faster and read far less data.',
      'The saved copy in your browser is removed when you sign out or when a different person signs in.'
    ] }
  ];
  var releases = [
    { id: '3.01', groups: [
      { name: 'Settings and Access', items: [
        'Usage tab: the sync health pill turns red only when the sync reports an error or has never run successfully.',
        'A What\'s New window opens after each release. The What\'s New button in Settings, General opens the full list.'
      ] },
      { name: 'Navigation and Look', items: [
        'Feature Pipeline lists finished work in a Shipped group, and the backlog shows the next major features.'
      ] }
    ] },
    { id: '3.02', groups: [
      { name: 'Tasks', items: [
        'Review activity creates Dashboard tasks named after the post: changes requested, a fully approved batch, a batch ready for review, and a missed review date. A task opens its post with Open Post In Content Review.'
      ] },
      { name: 'Navigation and Look', items: [
        'Content Review opens as a page of the dashboard, with the dashboard sign in and the dashboard theme.'
      ] },
      { name: 'Settings and Access', items: [
        'User Management sets each person\'s Content Review role (Commenter or Approver) and whether they can upload batches.'
      ] }
    ] },
    { id: '3.03', groups: [
      { name: 'Navigation and Look', items: [
        'The dashboard now works on a phone with the same features as the desktop: a bottom bar, a Menu, full screen Task Details, and cards for Contacts and Opportunities.',
        'Long lists on a phone show the first few items, with View All or Show More for the rest.'
      ] },
      { name: 'Tasks', items: [
        'Content Review creates the review task for Commenters as well as Approvers.'
      ] }
    ] },
    { id: '3.04', groups: [
      { name: 'Navigation and Look', items: [
        'On a phone, Contacts has one row of controls (Search, Filters, Select), and Select shows the checkboxes and the Export button.',
        'On a phone, a contact record shows one section at a time (Details, Activity, Tasks, Notes, Opportunities, Appointments), with Previous and Next at the bottom centre.'
      ] }
    ] },
    { id: '4.01', groups: [
      { name: 'Tasks', items: [
        'Tasks has an Add Task button (a plus) next to Clear Filters. It opens a new task in the full Task Details view, with Subtasks, Notes, Linked Contact, and History.',
        'A new task saves with Save and the Review Your Task window. Discard removes the new task before anything is stored.',
        'Add Follow-Up is gone. Add Task links a contact.'
      ] },
      { name: 'Navigation and Look', items: [
        'The round blue button in the corner is now the Knowledge Base button, with a chat icon. It opens Ask The Knowledge Base on every page.'
      ] },
      { name: 'Speed and Privacy', items: [
        'The sync follows core hours (Monday to Friday, 8 AM to 6 PM Central Time) with a lighter pace in the evening, overnight, and on weekends, so data refreshes most often when the team works.'
      ] }
    ] },
    { id: '4.02', groups: [
      { name: 'Settings and Access', items: [
        'The Usage tab has a Web Requests tile (how many of the daily Apps Script web requests the sync used) and a Sync Pace tile (how often the sync runs right now).'
      ] },
      { name: 'Speed and Privacy', items: [
        'The sync makes fewer calls to the database when the write queue was just checked.',
        'A safeguard in the sync script keeps GoHighLevel writes off for any Firebase project other than the live one.'
      ] }
    ] },
    { id: '4.03', groups: [
      { name: 'Tasks', items: [
        'A GoHighLevel task shows a read only GoHighLevel Owner line in Task Details.'
      ] },
      { name: 'Contacts and Opportunities', items: [
        'The contact record shows Do Not Disturb and Followers (read only) when GoHighLevel sends them.',
        'The Activity feed has Tags and Tasks events, from changes made in the dashboard.',
        'Edit Opportunity can change the Opportunity Name and the Opportunity Owner (GHL Write Access).'
      ] },
      { name: 'Settings and Access', items: [
        'The Usage tab splits Actions into four kinds: Logged changes, Tasks created, Sent to GoHighLevel, and Contact notes.',
        'A new Clean Up page lists old, empty, and duplicate tasks, contacts, and opportunities by account. The page only lists findings and changes nothing.'
      ] },
      { name: 'Navigation and Look', items: [
        'On a phone, User Management, Change Log, and the Usage tables are cards. Each card shows a label for every value, and nothing scrolls sideways.',
        'The Guided Tour works on a phone. Start the tour from the Menu. The tour keeps its 11 cards and points at the bottom bar and the task cards.',
        'The Guided Tour card named A Task shows again on the desktop (it skipped itself before).'
      ] }
    ] }
  ];

  function nums(v) { return String(v || '').replace(/^v/i, '').split('.').map(function (x) { return Number(x) || 0; }); }
  function cmp(a, b) {
    var x = nums(a), y = nums(b), n = Math.max(x.length, y.length);
    for (var i = 0; i < n; i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0 ? -1 : 1; }
    return 0;
  }
  function current() { return String(window.OPS_RELEASE || ''); }
  function merge(lists) {
    var by = {};
    lists.forEach(function (groups) {
      groups.forEach(function (g) { (by[g.name] = by[g.name] || []).push.apply(by[g.name], g.items); });
    });
    return ORDER.filter(function (n) { return by[n]; }).map(function (n) { return { name: n, items: by[n] }; });
  }
  function key(email) { return 'opsWhatsNew:' + String(email || '').toLowerCase(); }
  function seen(email) { try { return window.localStorage.getItem(key(email)) || ''; } catch (e) { return ''; } }
  function markSeen(email) { try { window.localStorage.setItem(key(email), current()); } catch (e) { /* storage blocked: the window shows again next time */ } }
  function upTo(r) { return !current() || cmp(r.id, current()) <= 0; }
  function all() { return merge([catchUp].concat(releases.filter(upTo).map(function (r) { return r.groups; }))); }
  function since(lastSeen) {
    if (!lastSeen) return all();
    return merge(releases.filter(function (r) { return upTo(r) && cmp(r.id, lastSeen) > 0; }).map(function (r) { return r.groups; }));
  }
  window.OpsWhatsNew = { catchUp: catchUp, releases: releases, since: since, all: all, seen: seen, markSeen: markSeen, current: current, compare: cmp };
})();
