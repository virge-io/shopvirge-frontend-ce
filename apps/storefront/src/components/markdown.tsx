import ReactMarkdown from 'react-markdown';

/** Shop content (descriptions, legal texts) is Markdown. Raw HTML is not rendered. */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div
      className={
        className ??
        'prose-content [&_a]:text-primary space-y-3 leading-relaxed [&_a]:underline [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc'
      }
    >
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}
