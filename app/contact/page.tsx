import { ContactForm } from "@/components/contact-form";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { appUrl } from "@/lib/env";
export const metadata = { title: "Contact", description: "Contact I’m a Runner: report a spec or price error, suggest a running shoe to add, ask about partnerships or send privacy and data requests.", alternates: { canonical: "/contact" } };
export default function Contact() {
  return (
    <div className="container-x py-10">
      <div className="mx-auto max-w-2xl">
        <Breadcrumbs base={appUrl()} items={[{ name: "Contact" }]} />
        <PageHeader eyebrow="Get in touch" title="Contact I’m a Runner" subtitle="Spotted a wrong spec? Want to partner? Privacy request? Send us a note." />
        <ContactForm />
      </div>
    </div>
  );
}
