require('dotenv').config();
const models = require('../models');
const { connectDB } = require('../config/db');
const { ensureInitialSuperAdmin } = require('./provisionSuperAdmin');

const SAMPLE_VIDEO_MP4 =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
const SAMPLE_VIDEO_MP4_2 =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4';

async function seedPlatformData({ forceReset = false } = {}) {
  if (forceReset) {
    await Promise.all(
      Object.values(models).map((Model) => Model.deleteMany({}))
    );
  } else {
    const existingCourses = await models.Course.countDocuments();
    const existingAdmins = await models.Admin.countDocuments();
    if (existingCourses > 0 && existingAdmins > 0) {
      return { seeded: false, reason: 'already_populated' };
    }
  }

  console.log('[Seeder] Populating EduPro Academy initial dataset...');

  // 1. Website Settings & Theme
  await models.WebsiteSettings.findOneAndUpdate(
    {},
    {
      websiteName: 'EduPro Academy',
      tagline: 'Industry-Engineered Online Courses & Career Bootcamps',
      contactEmail: 'support@eduproacademy.com',
      contactPhone: '+91 98765 43210',
      address: 'Level 8, Cyber Towers, Hitech City, Bengaluru, Karnataka 560103',
      currencySymbol: '₹',
      currencyCode: 'INR',
      taxPercentage: 0,
      defaultCourseValidityDays: 365,
      allowRegistration: true,
      allowRepurchase: false,
      statistics: [
        { label: 'Total Students', value: '48,500+', sublabel: 'Learners across 32 countries' },
        { label: 'Available Courses', value: '65+', sublabel: 'Production-focused curricula' },
        { label: 'Student Satisfaction', value: '98.4%', sublabel: '4.9/5 verified rating' },
        { label: 'Successful Learners', value: '39,200+', sublabel: 'Promotions & career transitions' },
      ],
    },
    { upsert: true, new: true }
  );

  // 2. Provision Initial Super Admin from Environment / Secure Generator (never hardcoded)
  await ensureInitialSuperAdmin();

  // 3. Demo Student
  let demoStudent = await models.User.findOne({ email: 'student@eduproacademy.com' });
  if (!demoStudent) {
    demoStudent = await models.User.create({
      name: 'Aarav Sharma',
      email: 'student@eduproacademy.com',
      phone: '+91 98450 11223',
      password: 'Student@123',
      city: 'Bengaluru',
      state: 'Karnataka',
    });
  }

  // 4. Categories
  const catPayloads = [
    {
      name: 'Full-Stack Engineering',
      slug: 'full-stack-engineering',
      description: 'Modern React, Node.js, TypeScript, Next.js, and distributed backend systems.',
      image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
      subcategories: ['MERN Stack', 'Next.js', 'System Design', 'REST & GraphQL'],
      order: 1,
    },
    {
      name: 'AI & Machine Learning',
      slug: 'ai-machine-learning',
      description: 'LLM Engineering, RAG pipelines, autonomous AI agents, and PyTorch deployment.',
      image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=800&q=80',
      subcategories: ['Generative AI', 'AI Agents', 'Deep Learning', 'MLOps'],
      order: 2,
    },
    {
      name: 'Data Science & Analytics',
      slug: 'data-science-analytics',
      description: 'Python data engineering, SQL analytics, statistical modeling, and BI dashboards.',
      image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
      subcategories: ['Python', 'SQL Mastery', 'Power BI', 'Predictive Modeling'],
      order: 3,
    },
    {
      name: 'Cloud & DevOps Architecture',
      slug: 'cloud-devops-architecture',
      description: 'AWS, Docker, Kubernetes, Terraform CI/CD pipelines, and observability.',
      image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
      subcategories: ['AWS Solutions', 'Kubernetes', 'Terraform', 'CI/CD'],
      order: 4,
    },
    {
      name: 'Product & UI/UX Design',
      slug: 'product-ui-ux-design',
      description: 'Design systems in Figma, conversion UX research, prototyping, and SaaS interfaces.',
      image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=800&q=80',
      subcategories: ['Figma Systems', 'UX Research', 'Prototyping'],
      order: 5,
    },
  ];

  const categoryMap = {};
  for (const cp of catPayloads) {
    const doc = await models.Category.findOneAndUpdate({ slug: cp.slug }, cp, {
      upsert: true,
      new: true,
    });
    categoryMap[cp.slug] = doc;
  }

  // 5. Flagship Courses
  const coursesSeed = [
    {
      title: 'Full-Stack Web Development Bootcamp',
      slug: 'full-stack-web-development',
      shortDescription:
        'Build and deploy production SaaS platforms with React, Tailwind CSS, Node.js, Express, MongoDB, JWT security, and Razorpay payments.',
      fullDescription:
        'Master modern full-stack software engineering from first principles to cloud deployment. Across 14 project-packed modules, you will architect clean REST APIs, design responsive component systems, implement role-based authentication, optimize MongoDB aggregations, and ship real e-commerce & SaaS applications.',
      category: categoryMap['full-stack-engineering']._id,
      subcategory: 'MERN Stack',
      tags: ['react', 'nodejs', 'mongodb', 'express', 'tailwind', 'fullstack'],
      instructorName: 'Rohan Kulkarni (Ex-Principal Engineer)',
      instructorBio: '12+ years architecting high-throughput web platforms and mentoring 18,000+ engineers.',
      level: 'All Levels',
      language: 'English',
      duration: '48 Hours',
      durationHours: 48,
      originalPrice: 2999,
      sellingPrice: 2499,
      accessValidityDays: 365,
      thumbnail:
        'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80',
      featuredImage:
        'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=85',
      galleryImages: [
        'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1000&q=80',
      ],
      previewVideo: SAMPLE_VIDEO_MP4,
      whatYouWillLearn: [
        'Architect scalable React applications with custom hooks & global context',
        'Design secure Node.js & Express REST APIs with JWT and RBAC middleware',
        'Model relational & document schemas in MongoDB with compound indexing',
        'Integrate server-verified Razorpay payment workflows & webhooks',
        'Deploy production builds with Docker, CI/CD, and performance caching',
      ],
      rating: 4.9,
      reviewsCount: 412,
      enrolledCount: 1840,
      isPublished: true,
      isFeatured: true,
      isPopular: true,
    },
    {
      title: 'Applied Generative AI & Autonomous Agents Engineering',
      slug: 'applied-generative-ai-agents',
      shortDescription:
        'Engineer production RAG pipelines, multi-agent workflows, vector search systems, and evaluation harnesses using Python and modern LLM APIs.',
      fullDescription:
        'Move far beyond toy prompt scripts. Learn how top AI teams build reliable retrieval-augmented generation pipelines, hybrid vector search, tool-calling agent loops, guardrails, latency caching, and automated evaluation suites.',
      category: categoryMap['ai-machine-learning']._id,
      subcategory: 'Generative AI',
      tags: ['ai', 'llm', 'python', 'rag', 'agents', 'machine learning'],
      instructorName: 'Dr. Ananya Deshmukh (AI Research Lead)',
      instructorBio: 'PhD in NLP; led production enterprise AI deployments for Fortune 500 teams.',
      level: 'Intermediate',
      language: 'English',
      duration: '36 Hours',
      durationHours: 36,
      originalPrice: 4999,
      sellingPrice: 3499,
      accessValidityDays: 365,
      thumbnail:
        'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80',
      featuredImage:
        'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=85',
      previewVideo: SAMPLE_VIDEO_MP4_2,
      whatYouWillLearn: [
        'Build hybrid semantic + BM25 retrieval pipelines with chunking strategies',
        'Orchestrate multi-step tool-using agents with structured JSON outputs',
        'Implement automated LLM evaluation benchmarks and hallucination guards',
        'Deploy low-latency streaming AI backends with FastAPI and queues',
      ],
      rating: 4.9,
      reviewsCount: 289,
      enrolledCount: 1420,
      isPublished: true,
      isFeatured: true,
      isPopular: true,
    },
    {
      title: 'Data Science, Python & SQL Analytics Accelerator',
      slug: 'data-science-python-sql-accelerator',
      shortDescription:
        'Master Python data wrangling, advanced window-function SQL, statistical experimentation, machine learning models, and executive dashboards.',
      fullDescription:
        'A complete career-ready program for aspiring Data Scientists and Product Analysts. Work on real e-commerce, fintech, and retention datasets from exploratory analysis to deployed predictive models.',
      category: categoryMap['data-science-analytics']._id,
      subcategory: 'Python',
      tags: ['python', 'sql', 'data science', 'analytics', 'pandas'],
      instructorName: 'Siddharth Nair (Staff Data Scientist)',
      instructorBio: 'Built experimentation and forecasting engines at high-growth consumer fintechs.',
      level: 'Beginner',
      language: 'English',
      duration: '42 Hours',
      durationHours: 42,
      originalPrice: 3999,
      sellingPrice: 2799,
      accessValidityDays: 365,
      thumbnail:
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
      featuredImage:
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=85',
      previewVideo: SAMPLE_VIDEO_MP4,
      whatYouWillLearn: [
        'Write complex analytical SQL queries with CTEs, window functions & cohorts',
        'Clean, transform, and visualize million-row datasets with Pandas & Polars',
        'Design A/B experiments and validate hypotheses rigorously',
        'Train, tune, and explain classification & forecasting models',
      ],
      rating: 4.8,
      reviewsCount: 334,
      enrolledCount: 1590,
      isPublished: true,
      isFeatured: true,
      isPopular: false,
    },
    {
      title: 'AWS Cloud Architecture, Kubernetes & DevOps Mastery',
      slug: 'aws-cloud-kubernetes-devops',
      shortDescription:
        'Design resilient cloud infrastructure using AWS, Docker, Kubernetes (EKS), Terraform IaC, GitHub Actions CI/CD, and Prometheus/Grafana.',
      fullDescription:
        'Hands-on cloud engineering bootcamp focused on real infrastructure automation, zero-downtime deployments, container security, and FinOps cost optimization.',
      category: categoryMap['cloud-devops-architecture']._id,
      subcategory: 'AWS Solutions',
      tags: ['aws', 'devops', 'kubernetes', 'docker', 'terraform', 'cloud'],
      instructorName: 'Karthik Subramanian (Principal Cloud Architect)',
      instructorBio: 'AWS Hero & DevOps architect managing multi-region Kubernetes clusters.',
      level: 'Intermediate',
      language: 'English',
      duration: '38 Hours',
      durationHours: 38,
      originalPrice: 4499,
      sellingPrice: 3199,
      accessValidityDays: 365,
      thumbnail:
        'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=80',
      featuredImage:
        'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=85',
      previewVideo: SAMPLE_VIDEO_MP4_2,
      whatYouWillLearn: [
        'Provision multi-AZ VPCs, IAM policies, and EKS clusters via Terraform',
        'Containerize microservices with multi-stage Docker builds',
        'Automate blue/green and canary deployments with GitHub Actions & ArgoCD',
        'Configure full-stack telemetry with Prometheus, Grafana, and OpenTelemetry',
      ],
      rating: 4.8,
      reviewsCount: 198,
      enrolledCount: 960,
      isPublished: true,
      isFeatured: true,
      isPopular: false,
    },
    {
      title: 'SaaS Product Design & Figma Design Systems Masterclass',
      slug: 'saas-product-design-figma-systems',
      shortDescription:
        'Craft high-converting SaaS interfaces, scalable token-based Figma design systems, interactive prototypes, and developer handoff workflows.',
      fullDescription:
        'Learn exact UI/UX workflows used by top product teams. Build accessible typography hierarchies, multi-brand color tokens, auto-layout component libraries, and conversion-tested web experiences.',
      category: categoryMap['product-ui-ux-design']._id,
      subcategory: 'Figma Systems',
      tags: ['ui', 'ux', 'figma', 'design systems', 'product design'],
      instructorName: 'Meera Krishnan (Head of Product Design)',
      instructorBio: 'Designed flagship B2B SaaS products used by millions globally.',
      level: 'Beginner',
      language: 'English',
      duration: '24 Hours',
      durationHours: 24,
      originalPrice: 2499,
      sellingPrice: 1899,
      accessValidityDays: 0, // Lifetime
      thumbnail:
        'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=900&q=80',
      featuredImage:
        'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=1200&q=85',
      previewVideo: SAMPLE_VIDEO_MP4,
      whatYouWillLearn: [
        'Structure semantic design tokens for color, spacing, elevation, and type',
        'Build responsive multi-variant component kits in Figma Auto-Layout',
        'Design high-converting landing pages, dashboards, and checkout flows',
        'Deliver clean engineering specs that translate 1:1 to Tailwind CSS',
      ],
      rating: 4.9,
      reviewsCount: 245,
      enrolledCount: 1180,
      isPublished: true,
      isFeatured: true,
      isPopular: true,
    },
    {
      title: 'System Design & Scalable Distributed Backend Architecture',
      slug: 'system-design-distributed-architecture',
      shortDescription:
        'Ace senior engineering interviews and design planetary-scale backends: caching, sharding, Kafka event streams, rate limiters, and consensus.',
      fullDescription:
        'Deep architectural case studies covering payment ledgers, real-time chat engines, notification pipelines, geo-distributed databases, and resilience patterns.',
      category: categoryMap['full-stack-engineering']._id,
      subcategory: 'System Design',
      tags: ['system design', 'backend', 'kafka', 'redis', 'architecture'],
      instructorName: 'Vikramaditya Rao (Distinguished Architect)',
      instructorBio: '15+ years building low-latency distributed financial & commerce systems.',
      level: 'Advanced',
      language: 'English',
      duration: '28 Hours',
      durationHours: 28,
      originalPrice: 3499,
      sellingPrice: 2699,
      accessValidityDays: 365,
      thumbnail:
        'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80',
      featuredImage:
        'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=85',
      previewVideo: SAMPLE_VIDEO_MP4_2,
      whatYouWillLearn: [
        'Design consistent hashing, read replicas, and database sharding topologies',
        'Implement idempotent payment workflows and distributed locks',
        'Scale event-driven microservices with Kafka, Redis, and CQRS',
        'Master back-of-the-envelope capacity planning and SLA trade-offs',
      ],
      rating: 4.9,
      reviewsCount: 310,
      enrolledCount: 1340,
      isPublished: true,
      isFeatured: true,
      isPopular: true,
    },
  ];

  const createdCourses = [];
  for (const cData of coursesSeed) {
    const course = await models.Course.findOneAndUpdate({ slug: cData.slug }, cData, {
      upsert: true,
      new: true,
    });
    createdCourses.push(course);

    // Seed Modules & Lessons for each course if none exist
    const modCount = await models.CourseModule.countDocuments({ course: course._id });
    if (modCount === 0) {
      const mod1 = await models.CourseModule.create({
        course: course._id,
        title: 'Foundations, Architecture & Environment Setup',
        description: 'Core mental models, tooling standards, and project repository setup.',
        order: 0,
      });
      const mod2 = await models.CourseModule.create({
        course: course._id,
        title: 'Core Engineering Patterns & Production Implementation',
        description: 'Building real modules with clean abstractions, validation, and testing.',
        order: 1,
      });
      const mod3 = await models.CourseModule.create({
        course: course._id,
        title: 'Security, Performance Optimization & Cloud Deployment',
        description: 'Hardening, observability, and shipping your capstone to production.',
        order: 2,
      });

      await models.Lesson.insertMany([
        {
          course: course._id,
          module: mod1._id,
          title: `Welcome & ${course.title} Roadmap`,
          description:
            'Complete walkthrough of the capstone architecture, learning milestones, and how to use the downloadable workspace.',
          videoUrl: SAMPLE_VIDEO_MP4,
          thumbnail: course.thumbnail,
          duration: '12:40',
          isFreePreview: true,
          order: 0,
          resources: [
            {
              title: 'Course Syllabus & Architecture Blueprint (PDF)',
              url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
              fileType: 'PDF',
            },
          ],
        },
        {
          course: course._id,
          module: mod1._id,
          title: 'Production Workspace & Tooling Configuration',
          description:
            'Step-by-step setup of our monorepo structure, linting standards, environment secrets, and debugging workflow.',
          videoUrl: SAMPLE_VIDEO_MP4_2,
          thumbnail: course.thumbnail,
          duration: '18:15',
          isFreePreview: false,
          order: 1,
          resources: [],
        },
        {
          course: course._id,
          module: mod2._id,
          title: 'Designing Clean Domain Models & State Flows',
          description:
            'Deep dive into data modeling, indexing trade-offs, and predictable data lifecycles.',
          videoUrl: SAMPLE_VIDEO_MP4,
          thumbnail: course.thumbnail,
          duration: '24:30',
          isFreePreview: false,
          order: 0,
          resources: [
            {
              title: 'Reference Implementation Cheat Sheet',
              url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
              fileType: 'PDF',
            },
          ],
        },
        {
          course: course._id,
          module: mod2._id,
          title: 'End-to-End Integration & Edge-Case Handling',
          description:
            'Connecting APIs, handling retries and idempotency, and validating real user workflows.',
          videoUrl: SAMPLE_VIDEO_MP4_2,
          thumbnail: course.thumbnail,
          duration: '27:10',
          isFreePreview: false,
          order: 1,
          resources: [],
        },
        {
          course: course._id,
          module: mod3._id,
          title: 'Production Hardening, Monitoring & Capstone Launch',
          description:
            'Final security checklist, caching benchmarks, and deploying your portfolio capstone.',
          videoUrl: SAMPLE_VIDEO_MP4,
          thumbnail: course.thumbnail,
          duration: '21:50',
          isFreePreview: false,
          order: 0,
          resources: [],
        },
      ]);
    }
  }

  const fullStackCourse = createdCourses[0];
  const aiCourse = createdCourses[1];
  const dsCourse = createdCourses[2];
  const designCourse = createdCourses[4];

  // 6. Course-Specific & Global Coupons (including FULLSTACK25 example from spec!)
  const nextYear = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);

  const couponsSeed = [
    {
      code: 'FULLSTACK25',
      title: 'Full-Stack Bootcamp Special 25% Scholarship',
      discountType: 'percentage',
      discountValue: 25,
      isGlobal: false,
      applicableCourses: [fullStackCourse._id],
      isExclusiveOffer: true,
      expiryDate: nextYear,
      maxUsage: 500,
      usagePerStudent: 2,
      isActive: true,
    },
    {
      code: 'AIAGENT30',
      title: 'Generative AI Cohort 30% Launch Coupon',
      discountType: 'percentage',
      discountValue: 30,
      isGlobal: false,
      applicableCourses: [aiCourse._id],
      isExclusiveOffer: true,
      expiryDate: nextYear,
      maxUsage: 300,
      usagePerStudent: 2,
      isActive: true,
    },
    {
      code: 'DATASCI500',
      title: 'Flat ₹500 Off Data Science Accelerator',
      discountType: 'fixed',
      discountValue: 500,
      isGlobal: false,
      applicableCourses: [dsCourse._id],
      isExclusiveOffer: true,
      expiryDate: nextYear,
      maxUsage: 300,
      usagePerStudent: 2,
      isActive: true,
    },
    {
      code: 'EDUPRO15',
      title: 'Sitewide 15% Career Upgrade Coupon',
      discountType: 'percentage',
      discountValue: 15,
      minOrderValue: 1000,
      maxDiscount: 1500,
      isGlobal: true,
      applicableCourses: [],
      isExclusiveOffer: false,
      expiryDate: nextYear,
      maxUsage: 0,
      usagePerStudent: 5,
      isActive: true,
    },
  ];

  const createdCoupons = [];
  for (const cpn of couponsSeed) {
    const doc = await models.Coupon.findOneAndUpdate({ code: cpn.code }, cpn, {
      upsert: true,
      new: true,
    });
    createdCoupons.push(doc);
  }

  // 7. Promotional Course Offers
  await models.Offer.deleteMany({});
  await models.Offer.insertMany([
    {
      title: 'Full-Stack Career Bootcamp — Extra 25% With FULLSTACK25',
      description:
        'Enroll in our #1 rated MERN + Architecture Bootcamp and stack coupon FULLSTACK25 for an additional 25% savings.',
      course: fullStackCourse._id,
      coupon: createdCoupons[0]._id,
      discountPercentage: 25,
      bannerImage: fullStackCourse.thumbnail,
      endDate: nextYear,
      showOnHomepage: true,
      showOnCoursePage: true,
      isActive: true,
    },
    {
      title: 'Generative AI & Agents — 30% Early Cohort Scholarship',
      description:
        'Master production RAG and autonomous agents with code AIAGENT30 before cohort seats close.',
      course: aiCourse._id,
      coupon: createdCoupons[1]._id,
      discountPercentage: 30,
      bannerImage: aiCourse.thumbnail,
      endDate: nextYear,
      showOnHomepage: true,
      showOnCoursePage: true,
      isActive: true,
    },
  ]);

  // 8. Demo Student Enrollment + Sample Order + Unused Access Code for Redemption Testing
  const existingOrders = await models.Order.countDocuments();
  if (existingOrders === 0) {
    const sampleOrder = await models.Order.create({
      orderNumber: 'EDU-2026-10001',
      user: demoStudent._id,
      items: [
        {
          course: designCourse._id,
          title: designCourse.title,
          originalPrice: designCourse.originalPrice,
          sellingPrice: designCourse.sellingPrice,
        },
      ],
      billingDetails: {
        name: demoStudent.name,
        email: demoStudent.email,
        phone: demoStudent.phone,
        city: 'Bengaluru',
        state: 'Karnataka',
      },
      originalTotal: designCourse.originalPrice,
      subtotal: designCourse.sellingPrice,
      couponCode: 'EDUPRO15',
      couponDiscount: 285,
      finalAmount: 1614,
      paymentMethod: 'razorpay',
      paymentStatus: 'paid',
      orderStatus: 'completed',
      razorpayOrderId: 'order_seed_10001',
      razorpayPaymentId: 'pay_seed_10001',
      paidAt: new Date(),
    });

    const redeemedCode = await models.AccessCode.create({
      code: 'EDU-8X92-KL45',
      course: designCourse._id,
      order: sampleOrder._id,
      assignedTo: demoStudent._id,
      redeemedBy: demoStudent._id,
      redeemedAt: new Date(),
      validityDays: 0,
      expiresAt: null,
      isRedeemed: true,
      status: 'active',
      generatedBy: 'checkout',
    });

    await models.Enrollment.create({
      user: demoStudent._id,
      course: designCourse._id,
      order: sampleOrder._id,
      accessCode: redeemedCode._id,
      source: 'purchase',
      status: 'active',
      enrolledAt: new Date(),
      expiresAt: null,
      progressPercentage: 40,
    });

    // Also create an UNUSED demo access code so anyone can test Redeem Access Code right away!
    await models.AccessCode.findOneAndUpdate(
      { code: 'EDU-DEMO-2026' },
      {
        code: 'EDU-DEMO-2026',
        course: dsCourse._id,
        validityDays: 365,
        expiresAt: nextYear,
        isRedeemed: false,
        status: 'unused',
        generatedBy: 'admin_single',
      },
      { upsert: true }
    );
  }

  // 9. Sample Enquiries
  const enqCount = await models.Enquiry.countDocuments();
  if (enqCount === 0) {
    await models.Enquiry.insertMany([
      {
        enquiryId: 'ENQ-2026-1001',
        name: 'Priya Verma',
        email: 'priya.verma@example.com',
        phone: '+91 98201 44556',
        course: fullStackCourse._id,
        courseName: fullStackCourse.title,
        message: 'Does this bootcamp include deployment walkthroughs and code reviews for the capstone?',
        source: 'course_page',
        status: 'New',
      },
      {
        enquiryId: 'ENQ-2026-1002',
        name: 'Rahul Malhotra',
        email: 'rahul.m@example.com',
        phone: '+91 99104 77889',
        course: aiCourse._id,
        courseName: aiCourse.title,
        message: 'We want to enroll 8 engineers from our product team using bulk access codes.',
        source: 'global_enquiry',
        status: 'In Progress',
        assignedStaff: 'Vikram Mehta',
      },
    ]);
  }

  // 10. Testimonials
  const testCount = await models.Testimonial.countDocuments();
  if (testCount === 0) {
    await models.Testimonial.insertMany([
      {
        studentName: 'Neha Kapoor',
        role: 'SDE-2 at Product Unicorn',
        review:
          'The Full-Stack Bootcamp architecture modules completely transformed how I structure React & Node codebases. Landed my SDE-2 role within 8 weeks of finishing!',
        rating: 5,
        course: fullStackCourse._id,
        isPublished: true,
        order: 1,
      },
      {
        studentName: 'Arjun Menon',
        role: 'AI Engineer',
        review:
          'Hands down the most practical Generative AI curriculum online. The RAG evaluation and multi-agent lessons map 1:1 to what we ship in production.',
        rating: 5,
        course: aiCourse._id,
        isPublished: true,
        order: 2,
      },
      {
        studentName: 'Sneha Iyer',
        role: 'Senior Product Designer',
        review:
          'Instant access code delivery, crystal-clear video player, and downloadable Figma systems that saved our design team weeks of setup.',
        rating: 5,
        course: designCourse._id,
        isPublished: true,
        order: 3,
      },
    ]);
  }

  // 11. FAQs
  const faqCount = await models.FAQ.countDocuments();
  if (faqCount === 0) {
    await models.FAQ.insertMany([
      {
        question: 'How quickly do I get access after completing payment?',
        answer:
          'Immediately! Once Razorpay verifies your payment, your course unlocks automatically in your Student Dashboard AND a unique backup Course Access Code (e.g., EDU-8X92-KL45) is emailed to you.',
        order: 1,
        isPublished: true,
      },
      {
        question: 'How do course-specific coupons work?',
        answer:
          'Each course page automatically displays its best active promotional coupon card. Click "Apply & Buy Now" to apply the discount automatically at checkout, or copy the code into your cart.',
        order: 2,
        isPublished: true,
      },
      {
        question: 'How do I redeem a Course Access Code?',
        answer:
          'Sign in to your Student Dashboard, open "Redeem Access Code", and enter your unique code. The associated course is immediately activated on your account for its configured validity duration.',
        order: 3,
        isPublished: true,
      },
      {
        question: 'What happens when a course validity period expires?',
        answer:
          'Lifetime courses never expire. For fixed-duration courses (e.g., 365 days), you receive an email reminder 7 days prior to expiry, and our support team or admin can extend validity anytime.',
        order: 4,
        isPublished: true,
      },
      {
        question: 'Do I receive a tax invoice and completion certificate?',
        answer:
          'Yes! Every paid order includes an instant downloadable Tax Invoice inside "My Orders", and courses with certification enabled award a verified completion credential at 100% progress.',
        order: 5,
        isPublished: true,
      },
    ]);
  }

  // 12. All 8 Required Email Templates
  const emailTemplatesSeed = [
    {
      slug: 'welcome-email',
      name: 'Welcome Email',
      subject: 'Welcome to EduPro Academy, {{name}}!',
      bodyHtml:
        '<h2>Welcome aboard, {{name}}!</h2><p>Your EduPro Academy learning account ({{email}}) is active. Explore our flagship tracks and start building production skills.</p>',
      variables: ['name', 'email'],
    },
    {
      slug: 'registration-confirmation',
      name: 'Registration Confirmation',
      subject: 'Your EduPro Student Account is Confirmed',
      bodyHtml:
        '<p>Hi {{name}}, your student account registration is confirmed. Log in anytime to access your learning dashboard.</p>',
      variables: ['name', 'email'],
    },
    {
      slug: 'order-confirmation',
      name: 'Order Confirmation',
      subject: 'Order Confirmed ({{orderId}}) — EduPro Academy',
      bodyHtml:
        '<h2>Order Confirmation: {{orderId}}</h2><p>Hi {{name}}, thank you for your payment of {{amount}} for <strong>{{courses}}</strong>.</p><p>Issued Access Code(s): <strong>{{accessCodes}}</strong></p>',
      variables: ['name', 'orderId', 'amount', 'courses', 'accessCodes'],
    },
    {
      slug: 'payment-success',
      name: 'Payment Success Receipt',
      subject: 'Payment Received for Order {{orderId}}',
      bodyHtml:
        '<p>Hi {{name}}, we have verified your payment of {{amount}} for Order {{orderId}}. You can download your tax invoice from My Orders.</p>',
      variables: ['name', 'orderId', 'amount'],
    },
    {
      slug: 'course-access-code',
      name: 'Course Access Code Delivery',
      subject: 'Your Access Code for {{courseName}}: {{accessCode}}',
      bodyHtml:
        '<h3>Course Access Code</h3><p>Hi {{name}}, your unique access code for <strong>{{courseName}}</strong> (Order {{orderId}}) is:</p><h2 style="color:#6336C7;">{{accessCode}}</h2>',
      variables: ['name', 'courseName', 'accessCode', 'orderId'],
    },
    {
      slug: 'course-expiry-reminder',
      name: 'Course Expiry Reminder',
      subject: 'Reminder: Your access to {{courseName}} expires on {{expiryDate}}',
      bodyHtml:
        '<p>Hi {{name}}, your enrollment for <strong>{{courseName}}</strong> will expire on {{expiryDate}}. Log in to complete your remaining lessons!</p>',
      variables: ['name', 'courseName', 'expiryDate'],
    },
    {
      slug: 'password-reset',
      name: 'Password Reset Instructions',
      subject: 'Reset Your EduPro Academy Password',
      bodyHtml:
        '<p>Hello {{name}}, click the secure link below to set a new password (valid for 30 minutes):</p><p><a href="{{resetUrl}}">{{resetUrl}}</a></p>',
      variables: ['name', 'resetUrl'],
    },
    {
      slug: 'enquiry-confirmation',
      name: 'Enquiry Confirmation',
      subject: 'We Received Your Course Enquiry ({{enquiryId}})',
      bodyHtml:
        '<p>Hello {{name}}, we received your question regarding <strong>{{courseName}}</strong> (Reference: {{enquiryId}}). Our academic advisor will respond shortly.</p>',
      variables: ['name', 'enquiryId', 'courseName'],
    },
  ];

  for (const tpl of emailTemplatesSeed) {
    await models.EmailTemplate.findOneAndUpdate({ slug: tpl.slug }, tpl, { upsert: true });
  }

  // 13. Editable CMS Pages
  const cmsPagesSeed = [
    {
      slug: 'about',
      title: 'About EduPro Academy',
      subtitle: 'Industry-Engineered Learning Built by Practitioners',
      isPublished: true,
      sections: [
        {
          title: 'Bridging the Gap Between Tutorials and Production Ownership',
          subtitle: 'Our Mission',
          content:
            'EduPro Academy partners with staff engineers, AI researchers, and design leaders to deliver structured, project-driven courses that mirror real engineering teams.',
          image:
            'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80',
          backgroundColor: '#FFFFFF',
          highlights: [
            '100% practitioner-authored curricula',
            'Downloadable production codebases & PDF blueprints',
            'Instant enrollment + unique backup access code protection',
          ],
          buttonText: 'Explore Courses',
          buttonLink: '/courses',
          order: 0,
          enabled: true,
        },
      ],
    },
    {
      slug: 'privacy-policy',
      title: 'Privacy Policy',
      subtitle: 'How EduPro Academy Protects Your Personal & Learning Data',
      isPublished: true,
      sections: [
        {
          title: 'Data Collection & Security',
          content:
            'We collect only essential profile, order, and learning progress data required to deliver your courses and certificates. Payments are processed directly via PCI-DSS compliant Razorpay checkouts.',
          backgroundColor: '#FFFFFF',
          order: 0,
          enabled: true,
        },
      ],
    },
    {
      slug: 'terms-and-conditions',
      title: 'Terms & Conditions',
      subtitle: 'Enrollment License, Access Codes & Acceptable Use',
      isPublished: true,
      sections: [
        {
          title: 'Personal Learning License',
          content:
            'Enrolled courses and issued access codes grant a single-learner license for the specified validity duration. All curriculum videos and downloadable files remain copyrighted material of EduPro Academy.',
          backgroundColor: '#FFFFFF',
          order: 0,
          enabled: true,
        },
      ],
    },
    {
      slug: 'refund-policy',
      title: 'Refund Policy',
      subtitle: 'Fair & Transparent 7-Day Course Refund Guidelines',
      isPublished: true,
      sections: [
        {
          title: 'Eligibility & Processing Timeline',
          content:
            'Direct course purchases are eligible for refund review within 7 days of purchase when under 20% of lessons have been accessed. Approved refunds return to your original payment method in 5–7 business days.',
          buttonText: 'Contact Support',
          buttonLink: '/contact',
          backgroundColor: '#FFFFFF',
          order: 0,
          enabled: true,
        },
      ],
    },
  ];

  for (const pg of cmsPagesSeed) {
    await models.PageContent.findOneAndUpdate({ slug: pg.slug }, pg, { upsert: true });
  }

  console.log('[Seeder] EduPro Academy dataset ready!');
  return { seeded: true };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedPlatformData({ forceReset: process.argv.includes('--reset') });
      console.log('Standalone database seed completed.');
      process.exit(0);
    } catch (err) {
      console.error('Seeder failed:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedPlatformData };
