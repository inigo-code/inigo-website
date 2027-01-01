// /search.json: everything the site-wide search can open. t title, k kind, u address, s a line under the title,
// w extra words to match, p 1 = shown before anything is typed.
export default class {
  data() { return { permalink: "/search.json", eleventyExcludeFromCollections: true }; }
  render({ collections, cv, orlab, statlab, site }) {
    const course = new Map(cv.teaching.flatMap((a) => a.courses.map((c) => [c.slug, { ...c, area: a.area, areaId: a.id }])));
    const plain = (s) => String(s || "").replace(/\*\*|<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    const heads = (md) => [...String(md || "").matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => plain(m[1]));
    const out = [];
    const add = (t, k, u, s, w, p) => out.push({ t, k, u, s: plain(s), w: plain([].concat(w || []).join(" ")), ...(p ? { p: 1 } : {}) });

    add(orlab.name, "Tools", "/tools/or/", orlab.paper, [orlab.intro, "operations research solver calculator"], 1);
    add(statlab.name, "Tools", "/tools/stats/", statlab.paper, [statlab.intro, "calculator"], 1);
    for (const [lab, name] of [[orlab, orlab.name], [statlab, statlab.name]])
      for (const [slug, t] of Object.entries(lab.tools)) {
        const page = collections.all.find((i) => i.url === `/tools/${slug}/`);
        add(t.title, "Tool", `/tools/${slug}/`, `${name}, step by step`, [t.text, ...((page && page.data.keywords) || [])]);
      }
    for (const n of collections.resources) {
      const c = course.get(n.data.course);
      add(n.data.title, "Study note", n.url, c ? c.title : "", [n.data.description, ...(n.data.keywords || []), ...heads(n.rawInput), ...(n.data.faq || []).map((f) => f.q)]);
    }
    for (const a of collections.articles)
      add(a.data.title, "Article", a.url, a.data.description, [...(a.data.keywords || []), ...heads(a.rawInput)]);
    for (const c of course.values()) add(c.title, "Paper I teach", `/resources/#${c.areaId}`, `Semester ${c.sem}, ${c.area}`, "syllabus course subject");
    for (const p of cv.publications) add(p.title, p.type, "/cv/#publications", [p.venue, p.year].filter(Boolean).join(", "), [p.citation, "research publication"]);
    add("Resources", "Page", "/resources/", "Study notes, OR Lab, Stats Lab and the papers I teach", "students notes download", 1);
    add("Curriculum vitae", "Page", "/cv/", "Positions, publications, teaching and talks", "cv resume biodata education qualifications experience", 1);
    add("Contact", "Page", "/contact/", "Invite me to speak, ask a question or volunteer", "email message phone invite speaker guest lecture address map", 1);
    add("About", "Page", "/about/", "Teacher, researcher and volunteer", "biography story photo");
    add("Articles", "Page", "/articles/", "Writing on management", "essays blog");
    add("TOSS Charitable Trust", "Page", "/community/", "Community work in Tiruchirappalli", "volunteer donate talent fest ngo team of social service");
    add("In the news", "Page", "/press/", "Reports in The Hindu, The Times of India and others", "press newspaper media coverage");
    add("The App Playbook", "Page", "/playbook/", "Build your first app with an AI coding agent", "playbook download android google play claude");
    add("Heart Apps", "Website", site.heartApps.url, "Free apps for Android, iPhone and Windows", "apps mentor heart prompt heart watch heart kural heart");
    return JSON.stringify(out);
  }
}
