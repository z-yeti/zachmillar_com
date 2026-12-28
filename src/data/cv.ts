interface Link {
  text: string;
  href: string;
}

interface Job {
  org: string;
  role: string;
  dates: string;
  /** Plain text, or text that ends in a link */
  points: (string | [string, Link])[];
}

const YEAR = 365.25 * 24 * 60 * 60 * 1000;
/** Counted from the first engineering job, each time the site is built */
const years = Math.floor((Date.now() - Date.UTC(2016, 11, 1)) / YEAR);

export const name = "Zach Millar";
export const title = "Staff Front-End Software Engineer";
export const location = "Medford, OR";
export const email = "me@zachmillar.com";

export const links: Link[] = [
  { text: "zachmillar.dev", href: "https://zachmillar.dev" },
  { text: "GitHub", href: "https://github.com/z-yeti" },
  { text: "LinkedIn", href: "https://www.linkedin.com/in/zach-millar/" },
];

export const summary = `Staff Front-End Engineer with ${years}+ years of experience in React and modern web development. Track record of owning frontend architecture across the full stack: component libraries, CI/CD pipelines, e-commerce platforms, and data-heavy interfaces. Works well as a technical lead or a focused individual contributor, and has experience building and mentoring engineering teams from the ground up.`;

export const skills: { name: string; items: string[] }[] = [
  { name: "Front-end", items: ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Vue", "Svelte"] },
  { name: "Styling", items: ["SCSS/SASS", "Styled Components", "Tailwind CSS", "Material Design"] },
  { name: "State Management", items: ["Redux", "Redux Toolkit", "RTK Query", "MobX"] },
  { name: "Testing", items: ["Jest", "React Testing Library", "MSW", "Playwright", "Cypress"] },
  { name: "Back-end", items: ["Node.js", "Express", "Python", "Django", "Flask"] },
  { name: "Data & API", items: ["REST", "GraphQL", "MySQL", "SQLite"] },
  { name: "Tools & Platforms", items: ["Git", "Rollup", "Storybook", "Webpack", "Docker", "GitHub Actions", "AI Coding Agents", "Segment", "Google Analytics & Tag Manager"] },
];

export const jobs: Job[] = [
  {
    org: "LeafTrade (Acquired by Leaf Link), Remote",
    role: "Staff Front-End Engineer",
    dates: "June 2022 – Present",
    points: [
      "Modernized a frontend codebase built on jQuery, legacy React, SCSS, and Django templates; established linting and formatting standards still used across the org",
      "Rebuilt the e-commerce storefront from Django templates to React/TypeScript with REST API integration; the main platform dispensaries use to place bulk orders from cannabis vendors",
      "Built a Quick Order feature that lets buyers work through a spreadsheet-style quantity grid to add items across multiple dispensary carts at once, cutting down time-to-order for high-volume customers",
      [
        "Built and maintain a shared component library on the GitHub NPM registry, including a full-featured data table with sorting, filtering, pagination, multi-select, and export; documented with interactive examples in a ",
        { text: "public Storybook", href: "https://leaftrade.github.io/leaftrade-storybook/" },
      ],
      "Migrated legacy Django form and template pages to React with REST API integration across the platform, including vendor and admin dashboard pages",
      "Introduced Redux Toolkit and RTK Query with OpenAPI codegen, auto-generating typed API hooks from YAML specs and standardizing data fetching across all frontend apps",
      "Introduced AI coding agents into the team workflow, including building and refactoring backend code needed for new frontend features",
      "Migrated analytics from Google Analytics and Tag Manager to Segment, routing event data directly to the company data warehouse",
      "Maintained test coverage on critical paths and key workflows using Jest, React Testing Library, MSW, and Playwright; built and maintained CI/CD pipelines with GitHub Actions",
    ],
  },
  {
    org: "Dutchie, Remote",
    role: "Front-End Software Engineer",
    dates: "June 2021 – June 2022",
    points: [
      "Redesigned the Point-of-Sale application end-to-end using React and TypeScript, working directly with design and product",
      "Refactored Redux architecture to remove circular dependencies, improving reliability and performance",
      "Set up a testing framework using React Testing Library and ran weekly test mob sessions, growing coverage from 0% to 30%",
      "Gathered and acted on customer feedback to improve the POS and Back of House apps",
      "Led onboarding for new engineering hires, writing documentation and providing hands-on support",
    ],
  },
  {
    org: "Dutch Bros Coffee, Grants Pass, OR",
    role: "Software Engineer",
    dates: "December 2016 – June 2021",
    points: [
      "Built the software engineering department from scratch, growing from a solo role to a full team with defined coding standards and workflows",
      "Designed and built a company-wide internal portal with custom forms, reports, and tools used across departments",
      "Led several redesigns of the main marketing website using PHP, Python, React, and Vue",
      "Built integrations between internal systems and third-party vendors to keep data in sync",
      "Worked with stakeholders to write technical specs and break requirements down into development tasks",
    ],
  },
  {
    org: "Dutch Bros Coffee, Grants Pass, OR",
    role: "IT Helpdesk Specialist",
    dates: "December 2015 – December 2016",
    points: [
      "Managed IT infrastructure across corporate headquarters and new retail locations",
      "Wrote technical documentation and training materials for internal systems",
      "Handled end-user support for hardware, software, and network issues across the org",
    ],
  },
];

export const education: { name: string; detail: string }[] = [
  { name: "Houston High School", detail: "Germantown, TN · 2010" },
  { name: "University of Memphis", detail: "Memphis, TN · 2010–2011" },
  { name: "Southern Oregon University", detail: "Ashland, OR · 2015–2016" },
];

export const awards: { name: string; detail: string }[] = [
  { name: "Eagle Scout", detail: "May 2010" },
];
