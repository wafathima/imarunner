/**
 * Running greats quoted around the site for inspiration.
 *
 * Rules (see docs/DATA_POLICY.md):
 * - Quotes are used only when a reputable source reports the person saying or writing them (quoteSource).
 * - Photos are Wikimedia Commons files under a free licence, credited wherever they are shown.
 * - Athletes are never placed next to a specific shoe, brand or price: no endorsement is implied.
 */
export interface AthleteImage {
  src: string; width: number; height: number; alt: string;
  author: string; licence: string; licenceUrl: string | null; sourceUrl: string;
  /** CSS object-position for crops, e.g. "50% 20%". */
  focus?: string;
}

export interface Athlete {
  slug: string;
  name: string;
  country: string;
  discipline: string;
  achievement: string;
  quote: string;
  quoteSource: string;
  quoteSourceLabel: string;
  image?: AthleteImage;
}

export const ATHLETES: Athlete[] = [
  {
    slug: "eliud-kipchoge",
    name: "Eliud Kipchoge",
    country: "Kenya",
    discipline: "Marathon",
    achievement: "First person to run a marathon distance in under two hours: 1:59:40 in Vienna, 2019 (a special event, not record-eligible). Olympic marathon champion in 2016 and 2021.",
    quote: "No human is limited.",
    quoteSource: "https://www.npr.org/2019/10/12/769732863/eliud-kipchoge-dashes-past-2-hour-marathon-barrier-in-assisted-event",
    quoteSourceLabel: "NPR, after the 1:59 run in Vienna (Oct 2019)",
    image: {
      src: "/images/athletes/kipchoge.webp", width: 660, height: 645, alt: "Eliud Kipchoge running the 2022 Berlin Marathon",
      author: "Desitlicheresguruweil (cropped by I’m a Runner)", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Eliud_Kipchoge_in_Berlin_(cropped).jpg", focus: "50% 30%",
    },
  },
  {
    slug: "milkha-singh",
    name: "Milkha Singh",
    country: "India",
    discipline: "400 metres",
    achievement: "“The Flying Sikh”. Commonwealth Games gold in 1958 and Asian Games gold in 1958 and 1962; fourth in the 400 m final at the 1960 Rome Olympics.",
    quote: "I have always believed in myself and in hard work.",
    quoteSource: "https://www.sportskeeda.com/athletics/interview-with-milkha-singh-we-dont-lack-talent-but-we-lack-hard-work-and-willpower",
    quoteSourceLabel: "Interview with Sportskeeda (2012)",
    image: {
      src: "/images/athletes/milkha.webp", width: 768, height: 960, alt: "Milkha Singh smiling, photographed in Chandigarh",
      author: "Sanyam Bahga", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Milkha_Singh.jpg", focus: "50% 30%",
    },
  },
  {
    slug: "kathrine-switzer",
    name: "Kathrine Switzer",
    country: "United States",
    discipline: "Marathon",
    achievement: "In 1967 she became the first woman to run the Boston Marathon as an officially registered entrant, and finished despite an official trying to pull her off the course.",
    quote: "If I quit, everybody’s going to believe women can’t do this.",
    quoteSource: "https://medium.com/abc-news-australia/kathrine-switzer-50-years-ago-women-were-not-allowed-to-run-the-marathon-f00b90cdb6a8",
    quoteSourceLabel: "ABC News (Australia), recalling Boston 1967",
    image: {
      src: "/images/athletes/switzer.webp", width: 900, height: 496, alt: "Press photo sequence of Kathrine Switzer, bib 261, running the 1967 Boston Marathon as an official tries to stop her",
      author: "Harry Trask", licence: "Public domain", licenceUrl: null,
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Kathrine_Switzer,_Boston_Marathon.jpg",
    },
  },
  {
    slug: "usain-bolt",
    name: "Usain Bolt",
    country: "Jamaica",
    discipline: "Sprints",
    achievement: "Eight-time Olympic champion. Still holds the 100 m (9.58 s) and 200 m (19.19 s) world records, both set in Berlin in 2009.",
    quote: "I’m the greatest.",
    quoteSource: "https://abc7.com/post/usain-bolt-wins-third-straight-gold-in-200m-says-im-the-greatest/1476375/",
    quoteSourceLabel: "ABC7 / AP, after winning the 200 m at Rio 2016",
    image: {
      src: "/images/athletes/bolt.webp", width: 690, height: 660, alt: "Usain Bolt after the 100 m final at the Rio 2016 Olympics",
      author: "Fernando Frazão / Agência Brasil (cropped by I’m a Runner)", licence: "CC BY 3.0 BR", licenceUrl: "https://creativecommons.org/licenses/by/3.0/br/deed.en",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Usain_Bolt_Rio_100m_final_2016k.jpg", focus: "50% 30%",
    },
  },
  {
    slug: "pt-usha",
    name: "P. T. Usha",
    country: "India",
    discipline: "Sprints and 400 m hurdles",
    achievement: "“The Payyoli Express”. Missed an Olympic medal by 1/100th of a second in the 400 m hurdles at Los Angeles 1984; won four golds at the 1986 Asian Games.",
    quote: "To achieve what I did, you needed all out efforts every day.",
    quoteSource: "https://www.deccanherald.com/sports/that-winning-feeling-2-2268485",
    quoteSourceLabel: "Interview with Deccan Herald, “That winning feeling”",
    image: {
      src: "/images/athletes/usha.webp", width: 680, height: 740, alt: "P. T. Usha at the 2017 Asian Athletics Championships in Bhubaneswar",
      author: "Odisha Games 2017 / Asian Athletics Championships organisers (cropped by I’m a Runner)", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:PT_Usha,.jpg", focus: "45% 25%",
    },
  },
  {
    slug: "avinash-sable",
    name: "Avinash Sable",
    country: "India",
    discipline: "3000 m steeplechase",
    achievement: "Asian Games champion in the 3000 m steeplechase (2023) and Commonwealth Games silver medallist (2022); has broken the national record many times.",
    quote: "I don’t want to just participate; I believe I can win a medal.",
    quoteSource: "https://www.sportskeeda.com/summer-olympics/news-i-don-t-want-just-participate-i-believe-i-can-win-medal-avinash-sable-chances-paris-olympics-2024",
    quoteSourceLabel: "On JioCinema’s The Dreamers, before Paris 2024",
    image: {
      src: "/images/athletes/sable.webp", width: 456, height: 360, alt: "Avinash Sable in the 3000 m steeplechase at the Tokyo 2020 Olympics",
      author: "Brittany Nelson, U.S. Army (cropped by I’m a Runner)", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Avinash_Sable_-_3,000m_steeplechase_at_the_2020_Summer_Olympic_Games,_Tokyo,_Japan_(51352521594)_(cropped).jpg", focus: "50% 35%",
    },
  },
];

export function getAthlete(slug: string): Athlete | undefined {
  return ATHLETES.find((a) => a.slug === slug);
}

/** Guide slug → athlete shown with that guide. Guides about specific shoe technology get none. */
export const GUIDE_ATHLETE: Record<string, string> = {
  "how-to-choose-your-first-running-shoe": "kathrine-switzer",
  "monsoon-running-shoes-guide": "pt-usha",
  "running-in-heat-and-humidity": "milkha-singh",
};

export const ATHLETE_DISCLAIMER = "Athletes are quoted for inspiration and do not endorse I’m a Runner or any product.";
