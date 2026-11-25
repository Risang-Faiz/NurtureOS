/**
 * Markdown from the content layer (project stories), rendered on the server.
 * Raw HTML is never rendered and unsafe link protocols are dropped
 * (react-markdown defaults). External links open in a new tab.
 */
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
  a: ({ href, children }) => {
    const external = typeof href === "string" && /^https?:\/\//.test(href);
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  },
  img: ({ src, alt }) =>
    typeof src === "string" ? (
      // Inline story images have no known size; the gallery is the main place for pictures.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt ?? ""} loading="lazy" className="rounded-2xl" />
    ) : null,
};

export function Markdown({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`prose-polaris ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
