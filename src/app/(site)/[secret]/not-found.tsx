import { HillNotFound } from "@/components/HillNotFound";
import { copy } from "@/content/copy";

/**
 * Any one-segment address that isn't the secret page (or the secret page while
 * it is switched off) lands here, so it looks like every other wrong address.
 */
export default function SecretNotFound() {
  return <HillNotFound title={copy.notFound.title} lead={copy.notFound.lead} href="/" label={copy.notFound.back} />;
}
