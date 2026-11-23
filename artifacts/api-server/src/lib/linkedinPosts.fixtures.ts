import type { RawLinkedInPost } from "./linkedinPosts";

/** Fixed clock for fixture posts and tests. */
export const FIXTURE_NOW = new Date("2026-11-23T12:00:00.000Z");

export const FIXTURE_CV_SKILLS = ["TypeScript", "React", "Node.js"];

/**
 * Mixed feed. Discovery must keep the two hiring posts, drop the rest,
 * and keep the low-fit kitchen post visible.
 */
export const FIXTURE_RAW_POSTS: RawLinkedInPost[] = [
  {
    url: "https://www.linkedin.com/posts/sara-ahmed_hiring-activity-111",
    title: "Sara Ahmed on LinkedIn: We're hiring a Product Manager",
    text: "Acme Logistics is hiring a Product Manager in Dubai. Send your CV to jobs@acme.example. We need TypeScript, React and Node.js for the marketplace team.",
    postedAt: "2026-11-21T09:00:00.000Z",
  },
  {
    url: "https://www.linkedin.com/posts/sara-ahmed_hiring-activity-111?trk=public_post",
    title: "Sara Ahmed on LinkedIn: We're hiring a Product Manager",
    text: "Acme Logistics is hiring a Product Manager in Dubai. Send your CV to jobs@acme.example. We need TypeScript, React and Node.js for the marketplace team.",
    postedAt: "2026-11-21T09:00:00.000Z",
  },
  {
    url: "https://www.linkedin.com/posts/omar-hassan_kitchen-activity-222",
    title: "Omar Hassan on LinkedIn: Now hiring",
    text: "Harbour Kitchens is hiring a Sous Chef in Abu Dhabi. Join our team in the hotel kitchen. Apply now if you have brigade experience.",
    postedAt: "2026-11-22T08:00:00.000Z",
  },
  {
    url: "https://www.linkedin.com/posts/layla-noor_lessons-activity-333",
    title: "Layla Noor on LinkedIn: Five lessons",
    text: "Five lessons from shipping a marketplace in Dubai. This is not a job post and we are not opening a role.",
    postedAt: "2026-11-22T08:00:00.000Z",
  },
  {
    url: "https://www.linkedin.com/posts/job-seeker_opentowork-activity-444",
    title: "Ravi Menon on LinkedIn",
    text: "I'm looking for a job as a Product Manager in Dubai. Open to work and happy to share a CV.",
    postedAt: "2026-11-22T08:00:00.000Z",
  },
  {
    url: "https://www.linkedin.com/posts/old-role_hiring-activity-555",
    title: "Nada Ali on LinkedIn: We're hiring",
    text: "Acme Logistics is hiring a Product Manager in Dubai. Send your CV to old@acme.example. TypeScript and React.",
    postedAt: "2026-11-10T09:00:00.000Z",
  },
  {
    url: "https://www.linkedin.com/posts/london-role_hiring-activity-666",
    title: "Sam Lee on LinkedIn: We're hiring",
    text: "Northwind is hiring a Product Manager in London. Send your CV to london@acme.example if you can work in the United Kingdom.",
    postedAt: "2026-11-22T08:00:00.000Z",
  },
  {
    url: "https://www.linkedin.com/jobs/view/123456",
    title: "Product Manager",
    text: "Acme Logistics is hiring a Product Manager in Dubai. Send your CV to jobs-tab@acme.example.",
    postedAt: "2026-11-22T08:00:00.000Z",
  },
  {
    url: "https://example.com/careers/product",
    title: "We're hiring",
    text: "Acme Logistics is hiring a Product Manager in Dubai. Send your CV to jobs@acme.example.",
    postedAt: "2026-11-22T08:00:00.000Z",
  },
];
