import { Fragment, ViewTransition } from "react";
import type { ReactNode } from "react";

/**
 * Title band at the top of every inner page (About, Careers, Services, Industries,
 * Case studies, Insights, Contact, legal pages). Uses the shared left-aligned practice
 * heading pattern (components/practice-heading.tsx). Renders the page's single <h1>.
 * Fast CSS keyframe entrance (eyebrow -> words -> lead, <= 1 s).
 */
export function PageIntro({
  eyebrow,
  title,
  lead,
  children,
  morphName,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  children?: ReactNode;
  /**
   * Shared-element name: the index card title with the same name morphs into this H1 on
   * navigation. The title then renders without the word-rise entrance, which would otherwise
   * play inside the morph (the new snapshot is live) and break the continuity.
   */
  morphName?: string;
}) {
  const titleWords = title.split(" ");

  return (
    <section aria-labelledby="page-title" className="site-container practice-top">
      <header className="practice-heading">
        {eyebrow && <p className="practice-label">{eyebrow}</p>}
        <h1 id="page-title" className="split-heading">
          {morphName ? (
            <ViewTransition name={morphName} share="morph" default="none">
              <span className="inline-block">{title}</span>
            </ViewTransition>
          ) : (
            titleWords.map((word, i) => (
            <Fragment key={`${word}-${i}`}>
              {i > 0 && " "}
              <span className="word-mask">
                <span className="word-rise" style={{ "--i": i } as React.CSSProperties}>
                  {word}
                </span>
              </span>
            </Fragment>
            ))
          )}
        </h1>
        {lead && <p className="practice-lead">{lead}</p>}
      </header>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

export default PageIntro;
