# Copy suggestions for owner approval

From the 2026-11-28 site audit (section 8b). Nothing here has been applied: owner-sourced copy (from the onrender site) and any claim that needs evidence stays unchanged until you approve. Mark each line **OK** / **change** / **keep** and I will apply the approved rewrites in English and Arabic together.

Notes since the audit:
- The About page and Case Studies headline wording was already adjusted for accuracy (see the About/Careers commits).
- Items that refer to removed content (home.why, home.insights, about.mission, careers.body) no longer apply; they were deleted as dead code.

### Findings

**(a) Owner-sourced copy taken from the onrender site. Rewrites need the owner's OK.** Provenance comes from the comments at `content/site.ts:123-127`, `:397`, `:480`, `:571`, `:827`, `:1174` and `:4` (leaders).

1. `site.ts:410`: "the most reliable and preferred partner in Oracle's illustrious realm of HCM Cloud… prestigious headquarters… radiates commitment… amplify our global reach and prowess". This is shown on /about (`app/about/page.tsx:103`). It makes an unverifiable superlative claim and the tone is overblown. Suggested rewrite: "Cloud Vantage Solutions is an Oracle Partner focused on Oracle HCM Cloud, serving clients in the Middle East and the USA. Our registered office is in Madurai, and our offshore delivery centres in Madurai and Chennai, India, run our project work."
2. `site.ts:411`: "Unleashing the power… we facilitate organisations streamline… for unparalleled efficiency". The grammar is broken ("facilitate organisations streamline", "encompassing from employee Experience"). Suggested rewrite: "We help organisations simplify their HR processes on Oracle HCM Cloud, covering employee experience, HR and benefits, talent and recruiting, workforce management, HR analytics and payroll."
3. `site.ts:411-412`: paragraphs 2 and 3 repeat the same module list. `:412` repeats again at `:1143` and `:1151`. Suggestion: merge 2 and 3 into one paragraph.
4. `site.ts:414`: "Unlock the potential of innovation and discover the transformation with us." This is filler. Suggested rewrite: "Talk to us about your next Oracle HCM project."
5. `site.ts:427` and `:431`: "globally preeminent", "unrestrained commitment… unparalleled contentment within an ambiance of unbridled joy". This text is **not rendered**: `about.drivingForce` and `about.mission` have no consumers outside site.ts, and /about uses `aboutPage.vision/mission` at `:1134-1135`. Suggestion: remove it or replace it with the `:1134-1135` lines.
6. `site.ts:275`: "20+ Years of Oracle Cloud Mastery". This contradicts the facts: Oracle Fusion Cloud is younger than 20 years, and the 20+ years is the founder's career (`:91`). Suggested rewrite: "20+ Years of Oracle HCM Experience". (`home.why` is also not rendered, since it has no consumer.)
7. `site.ts:220`: "Years in operation", while `:182` says "Years of Experience". "In operation" implies the company is 20+ years old; `aboutPage.milestones` at `:1149` says only "Founded by industry veterans". Suggestion: use "Years of experience" everywhere. Note that `home.stats` appears unused, because pages read `trustStrip.stats`.
8. `site.ts:282`: "state-of-the-art… guarantees enterprise-grade… highly cost-effective, round-the-clock". Suggested rewrite: "Strategy and architecture are led from Madurai, with delivery and support teams in Chennai and Madurai working across client time zones." The "24/7" claim at `:283` and `:208` is unconfirmed.
9. `site.ts:276`: the text says "real estate, healthcare, and logistics", but the points at `:289` list Real Estate, Oil/Gas/Automotive and Pharmacy/Healthcare. The industries are inconsistent.
10. `site.ts:575`: "Precision-engineered cloud architecture." This is the /services H1. Suggested rewrite: "Oracle Fusion HCM services, module by module."
11. `site.ts:228`: "Comprehensive fusion solutions tailored to elevate your enterprise architecture." Suggested rewrite: "Six Oracle Fusion HCM practices, from Core HR to integrations and reporting."
12. `site.ts:588`: "unparalleled clarity… robust… seamless". Suggested rewrite: "…manage the workforce from hire to retire. Our functional consultants configure enterprise structures, position hierarchies and compliance rules, set up employee and manager self-service, and build guided journeys for everyday HR tasks."
13. `site.ts:610`: "integrate seamlessly with third-party banking networks". "Setup" is also misused as a verb. Suggested rewrite: "set up retroactive pay processes and build payment file integrations with your banks."
14. `site.ts:632`: "effortlessly… frictionless". Suggested rewrite: "…approval workflows and delegation rules keep manager decisions moving."
15. `site.ts:599`, `:621`, `:665`, `:676`, `:685` and `:687` contain unsupported metrics: "100% Redwood Compatible", "99.98% Calculation Accuracy", "AI-Powered Candidate Match", "100% upgrade safety", "Zero Upgrade-Impact" and "Sub-Second Page Telemetry". The last one is meaningless. Suggested replacements: "Built on Redwood pages", "Parallel-run reconciliation", "Upgrade-safe extensions" and "Extensions built in VBS".
16. `site.ts:651`, `:673` and `:695` use "high-caliber… intelligent HCM", "elevate" and "robust". Suggested rewrites: "Hire, develop and retain people with Oracle Recruiting and Talent", "Extend Oracle HCM pages with Redwood and VBS", and "Plan data migrations, schedule extracts and build BI reports".
17. Leader bios. At `:91`, "over 20+ years" is redundant. At `:107`, "C. S. ILAMPOORANAN" is in all caps, "technical lead" conflicts with the role "Technical Head" at `:105`, and "experience" is doubled. At `:115`, "clients needs" is missing an apostrophe. The names are formatted inconsistently across `:88`, `:96` and `:104`. All LinkedIn links (`:92`, `:100`, `:108`, `:116`) point to the company page.
18. `site.ts:405` uses "Architecting enterprise futures". `:441` uses "unsurpassed technical quality"; suggested rewrite: "Delivering careful, well-tested work". `:1176` uses "can transform your organization"; suggested rewrite: "Tell us what you want to change in Oracle Fusion HCM."
19. `site.ts:877`: "Discover proven strategies to optimize…". `:859` says "comprehensive roadmap", but the title at `:857` says "Practical Roadmap".

**(b) Copy written during the redesign. This can be fixed directly.**

20. `site.ts:204`: "connected delivery model… enterprise-grade support to deliver consistent results". Suggested rewrite: "Consultants in Chennai and Madurai work as one team with your HR and IT staff, across regions and time zones."
21. `site.ts:1161`: "Seamless integrations and secure data migration." Suggested rewrite: "Integrations, data migration and reporting."
22. `site.ts:1018` and `:1036`: "practical insights to modernize HR, drive adoption, and create lasting business impact". Suggested rewrite: "Articles on trends, architecture, migration and Redwood for Oracle Fusion HCM teams."
23. `site.ts:1052-1054` makes a false promise. It says "delivered to your inbox", but "Subscribe to updates" links to /contact (`app/insights/page.tsx:66`) and no newsletter exists. Suggested rewrite: "Want new articles? Ask us to add you to our update list." with the button "Request updates".
24. `site.ts:1066` uses "Innovate, grow, and make an impact". `:1077` adds "AI" as a growth area, which is not sourced. `:1078` uses "Be at the forefront". `:1106` uses "accelerate your career". Suggested lead rewrite: "Work on Oracle Fusion HCM projects with functional, technical and Redwood specialists in Chennai and Madurai."
25. `site.ts:1135`: "innovative, reliable and scalable… drive business value". `:1167`: "driving our vision, strategy and delivery excellence". Suggested rewrite for `:1167`: "The people who lead our delivery, technology and client work."
26. `site.ts:715`, the /industries meta description, reads abstract: "A system only makes sense in the context of…". Suggested rewrite: "How we configure Oracle Fusion HCM for the workforce rules of each sector." The industry entries at `:718-748` (Manufacturing, Financial services, Retail) do not match the sector list at `:328` (Real Estate…Health).
27. `site.ts:1340` (Terms) says "the careers link opens a separate recruitment service". This contradicts the on-site application form at `:489-491`. The privacy notice at `:1296-1319` covers only the inquiry form, yet the careers form at `:504` and the assistant lead form at `:1508` both link to it.
28. Assistant naming. `site.ts:1474` uses "Ask Cloud Vantage AI Assistant", and `components/assistant/chat-view.tsx:50` uses "Lead from the website AI assistant". However, `:1480` says the assistant uses no AI service and `:1477` calls it a "Site guide". Suggested rewrite for `:1474`: "Ask Cloud Vantage site guide". Also, "Thinking..." at `:1492` and "services..." at `:1494` use three dots, while the rest of the site uses "…".
29. Spelling is mixed: centre/centres appears 8 times and center/centers 3 times (`:282`, `:462`, `:1185`); organis- appears 3 times and organiz- 7 times. `:462` mixes both spellings in one sentence.
30. The insight article bodies (`content/insight-articles.ts:10-360`) are measured and specific, with no buzzword hits. The hard-coded component strings (`components/contact/discovery.tsx:21,34`, `lib/assistant/site-navigator.ts:112-133`) are plain and fine.

### Proposed changes

1. Fix the category (b) items 20-29 in `site.ts` and the matching keys in `site.ar.ts`. Risk: low. The Arabic overlay merges by key and index, so do not reorder arrays. Playwright text assertions may need updating; grep `tests/e2e` for the old strings.
2. Fix the Terms and Privacy text (item 27) as a draft. Pages stay `approved: false`. Risk: low, but it needs legal review.
3. Remove the unrendered `about.drivingForce`, `about.mission` and `home.why` (or tidy them up), and confirm `home.stats` is unused. Risk: low to medium, because the Arabic overlay keys must be removed too or type merging may break. Run `tsc --noEmit`.
4. Present the category (a) rewrites (items 1-19) to the owner as a side-by-side list, and apply them only after approval. Risk: low technically. The content risk is changing owner wording.
5. Normalise to one spelling, after the owner picks one. Risk: low. Watch the search index and the assistant matching on "centre".

### Needs owner decision

- Can the superlatives and metrics be kept, or do they need evidence? These are "most reliable and preferred partner", "99.98% Calculation Accuracy", "100% Redwood Compatible", "24/7 support" and "Certified HCM Consultants".
- Does "20+ years" mean the company's age or the founder's experience?
- Which industries are definitive: the 10-sector list at `:328` or the three entries at `:713-750`?
- British or American spelling (centre/organisation vs center/organization)?
- Is there a real newsletter? If not, approve removing "Subscribe".
- Do you approve fixing the leader bio grammar and the all-caps name, and do you have personal LinkedIn URLs?
