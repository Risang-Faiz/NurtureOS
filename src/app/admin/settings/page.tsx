import { seedSettings } from "@/content/seed";
import { getSettingsRow } from "../queries";
import { SettingsForm } from "./SettingsForm";

/** Fresh owner-only data on every request; navigations wait for it. */
export const instant = false;

export default async function AdminSettingsPage() {
  const row = await getSettingsRow();
  const s = row ?? seedSettings;
  return (
    <SettingsForm
      initial={{
        secretEnabled: s.secretEnabled,
        soundDefaultOn: s.soundDefaultOn,
        secretPath: s.secretPath,
        contents: s.contents ?? {},
      }}
    />
  );
}
