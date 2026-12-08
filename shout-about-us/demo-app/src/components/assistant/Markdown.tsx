import ReactMarkdown, { type Components } from "react-markdown";

const COMPONENTS: Components = {
  p: (props) => <p className="leading-relaxed [&:not(:first-child)]:mt-2" {...props} />,
  ul: (props) => <ul className="mt-2 list-disc space-y-1 pl-5" {...props} />,
  ol: (props) => <ol className="mt-2 list-decimal space-y-1 pl-5" {...props} />,
  strong: (props) => <strong className="font-semibold" {...props} />,
  a: (props) => <a className="text-primary underline underline-offset-2" target="_blank" rel="noreferrer" {...props} />,
  code: (props) => <code className="rounded bg-background/60 px-1 py-0.5 font-mono text-[0.85em]" {...props} />,
  h1: (props) => <p className="mt-2 font-semibold" {...props} />,
  h2: (props) => <p className="mt-2 font-semibold" {...props} />,
  h3: (props) => <p className="mt-2 font-semibold" {...props} />,
};

/** Renders the assistant's Markdown answers. Raw HTML in an answer is shown as text, never run. */
export function Markdown({ children }: { children: string }) {
  return <ReactMarkdown components={COMPONENTS}>{children}</ReactMarkdown>;
}
