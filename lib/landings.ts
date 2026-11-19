// HANDOFF (2026-11-19): DEMO ONLY: one hard-coded Leica landing. In production landing pages stay in WordPress (Elementor + MetForm) and pass through; delete this and components/Landing.tsx + LeadForm.tsx once the pass-through routing is built.
// One entry per landing page. In production these fields come from a
// WordPress "Landing Page" post type (ACF fields), so editors keep working in WP.
export type Landing = {
  slug: string;
  partnerLogos: { src: string; alt: string }[];
  title: string;
  intro: string[];
  cover?: string;
  formTitle: string;
  formIntro: string;
  supportOptions: string[];
  submitLabel: string;
  thankYou: string;
};

export const landings: Record<string, Landing> = {
  "a-guide-to-choosing-a-confocal-microscope-for-today-and-tomorrow": {
    slug: "a-guide-to-choosing-a-confocal-microscope-for-today-and-tomorrow",
    partnerLogos: [],
    title: "A Guide to Choosing a Confocal Microscope for Today and Tomorrow",
    intro: [
      "Confocal microscopy is a core imaging technique used across biopharma research, development, and translational workflows, enabling high-resolution visualization of cells, tissues, and molecular processes that drive drug discovery and disease research.",
      "Download this guide from Leica to evaluate confocal microscope platforms in the context of changing assay requirements, shared-use workflows, and the need for reproducible data.",
    ],
    formTitle: "Download Now",
    formIntro: "Please fill out the information below to download the Application Note.",
    supportOptions: [
      "I would like to request a product demonstration or pricing information.",
      "I would appreciate being contacted by a Leica specialist.",
      "I would like to receive more information about confocal microscopy.",
      "No contact needed, I only want the guide.",
    ],
    submitLabel: "Download Now",
    thankYou: "Thank you! Your download link will be emailed to you.",
  },
};
