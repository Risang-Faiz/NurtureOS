import type { ProjectInput } from "@/lib/validation";
import { ProjectForm } from "../ProjectForm";

const EMPTY: ProjectInput = {
  slug: "",
  title: "",
  year: 2026,
  role: "",
  tags: [],
  summary: "",
  cover: { url: "/placeholder/New%20project?v=2&w=1600&h=1000", alt: "", width: 1600, height: 1000 },
  gallery: [],
  story: "## The problem\n\n\n## My role\n\n\n## Process\n\n\n## Result\n",
  links: [],
  featured: false,
  published: false,
};

export default function NewProjectPage() {
  return <ProjectForm id={null} initial={EMPTY} />;
}
