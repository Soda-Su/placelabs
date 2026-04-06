import {
  type PlacePlan,
  placePlanSchema,
  simplifiedActionSchema,
  type SimplifiedAction
} from "@/lib/schemas";

function detectTrack(prompt: string) {
  const lower = prompt.toLowerCase();

  if (lower.includes("internship")) {
    return {
      summary:
        "You need a low-friction internship pipeline that turns vague ambition into outreach and evidence.",
      steps: [
        {
          what: "Pick one internship lane and define the signal that matters most.",
          why: "A narrow target makes every application and conversation more credible.",
          examples: [
            "Machine learning engineer internship",
            "Data science internship",
            "AI research assistantship"
          ]
        },
        {
          what: "Collect three proof points that show you can do the work.",
          why: "Recruiters respond better to evidence than interest alone.",
          examples: [
            "One strong GitHub project with README and results",
            "A course project from Machine Learning or Data Mining",
            "A short technical write-up explaining your model choices"
          ]
        },
        {
          what: "Send one tailored outreach or application this week.",
          why: "Momentum starts when you move from preparing to shipping.",
          examples: [
            "Message one alum working in AI",
            "Apply to one lab assistant opening",
            "Email one recruiter after a campus event"
          ]
        }
      ],
      learning: [
        {
          topic: "Internship positioning",
          explanation:
            "Translate your coursework and projects into the language teams hire for."
        },
        {
          topic: "Targeted search",
          explanation:
            "Start with role families and lab/company types before browsing openings."
        }
      ],
      resources: [
        {
          type: "Career center pathways",
          how_to_find:
            "Search your university career center for employer events, resume reviews, and internship pipelines.",
          why_it_matters:
            "It reveals channels that are easier to access than cold online applications."
        },
        {
          type: "Student clubs and project teams",
          how_to_find:
            "Look through engineering clubs, hackathon teams, and student project showcases on campus websites.",
          why_it_matters:
            "These groups often create the proof points you need for applications."
        }
      ],
      nextAction: {
        action: "Draft one outreach message to a recruiter, alum, or lab contact in your target lane.",
        rationale:
          "One concrete message is small enough to ship today and starts the feedback loop quickly.",
        output_type: "message" as const,
        output:
          "Hi [Name], I'm a [program/year] student focusing on [target area]. I noticed your work on [specific team/project] and I'm building experience through [course/project]. I'd love to learn what skills matter most for students aiming at roles like yours. If you're open, could I ask two short questions by email?",
        estimated_minutes: 20
      }
    };
  }

  if (lower.includes("resource") || lower.includes("school")) {
    return {
      summary:
        "The quickest win is learning how your campus exposes high-leverage opportunities, then acting on one.",
      steps: [
        {
          what: "Map the resource channels your school already maintains.",
          why: "You cannot use hidden support if you do not know where it appears.",
          examples: [
            "Department seminar calendar",
            "Faculty directory",
            "Career center events page"
          ]
        },
        {
          what: "Pick one channel that matches your current goal.",
          why: "Relevance is what turns resource discovery into actual progress.",
          examples: [
            "Research-focused professors if you want lab work",
            "Internship fairs if you want industry exposure",
            "Graduate courses if you need deeper fundamentals"
          ]
        },
        {
          what: "Take one action inside that channel this week.",
          why: "A resource only becomes leverage after you interact with it.",
          examples: [
            "Attend one seminar",
            "Email one professor",
            "Book one career advising session"
          ]
        }
      ],
      learning: [
        {
          topic: "Institutional signals",
          explanation:
            "Universities broadcast opportunities through repeatable channels such as labs, centers, seminars, and newsletters."
        },
        {
          topic: "Resource filtering",
          explanation:
            "Choose resources based on your immediate goal instead of collecting every option."
        }
      ],
      resources: [
        {
          type: "Department websites",
          how_to_find:
            "Check your department news, faculty pages, and events tabs for programs, seminars, and contact paths.",
          why_it_matters:
            "Departments often publish the highest-signal opportunities first."
        },
        {
          type: "Mailing lists and seminar calendars",
          how_to_find:
            "Search campus sites for newsletter signups, weekly digests, and seminar pages tied to your area.",
          why_it_matters:
            "These channels keep opportunities flowing without needing a static database."
        }
      ],
      nextAction: {
        action: "Find and subscribe to one campus channel that reliably surfaces opportunities in your area.",
        rationale:
          "This lowers future search effort and makes the next step easier to notice.",
        output_type: "checklist" as const,
        output:
          "- Search your department site for events, newsletters, or labs\n- Pick one recurring channel that matches your goal\n- Save the link and subscribe or bookmark it today",
        estimated_minutes: 15
      }
    };
  }

  return {
    summary:
      "You need a path that reduces uncertainty first, then quickly converts insight into one visible action.",
    steps: [
      {
        what: "Define the exact direction you want to test first.",
        why: "Clarity about one lane prevents broad but shallow exploration.",
        examples: [
          "Natural language processing",
          "Computer vision",
          "Applied machine learning for healthcare"
        ]
      },
      {
        what: "Learn the minimum concepts and channels that unlock that lane.",
        why: "Knowing where to look is often more valuable than collecting more facts.",
        examples: [
          "Intro Machine Learning course",
          "Weekly AI seminar series",
          "Faculty pages mentioning current student projects"
        ]
      },
      {
        what: "Ship one action that creates feedback from the real world.",
        why: "Real momentum starts when someone or something can respond.",
        examples: [
          "Email one professor whose lab fits your topic",
          "Ask a PhD student for one starting paper",
          "Register for one relevant course next term"
        ]
      }
    ],
    learning: [
      {
        topic: "Scoping",
        explanation:
          "Good next steps come from narrowing the problem until the first move is obvious."
      },
      {
        topic: "Action loops",
        explanation:
          "The fastest way forward is a small action that creates new information."
      }
    ],
    resources: [
      {
        type: "Course and seminar trails",
        how_to_find:
          "Search department course pages, seminar schedules, and program announcements related to your goal.",
        why_it_matters:
          "These trails reveal the language, people, and topics worth following."
      },
      {
        type: "Faculty and lab directories",
        how_to_find:
          "Browse faculty interests, lab pages, and recent student projects on official university sites.",
        why_it_matters:
          "They show what kind of work is active and who to reach out to."
      }
    ],
    nextAction: {
      action: "Write a short note that names your target direction and one person or resource to contact next.",
      rationale:
        "This turns a fuzzy intention into something you can schedule immediately.",
      output_type: "email" as const,
      output:
        "Subject: Student interested in getting started with [area]\n\nHi [Name], I'm a [program/year] student exploring [area] and trying to understand the best way to get involved. I found your work on [specific topic] and wanted to ask what a good first step would be for a student at my stage. If you're open, I'd be grateful for one suggestion or a resource to start with.",
      estimated_minutes: 20
    }
  };
}

export function buildFallbackPlan(prompt: string): PlacePlan {
  const track = detectTrack(prompt);

  return placePlanSchema.parse({
    summary: track.summary,
    path_plan: track.steps.map((step, index) => ({
      step: index + 1,
      what: step.what,
      why: step.why,
      examples: step.examples
    })),
    learning: track.learning,
    resources: track.resources,
    next_action: track.nextAction
  });
}

export function buildFallbackSimplification(action: string): SimplifiedAction {
  return simplifiedActionSchema.parse({
    encouragement:
      "You do not need to finish the whole task today. The goal is to lower the starting barrier.",
    simplified_action: `Write only the first two lines for: ${action}`,
    checklist: [
      "Open a blank document or email draft",
      "Write the opening line with your goal",
      "Add one concrete detail about why this matters now"
    ]
  });
}
