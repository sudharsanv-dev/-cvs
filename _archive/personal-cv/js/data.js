/**
 * Personal Portfolio & CV Data Architecture
 * Tesla-Grade Design Matrix
 */

export const personalData = {
  name: "Sudharsan",
  title: "Principal Cloud Architect & Full-Stack Engineer",
  tagline: "Architecting high-scale enterprise cloud systems, next-gen user interfaces, and mission-critical digital infrastructure.",
  location: "Bangalore, India · Available Globally",
  email: "sudharsan.engineer@example.com",
  phone: "+91 99400 98685",
  availability: "Available for Strategic Architecture & Lead Roles",
  github: "https://github.com",
  linkedin: "https://linkedin.com",
  twitter: "https://x.com",
  
  telemetry: [
    { label: "EXPERIENCE", value: "6+", unit: "Years in Tech", sub: "Enterprise & Scale" },
    { label: "ARCHITECTURE", value: "99.99%", unit: "Target Uptime", sub: "High Availability" },
    { label: "DEPLOYMENTS", value: "45+", unit: "Production Apps", sub: "Global Reach" },
    { label: "USER IMPACT", value: "1.5M+", unit: "Active Users", sub: "Zero-Downtime" }
  ],

  about: `I am a hands-on Principal Cloud Architect and Full-Stack Systems Engineer with deep expertise across modern web engineering (Next.js, React, TypeScript), resilient enterprise backends (Spring Boot, Go, Node.js), and automated cloud infrastructure (AWS, Terraform, Kubernetes).

Specializing in precision interaction design, low-latency API architectures, and zero-trust security postures, I bridge the gap between cinematic, responsive frontend aesthetics and battle-hardened backend distributed systems.`,

  experience: [
    {
      id: "exp-1",
      period: "2024 — PRESENT",
      role: "Lead Cloud Solutions Architect",
      company: "Cloud Vantage Enterprise Solutions",
      location: "Bangalore / Edison, NJ",
      badge: "ACTIVE ROLE",
      summary: "Directing technical strategy, multi-AZ cloud architecture, and modern Next.js frontend redesigns for global enterprise transformations.",
      highlights: [
        "Architected Next.js 16 + Spring Boot corporate portal delivering sub-100ms edge rendering and 100% WCAG 2.2 AA accessibility.",
        "Engineered transactional outbox intake pipeline ensuring zero lead loss across asynchronous CRM and SMTP integrations.",
        "Instituted automated Playwright E2E and cross-viewport test suites cutting visual regressions to 0%."
      ],
      skills: ["Next.js 16", "Java Spring Boot", "AWS", "Terraform", "MySQL 8.4", "GSAP"]
    },
    {
      id: "exp-2",
      period: "2022 — 2024",
      role: "Senior Full-Stack Engineer",
      company: "CyberMatrix Digital Labs",
      location: "Remote / Hybrid",
      badge: "SCALE & PERFORMANCE",
      summary: "Spearheaded low-latency microservices architecture and interactive web dashboards for fintech and data-intensive clients.",
      highlights: [
        "Reduced p95 API response times by 54% through distributed caching, connection pooling, and payload optimization.",
        "Developed modular tokenized design system adopted across 8 internal micro-frontends with Style Dictionary.",
        "Managed CI/CD deployment pipelines on AWS ECS Fargate with zero-downtime blue/green rollouts."
      ],
      skills: ["React", "TypeScript", "Node.js", "Docker", "PostgreSQL", "Redis"]
    },
    {
      id: "exp-3",
      period: "2020 — 2022",
      role: "Cloud & Frontend Specialist",
      company: "Vanguard Tech Systems",
      location: "Chennai, India",
      badge: "FOUNDATIONAL",
      summary: "Built high-performance single page applications and cloud migration tooling for enterprise clients.",
      highlights: [
        "Designed and implemented client-side state architectures supporting 10,000+ real-time concurrent telemetry events.",
        "Migrated legacy monolithic applications to containerized serverless microservices on AWS.",
        "Mentored junior engineering teams on clean code, automated unit testing, and web security best practices."
      ],
      skills: ["JavaScript (ES6+)", "React", "Python", "AWS Lambda", "REST APIs", "Tailwind CSS"]
    }
  ],

  projects: [
    {
      id: "proj-1",
      title: "Cloud Vantage Global HCM Portal",
      category: "Enterprise Cloud",
      filter: "cloud",
      description: "Mission-critical corporate portal with strict Content Security Policy, Subresource Integrity, automated outbox intake, and dark royal art direction.",
      metrics: "Sub-100ms LCP · 100% WCAG 2.2 AA · 0 Violations",
      tech: ["Next.js 16", "React 19", "Tailwind v4", "Spring Boot", "MySQL", "AWS"],
      link: "#",
      github: "#"
    },
    {
      id: "proj-2",
      title: "CyberVault Zero-Trust Key Broker",
      category: "Security & Cloud",
      filter: "cloud",
      description: "Distributed cryptographic token vault and secrets rotation engine built for high-throughput zero-trust enterprise authorization.",
      metrics: "50,000 TPS · 0.8ms Latency · FIPS 140-2 Compliant",
      tech: ["Go", "Rust", "WebAssembly", "Redis", "Docker", "Kubernetes"],
      link: "#",
      github: "#"
    },
    {
      id: "proj-3",
      title: "NeuralFleet Autonomous Telemetry UI",
      category: "Full-Stack & UI/UX",
      filter: "frontend",
      description: "Real-time interactive vehicle telemetry monitoring dashboard with WebGL spatial mapping, live battery health prediction, and telemetry charting.",
      metrics: "60 FPS WebGL · Real-Time WebSockets · Multi-Node",
      tech: ["TypeScript", "Three.js", "Canvas API", "WebSockets", "Node.js"],
      link: "#",
      github: "#"
    },
    {
      id: "proj-4",
      title: "ApexDesign Token-First UI Framework",
      category: "Design Systems",
      filter: "frontend",
      description: "Enterprise design tokens compiler bridging Figma Variables, Style Dictionary, Tailwind CSS `@theme` tokens, and automated Storybook axe auditing.",
      metrics: "100+ Components · Zero-Drift Pipeline · Storybook",
      tech: ["TypeScript", "Style Dictionary", "Tailwind CSS", "Storybook", "Playwright"],
      link: "#",
      github: "#"
    }
  ],

  skills: {
    frontend: [
      { name: "React 19 / Next.js 16", level: 98 },
      { name: "TypeScript (Strict)", level: 95 },
      { name: "Tailwind CSS & CSS Tokens", level: 96 },
      { name: "State Architecture (Redux/Zustand)", level: 92 },
      { name: "Canvas / WebGL / GSAP Motion", level: 88 },
      { name: "Web Accessibility (WCAG 2.2 AA)", level: 95 }
    ],
    backend: [
      { name: "Java Spring Boot 4 / Jakarta EE", level: 92 },
      { name: "Node.js / Express / Fastify", level: 94 },
      { name: "RESTful API & OpenAPI 3", level: 96 },
      { name: "Go / Microservices", level: 85 },
      { name: "Transactional Outbox & Idempotency", level: 95 },
      { name: "Python / Scripting", level: 88 }
    ],
    cloud: [
      { name: "AWS (ECS Fargate, ALB, CloudFront)", level: 94 },
      { name: "Terraform & Infrastructure as Code", level: 90 },
      { name: "Docker & Container Hardening", level: 92 },
      { name: "MySQL 8.4 LTS / PostgreSQL", level: 90 },
      { name: "Redis Caching & PubSub", level: 88 },
      { name: "CI/CD (GitHub Actions / GitLab CI)", level: 92 }
    ]
  },

  certifications: [
    { title: "AWS Certified Solutions Architect — Professional", issuer: "Amazon Web Services", date: "2024" },
    { title: "Oracle Cloud Infrastructure Certified Architect", issuer: "Oracle University", date: "2023" },
    { title: "Certified Kubernetes Administrator (CKA)", issuer: "Cloud Native Computing Foundation", date: "2023" }
  ],

  education: [
    {
      degree: "Bachelor of Engineering (B.E.) in Computer Science & Engineering",
      institution: "Anna University",
      period: "2016 — 2020",
      grade: "First Class with Distinction"
    }
  ]
};
