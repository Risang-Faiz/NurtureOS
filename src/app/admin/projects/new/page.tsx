import type { ProjectInput } from "@/lib/validation";
import { ProjectForm } from "../ProjectForm";

/** A new project: current year, empty story, placeholder cover until one is uploaded. */
const EMPTY: ProjectInput = {
  slug: "",
  title: "",
  year: new Date().getFullYear(),
  role: "",
  client: "",
  timeline: "",
  team: "",
  tags: [],
  summary: "",
  cover: { url: "/placeholder/New%20project?v=2&w=1600&h=1000", alt: "", width: 1600, height: 1000 },
  gallery: [],
  problem: "",
  contribution: "",
  process: "",
  result: "",
  story: "",
  links: [],
  featured: false,
  published: false,
};

export default function NewProjectPage() {
  return <ProjectForm id={null} initial={EMPTY} />;
}
