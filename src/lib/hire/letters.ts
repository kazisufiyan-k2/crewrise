import { clockText } from "./clock";
import type { CompanyProfile } from "./types";

export function deadlineLabel(at: number): string {
  const date = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  }).format(new Date(at));
  return `${date}, ${clockText(at)} IST`;
}

export function signOff(company: CompanyProfile): string {
  const lines = [company.hrName || "HR", company.name || "Demo Co."];
  if (company.address) lines.push(company.address);
  if (company.logo.startsWith("http")) lines.push(`Logo: ${company.logo}`);
  return lines.join("\n");
}

export function testEmail(input: {
  company: CompanyProfile;
  name: string;
  role: string;
  taskTitle: string;
  taskBody: string;
  deadlineAt: number;
  link: string;
}): { subject: string; body: string } {
  const first = input.name.split(" ")[0];
  return {
    subject: `Work test for ${input.role} at ${input.company.name}`,
    body: [
      `Hi ${first},`,
      "",
      `${input.company.hrName} at ${input.company.name} invited you to a short work test for ${input.role}.`,
      `Deadline: ${deadlineLabel(input.deadlineAt)} (2 days).`,
      "",
      input.taskBody,
      "",
      `Submit your GitHub repository link and a PDF or Word write-up here:`,
      input.link,
      "",
      signOff(input.company),
    ].join("\n"),
  };
}

export function reminderEmail(input: {
  company: CompanyProfile;
  name: string;
  role: string;
  deadlineAt: number;
  link: string;
}): { subject: string; body: string } {
  const first = input.name.split(" ")[0];
  return {
    subject: `Reminder: work test for ${input.role} is due soon`,
    body: [
      `Hi ${first},`,
      "",
      `This is a reminder from ${input.company.name}. Your work test is due at ${deadlineLabel(input.deadlineAt)}, about 5 hours from this note.`,
      "",
      `Submit your GitHub link and write-up here:`,
      input.link,
      "",
      signOff(input.company),
    ].join("\n"),
  };
}

export function roundEmail(input: {
  company: CompanyProfile;
  name: string;
  role: string;
  kind: "technical" | "hr";
  when: string;
  meet: string;
}): { subject: string; body: string } {
  const label = input.kind === "technical" ? "Technical round" : "HR round";
  return {
    subject: `${label} with ${input.company.name}`,
    body: [
      `Hi ${input.name.split(" ")[0]},`,
      "",
      `Your ${label.toLowerCase()} for ${input.role} at ${input.company.name} is scheduled.`,
      "",
      `When: ${input.when}`,
      `Google Meet: ${input.meet}`,
      "",
      signOff(input.company),
    ].join("\n"),
  };
}

export function offerLetter(input: {
  company: CompanyProfile;
  name: string;
  role: string;
  salary: string;
  start: string;
  summary?: string;
}): string {
  const company = input.company;
  return [
    `Dear ${input.name},`,
    "",
    `We are happy to offer you the role of ${input.role} at ${company.name}${company.address ? ` (${company.address})` : ""}.`,
    "",
    `Pay: ${input.salary}`,
    `Start date: ${input.start}`,
    "",
    input.summary || "Your work test and interviews showed the skills this role needs.",
    "Please reply to confirm, or tell us if you have questions.",
    "",
    "Regards,",
    company.hrName || "HR",
    company.name,
  ].join("\n");
}

export function offerEmail(company: CompanyProfile, letter: string): { subject: string; body: string } {
  return {
    subject: `Offer from ${company.name}`,
    body: `${letter.trim()}\n\n${signOff(company)}\n`,
  };
}

export function taskBody(task: { title: string; goal: string; steps: string[]; deliverable: string }): string {
  return [
    task.title,
    "",
    `Goal: ${task.goal}`,
    "",
    "Steps:",
    ...task.steps.map((s, i) => `${i + 1}. ${s}`),
    "",
    `Deliverable: ${task.deliverable}`,
  ].join("\n");
}
