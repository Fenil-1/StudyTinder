export type SkillLevel = "Beginner" | "Intermediate" | "Advanced";
export type StudyMode = "online" | "offline" | "both";
export type StudyGoal = "exam_prep" | "coding" | "revision" | "project" | "research";
export type DayOfWeek = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export interface TimeSlot {
  day: DayOfWeek;
  startTime: string; // "HH:MM"
  endTime: string;
}

export interface IUser {
  _id: string;
  name: string;
  email: string;
  college: string;
  branch: string;
  year: number;
  subjects: string[];
  skillLevel: SkillLevel;
  goals: StudyGoal[];
  availability: TimeSlot[];
  studyMode: StudyMode;
  bio?: string;
  avatar?: string;
  reputation: number;
  totalSessions: number;
  isProfileComplete: boolean;
  createdAt: string;
}

export interface IMatch {
  _id: string;
  users: [string, string];
  score: number;
  scoreBreakdown: ScoreBreakdown;
  explanation: string[];
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}

export interface ScoreBreakdown {
  subjectScore: number;
  availabilityScore: number;
  skillScore: number;
  goalScore: number;
  total: number;
}

export interface IGroup {
  _id: string;
  name: string;
  subject: string;
  members: IUser[];
  admin: string;
  maxMembers: number;
  description?: string;
  createdAt: string;
}

export interface IMessage {
  _id: string;
  group: string;
  sender: IUser;
  content: string;
  type: "text" | "system";
  createdAt: string;
}

export interface ISession {
  _id: string;
  group: IGroup;
  title: string;
  scheduledAt: string;
  duration: number; // minutes
  link?: string;
  notes?: string;
  status: "upcoming" | "ongoing" | "completed" | "cancelled";
  createdAt: string;
}

export interface INotification {
  _id: string;
  user: string;
  type: "match" | "group_invite" | "session_reminder" | "rating_request";
  title: string;
  message: string;
  data?: Record<string, unknown>;
  read: boolean;
  createdAt: string;
}

export interface MatchResult {
  user: IUser;
  match: IMatch;
  score: number;
  explanation: string[];
}

export interface AuthResponse {
  user: IUser;
  token: string;
}
