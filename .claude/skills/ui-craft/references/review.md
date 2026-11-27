# Review and pre-delivery gate

Use this file for review mode, and as the final check in build mode.

## 1. Review process

1. **Task.** What is the user trying to do on this screen? What is the primary action?
2. **Scope.** Component, feature, page, or flow. Pick the review type below.
3. **System.** Does the project have tokens, a component kit, or a design file? Compare
   against it. Deviations need a documented reason.
4. **Pillars.** Evaluate Frictionless, Craft, and Trustworthy (section 3).
5. **Classify** every issue as Blocking, Major, or Minor, and tag it Pillar, System,
   Aesthetic, Accessibility, Motion, or Performance.
6. **Recommend** a concrete fix for each issue, naming the token, component, or recipe.
7. **Verify** in a browser where possible: screenshots at 375 and 1440 px, light and dark,
   keyboard only, reduced motion, 200 percent zoom.

## 2. Review types

| Type | Focus | Must check |
|---|---|---|
| PR review | Implementation | Token usage (no raw hex or px), kit components reused, ARIA, states, no new duplicate components |
| Creative review | Direction | Clear concept tied to the subject, no generic tells, one signature moment, complexity matches the vision |
| Flow review | Task path | 3 interactions or fewer to the core task, 1 or 2 primary actions, progressive disclosure, back and cancel everywhere |
| Accessibility audit | WCAG 2.2 AA | Keyboard path, screen reader (NVDA, VoiceOver, or Narrator), contrast in both themes, 200 percent zoom and reflow at 320 px |
| Motion audit | Purpose and cost | Each animation passes the purpose test, reduced-motion branch exists, transform and opacity only, no jank in a performance trace |
| System compliance | Consistency | Variants and spacing match the system, deviations documented with a plan to align |

## 3. Pillars

**Frictionless (insight to action)**
- Core task completes in 3 interactions or fewer.
- One obvious primary action per view (two at most). No competing primary buttons.
- Every screen answers "what can I do here" and "what happens next".
- No dead ends. Back, cancel, and close are always available. Deep links work.
- Smart defaults instead of configuration up front.

**Craft (quality is in the details)**
- Semantic tokens only. Every state from the component state table exists.
- A distinctive direction derived from the subject. None of the generic tells.
- Typography: deliberate faces, a real scale, measure 60 to 75 characters, 16 px body.
- Motion passes the purpose test and has a reduced-motion branch.
- Accessible at WCAG 2.2 AA. Tested in light, dark, and forced-colors (high contrast) mode.

**Trustworthy**
- Errors say what happened and how to fix it. They never blame the user or apologise vaguely.
- Loading, empty, and partial states are honest and specific.
- AI-generated content is labeled as such.
- Real people, logos, and numbers only. No fabricated testimonials or metrics.

## 4. Severity

- **Blocking**: must fix before merge or release. Examples: keyboard trap, missing label on
  a required input, text contrast under 4.5:1, horizontal scroll at 375 px, a scroll scene
  with no reduced-motion branch, content invisible without JavaScript, broken primary flow.
- **Major**: should fix. Examples: hardcoded colors, missing hover, focus, or disabled
  states, two competing primary actions, layout shift from images or fonts, generic
  template aesthetic on a brief that asked for distinction, animation of layout properties.
- **Minor**: consider. Examples: inconsistent icon stroke, uneven spacing step, copy that
  could be plainer, an extra decorative effect that could be removed.

## 5. Report template

```markdown
## Design review: <component / page / flow>

**Context.** <user task, scope, aesthetic direction if new>
**Verdict.** Pass | Needs work | Blocked: needs design input
<one-line assessment>

| Pillar | Status | Notes |
|---|---|---|
| Frictionless | Pass / Attention / Blocking | … |
| Craft | Pass / Attention / Blocking | … |
| Trustworthy | Pass / Attention / Blocking | … |

### Blocking
1. **[Accessibility]** `path/to/file.tsx:42`. <issue>. Fix: <token / component / code>.

### Major
1. **[System]** …

### Minor
1. **[Aesthetic]** …

### What works
- <specific strengths worth keeping>
```

Verdict rules: **Pass** when there is nothing Blocking and Major issues do not affect the
core task. **Needs work** when there is any Major issue on the core task, or several Majors.
**Blocked** when anything is Blocking, or the direction itself needs a design decision.

## 6. Pre-delivery checklist (build mode)

**Direction**
- [ ] The plan (direction, palette, type, layout, signature moment, motion budget) was written and critiqued.
- [ ] No generic tells from the skill's list, unless the brief asked for them.
- [ ] One signature moment; one accessory removed.
- [ ] Real content and plain, specific copy. Buttons say what they do.

**Tokens and components**
- [ ] No raw hex or arbitrary pixel values in components.
- [ ] Light and dark palettes each pass contrast: text 4.5:1, UI and focus 3:1.
- [ ] Every interactive component has all states; pressed and loading do not shift layout.
- [ ] Registry components restyled to tokens and given reduced-motion handling.
- [ ] One SVG icon family at one stroke weight. No emoji icons.

**Layout**
- [ ] 375, 768, 1024, 1440 px checked. No horizontal scroll. Zoom not disabled.
- [ ] Media has reserved space. CLS under 0.1. Below-the-fold media lazy-loaded.
- [ ] Sticky headers do not hide focused elements (`scroll-padding-top`).

**Accessibility**
- [ ] Full keyboard path with visible focus, logical order, no traps; Escape closes overlays.
- [ ] Landmarks, one `h1`, heading levels in order, skip link on content-heavy pages.
- [ ] Labels on every input, errors linked with `aria-describedby`, alt text on meaningful images.
- [ ] Color is never the only signal. Pointer targets 24 px minimum (44 px on touch UI).

**Motion and performance**
- [ ] Every animation passes the purpose test. One orchestrated moment at most.
- [ ] Reduced motion: CSS media query, `MotionConfig reducedMotion="user"`, `gsap.matchMedia`.
- [ ] Only transform and opacity animate. Long loops have a pause control.
- [ ] Content is visible with JavaScript disabled or before hydration.
- [ ] WebGL: lazy-loaded, poster first, DPR clamped, paused off-screen, fallback present.
