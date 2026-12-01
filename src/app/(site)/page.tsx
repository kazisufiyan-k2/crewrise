import { Hero } from "@/components/site/home/hero";
import { Problem } from "@/components/site/home/problem";
import { Crew } from "@/components/site/home/crew";
import { HowItWorks } from "@/components/site/home/how";
import { Bento } from "@/components/site/home/bento";
import { Safety } from "@/components/site/home/safety";
import { StudentsTeaser } from "@/components/site/home/students-teaser";
import { Powered } from "@/components/site/home/powered";
import { Cta } from "@/components/site/home/cta";
import { Faq } from "@/components/site/home/faq";
import { HackDays } from "@/components/site/home/hackdays";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Problem />
      <Crew />
      <HowItWorks />
      <Bento />
      <Safety />
      <StudentsTeaser />
      <Powered />
      <Cta />
      <Faq />
      <HackDays />
    </>
  );
}
