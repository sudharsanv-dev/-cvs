import { ViewTransition, type ReactNode } from "react";

/**
 * Route transition (redesign Phase 5). Templates remount on navigation, so React's
 * <ViewTransition> runs the page's exit/enter (CSS `.page-exit` / `.page-enter` in globals.css).
 * Renders no styles of its own: content is fully visible in the HTML and without JS
 * (the earlier template's `opacity:0` wrapper was the Entry 25 bug; do not reintroduce it).
 * `default="none"`: only navigations animate, not other transitions such as form submits.
 * Re-exported by the collection segments so /services → /services/[slug] also transitions.
 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
