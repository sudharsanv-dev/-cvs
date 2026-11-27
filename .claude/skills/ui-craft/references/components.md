# Component composition

Use this file when writing or restructuring a component, its variants, or a registry
install. Examples assume React 19, Tailwind v4, and the shadcn conventions. Adapt names to
the project's existing kit when it has one.

## 1. The `cn` helper

```ts
// lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## 2. Variants with cva, React 19 style

```tsx
// components/ui/button.tsx
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  // Base: layout, focus, disabled, motion. Every state is defined here.
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium",
    "transition-[color,background-color,box-shadow,transform] duration-(--dur-fast) ease-out-quint",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 px-3",
        default: "h-10 px-4",
        lg: "h-12 px-6 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { loading?: boolean };

export function Button({ className, variant, size, loading, disabled, children, ...props }: ButtonProps) {
  return (
    <button
      data-slot="button"
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size }), className)} // consumer className LAST
      {...props}                                                   // ref arrives as a prop
    >
      {loading ? <Spinner aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
```

Rules shown above:
- The variant map is the public API. Callers never pass color classes to change a variant.
- `className` from the consumer is merged last so it can override layout (margins, width).
- `ref` is a normal prop in React 19: no `forwardRef`, no `displayName`.
- Loading keeps the same width (spinner replaces or precedes content, label stays) so the
  layout does not shift. `disabled` and `aria-busy` are set together.
- `active:scale-[0.97]` is press feedback within the 100 ms window.

## 3. Links that look like buttons

```tsx
import Link from "next/link";
<Link href="/contact" className={buttonVariants({ variant: "default", size: "lg" })}>
  Book a consultation
</Link>
```
A link navigates, a button acts. Never give a `<button>` an `href`, and never put
`role="button"` on a link. With Radix-based kits, `<Button asChild><Link …/></Button>` is the
equivalent. With Base UI-based kits, the `render` prop exists but always applies
`role="button"`, so use `buttonVariants` on the link instead.

## 4. Compound components and data-slot

```tsx
export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn(
        "@container/card grid grid-rows-subgrid gap-4 rounded-xl border bg-card p-6 text-card-foreground",
        className,
      )}
      {...props}
    />
  );
}
export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("grid gap-1.5", className)} {...props} />;
}
export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="card-title" className={cn("font-display text-lg font-semibold leading-tight", className)} {...props} />;
}
// CardDescription, CardContent, CardFooter follow the same shape.
```

- Every part carries `data-slot`, so a parent can style children without class coupling:
  `className="[&_[data-slot=card-title]]:text-xl"` or `has-[[data-slot=card-footer]]:pb-4`.
- Expose state as data attributes and style with variants:
  `data-[state=open]:bg-accent`, `data-[disabled]:opacity-50`,
  `aria-[invalid=true]:border-destructive`.
- Prefer composition (`<Card><CardHeader>…`) over a single component with 15 props.

## 5. Form fields

```tsx
<div data-slot="field" className="grid gap-2">
  <label htmlFor="email" className="text-sm font-medium">Work email</label>
  <input
    id="email" name="email" type="email" autoComplete="email" required
    aria-invalid={!!error || undefined}
    aria-describedby={error ? "email-error" : "email-hint"}
    className="h-11 rounded-md border border-input bg-background px-3 text-base
               focus-visible:outline-2 focus-visible:outline-ring
               aria-[invalid=true]:border-destructive"
  />
  {error
    ? <p id="email-error" className="text-sm text-destructive">{error}</p>
    : <p id="email-hint" className="text-sm text-muted-foreground">We reply within one business day.</p>}
</div>
```
- Visible label, always. Placeholder is an example, never the label.
- Inputs at 16 px (`text-base`) on mobile to stop iOS zoom. Height 44 px on touch UI.
- Error text next to the field, linked by `aria-describedby`. On submit failure, keep inline
  errors and move focus to an error summary that links to each field.
- Set `autoComplete` and correct `type`/`inputMode`. Allow paste and password managers.

## 6. Installing from registries

```bash
npx shadcn@latest init                      # once; writes components.json
npx shadcn@latest add button dialog         # shadcn/ui
npx shadcn@latest add @magicui/marquee      # Magic UI namespace
npx shadcn@latest add @aceternity/bento-grid
```
Aceternity needs its registry in `components.json`:
`"registries": { "@aceternity": "https://ui.aceternity.com/registry/{name}.json" }`.

After every install:
1. Read the generated file. Check its dependencies (many effect components need `motion`).
2. Replace hardcoded colors (`bg-neutral-900`, `text-gray-500`, hex values) with semantic
   tokens (`bg-background`, `text-muted-foreground`).
3. Add reduced-motion handling if the component animates without it.
4. Add `aria-hidden` to purely decorative effects and duplicated marquee content.
5. Confirm it does not ship a second copy of a component the project already has.

Effect components (spotlights, beams, shimmer borders, meteors, particles) are for the one
signature moment. One per page is the default, never several stacked in one viewport.

## 7. Server and client boundaries (Next.js App Router and similar)

- Pages, layouts, and static sections stay server components.
- Make the smallest leaf a client component: `"use client"` goes on `<RevealOnScroll>`,
  `<MobileNav>`, `<HeroCanvas>`, not on the page.
- Pass server-rendered content into client wrappers as `children` so the content still
  renders on the server.
- Providers (`MotionConfig`, `ReactLenis`, theme) live in one `app/providers.tsx` client file
  that wraps `{children}` in the root layout.
- Heavy client-only modules (three.js scenes) load with `next/dynamic` and `ssr: false`
  from inside a client component.

## 8. State checklist per component

| State | Requirement |
|---|---|
| Default | Uses semantic tokens only |
| Hover | Visible change, pointer devices only (`@media (hover: hover)` for anything beyond color) |
| Focus-visible | 2 to 3 px ring, 3:1 contrast, never removed |
| Active / pressed | Feedback within 100 ms, no layout shift |
| Disabled | Opacity 0.38 to 0.5, `disabled` attribute or `aria-disabled`, no hover effect |
| Loading | Same footprint, `aria-busy`, skeleton for waits over 1 s |
| Error | Message says what happened and how to fix it, color plus icon or text |
| Empty | Explains the state and offers the next action |
| Selected / current | `aria-selected` / `aria-current`, not color alone |
