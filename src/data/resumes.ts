import { PredefinedResume } from "../types";

// Predefined resumes for the portfolio sandbox preview
export const PREDEFINED_RESUMES: PredefinedResume[] = [
  {
    id: "resume-1",
    name: "Alex Rivera (Frontend Developer)",
    role: "Senior Full Stack Dev",
    sector: "Enterprise SaaS",
    text: `ALEX RIVERA - SENIOR FRONTEND ENGINEER
alex.rivera@email.com | +1 (555) 019-2831 | Austin, TX | github.com/alexrivera

SUMMARY:
Highly analytical Senior Frontend Engineer with 6+ years of experience crafting responsive web applications. Expert in React, TypeScript, state management, and responsive layouts. Proven track record of boosting user retention and application rendering efficiency. Now looking to expand into enterprise full-stack development.

TECHNICAL SKILLS:
- Languages: JavaScript (ES6+), TypeScript, HTML5, CSS3, SQL (Basic)
- Frameworks & Libraries: React, Redux Toolkit, Next.js (Client side), Tailwind CSS, Framer Motion
- Tools: Git, Webpack, Vite, Jest, React Testing Library, ESLint

PROFESSIONAL EXPERIENCE:
Senior Frontend Developer | CloudScale Solutions | 2023 - Present
- Designed and built a multi-tenant enterprise dashboard using React and Tailwind, leading to a 40% increase in load performance.
- Led a team of 3 developers in translating complex Figma wireframes into reusable, highly modular TypeScript components.
- Integrated RESTful APIs and established local caching using browser state, reducing redundant server roundtrips by 25%.

Web Engineer | DevFlow Agency | 2020 - 2023
- Built custom e-commerce and SaaS landing pages with interactive UI elements using Framer Motion and React.
- Set up automated unit testing pipelines using Jest, increasing code coverage from 45% to 88%.
- Optimized legacy web bundles, slicing initial package size by 35%.`
  },
  {
    id: "resume-2",
    name: "Sarah Chen (Python Backend Dev)",
    role: "AI Engineer / Backend Developer",
    sector: "Fintech",
    text: `SARAH CHEN - BACKEND SOFTWARE ENGINEER
sarah.chen@email.com | +1 (555) 014-9982 | San Francisco, CA | linkedin.com/in/sarahchen

SUMMARY:
Backend Software Engineer with 4+ years of specialized experience designing high-throughput REST APIs and distributed microservices. Expert in Python, Django, database query tuning, and cloud service integration. Passionate about building highly secure, scalable systems in financial technology.

TECHNICAL SKILLS:
- Languages: Python, Go, SQL (PostgreSQL), Bash
- Frameworks & Libraries: Django, Flask, SQLAlchemy, Celery, Pytest
- Databases & Middleware: PostgreSQL, Redis (Caching), RabbitMQ
- Devops & Cloud: AWS (S3, EC2), Docker, GitHub Actions, Linux

PROFESSIONAL EXPERIENCE:
Backend Engineer | PaySphere Technologies | 2022 - Present
- Architected and implemented a high-volume payment ledger processing 5,000 transactions per minute using Django and PostgreSQL.
- Optimized slow relational database queries, reducing query response times by 65% across 10+ core database tables.
- Built asynchronous batch processing jobs using Celery and Redis to handle daily financial reconciliation, shaving off 3 hours of manual processing time.

Software Developer | DataBeacon Inc. | 2020 - 2022
- Maintained REST API endpoints for a data analysis SaaS platform serving 50k monthly active users.
- Packaged all backend services into standardized Docker containers, simplifying cloud deployment and local developer setups.`
  },
  {
    id: "resume-3",
    name: "Michael Kim (ML & AI Graduate)",
    role: "AI Engineer",
    sector: "HealthTech",
    text: `MICHAEL KIM - ML ENGINEER
michael.kim@email.com | +1 (555) 018-4722 | Boston, MA | github.com/michaelkim-ml

SUMMARY:
Graduate Machine Learning Engineer with strong theoretical foundations in Deep Learning, NLP, and model optimization. Experienced in developing custom computer vision networks and fine-tuning transformers. Eager to deploy modern generative AI technologies to address scalable workflows in HealthTech.

TECHNICAL SKILLS:
- Languages: Python, C++, R, SQL
- AI/ML Libraries: PyTorch, TensorFlow, HuggingFace, Scikit-Learn, Pandas, NumPy
- Developer Tools: Git, Jupyter, Google Cloud Platform (Vertex AI), Weights & Biases

PROFESSIONAL EXPERIENCE:
Machine Learning Research Assistant | MIT AI Lab | 2024 - Present
- Fine-tuned BERT and custom LLM models for medical entity extraction, reaching a 94.2% F1 score.
- Developed automated pre-processing pipelines for high-resolution medical imaging datasets, speeding up training times by 30%.
- Documented model benchmarks and presented metrics to cross-functional clinical review boards.

Data Analyst Intern | HealthCore Diagnostics | 2023
- Programmed descriptive SQL queries to gather patterns in patient outcomes, saving clinical researchers 10+ hours a week.
- Created interactive visualization charts highlighting operational trends using Python (Streamlit) and Seaborn.`
  }
];
