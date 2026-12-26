import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { appUrl } from "@/lib/env";
import { QUIZZES } from "@/lib/growth";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { Stagger } from "@/components/motion";
import { Icon } from "@/components/icons";
import { AthleteQuote } from "@/components/athlete-quote";

export const metadata: Metadata = { title: "Which running shoe is right for me? Quick quizzes", description: "Shoe picks for first 5K, first marathon, wide feet, trail, treadmill, flat-feet comfort and more — ranked from real products.", alternates: { canonical: "/quiz" } };

export default function QuizIndex() {
  return (
    <div className="container-x py-10">
      <Breadcrumbs base={appUrl()} items={[{ name: "Shoe quizzes" }]} />
      <PageHeader eyebrow="Quick picks" title="Find shoes for your kind of run." subtitle="One tap gives you five real shoes ranked for that situation. Want it personal? Take the full AI advisor." />
      <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {QUIZZES.map((q) => (
          <Link key={q.slug} href={`/quiz/${q.slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-[28px] shadow-card">
            <Image src={`/images/photos/${q.photo}.webp`} alt="" fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition duration-[1.2s] group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#03182b]/90 via-[#03182b]/20 to-transparent transition group-hover:from-[#0369a1]/90" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white"><p className="serif text-lg italic text-sky-200">{q.kicker}</p><p className="font-display text-2xl font-bold leading-tight">{q.title}</p><p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold">See my 5 picks <Icon.Arrow size={14} className="transition group-hover:translate-x-1" /></p></div>
          </Link>
        ))}
      </Stagger>
      <AthleteQuote slug="usain-bolt" variant="card" className="mx-auto mt-14 max-w-3xl" />
    </div>
  );
}
