export const TOOLKIT_GROUPS = ["Frontend", "Backend", "Databases", "AI & ML", "DevOps & tools"] as const;
export type ToolkitGroup = (typeof TOOLKIT_GROUPS)[number];
export type ToolkitItem = {
  id: string;
  name: string;
  group: ToolkitGroup;
  logo?: string;
  light?: boolean;
  concept?: "socket" | "model" | "rag" | "embedding" | "agile" | "api";
};

// Technical Skills plus Clerk, explicitly listed in the resume's DarkComms stack.
export const RESUME_TOOLKIT: readonly ToolkitItem[] = [
  { id: "react", name: "React", group: "Frontend", logo: "react" },
  { id: "nextjs", name: "Next.js", group: "Frontend", logo: "nextjs", light: true },
  { id: "typescript", name: "TypeScript", group: "Frontend", logo: "typescript" },
  { id: "javascript", name: "JavaScript", group: "Frontend", logo: "javascript" },
  { id: "html5", name: "HTML5", group: "Frontend", logo: "html5" },
  { id: "css3", name: "CSS3", group: "Frontend", logo: "css3" },
  { id: "tailwindcss", name: "Tailwind CSS", group: "Frontend", logo: "tailwindcss" },
  { id: "sass", name: "SCSS", group: "Frontend", logo: "sass" },
  { id: "nodejs", name: "Node.js", group: "Backend", logo: "nodejs" },
  { id: "express", name: "Express.js", group: "Backend", logo: "express", light: true },
  { id: "djangorest", name: "Django REST", group: "Backend", logo: "djangorest" },
  { id: "websockets", name: "WebSockets", group: "Backend", logo: "websockets", light: true },
  { id: "python", name: "Python", group: "Backend", logo: "python" },
  { id: "cplusplus", name: "C++", group: "Backend", logo: "cplusplus" },
  { id: "clerk", name: "Clerk", group: "Backend", logo: "clerk", light: true },
  { id: "postgresql", name: "PostgreSQL", group: "Databases", logo: "postgresql" },
  { id: "mongodb", name: "MongoDB", group: "Databases", logo: "mongodb" },
  { id: "prisma", name: "Prisma ORM", group: "Databases", logo: "prisma", light: true },
  { id: "qdrant", name: "Qdrant", group: "Databases", logo: "qdrant", light: true },
  { id: "llms", name: "LLMs", group: "AI & ML", concept: "model" },
  { id: "langchain", name: "LangChain", group: "AI & ML", logo: "langchain", light: true },
  { id: "ollama", name: "Ollama", group: "AI & ML", logo: "ollama", light: true },
  { id: "rag", name: "RAG pipelines", group: "AI & ML", concept: "rag" },
  { id: "embeddings", name: "Embeddings", group: "AI & ML", concept: "embedding" },
  { id: "git", name: "Git", group: "DevOps & tools", logo: "git" },
  { id: "github", name: "GitHub", group: "DevOps & tools", logo: "github", light: true },
  { id: "postman", name: "Postman", group: "DevOps & tools", logo: "postman" },
  { id: "vercel", name: "Vercel", group: "DevOps & tools", logo: "vercel", light: true },
  { id: "agile", name: "Agile", group: "DevOps & tools", concept: "agile" },
  { id: "rest", name: "REST APIs", group: "DevOps & tools", concept: "api" },
  { id: "sql", name: "SQL", group: "Databases", concept: "api" },
  { id: "responsive", name: "Responsive design", group: "Frontend", concept: "model" },
  { id: "auth", name: "Authentication", group: "Backend", concept: "api" },
  { id: "react-flow", name: "React Flow", group: "Frontend", concept: "model" },
  { id: "pixijs", name: "PixiJS", group: "Frontend", concept: "model" },
];

export const KINETIC_TOOLKIT = RESUME_TOOLKIT.filter(item => item.logo);
