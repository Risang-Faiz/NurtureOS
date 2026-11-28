import { seedSettings } from "@/content/seed";
import { countStars, getSettingsRow } from "../queries";
import { SettingsForm } from "./SettingsForm";

/** Fresh owner-only data on every request; navigations wait for it. */
export const instant = false;

export default async function AdminSettingsPage() {
  const [row, starCount] = await Promise.all([getSettingsRow(), countStars()]);
  const s = row ?? seedSettings;
  return (
    <SettingsForm
      initial={{
        secretEnabled: s.secretEnabled,
        soundDefaultOn: s.soundDefaultOn,
        secretPath: s.secretPath,
        contents: s.contents ?? {},
        starsEnabled: s.starsEnabled,
      }}
      starCount={starCount}
    />
  );
}
