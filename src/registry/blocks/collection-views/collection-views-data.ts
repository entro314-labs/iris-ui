import { createElement } from "react";
import type { ReactNode } from "react";
import { CalendarDays, FileText, Scale, SquareCheck } from "lucide-react";
import type { KanbanBadge, KanbanColumn, KanbanTone } from "@/registry/components/kanban-board/kanban-board";

/** A status a kind of record can be in, and the board stage (column) it sits in. */
export interface CollectionStatus {
  id: string;
  label: string;
  tone?: KanbanTone;
  /** The `id` of one of the stages, the board's columns. */
  stage: string;
}

/** A kind of record in the collection, such as a task or a meeting. The icon keeps kinds apart without colour. */
export interface CollectionType {
  value: string;
  /** Singular, for a record: “Task”. */
  label: string;
  /** Plural, for the filter chip: “Tasks”. */
  plural: string;
  icon?: ReactNode;
  /**
   * This kind's own statuses, in order, each placed in a board stage. A kind without statuses (such as a meeting) is not
   * on the board. Moving a card to a stage gives it the first of its kind's statuses in that stage.
   */
  statuses?: CollectionStatus[];
}

/** One record. A `type` rather than an interface, so it can be a row of `SortableDataTable`. */
export type CollectionRecord = {
  id: string;
  title: string;
  /** The `value` of one of the types. */
  type: string;
  /** The `id` of one of its type's statuses. Left out for kinds that have none. */
  status?: string;
  priority?: KanbanBadge;
  /** A person's name, shown as initials. */
  owner?: string;
  /** `YYYY-MM-DD`. Records without one are counted under the calendar. */
  date?: string;
  /** One line on what it is, shown in the list and gallery. */
  summary?: string;
};

const icon = (glyph: typeof FileText) => createElement(glyph, { size: 14, strokeWidth: 1.75, "aria-hidden": true });

/** notdocs document types with the statuses its schema gives each (meetings have none). */
export const collectionTypes: CollectionType[] = [
  {
    value: "task",
    label: "Task",
    plural: "Tasks",
    icon: icon(SquareCheck),
    statuses: [
      { id: "todo", label: "Todo", tone: "neutral", stage: "todo" },
      { id: "doing", label: "Doing", tone: "accent", stage: "doing" },
      { id: "blocked", label: "Blocked", tone: "red", stage: "blocked" },
      { id: "review", label: "Review", tone: "orange", stage: "review" },
      { id: "done", label: "Done", tone: "green", stage: "done" },
    ],
  },
  {
    value: "spec",
    label: "Spec",
    plural: "Specs",
    icon: icon(FileText),
    statuses: [
      { id: "draft", label: "Draft", tone: "accent", stage: "doing" },
      { id: "review", label: "Review", tone: "orange", stage: "review" },
      { id: "approved", label: "Approved", tone: "green", stage: "done" },
      { id: "implemented", label: "Implemented", tone: "green", stage: "done" },
    ],
  },
  {
    value: "decision",
    label: "Decision",
    plural: "Decisions",
    icon: icon(Scale),
    statuses: [
      { id: "proposed", label: "Proposed", tone: "orange", stage: "review" },
      { id: "accepted", label: "Accepted", tone: "green", stage: "done" },
      { id: "rejected", label: "Rejected", tone: "red", stage: "done" },
      { id: "superseded", label: "Superseded", tone: "neutral", stage: "done" },
    ],
  },
  { value: "meeting", label: "Meeting", plural: "Meetings", icon: icon(CalendarDays) },
];

/** The board's columns: stages every kind's statuses fall into. */
export const collectionStages: KanbanColumn[] = [
  { id: "todo", label: "Todo", tone: "neutral" },
  { id: "doing", label: "Doing", tone: "accent", limit: 3 },
  { id: "blocked", label: "Blocked", tone: "red" },
  { id: "review", label: "Review", tone: "orange" },
  { id: "done", label: "Done", tone: "green" },
];

const p1: KanbanBadge = { label: "p1", tone: "orange" };
const p2: KanbanBadge = { label: "p2", tone: "accent" };
const p3: KanbanBadge = { label: "p3", tone: "neutral" };

/** The documents of a notdocs project (demo data from docs/demo-world.md). */
export const collectionRecords: CollectionRecord[] = [
  {
    id: "add-login",
    title: "Add login",
    type: "task",
    status: "doing",
    priority: p1,
    owner: "Katerina Vlachou",
    date: "2026-09-22",
    summary: "Sign in to the workspace with an email and a password.",
  },
  {
    id: "semantic-search",
    title: "Semantic search for specs",
    type: "task",
    status: "doing",
    priority: p2,
    owner: "Stelios Antoniou",
    date: "2026-10-27",
    summary: "Part of the Solo plan, on the hosted index.",
  },
  {
    id: "comments-spec",
    title: "Comments on any line",
    type: "spec",
    status: "draft",
    owner: "Nefeli Kontou",
    summary: "A thread per line that stays with the text when it moves.",
  },
  {
    id: "first-spec",
    title: "Write the first spec",
    type: "task",
    status: "todo",
    priority: p2,
    summary: "Describe one feature as a spec the agents can read.",
  },
  {
    id: "connect-agent",
    title: "Connect an agent",
    type: "task",
    status: "todo",
    priority: p3,
    summary: "Over MCP or the CLI, with a project token.",
  },
  {
    id: "sign-in",
    title: "Open the workspace from /sign-in",
    type: "task",
    status: "todo",
    priority: p2,
    owner: "Tomasz Wrona",
    date: "2026-10-29",
    summary: "/sign-in and /sign-up on notdocs.dev open the workspace.",
  },
  {
    id: "weekly-sync-oct",
    title: "Weekly sync",
    type: "meeting",

    owner: "Katerina Vlachou",
    date: "2026-10-28",
    summary: "Login, search and the public site.",
  },
  {
    id: "custom-domain",
    title: "Custom domain for the public site",
    type: "task",
    status: "blocked",
    priority: p1,
    owner: "claude-code@agent",
    date: "2026-10-20",
    summary: "Waiting on the DNS record.",
  },
  {
    id: "eur-pricing",
    title: "Move pricing page to EUR",
    type: "task",
    status: "review",
    priority: p2,
    owner: "Nefeli Kontou",
    date: "2026-10-02",
    summary: "Free €0, Solo €12/month and Team €39/month.",
  },
  {
    id: "search-spec",
    title: "Search",
    type: "spec",
    status: "review",
    owner: "Stelios Antoniou",
    date: "2026-10-14",
    summary: "What search covers: titles, bodies and frontmatter.",
  },
  {
    id: "seat-pricing",
    title: "Seat-based pricing",
    type: "decision",
    status: "accepted",
    owner: "Katerina Vlachou",
    date: "2026-09-15",
    summary: "Accepted. Plans count seats, not documents.",
  },
  {
    id: "weekly-sync-sep",
    title: "Weekly sync",
    type: "meeting",

    owner: "Katerina Vlachou",
    date: "2026-09-16",
    summary: "Katerina and Stelios on login, search and pricing.",
  },
  {
    id: "print-preview",
    title: "Print preview",
    type: "task",
    status: "done",
    priority: p2,
    owner: "Tomasz Wrona",
    date: "2026-09-30",
    summary: "Print or save as PDF.",
  },
  {
    id: "hosted-index",
    title: "Use CapyDB for the hosted index",
    type: "decision",
    status: "accepted",
    owner: "Stelios Antoniou",
    date: "2026-10-06",
    summary: "Accepted. The index lives in a CapyDB cell in EU North.",
  },
  {
    id: "pricing-review",
    title: "Pricing page review",
    type: "meeting",

    owner: "Nefeli Kontou",
    date: "2026-10-08",
    summary: "Copy and prices for the EUR page.",
  },
];
