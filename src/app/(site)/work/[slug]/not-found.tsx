import { HillNotFound } from "@/components/HillNotFound";
import { copy } from "@/content/copy";

/** A project slug that doesn't exist (or isn't published). */
export default function ProjectNotFound() {
  return <HillNotFound title={copy.project.notFoundTitle} lead={copy.project.notFoundLead} href="/#work" label={copy.project.back} />;
}
