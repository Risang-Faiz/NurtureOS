import { seedProfile } from "@/content/seed";
import { getProfileRow } from "../queries";
import { ProfileForm } from "./ProfileForm";

export default async function AdminAboutPage() {
  const row = await getProfileRow();
  const p = row ?? { ...seedProfile, resumeUrl: null };
  return (
    <ProfileForm
      initial={{
        name: p.name,
        headline: p.headline,
        bio: p.bio,
        skills: p.skills,
        portrait: p.portrait,
        currentStatus: p.currentStatus,
        socials: p.socials,
        contactEmail: p.contactEmail,
        location: p.location,
        timezone: p.timezone,
        resumeUrl: p.resumeUrl ?? "",
      }}
    />
  );
}
