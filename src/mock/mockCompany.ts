import type { WebsiteContent } from '@/types';

/**
 * Default development/fallback content for Phone Fix Academy.
 * Photography assets under `/images/website/` are illustrative placeholders
 * and should be replaced with approved academy photographs via Admin Website Content.
 * Legal content is an editable draft requiring academy review before production launch.
 */
export const mockWebsiteContent: WebsiteContent = {
  company: {
    name: 'Phone Fix Academy',
    logoUrl: '/images/app-logo.png',
    tagline: 'Mobile Repairing & Chip-Level Training Institute',
    shortDescription:
      'Phone Fix Academy offers structured mobile repairing courses covering smartphone hardware, motherboard diagnostics, chip-level repairing, micro-soldering, software troubleshooting, and display refurbishing.',
    fullDescription:
      'Phone Fix Academy is a technical education institute focused on building strong, practical foundations in smartphone repair. Through organized video courses, clear study notes, and brand-wise fault-finding references inside our Android student app, aspiring and working technicians learn systematic troubleshooting step by step.',
    mission:
      'To deliver clear, practical, and structured mobile repairing education that helps learners understand real smartphone hardware and diagnostics with confidence.',
    vision:
      'To build a trusted technical training platform connecting organized learning with everyday mobile repairing skills.',
    highlights: [
      'Structured basic-to-advanced smartphone repairing curriculum',
      'Practical hardware, chip-level, micro-soldering, and software modules',
      'Dedicated Android student application for assigned courses and notes',
      'Organized brand-wise and model-wise Fault Findings study references',
    ],
    promotionalImages: [
      {
        url: '/images/website/about/about-classroom.jpg',
        caption: 'Mobile repairing training lab setup',
      },
      {
        url: '/images/website/courses/course-chip-level.jpg',
        caption: 'Microscope micro-soldering station',
      },
      {
        url: '/images/website/courses/course-hardware.jpg',
        caption: 'Smartphone motherboard & multimeter bench',
      },
    ],
  },
  home: {
    heroLabel: 'PROFESSIONAL MOBILE REPAIRING TRAINING',
    heroHeading: 'Master Mobile Repairing. Build Your Technical Future.',
    heroDescription:
      'Learn smartphone hardware, chip-level repairing, diagnostics, and advanced troubleshooting through structured, skill-focused courses at Phone Fix Academy.',
    heroImageUrl: '/images/website/hero/hero-technician.jpg',
    heroHighlights: [
      'Basic to Advanced Learning',
      'Practical Repairing Knowledge',
      'Structured Video Courses',
    ],
    // Leave blank until the academy's official promotional YouTube video URL is configured in Admin Panel.
    promoVideoUrl: '',
    promoVideoHeading: 'Take a Closer Look at Phone Fix Academy',
    promoVideoDescription:
      'Learn how our courses, training structure, and student learning app help technicians build practical mobile repairing skills.',
    promoVideoEnabled: false,
    ctaText: 'Explore Courses',
    ctaLink: '/courses',
    learningAreas: [
      {
        id: 'la-hardware',
        title: 'Smartphone Hardware Fundamentals',
        description:
          'Understand smartphone architecture, disassembly safety, connectors, power rails, and multimeter cold-testing fundamentals.',
        imageUrl: '/images/website/courses/course-hardware.jpg',
      },
      {
        id: 'la-chip-level',
        title: 'Chip-Level & Motherboard Diagnostics',
        description:
          'Trace power, charging, display, backlight, and boot-sequence faults systematically using schematic thinking and DC power readings.',
        imageUrl: '/images/website/courses/course-chip-level.jpg',
      },
      {
        id: 'la-micro-soldering',
        title: 'Micro-Soldering & BGA IC Reballing',
        description:
          'Develop precision with hot-air rework stations, microscopes, SMD component handling, stencil reballing, and jumper pad repair.',
        imageUrl: '/images/website/courses/course-chip-level.jpg',
      },
      {
        id: 'la-software',
        title: 'Mobile Software & Display Repairing',
        description:
          'Learn firmware flashing concepts, software vs hardware fault isolation, bootloop troubleshooting, and display assembly handling.',
        imageUrl: '/images/website/courses/course-software.jpg',
      },
    ],
    whyChooseUs: [
      {
        title: 'Structured Learning Approach',
        description:
          'Courses progress step by step from fundamentals to advanced motherboard diagnostics so beginners never feel lost.',
        icon: 'Layers',
      },
      {
        title: 'Basic-to-Advanced Content',
        description:
          'Whether you are starting from zero or upgrading repair bench skills, pick courses matched to your experience level.',
        icon: 'TrendingUp',
      },
      {
        title: 'Technical Troubleshooting Focus',
        description:
          'Focus on understanding why faults happen—charging, display, dead-boot, and power lines—instead of guesswork.',
        icon: 'Cpu',
      },
      {
        title: 'Organized Study Resources',
        description:
          'Course-wise PDF study notes and reference charts stay neatly separated from lesson videos for quick revision.',
        icon: 'FileText',
      },
      {
        title: 'Dedicated Student App',
        description:
          'Enrolled students access assigned courses, structured video lessons, progress tracking, and Fault Findings inside one Android app.',
        icon: 'Smartphone',
      },
      {
        title: 'Direct Admission Support',
        description:
          'Reach out directly by phone, enquiry form, or WhatsApp for demo class booking and batch enrollment guidance.',
        icon: 'Headphones',
      },
    ],
    features: [
      {
        title: 'Assigned Course Access',
        description: 'Open only the courses assigned to your enrolled student account.',
      },
      {
        title: 'Structured Video Lessons',
        description: 'Sequential topic-by-topic lessons designed for focused study.',
      },
      {
        title: 'Course Progress Tracking',
        description: 'Track completed and remaining lessons across each enrolled course.',
      },
      {
        title: 'Course Study Notes',
        description: 'Review reference PDF guides and diode/testing tables in-app.',
      },
      {
        title: 'Brand & Model Fault Findings',
        description: 'Look up organized troubleshooting PDFs by mobile brand and model.',
      },
      {
        title: 'Clean Distraction-Free Interface',
        description: 'Built specifically for focused mobile repairing study on Android.',
      },
    ],
    appSectionTitle: 'Learn Anytime With the Phone Fix Academy Student App',
    appSectionDescription:
      'All enrolled student learning—assigned video courses, sequential lessons, progress tracking, study PDFs, and Brand-to-Model Fault Findings—is delivered securely inside our Android application.',
    studentAppEnabled: true,
    studentAppHighlights: [
      'Assigned course access',
      'Structured video lessons',
      'Course progress tracking',
      'Course study notes',
      'Brand-wise and model-wise Fault Findings resources',
      'Organized learning experience',
    ],
    studentAppScreenshots: [],
    playStoreUrl: '',
  },
  about: {
    heading: 'Build Real Skills in Mobile Repairing',
    description:
      'Based in Nashik, India, Phone Fix Academy helps aspiring technicians and repair shop owners learn smartphone hardware, chip-level diagnostics, micro-soldering, and software troubleshooting through clear, structured courses.',
    aboutImageUrl: '/images/website/about/about-classroom.jpg',
    mission:
      'To deliver clear, practical, and structured mobile repairing education that empowers learners with diagnostic confidence.',
    vision:
      'To create a reliable technical learning environment bridging classroom fundamentals with real smartphone repair skills.',
    highlights: [
      'Structured learning from basic tools to chip-level diagnostics',
      'Clear separation between marketing showroom, admin panel, and student app',
      'Practical focus on multimeter testing, schematics, and IC-level workflows',
      'Simple enquiry and WhatsApp-assisted admission process',
    ],
    whatWeOffer: [
      {
        title: 'Structured Mobile Repairing Courses',
        description:
          'Courses spanning Beginner Demo orientation, Hardware & Schematics, Micro-Soldering, Software Troubleshooting, and Display Refurbishing.',
      },
      {
        title: 'Study Notes & Reference Guides',
        description:
          'Organized course-wise PDF notes covering testing checklists, thermal guidelines, and hardware reference values.',
      },
      {
        title: 'Fault Findings Reference Library',
        description:
          'Brand-wise and model-wise fault reference PDFs available to enrolled students inside the Android learning app.',
      },
    ],
    whyStudentsChooseUs: [
      'Beginner-friendly explanations without unnecessary jargon',
      'Step-by-step progression across topic folders inside the student app',
      'Dedicated Starter Demo Class option before full course admission',
      'Direct admission guidance via phone, contact form, or WhatsApp',
    ],
    images: [
      {
        url: '/images/website/about/about-classroom.jpg',
        caption: 'Mobile repairing classroom environment',
      },
      {
        url: '/images/website/courses/course-chip-level.jpg',
        caption: 'Chip-level soldering setup under stereo microscope',
      },
      {
        url: '/images/website/courses/course-hardware.jpg',
        caption: 'Motherboard inspection & multimeter testing',
      },
    ],
  },
  gallery: [
    {
      id: 'gal-1',
      url: '/images/website/hero/hero-technician.jpg',
      caption: 'Precision microscope inspection on smartphone motherboard',
      altText: 'Technician inspecting a smartphone motherboard under a stereo microscope',
      order: 1,
      enabled: true,
    },
    {
      id: 'gal-2',
      url: '/images/website/about/about-classroom.jpg',
      caption: 'Organized mobile repairing training workstations',
      altText: 'Students practicing mobile repair at organized electronics desks',
      order: 2,
      enabled: true,
    },
    {
      id: 'gal-3',
      url: '/images/website/courses/course-chip-level.jpg',
      caption: 'Close-up BGA IC soldering under stereo microscope',
      altText: 'Soldering iron tip working carefully on a smartphone BGA IC chip',
      order: 3,
      enabled: true,
    },
    {
      id: 'gal-4',
      url: '/images/website/courses/course-hardware.jpg',
      caption: 'Smartphone disassembly, ESD mat & multimeter tools',
      altText: 'Disassembled smartphone motherboard with precision tools and multimeter on a blue ESD mat',
      order: 4,
      enabled: true,
    },
    {
      id: 'gal-5',
      url: '/images/website/gallery/gallery-workbench.jpg',
      caption: 'Organized mobile repairing tools & power supply station',
      altText: 'Organized smartphone repairing workbench with DC power supply, hot air gun, and microscope',
      order: 5,
      enabled: true,
    },
    {
      id: 'gal-6',
      url: '/images/website/gallery/gallery-display.jpg',
      caption: 'Display assembly & OLED refurbishing bench',
      altText: 'Technician handling a smartphone OLED display assembly with suction tool on a blue repair mat',
      order: 6,
      enabled: true,
    },
  ],
  faqs: [
    {
      id: 'faq-1',
      question: 'What courses does Phone Fix Academy offer?',
      answer:
        'We offer structured courses across Basic Mobile Repairing, Smartphone Hardware & Schematic Diagnostics, Micro-Soldering & BGA IC Reballing, Mobile Software Troubleshooting, Display Refurbishing, and a Starter Demo Class.',
      order: 1,
      enabled: true,
    },
    {
      id: 'faq-2',
      question: 'Can beginners join the courses?',
      answer:
        'Yes. Beginners can start with the Starter Demo Class or Beginner-level hardware courses, which cover tools, ESD safety, disassembly, and multimeter fundamentals step by step.',
      order: 2,
      enabled: true,
    },
    {
      id: 'faq-3',
      question: 'How can I book a demo class?',
      answer:
        'Visit the Demo Class course details page or tap Book Demo Class to contact our admissions team via the enquiry form or WhatsApp. Our team will share the next available details and onboarding steps.',
      order: 3,
      enabled: true,
    },
    {
      id: 'faq-4',
      question: 'How can I access my assigned courses?',
      answer:
        'After admission, your courses are assigned to your student account by the academy administrator. You can then log in to the Phone Fix Academy Android Student App using your registered mobile number and password.',
      order: 4,
      enabled: true,
    },
    {
      id: 'faq-5',
      question: 'What topics are covered in mobile repairing courses?',
      answer:
        'Depending on the course you select, topics include smartphone hardware fundamentals, cold testing, schematic diagnostics, micro-soldering, BGA IC reballing, software flashing concepts, and display refurbishing.',
      order: 5,
      enabled: true,
    },
    {
      id: 'faq-6',
      question: 'How can I contact the academy?',
      answer:
        'You can reach us through the Contact Us page form, phone number, email address, or WhatsApp contact details listed in the header and footer of this website.',
      order: 6,
      enabled: true,
    },
  ],
  contact: {
    mobileNumber: '+91 7350556242',
    email: 'contact.phonefixacademy@gmail.com',
    address: 'Phone Fix Academy Center, College Road, Nashik, Maharashtra 422005',
    businessHours: 'Mon – Sat, 10:00 AM – 7:00 PM IST',
    googleMapsUrl: 'https://maps.google.com/?q=Nashik+Maharashtra',
  },
  social: {
    youtubeUrl: 'https://www.youtube.com/@phonefixacademy',
    instagramUrl: 'https://www.instagram.com/phonefixacademy',
    whatsappUrl: 'https://wa.me/917350556242',
  },
  footer: {
    description:
      'Phone Fix Academy is a mobile repairing training institute focused on practical hardware, chip-level diagnostics, micro-soldering, and software troubleshooting education.',
    copyrightText: 'Phone Fix Academy. All rights reserved.',
  },
  legal: {
    privacyPolicyContent: `1. Information We Collect
When you submit an admission or contact enquiry on this website, we collect your name, mobile number, optional email address, optional interested course, and message. For enrolled students using the Phone Fix Academy Android application, account details, course assignments, learning progress, and registered device metadata are processed to deliver course access.

2. How We Use Information
We use enquiry details solely to respond to course admissions, demo class requests, and student support questions. We do not sell or rent personal contact details to third parties.

3. Third-Party Services
Our platform uses Google Firebase (Authentication and Cloud Firestore) for backend data storage and YouTube embeds (privacy-enhanced mode when enabled) for promotional videos. Third-party services operate under their own privacy policies.

4. Data Protection & Retention
Enquiry records are restricted to authorized academy administrators and are not publicly accessible. Contact us using the details on the Contact Us page to request correction or deletion of your enquiry information.

5. Contact
For privacy-related questions, please reach out to contact.phonefixacademy@gmail.com or +91 7350556242.`,
    termsContent: `1. Website Purpose
This public website provides informational details about Phone Fix Academy, its mobile repairing courses, demo classes, and contact options. Course access and learning resources are provided through the Phone Fix Academy Android student application after enrollment.

2. Course Fees & Admissions
Any displayed fees, demo class prices, and course outlines are informational and subject to change by the academy. No online payments are processed on this public website; admissions are coordinated directly with academy staff.

3. Student Account & Device Policy
Enrolled student accounts are intended for individual use by the registered learner. Sharing login credentials, redistributing course videos, or copying study PDFs is not permitted.

4. Content Accuracy
Course syllabi, descriptions, and images on this website may be updated periodically without prior notice.

5. Contact
For questions regarding these terms, please contact contact.phonefixacademy@gmail.com or +91 7350556242.`,
  },
  updatedAt: '2026-12-23T06:00:00.000Z',
};
