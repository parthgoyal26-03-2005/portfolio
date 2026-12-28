import { SITE } from "./data";

export const PROFILE = {
  name: "Parth Goyal",
  role: "Software engineer & product builder",
  headline: "Building products that feel alive.",
  introduction:
    "I'm Parth, a full-stack engineer building thoughtful interfaces, reliable systems, and playful digital experiences.",
  location: "New Delhi, India",
  resume: "/resume.pdf",
  description:
    "Full-stack software engineer and product builder. Explore Parth Goyal's work in desktop applications, e-commerce, real-time systems, and AI workflows.",
  about:
    "I like working across the whole product: the interface people touch, the systems behind it, and the small details that make it feel considered. My work spans desktop companions, real-time applications, client storefronts, and AI workflows.",
  education:
    "B.Tech in Information Technology, Bharati Vidyapeeth's College of Engineering, New Delhi. 2023-2027. GPA: 9.21/10.",
  email: SITE.email,
} as const;

export type Work = {
  id: string;
  title: string;
  category: string;
  summary: string;
  role: string;
  technologies: readonly string[];
  image?: string;
  imageAlt?: string;
  imageUnoptimized?: boolean;
  mobileImage?: string;
  repository?: string;
  live?: string;
  label: string;
  problem: string;
  approach: string;
  features: readonly string[];
  outcome: string;
  note?: string;
};

export const SELECTED_WORK: readonly Work[] = [
  {
    id: "kuru",
    title: "Kuru",
    category: "Product engineering / Desktop",
    summary:
      "A little company for your desktop. A Windows companion with personality, responsive movement, and a life beyond the browser.",
    role: "Product design & desktop engineering",
    technologies: ["Electron", "React", "TypeScript", "PixiJS", "Node.js", "Windows APIs"],
    image: "/work/kuru-current.webp",
    imageAlt:
      "Current Kuru website showing its Raiko desktop companion",
    live: "https://getkuru.site/",
    label: "Flagship product / Release in preparation",
    problem:
      "Bring expressive, character-based interaction to the Windows desktop without interrupting the work happening around it.",
    approach:
      "An Electron application separates desktop integration from character rendering. PixiJS renders state-driven animations while the application handles interaction, character settings, and desktop behavior.",
    features: [
      "Cursor following and character reactions",
      "Idle, movement, and rest behaviors",
      "Companion customization",
      "PC Glance system monitoring",
    ],
    outcome:
      "A working desktop product with a separate product website. Installer delivery and commercial launch are not represented as available here.",
    note: "Current Kuru product website shown. The Windows installer is in preparation. The interactive browser companion uses White Kitten artwork by Last tick; other artwork remains owned by its respective creators.",
  },
  {
    id: "newora-jewels",
    title: "Newora Jewels",
    category: "Client work / E-commerce",
    summary:
      "Thoughtful storefront details for a jewellery brand. Shopify theme development focused on product discovery and a clearer mobile shopping experience.",
    role: "Shopify developer / Freelance",
    technologies: ["Shopify", "Liquid", "JavaScript", "CSS"],
    image: "/work/newora-jewels.webp",
    imageAlt:
      "Newora Jewels public Shopify storefront with its jewellery campaign and navigation",
    mobileImage: "/work/newora-jewels-mobile.webp",
    live: "https://www.neworajewels.com/",
    label: "Client project",
    problem:
      "Refine the shopping experience across product pages, collections, and customer-facing theme surfaces.",
    approach:
      "Customize the Shopify theme at the Liquid, CSS, and JavaScript layers, with attention to product media, responsive layout, and accurate product information.",
    features: [
      "Floating menus and mobile navigation",
      "INR price formatting and quantity controls",
      "Product-card hover and gallery refinements",
      "Pay on Delivery and 7-Day Exchange/Replacement panel on the development branch",
    ],
    outcome:
      "Theme development for a client storefront. Shopify supplies the commerce platform and checkout; these are not claimed as custom-built work.",
    note: "Current public storefront shown. The delivery and 7-Day Exchange/Replacement panel is a development-branch contribution. This policy is not a general return or refund policy.",
  },
  {
    id: "darkcomms",
    title: "DarkComms",
    category: "Full-stack / Real-time",
    summary:
      "Real-time conversations, shared rooms, and a responsive chat interface powered by persistent WebSocket connections.",
    role: "Full-stack development",
    technologies: ["React", "Node.js", "Express", "Socket.IO", "WebSockets", "Tailwind CSS", "Clerk"],
    image: "/work/darkcomms-home.webp",
    imageAlt: "DarkComms homepage with its green wordmark, navigation, and starfield background",
    repository: "https://github.com/parthgoyal26-03-2005/DarkComms",
    live: "https://dark-comms.vercel.app/",
    label: "Real-time application",
    problem:
      "Support immediate conversations across multiple active chatrooms.",
    approach:
      "A React frontend connects to an Express WebSocket server, with Clerk handling the sign-in experience.",
    features: [
      "Real-time message delivery",
      "Multiple chatrooms",
      "Authentication integration",
      "Responsive messaging interface",
    ],
    outcome:
      "A full-stack messaging application. No unverified latency benchmark is claimed.",
  },
  {
    id: "recoverai",
    title: "RecoverAI",
    category: "AI & automation",
    summary:
      "Exploring how AI can assist payment failure diagnosis while keeping recovery actions deliberate and reviewable.",
    role: "Full-stack & AI engineering",
    technologies: [
      "Next.js",
      "TypeScript",
      "Prisma",
      "PostgreSQL",
      "Gemini / Groq",
      "Razorpay Test Mode",
    ],
    image: "/work/covers/recoverai.webp",
    imageAlt:
      "RecoverAI test-mode dashboard showing recovery scenarios, policies, and analytics",
    repository:
      "https://github.com/parthgoyal26-03-2005/recoverai-revenue-agent",
    live: "https://recoverai-revenue-agent.vercel.app",
    label: "Buildathon / Test mode",
    problem:
      "Make failed payment investigation easier to follow, without treating an AI recommendation as permission to take financial action.",
    approach:
      "Combine payment failure diagnosis with explicit policies, approval steps, and audit records in a test-mode recovery workflow.",
    features: [
      "Payment failure investigation",
      "AI-assisted recommendations",
      "Approval-based recovery workflows",
      "Audit trail and analytics",
    ],
    outcome:
      "A buildathon project using test-mode payment scenarios. No recovered customer revenue or production payment results are claimed.",
  },
];

export const FEATURED_WORK = SELECTED_WORK.slice(0, 3);

export const ADDITIONAL_WORK = [
  {
    title: "Planora",
    detail: "Kanban task management / MERN",
    href: "https://github.com/parthgoyal26-03-2005/planora-app",
  },
  {
    title: "Melody",
    detail: "Audio player interface / React",
    href: "https://github.com/parthgoyal26-03-2005/melody-song-app-",
  },
];

export const ALL_WORK: readonly Work[] = [
  ...SELECTED_WORK,
  {
    id: "planora", title: "Planora", category: "Full-stack / Productivity",
    summary: "A Kanban task board with columns, drag-and-drop organization and persistent data.",
    role: "Full-stack development", technologies: ["React", "Node.js", "Express", "MongoDB"],
    image: "/work/covers/planora.webp", repository: ADDITIONAL_WORK[0].href,
    live: "https://planora-one.vercel.app/", label: "Task management",
    problem: "Make the status of work visible without managing a separate checklist.",
    approach: "A React board groups tasks by status, with an Express API and MongoDB for persistence.",
    features: ["Status columns", "Drag-and-drop tasks", "REST API"],
    outcome: "A task board with a live app and public source.",
  },
  {
    id: "melody", title: "Melody", category: "Frontend / Audio interface",
    summary: "A React music player interface for browsing playlists and controlling playback.",
    role: "Frontend development", technologies: ["React", "JavaScript", "Tailwind CSS"],
    image: "/work/covers/melody.webp", repository: ADDITIONAL_WORK[1].href,
    live: "https://melody-song-app.vercel.app/", label: "Player interface",
    problem: "Keep playback controls within reach while browsing the library.",
    approach: "The player sits below the library with playback state, seeking and volume controls.",
    features: ["Playlist browsing", "Playback controls", "Progress and volume"],
    outcome: "A responsive player interface. The portfolio interaction is a silent preview.",
  },
];

export const JOURNEY = [
  {
    period: "Sep 2026 - Present / Freelance",
    company: "Newora Jewels",
    role: "Shopify Developer",
    description:
      "Configure automated collections, storefront filters and four custom metafields. Improve responsive product media while preserving existing product and collection-page functionality.",
    technologies: "Shopify / Liquid / JavaScript / CSS",
  },
  {
    period: "Jun - Aug 2025",
    company: "PayMe India",
    project: "Viranchi AI",
    role: "Software Development Intern",
    description:
      "Delivered three frontend modules and 15+ reusable React and Next.js components. Implemented 12+ Django REST Framework endpoints for authentication and application workflows backed by PostgreSQL.",
    technologies: "React / Next.js / Django REST Framework / PostgreSQL",
  },
  {
    period: "Jul 2026",
    company: "Bharat Electronics Limited",
    role: "Project Trainee",
    description:
      "Developed a React radar-monitoring interface with React Flow and Tailwind CSS to visualize six connected architecture blocks.",
    technologies: "React / React Flow / Tailwind CSS",
  },
  {
    period: "Leadership",
    company: "College Tech Society",
    role: "Technical Head",
    description:
      "Mentored junior developers while rebuilding the society's website, with a focus on mobile accessibility and collaborative development.",
    technologies: "Mentorship / Frontend engineering / Accessibility",
  },
];

export const CAPABILITIES = [
  {
    number: "01",
    title: "Interfaces with intention",
    detail:
      "Responsive, accessible interfaces with clear visual hierarchy and considered interaction.",
    technologies: "React / Next.js / TypeScript",
  },
  {
    number: "02",
    title: "Systems behind the screen",
    detail:
      "APIs, authentication workflows, real-time communication, and the data models behind them.",
    technologies: "Node.js / Express / Django REST / PostgreSQL",
  },
  {
    number: "03",
    title: "Commerce that feels clear",
    detail:
      "Client storefronts, product pages, and shopping experiences built around the customer journey.",
    technologies: "Shopify / Liquid / Responsive UI",
  },
  {
    number: "04",
    title: "Software with personality",
    detail:
      "Desktop interactions, character behavior, and AI-assisted workflows that connect design with engineering.",
    technologies: "Electron / PixiJS / Python / LangChain",
  },
];

export const COPY = {
  work: {
    eyebrow: "01 / Selected work",
    title: "From an idea to something real.",
    intro:
      "Products, client work, and engineering explorations. Each one solves a different kind of problem.",
  },
  experience: { eyebrow: "02 / Experience", title: "Built through doing." },
  capabilities: {
    eyebrow: "03 / Capabilities",
    title: "The whole product, considered.",
  },
  about: {
    eyebrow: "04 / A little about me",
    title: "Curious by default. Engineer by practice.",
  },
  kuru: {
    eyebrow: "Featured / Kuru",
    title: "Small companion. Serious engineering.",
    demoTitle: "Meet Neko",
    demoDescription: "A browser preview of Kuru's character experience.",
    blocked: "The companion is temporarily unavailable.",
  },
  footer: "Thoughtfully built in New Delhi.",
} as const;
