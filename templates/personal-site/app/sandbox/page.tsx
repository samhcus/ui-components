import type { Metadata } from "next";
import { SandboxExperience } from "@/components/playground/sandbox-experience";

export const metadata: Metadata = {
  title: "Sandbox",
  description:
    "A little arcade of 3D toys you can make your own: a physics lanyard, a holographic ticket, and more. Customize one and export it as an image, 3D model, embed, or link.",
};

export default function SandboxPage() {
  return (
    <main>
      <SandboxExperience />
    </main>
  );
}
