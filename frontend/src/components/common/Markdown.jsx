import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

export default function Markdown({ children, className, streaming = false }) {
  return (
    <div className={cn("prose-meridian", streaming && "[&>*:last-child]:caret", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children || ""}</ReactMarkdown>
    </div>
  );
}
