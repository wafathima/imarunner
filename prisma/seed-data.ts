/**
 * DEMONSTRATION SEED DATA
 * ───────────────────────
 * Catalogue identities (brand / model / generation / approximate release year) and a small
 * set of commonly published manufacturer figures. EVERY spec value here is stored with
 * origin DEMO_SEED and verification status PENDING and is labelled as such in the UI until an
 * administrator verifies it against the official source. Fields we are not confident about
 * are deliberately left blank. NO prices, stock, reviews or ratings are seeded.
 */

export const BRANDS = [
  { slug: "nike", name: "Nike", country: "USA", foundedYear: 1964, officialUrl: "https://www.nike.com/in/", accentColor: "#111111" },
  { slug: "adidas", name: "Adidas", country: "Germany", foundedYear: 1949, officialUrl: "https://www.adidas.co.in/", accentColor: "#1a1a1a" },
  { slug: "asics", name: "ASICS", country: "Japan", foundedYear: 1949, officialUrl: "https://www.asics.com/in/en-in/", accentColor: "#0a2f6b" },
  { slug: "puma", name: "Puma", country: "Germany", foundedYear: 1948, officialUrl: "https://in.puma.com/", accentColor: "#c8102e" },
  { slug: "new-balance", name: "New Balance", country: "USA", foundedYear: 1906, officialUrl: "https://www.newbalance.com/", accentColor: "#cf0a2c" },
  { slug: "brooks", name: "Brooks", country: "USA", foundedYear: 1914, officialUrl: "https://www.brooksrunning.com/", accentColor: "#00263e" },
  { slug: "hoka", name: "HOKA", country: "France / USA", foundedYear: 2009, officialUrl: "https://www.hoka.com/", accentColor: "#1d4ed8" },
  { slug: "saucony", name: "Saucony", country: "USA", foundedYear: 1898, officialUrl: "https://www.saucony.com/", accentColor: "#e4002b" },
  { slug: "on", name: "On", country: "Switzerland", foundedYear: 2010, officialUrl: "https://www.on.com/en-in/", accentColor: "#222222" },
  { slug: "mizuno", name: "Mizuno", country: "Japan", foundedYear: 1906, officialUrl: "https://www.mizuno.com/", accentColor: "#001e62" },
  { slug: "skechers", name: "Skechers", country: "USA", foundedYear: 1992, officialUrl: "https://www.skechers.in/", accentColor: "#003da5" },
  { slug: "reebok", name: "Reebok", country: "UK / USA", foundedYear: 1958, officialUrl: "https://reebok.abfrl.in/", accentColor: "#e41d1b" },
  { slug: "decathlon-kalenji", name: "Decathlon / Kalenji", country: "France", foundedYear: 1976, officialUrl: "https://www.decathlon.in/", accentColor: "#0082c3" },
  { slug: "under-armour", name: "Under Armour", country: "USA", foundedYear: 1996, officialUrl: "https://www.underarmour.in/", accentColor: "#1d1d1d" },
  { slug: "altra", name: "Altra", country: "USA", foundedYear: 2011, officialUrl: "https://www.altrarunning.com/", accentColor: "#e35205" },
  { slug: "li-ning", name: "Li-Ning", country: "China", foundedYear: 1990, officialUrl: "https://www.lining.com/", accentColor: "#c00000" },
  { slug: "salomon", name: "Salomon", country: "France", foundedYear: 1947, officialUrl: "https://www.salomon.com/", accentColor: "#1d1d1b" },
  { slug: "361-degrees", name: "361 Degrees", country: "China", foundedYear: 2003, officialUrl: "https://www.361sport.com/", accentColor: "#00a3e0" },
  // Indian brands — only facts stated by the brand or its listed manufacturer; unknowns left blank.
  { slug: "red-tape", name: "Red Tape", country: "India", foundedYear: null, officialUrl: "https://redtape.com/", accentColor: "#b4121b", description: "Indian footwear and apparel brand (Redtape Limited) with Drift+, City Striders and Ozark trail running lines." },
  { slug: "yoho", name: "Yoho", country: "India", foundedYear: 2021, officialUrl: "https://yoholife.in/", accentColor: "#ff6a13", description: "Indian D2C footwear brand. Its Sports Collection includes the Catapult running shoe." },
  { slug: "cult", name: "Cult", country: "India", foundedYear: null, officialUrl: null, accentColor: "#e8175d", description: "Running and training shoes from Cultsport Private Limited, Bengaluru." },
  { slug: "impakto", name: "Impakto", country: "India", foundedYear: null, officialUrl: "https://impakto.in/", accentColor: "#0f62fe", description: "Made-in-India running and sports shoes by Ajanta Shoes India Pvt. Ltd." },
];

export const CATEGORIES = [
  { slug: "daily-trainers", name: "Daily trainers", kind: "run_type", description: "Versatile shoes for most of your weekly kilometres." },
  { slug: "road-running", name: "Road running", kind: "surface", description: "Built for tarmac, pavements and treadmills." },
  { slug: "trail-running", name: "Trail running", kind: "surface", description: "Grippy outsoles and protection for off-road routes." },
  { slug: "marathon-training", name: "Marathon training", kind: "run_type", description: "Cushioned, durable shoes for long runs and high mileage." },
  { slug: "racing-shoes", name: "Racing shoes", kind: "run_type", description: "Light, propulsive shoes for race day — often plated." },
  { slug: "tempo-training", name: "Tempo training", kind: "run_type", description: "Snappy shoes for workouts and faster training days." },
  { slug: "stability-shoes", name: "Stability shoes", kind: "run_type", description: "Extra guidance for runners who want a more supported ride." },
  { slug: "neutral-shoes", name: "Neutral shoes", kind: "run_type", description: "No added medial support — the most common type of running shoe." },
  { slug: "beginner-shoes", name: "Beginner shoes", kind: "audience", description: "Forgiving, comfortable picks for newer runners." },
  { slug: "recovery-shoes", name: "Recovery shoes", kind: "run_type", description: "Soft, protective shoes for easy and recovery days." },
  { slug: "super-trainers", name: "Super trainers", kind: "run_type", description: "Race-day foams in a durable trainer — one shoe for long runs, tempos and everything between." },
  { slug: "carbon-plated", name: "Carbon-plated", kind: "feature", description: "Carbon plates plus resilient foams for propulsive fast running." },
  { slug: "max-cushion", name: "Max cushion", kind: "feature", description: "The softest, highest-stack shoes for comfort-first miles." },
  { slug: "wide-fit", name: "Wide fit", kind: "feature", description: "Models offered in wide or extra-wide widths." },
  { slug: "entry-level", name: "Entry-level", kind: "tier", description: "Affordable, reliable first pairs and gym-to-run trainers." },
  { slug: "mid-range", name: "Mid-range", kind: "tier", description: "Proven everyday trainers — the sweet spot of comfort, durability and value." },
  { slug: "premium", name: "Premium & elite", kind: "tier", description: "Flagship foams, super trainers and race-day shoes." },
  { slug: "new-launches", name: "New launches", kind: "audience", description: "Generations released in 2025 — the newest shoes on the catalogue." },
];

export const RETAILERS = [
  { slug: "amazon-in", name: "Amazon India", websiteUrl: "https://www.amazon.in", allowedDomains: ["amazon.in", "amzn.to", "amzn.in"], affiliateProgram: "Amazon Associates (PA-API 5.0)" },
  { slug: "flipkart", name: "Flipkart", websiteUrl: "https://www.flipkart.com", allowedDomains: ["flipkart.com", "fkrt.it"], affiliateProgram: "Flipkart Affiliate" },
  { slug: "myntra", name: "Myntra", websiteUrl: "https://www.myntra.com", allowedDomains: ["myntra.com"], affiliateProgram: "Partnership / affiliate network feed" },
  { slug: "tata-cliq", name: "Tata CLiQ", websiteUrl: "https://www.tatacliq.com", allowedDomains: ["tatacliq.com"], affiliateProgram: "Affiliate network feed" },
  { slug: "ajio", name: "AJIO", websiteUrl: "https://www.ajio.com", allowedDomains: ["ajio.com"], affiliateProgram: "Affiliate network feed" },
  { slug: "nike-store-in", name: "Nike (official store)", websiteUrl: "https://www.nike.com/in/", allowedDomains: ["nike.com"], affiliateProgram: "Direct partnership" },
  { slug: "adidas-store-in", name: "Adidas (official store)", websiteUrl: "https://www.adidas.co.in", allowedDomains: ["adidas.co.in"], affiliateProgram: "Direct partnership" },
  { slug: "asics-store-in", name: "ASICS (official store)", websiteUrl: "https://www.asics.com/in/en-in/", allowedDomains: ["asics.com"], affiliateProgram: "Direct partnership" },
  { slug: "puma-store-in", name: "Puma (official store)", websiteUrl: "https://in.puma.com", allowedDomains: ["puma.com"], affiliateProgram: "Direct partnership" },
  { slug: "decathlon-in", name: "Decathlon India", websiteUrl: "https://www.decathlon.in", allowedDomains: ["decathlon.in"], affiliateProgram: "Direct partnership" },
];

type U = "DAILY" | "LONG_RUN" | "TEMPO" | "RACE" | "RECOVERY" | "TRAIL" | "INTERVALS" | "BEGINNER";
type S = "ROAD" | "TRAIL" | "TRACK" | "TREADMILL" | "MIXED";
export interface SeedShoe {
  brand: string;
  model: string;
  gen: string | null;
  year?: number | null;
  prev?: string | null; // generation label of the previous generation of the same model
  family?: string;
  usages: U[];
  surfaces: S[];
  cushioning?: "MINIMAL" | "MODERATE" | "BALANCED" | "HIGH" | "MAX";
  stability?: "NEUTRAL" | "STABLE_NEUTRAL" | "STABILITY";
  plate?: "NONE" | "CARBON" | "NYLON" | "PEBAX" | "FIBERGLASS" | "OTHER";
  drop?: number;
  weight?: number;
  heel?: number;
  forefoot?: number;
  midsole?: string;
  outsole?: string;
  upper?: string;
  widths?: ("STANDARD" | "WIDE" | "EXTRA_WIDE")[];
  waterproof?: boolean;
  status?: "RELEASED" | "DISCONTINUED" | "UPCOMING";
  superTrainer?: boolean;
  tier?: "entry" | "mid" | "premium";
}

const R: S[] = ["ROAD", "TREADMILL"];
export const SHOES: SeedShoe[] = [
  // Nike
  { brand: "nike", model: "Pegasus", gen: "40", year: 2023, usages: ["DAILY", "LONG_RUN", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", drop: 10, midsole: "React foam with Zoom Air units", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "nike", model: "Pegasus", gen: "41", year: 2024, prev: "40", usages: ["DAILY", "LONG_RUN", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", drop: 10, midsole: "ReactX foam with Air Zoom units", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "nike", model: "Vomero", gen: "17", year: 2024, usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "ZoomX and ReactX foam" },
  { brand: "nike", model: "Invincible", gen: "3", year: 2023, usages: ["LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "STABLE_NEUTRAL", plate: "NONE", drop: 9, midsole: "ZoomX foam" },
  { brand: "nike", model: "Vaporfly", gen: "3", year: 2023, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", drop: 8, midsole: "ZoomX foam, full-length carbon plate" },
  { brand: "nike", model: "Alphafly", gen: "3", year: 2024, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "MAX", stability: "NEUTRAL", plate: "CARBON", drop: 8, midsole: "ZoomX foam, carbon FlyPlate, Air Zoom units" },
  { brand: "nike", model: "Structure", gen: "25", year: 2023, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "STABILITY", plate: "NONE", drop: 10, midsole: "React foam" },
  { brand: "nike", model: "Pegasus Trail", gen: "5", year: 2024, usages: ["TRAIL", "DAILY"], surfaces: ["TRAIL", "ROAD", "MIXED"], cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "ReactX foam" },
  { brand: "nike", model: "Revolution", gen: "7", year: 2024, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE" },
  // Adidas
  { brand: "adidas", model: "Adizero Boston", gen: "12", year: 2023, usages: ["TEMPO", "LONG_RUN", "INTERVALS"], surfaces: ["ROAD"], cushioning: "BALANCED", stability: "NEUTRAL", plate: "FIBERGLASS", midsole: "Lightstrike Pro and Lightstrike 2.0, glass-fibre EnergyRods", outsole: "Continental rubber" },
  { brand: "adidas", model: "Adizero Adios Pro", gen: "3", year: 2022, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "Lightstrike Pro, carbon EnergyRods 2.0", outsole: "Continental rubber" },
  { brand: "adidas", model: "Ultraboost Light", gen: null, year: 2023, usages: ["DAILY", "RECOVERY"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "Light Boost", outsole: "Continental rubber" },
  { brand: "adidas", model: "Supernova Rise", gen: null, year: 2024, usages: ["DAILY", "LONG_RUN", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Dreamstrike+ foam" },
  { brand: "adidas", model: "Duramo SL", gen: null, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", midsole: "Lightmotion foam" },
  // ASICS
  { brand: "asics", model: "Gel-Nimbus", gen: "25", year: 2023, usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", drop: 8, midsole: "FF Blast+ Eco with PureGEL", widths: ["STANDARD", "WIDE"] },
  { brand: "asics", model: "Gel-Nimbus", gen: "26", year: 2024, prev: "25", usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", drop: 8, midsole: "FF Blast+ Eco with PureGEL", widths: ["STANDARD", "WIDE"] },
  { brand: "asics", model: "Gel-Kayano", gen: "30", year: 2023, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "STABILITY", plate: "NONE", drop: 10, midsole: "FF Blast+ Eco, 4D Guidance System", widths: ["STANDARD", "WIDE"] },
  { brand: "asics", model: "Gel-Kayano", gen: "31", year: 2024, prev: "30", usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "STABILITY", plate: "NONE", midsole: "FF Blast+ Eco, 4D Guidance System", widths: ["STANDARD", "WIDE"] },
  { brand: "asics", model: "Novablast", gen: "4", year: 2023, usages: ["DAILY", "TEMPO"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", drop: 8, midsole: "FF Blast+ Eco" },
  { brand: "asics", model: "Novablast", gen: "5", year: 2025, prev: "4", usages: ["DAILY", "TEMPO"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "FF Blast Max" },
  { brand: "asics", model: "Metaspeed Sky Paris", gen: null, year: 2024, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "FF Turbo+ foam, carbon plate" },
  { brand: "asics", model: "Gel-Excite", gen: "10", usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE" },
  { brand: "asics", model: "Gel-Trabuco", gen: "12", year: 2024, usages: ["TRAIL"], surfaces: ["TRAIL", "MIXED"], cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE" },
  // Puma
  { brand: "puma", model: "Velocity Nitro", gen: "3", year: 2024, usages: ["DAILY", "LONG_RUN", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", drop: 10, midsole: "Nitro foam", outsole: "PUMAGRIP rubber" },
  { brand: "puma", model: "Deviate Nitro", gen: "3", year: 2024, usages: ["TEMPO", "LONG_RUN"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "Nitro Elite and Nitro foam, PWRPLATE", outsole: "PUMAGRIP rubber" },
  { brand: "puma", model: "Magnify Nitro", gen: "2", year: 2023, usages: ["LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "Nitro foam" },
  // New Balance
  { brand: "new-balance", model: "Fresh Foam X 1080", gen: "v13", year: 2023, usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", drop: 6, midsole: "Fresh Foam X", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "new-balance", model: "Fresh Foam X 1080", gen: "v14", year: 2024, prev: "v13", usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", drop: 6, midsole: "Fresh Foam X", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "new-balance", model: "FuelCell Rebel", gen: "v4", year: 2024, usages: ["TEMPO", "DAILY", "INTERVALS"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", drop: 6, midsole: "FuelCell foam" },
  { brand: "new-balance", model: "FuelCell SC Elite", gen: "v4", year: 2024, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "FuelCell (PEBA-based) foam, Energy Arc carbon plate" },
  { brand: "new-balance", model: "Fresh Foam X 860", gen: "v14", year: 2024, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "STABILITY", plate: "NONE", midsole: "Fresh Foam X with medial post", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  // Brooks
  { brand: "brooks", model: "Ghost", gen: "15", year: 2023, usages: ["DAILY", "LONG_RUN", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", drop: 12, midsole: "DNA Loft v2", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "brooks", model: "Ghost", gen: "16", year: 2024, prev: "15", usages: ["DAILY", "LONG_RUN", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", drop: 12, midsole: "DNA Loft v3 (nitrogen-infused)", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "brooks", model: "Glycerin", gen: "21", year: 2024, usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", drop: 10, midsole: "DNA Loft v3 (nitrogen-infused)", widths: ["STANDARD", "WIDE"] },
  { brand: "brooks", model: "Adrenaline GTS", gen: "23", year: 2023, usages: ["DAILY", "LONG_RUN", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "STABILITY", plate: "NONE", drop: 12, midsole: "DNA Loft v2 with GuideRails", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "brooks", model: "Adrenaline GTS", gen: "24", year: 2024, prev: "23", usages: ["DAILY", "LONG_RUN", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "STABILITY", plate: "NONE", drop: 12, midsole: "DNA Loft v3 with GuideRails", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  // HOKA
  { brand: "hoka", model: "Clifton", gen: "9", year: 2023, usages: ["DAILY", "LONG_RUN", "BEGINNER", "RECOVERY"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", drop: 5, midsole: "Compression-moulded EVA", widths: ["STANDARD", "WIDE"] },
  { brand: "hoka", model: "Clifton", gen: "10", year: 2025, prev: "9", usages: ["DAILY", "LONG_RUN", "BEGINNER", "RECOVERY"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "Compression-moulded EVA", widths: ["STANDARD", "WIDE"] },
  { brand: "hoka", model: "Bondi", gen: "8", year: 2022, usages: ["LONG_RUN", "RECOVERY", "BEGINNER"], surfaces: R, cushioning: "MAX", stability: "STABLE_NEUTRAL", plate: "NONE", drop: 4, widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "hoka", model: "Mach", gen: "6", year: 2024, usages: ["TEMPO", "DAILY"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", drop: 5, midsole: "Supercritical EVA" },
  { brand: "hoka", model: "Arahi", gen: "7", year: 2023, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "HIGH", stability: "STABILITY", plate: "NONE", drop: 5, midsole: "CMEVA with J-Frame" },
  { brand: "hoka", model: "Speedgoat", gen: "5", year: 2022, usages: ["TRAIL", "LONG_RUN"], surfaces: ["TRAIL", "MIXED"], cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", drop: 4, outsole: "Vibram Megagrip" },
  { brand: "hoka", model: "Speedgoat", gen: "6", year: 2024, prev: "5", usages: ["TRAIL", "LONG_RUN"], surfaces: ["TRAIL", "MIXED"], cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", outsole: "Vibram Megagrip" },
  { brand: "hoka", model: "Rocket X", gen: "2", year: 2023, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON" },
  // Saucony
  { brand: "saucony", model: "Endorphin Speed", gen: "3", year: 2022, usages: ["TEMPO", "LONG_RUN", "RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "NYLON", drop: 8, midsole: "PWRRUN PB, nylon plate" },
  { brand: "saucony", model: "Endorphin Speed", gen: "4", year: 2024, prev: "3", usages: ["TEMPO", "LONG_RUN", "RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "NYLON", drop: 8, midsole: "PWRRUN PB, nylon plate" },
  { brand: "saucony", model: "Endorphin Pro", gen: "4", year: 2024, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", drop: 8, midsole: "PWRRUN HG and PWRRUN PB, carbon plate" },
  { brand: "saucony", model: "Ride", gen: "17", year: 2024, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", drop: 8, midsole: "PWRRUN+" },
  { brand: "saucony", model: "Guide", gen: "17", year: 2024, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "STABILITY", plate: "NONE", drop: 6, midsole: "PWRRUN" },
  { brand: "saucony", model: "Peregrine", gen: "14", year: 2024, usages: ["TRAIL"], surfaces: ["TRAIL", "MIXED"], cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", drop: 4, midsole: "PWRRUN" },
  // On
  { brand: "on", model: "Cloudmonster", gen: null, year: 2022, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "OTHER", drop: 6, midsole: "Helion superfoam, Speedboard" },
  { brand: "on", model: "Cloudmonster", gen: "2", year: 2024, prev: "", usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "OTHER", drop: 6, midsole: "Helion HF superfoam, Speedboard" },
  { brand: "on", model: "Cloudsurfer", gen: null, year: 2023, usages: ["DAILY", "RECOVERY"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Helion superfoam (CloudTec Phase)" },
  { brand: "on", model: "Cloudboom Echo", gen: "3", year: 2022, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "Helion HF superfoam, carbon Speedboard" },
  // Mizuno
  { brand: "mizuno", model: "Wave Rider", gen: "27", year: 2023, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "OTHER", drop: 12, midsole: "Mizuno Enerzy with Wave plate" },
  { brand: "mizuno", model: "Wave Rider", gen: "28", year: 2024, prev: "27", usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "OTHER", drop: 12, midsole: "Mizuno Enerzy with Wave plate" },
  { brand: "mizuno", model: "Wave Inspire", gen: "20", year: 2024, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "BALANCED", stability: "STABILITY", plate: "OTHER", midsole: "Mizuno Enerzy with Wave plate" },
  { brand: "mizuno", model: "Wave Rebellion Pro", gen: "2", year: 2024, usages: ["RACE", "TEMPO"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "Mizuno Enerzy XP, carbon Wave plate" },
  // Skechers
  { brand: "skechers", model: "GOrun Razor", gen: "4", usages: ["TEMPO", "RACE"], surfaces: ["ROAD"], cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", midsole: "Hyper Burst" },
  { brand: "skechers", model: "GOrun Ride", gen: "11", usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE" },
  // Reebok
  { brand: "reebok", model: "Floatride Energy", gen: "5", year: 2023, usages: ["DAILY", "BEGINNER", "TEMPO"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", midsole: "Floatride Energy foam" },
  // Decathlon / Kalenji
  { brand: "decathlon-kalenji", model: "Kiprun KS900", gen: null, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL" },
  { brand: "decathlon-kalenji", model: "Kiprun KD900X", gen: null, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON" },
  { brand: "decathlon-kalenji", model: "Kalenji Jogflow 500.1", gen: null, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE" },
  // Under Armour
  { brand: "under-armour", model: "HOVR Machina", gen: "3", year: 2022, usages: ["DAILY", "TEMPO"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "PEBAX", midsole: "UA HOVR with Pebax plate" },
  { brand: "under-armour", model: "Infinite Elite", gen: null, year: 2024, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "HOVR+ foam" },
  // Altra
  { brand: "altra", model: "Torin", gen: "7", year: 2023, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", drop: 0, midsole: "Altra EGO MAX" },
  { brand: "altra", model: "Lone Peak", gen: "8", year: 2024, usages: ["TRAIL", "LONG_RUN"], surfaces: ["TRAIL", "MIXED"], cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", drop: 0, outsole: "MaxTrac rubber" },
  { brand: "altra", model: "Via Olympus", gen: "2", year: 2023, usages: ["LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", drop: 0 },
  // Li-Ning
  { brand: "li-ning", model: "Red Hare", gen: "7", usages: ["DAILY", "TEMPO"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL" },
  { brand: "li-ning", model: "Feidian 4 Elite", gen: null, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON" },
  // 361 Degrees
  { brand: "361-degrees", model: "Flame", gen: "3", usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON" },
  { brand: "361-degrees", model: "Spire", gen: "5", usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL" },
  // Salomon
  { brand: "salomon", model: "Speedcross", gen: "6", year: 2023, usages: ["TRAIL"], surfaces: ["TRAIL"], cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", outsole: "Contagrip MA" },
  { brand: "salomon", model: "Ultra Glide", gen: "2", year: 2023, usages: ["TRAIL", "LONG_RUN"], surfaces: ["TRAIL", "MIXED"], cushioning: "MAX", stability: "NEUTRAL", plate: "NONE" },
  // ── 2024–2025 additions (identities & positioning; specs pending verification) ──
  { brand: "nike", model: "Vomero", gen: "18", year: 2025, prev: "17", usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "ZoomX and ReactX foam" },
  { brand: "nike", model: "Pegasus Plus", gen: null, year: 2024, usages: ["DAILY", "TEMPO"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Full-length ZoomX foam" },
  { brand: "nike", model: "Zoom Fly", gen: "6", year: 2024, usages: ["TEMPO", "LONG_RUN", "RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "ZoomX and SR-02 foam, carbon plate" },
  { brand: "asics", model: "Gel-Nimbus", gen: "27", year: 2025, prev: "26", usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "FF Blast+ Eco with PureGEL", widths: ["STANDARD", "WIDE"] },
  { brand: "asics", model: "Superblast", gen: "2", year: 2024, usages: ["DAILY", "LONG_RUN", "TEMPO"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "FF Turbo+ and FF Blast+", superTrainer: true },
  { brand: "asics", model: "Megablast", gen: null, year: 2024, usages: ["LONG_RUN", "TEMPO"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "FF Turbo Squared", superTrainer: true },
  { brand: "asics", model: "Magic Speed", gen: "4", year: 2024, usages: ["TEMPO", "RACE", "LONG_RUN"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "FF Blast+ and FF Turbo+, carbon plate" },
  { brand: "adidas", model: "Adizero Evo SL", gen: null, year: 2024, usages: ["DAILY", "TEMPO", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "Lightstrike Pro", outsole: "Continental rubber", superTrainer: true },
  { brand: "adidas", model: "Adizero Adios Pro", gen: "4", year: 2025, prev: "3", usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "Lightstrike Pro, carbon EnergyRods", outsole: "Continental rubber" },
  { brand: "adidas", model: "Adizero Boston", gen: "13", year: 2025, prev: "12", usages: ["TEMPO", "LONG_RUN", "INTERVALS"], surfaces: ["ROAD"], cushioning: "BALANCED", stability: "NEUTRAL", plate: "FIBERGLASS", midsole: "Lightstrike Pro and Lightstrike 2.0, glass-fibre EnergyRods", outsole: "Continental rubber" },
  { brand: "adidas", model: "Adizero SL", gen: "2", year: 2024, usages: ["DAILY", "TEMPO", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Lightstrike Pro and Lightstrike 2.0" },
  { brand: "hoka", model: "Mach X", gen: "2", year: 2024, usages: ["TEMPO", "LONG_RUN"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "PEBAX", midsole: "PEBA and supercritical EVA, Pebax plate", superTrainer: true },
  { brand: "hoka", model: "Bondi", gen: "9", year: 2025, prev: "8", usages: ["LONG_RUN", "RECOVERY", "BEGINNER"], surfaces: R, cushioning: "MAX", stability: "STABLE_NEUTRAL", plate: "NONE", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "hoka", model: "Skyward X", gen: null, year: 2024, usages: ["LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "CARBON", midsole: "PEBA and supercritical EVA, carbon plate", superTrainer: true },
  { brand: "saucony", model: "Triumph", gen: "22", year: 2024, usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "PWRRUN PB", widths: ["STANDARD", "WIDE"] },
  { brand: "saucony", model: "Kinvara", gen: "15", year: 2024, usages: ["TEMPO", "DAILY"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", drop: 4, midsole: "PWRRUN" },
  { brand: "new-balance", model: "Fresh Foam X More", gen: "v5", year: 2024, usages: ["LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "STABLE_NEUTRAL", plate: "NONE", midsole: "Fresh Foam X", widths: ["STANDARD", "WIDE"] },
  { brand: "brooks", model: "Glycerin", gen: "22", year: 2025, prev: "21", usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "DNA Tuned", widths: ["STANDARD", "WIDE"] },
  { brand: "brooks", model: "Ghost Max", gen: "2", year: 2024, usages: ["DAILY", "LONG_RUN", "BEGINNER", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "STABLE_NEUTRAL", plate: "NONE", midsole: "DNA Loft v3", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"] },
  { brand: "puma", model: "MagMax Nitro", gen: null, year: 2024, usages: ["LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "Nitro foam" },
  { brand: "puma", model: "Deviate Nitro Elite", gen: "3", year: 2024, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "Nitro Elite foam, PWRPLATE" },
  { brand: "on", model: "Cloudmonster Hyper", gen: null, year: 2024, usages: ["LONG_RUN", "TEMPO"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "OTHER", midsole: "Helion HF superfoam, Speedboard", superTrainer: true },
  { brand: "on", model: "Cloudboom Strike", gen: null, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON" },
  { brand: "mizuno", model: "Neo Vista", gen: null, year: 2024, usages: ["DAILY", "LONG_RUN", "TEMPO"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "OTHER", midsole: "Mizuno Enerzy NXT", superTrainer: true },
  { brand: "mizuno", model: "Neo Zen", gen: null, year: 2024, usages: ["DAILY", "RECOVERY"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "Mizuno Enerzy NXT" },
  // ── Expansion: entry-level, mid-range, premium tiers and 2025 launches ──
  // Nike
  { brand: "nike", model: "Downshifter", gen: "13", year: 2023, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", tier: "entry" },
  { brand: "nike", model: "Winflo", gen: "11", year: 2024, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Cushlon foam", tier: "entry" },
  { brand: "nike", model: "Pegasus Premium", gen: null, year: 2025, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "ZoomX and ReactX foam with Air Zoom unit", tier: "premium" },
  { brand: "nike", model: "Vomero Plus", gen: null, year: 2025, usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "Full-length ZoomX foam", tier: "premium" },
  // Adidas
  { brand: "adidas", model: "Galaxy", gen: "7", year: 2024, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", tier: "entry" },
  { brand: "adidas", model: "Runfalcon", gen: "5", year: 2024, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", tier: "entry" },
  { brand: "adidas", model: "Supernova Stride", gen: null, year: 2024, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Dreamstrike+ foam", tier: "mid" },
  { brand: "adidas", model: "Supernova Prima", gen: null, year: 2024, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "Dreamstrike+ foam", tier: "mid" },
  { brand: "adidas", model: "Ultraboost", gen: "5", year: 2024, usages: ["DAILY", "RECOVERY"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "Light Boost", outsole: "Continental rubber", tier: "mid" },
  { brand: "adidas", model: "Adizero Takumi Sen", gen: "10", year: 2024, usages: ["RACE", "TEMPO", "INTERVALS"], surfaces: ["ROAD"], cushioning: "MODERATE", stability: "NEUTRAL", plate: "FIBERGLASS", midsole: "Lightstrike Pro, glass-fibre EnergyRods", outsole: "Continental rubber", tier: "premium" },
  { brand: "adidas", model: "Adizero Adios Pro Evo", gen: "1", year: 2024, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "Lightstrike Pro Evo, carbon EnergyRods", tier: "premium" },
  // ASICS
  { brand: "asics", model: "Jolt", gen: "4", year: 2022, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", tier: "entry" },
  { brand: "asics", model: "Gel-Contend", gen: "8", year: 2022, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", tier: "entry" },
  { brand: "asics", model: "Gel-Cumulus", gen: "26", year: 2024, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "FF Blast+ with PureGEL", tier: "mid" },
  { brand: "asics", model: "Gel-Cumulus", gen: "27", year: 2025, prev: "26", usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", midsole: "FF Blast+ with PureGEL", tier: "mid" },
  { brand: "asics", model: "GT-2000", gen: "13", year: 2024, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "BALANCED", stability: "STABILITY", plate: "NONE", midsole: "FF Blast+, 3D Guidance System", tier: "mid" },
  { brand: "asics", model: "Gel-Kayano", gen: "32", year: 2025, prev: "31", usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "MAX", stability: "STABILITY", plate: "NONE", midsole: "FF Blast+ Eco, 4D Guidance System", widths: ["STANDARD", "WIDE"], tier: "premium" },
  { brand: "asics", model: "Metaspeed Edge Paris", gen: null, year: 2024, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "FF Turbo+ foam, carbon plate", tier: "premium" },
  // Puma
  { brand: "puma", model: "ForeverRun Nitro", gen: null, year: 2023, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "STABILITY", plate: "NONE", midsole: "Nitro foam", tier: "mid" },
  { brand: "puma", model: "Electrify Nitro", gen: "3", year: 2023, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Nitro foam", tier: "entry" },
  // New Balance
  { brand: "new-balance", model: "Fresh Foam 680", gen: "v8", year: 2023, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Fresh Foam", tier: "entry" },
  { brand: "new-balance", model: "Fresh Foam X 880", gen: "v14", year: 2024, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Fresh Foam X", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"], tier: "mid" },
  { brand: "new-balance", model: "FuelCell Propel", gen: "v5", year: 2024, usages: ["DAILY", "TEMPO"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "FuelCell foam", tier: "mid" },
  // Brooks
  { brand: "brooks", model: "Ghost", gen: "17", year: 2025, prev: "16", usages: ["DAILY", "LONG_RUN", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "DNA Loft v3", widths: ["STANDARD", "WIDE", "EXTRA_WIDE"], tier: "mid" },
  { brand: "brooks", model: "Launch", gen: "10", year: 2023, usages: ["TEMPO", "DAILY"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", tier: "mid" },
  { brand: "brooks", model: "Hyperion Elite", gen: "4", year: 2024, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "HIGH", stability: "NEUTRAL", plate: "CARBON", midsole: "DNA Gold, carbon plate", tier: "premium" },
  // HOKA
  { brand: "hoka", model: "Rincon", gen: "4", year: 2024, usages: ["DAILY", "TEMPO"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", tier: "mid" },
  { brand: "hoka", model: "Gaviota", gen: "5", year: 2023, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "MAX", stability: "STABILITY", plate: "NONE", midsole: "CMEVA with H-Frame", tier: "premium" },
  { brand: "hoka", model: "Challenger", gen: "7", year: 2023, usages: ["TRAIL", "DAILY"], surfaces: ["TRAIL", "ROAD", "MIXED"], cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", tier: "mid" },
  { brand: "hoka", model: "Cielo X1", gen: "2.0", year: 2023, usages: ["RACE"], surfaces: ["ROAD"], cushioning: "MAX", stability: "NEUTRAL", plate: "CARBON", tier: "premium" },
  // Saucony
  { brand: "saucony", model: "Ride", gen: "18", year: 2025, prev: "17", usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "PWRRUN+", tier: "mid" },
  { brand: "saucony", model: "Hurricane", gen: "24", year: 2024, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "MAX", stability: "STABILITY", plate: "NONE", midsole: "PWRRUN PB and PWRRUN", tier: "premium" },
  { brand: "saucony", model: "Axon", gen: "3", year: 2023, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "HIGH", stability: "NEUTRAL", plate: "NONE", tier: "entry" },
  // On
  { brand: "on", model: "Cloudsurfer", gen: "2", year: 2024, prev: "", usages: ["DAILY", "RECOVERY"], surfaces: R, cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", midsole: "Helion superfoam (CloudTec Phase)", tier: "mid" },
  { brand: "on", model: "Cloudflow", gen: "4", year: 2023, usages: ["TEMPO", "DAILY"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "OTHER", midsole: "Helion superfoam, Speedboard", tier: "mid" },
  { brand: "on", model: "Cloudrunner", gen: "2", year: 2024, usages: ["DAILY", "BEGINNER"], surfaces: R, cushioning: "BALANCED", stability: "STABLE_NEUTRAL", plate: "NONE", tier: "mid" },
  { brand: "on", model: "Cloudeclipse", gen: null, year: 2024, usages: ["LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "OTHER", midsole: "Helion HF superfoam, Speedboard", tier: "premium" },
  // Mizuno
  { brand: "mizuno", model: "Wave Sky", gen: "8", year: 2024, usages: ["DAILY", "LONG_RUN", "RECOVERY"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", midsole: "Mizuno Enerzy NXT", tier: "mid" },
  { brand: "mizuno", model: "Wave Horizon", gen: "7", year: 2023, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "HIGH", stability: "STABILITY", plate: "OTHER", tier: "premium" },
  // Altra & Salomon
  { brand: "altra", model: "Escalante", gen: "4", year: 2024, usages: ["DAILY"], surfaces: R, cushioning: "MODERATE", stability: "NEUTRAL", plate: "NONE", drop: 0, tier: "mid" },
  { brand: "salomon", model: "Aero Glide", gen: "2", year: 2024, usages: ["DAILY", "LONG_RUN"], surfaces: R, cushioning: "MAX", stability: "NEUTRAL", plate: "NONE", tier: "mid" },
  { brand: "salomon", model: "Sense Ride", gen: "5", year: 2022, usages: ["TRAIL", "DAILY"], surfaces: ["TRAIL", "MIXED"], cushioning: "BALANCED", stability: "NEUTRAL", plate: "NONE", tier: "mid" },
  // ── Indian-market brands & Reebok additions (model names from official / retailer listings; specs pending) ──
  { brand: "reebok", model: "Floatride Energy", gen: "6", prev: "5", usages: ["DAILY"], surfaces: R, midsole: "Floatride Energy foam", tier: "mid" },
  { brand: "reebok", model: "FloatZig", gen: "1", usages: ["DAILY"], surfaces: R, tier: "mid" },
  { brand: "red-tape", model: "Drift+", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "red-tape", model: "City Striders", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "red-tape", model: "Ozark", gen: null, usages: ["TRAIL"], surfaces: ["TRAIL"], tier: "entry" },
  { brand: "yoho", model: "Catapult", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "cult", model: "RunFlux", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "cult", model: "SprintMax", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "cult", model: "WydeFlex", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "impakto", model: "TurboSole Pro", gen: null, usages: ["DAILY", "LONG_RUN"], surfaces: ["ROAD"], tier: "entry" },
  { brand: "impakto", model: "Volt", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "impakto", model: "AeroStride", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "impakto", model: "Gravity", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "impakto", model: "Xcellerate", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
  { brand: "impakto", model: "Flip+", gen: null, usages: ["DAILY"], surfaces: R, tier: "entry" },
];

/** Categories derived transparently from intended usage / surface / stability. */
export function deriveCategories(s: SeedShoe): string[] {
  const c = new Set<string>();
  if (s.usages.includes("DAILY")) c.add("daily-trainers");
  if (s.surfaces.includes("ROAD")) c.add("road-running");
  if (s.surfaces.includes("TRAIL") || s.usages.includes("TRAIL")) c.add("trail-running");
  if (s.usages.includes("LONG_RUN")) c.add("marathon-training");
  if (s.usages.includes("RACE")) c.add("racing-shoes");
  if (s.usages.includes("TEMPO") || s.usages.includes("INTERVALS")) c.add("tempo-training");
  if (s.stability === "STABILITY") c.add("stability-shoes");
  if (s.stability === "NEUTRAL" || s.stability === "STABLE_NEUTRAL") c.add("neutral-shoes");
  if (s.usages.includes("BEGINNER")) c.add("beginner-shoes");
  if (s.usages.includes("RECOVERY")) c.add("recovery-shoes");
  if (s.superTrainer) c.add("super-trainers");
  if (s.plate === "CARBON") c.add("carbon-plated");
  if (s.cushioning === "MAX") c.add("max-cushion");
  if (s.widths?.some((w) => w === "WIDE" || w === "EXTRA_WIDE")) c.add("wide-fit");
  const tier = s.tier ?? (s.plate === "CARBON" || s.superTrainer ? "premium" : s.usages.includes("BEGINNER") && s.cushioning === "MODERATE" ? "entry" : "mid");
  c.add(tier === "entry" ? "entry-level" : tier === "premium" ? "premium" : "mid-range");
  if ((s.year ?? 0) >= 2025) c.add("new-launches");
  return [...c];
}
