export type SamplePack = { id: string; label: string; resume: string; job: string };

export const SAMPLE_RESUME = `Ananya Rao
Bengaluru | ananya.rao@example.com | +91 90000 00011

SKILLS
Python, PyTorch, Hugging Face, LangChain, RAG, FastAPI, SQL

EXPERIENCE
AI Engineer, Sample Labs, Bengaluru | 2023 to 2025
- Shipped an internal RAG assistant over product documentation
- Fine-tuned an open-source model and published a model card
- Wrote evaluation notebooks for retrieval quality

EDUCATION
B.Tech, Computer Science, Sample Institute | 2019 to 2023 | CGPA 8.4`;

export const SAMPLE_JD = `Role: AI Engineer
Location: Bengaluru / Remote
Must have:
- Python
- PyTorch
- Hugging Face
- Experience building retrieval or RAG systems
Nice to have:
- LangChain
- Evaluation and error analysis`;

export const SAMPLES: SamplePack[] = [
  { id: "ai", label: "AI engineer", resume: SAMPLE_RESUME, job: SAMPLE_JD },
  {
    id: "design",
    label: "UI designer",
    resume: `Isha Menon
Mumbai | isha.menon@example.com | +91 90000 00022

SKILLS
Figma, Design systems, User research, Prototyping, UX writing

EXPERIENCE
Product Designer, Sample Studio, Mumbai | 2021 to 2025
- Owns a design system used across 3 products
- Ran structured interviews and turned findings into flows
- Delivered interactive Figma prototypes for reviews

EDUCATION
Bachelor of Design, Sample School of Design | 2017 to 2021`,
    job: `Role: UI/UX Designer
Location: Mumbai, Maharashtra
Must have:
- Figma
- Design systems
- A public portfolio
- User research
Nice to have:
- UX writing
- Workshop facilitation`,
  },
  {
    id: "marketing",
    label: "Marketer",
    resume: `Aditi Ghosh
Delhi | aditi.ghosh@example.com | +91 90000 00033

SKILLS
SEO, Google Ads, Campaign planning, Analytics, Copywriting

EXPERIENCE
Digital Marketer, Sample Media, Delhi | 2021 to 2025
- Planned search and paid campaigns for two product lines
- Reported weekly on traffic, leads and creative tests
- Wrote landing-page briefs with SEO and conversion notes

EDUCATION
BBA, Marketing, Sample College | 2018 to 2021`,
    job: `Role: Digital Marketer
Location: Delhi NCR
Must have:
- SEO
- Google Ads
- Campaign planning
- Analytics
Nice to have:
- Copywriting
- Paid social`,
  },
  {
    id: "accounts",
    label: "Accountant",
    resume: `Meera Trivedi
Surat, Gujarat | meera.trivedi@example.com | +91 90000 00000

SKILLS
Tally Prime, MS Excel, Typing, Gujarati, Hindi, English

EXPERIENCE
Accounts Intern, Sample Textiles, Surat | Jun 2025 to Aug 2025
- Recorded daily sales and purchase vouchers in Tally Prime
- Helped prepare a draft GSTR-1 summary
- Reconciled bank statements with the cash book once a week

EDUCATION
B.Com, Sample University, Surat | 2022 to 2025 | CGPA 7.8`,
    job: `Role: Accountant
Location: Surat
Must have:
- Daily entries in Tally Prime
- GSTR-1 and GSTR-3B
- Bank reconciliation
- Excel
Nice to have:
- E-way bills
- TDS basics`,
  },
];
