import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Users, Zap, Calendar, MessageSquare, Star } from "lucide-react";

const features = [
  { icon: Zap, title: "Smart Matching", desc: "AI-powered algorithm matches you based on subjects, availability, and skill level." },
  { icon: Users, title: "Study Groups", desc: "Create or join groups of 2–5 students focused on the same topics." },
  { icon: MessageSquare, title: "Real-time Chat", desc: "Built-in group chat with typing indicators and message history." },
  { icon: Calendar, title: "Session Scheduler", desc: "Schedule study sessions and get notified when they're coming up." },
  { icon: Star, title: "Reputation System", desc: "Rate sessions and build your reputation as a reliable study partner." },
  { icon: BookOpen, title: "Match Explanations", desc: "Know exactly why you matched — shared subjects, free time, and goals." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b border-border/50 px-6 py-4 flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg">StudySync</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm">Log in</Button>
          </Link>
          <Link href="/signup">
            <Button size="sm">Get started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 pt-24 pb-20 text-center">
        <Badge variant="secondary" className="mb-6">
          Smart Study Group Matcher for College Students
        </Badge>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 bg-gradient-to-br from-white to-white/50 bg-clip-text text-transparent">
          Find your perfect<br />study partner
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          StudySync matches you with compatible study partners based on your subjects, availability, skill level, and goals — not just who you happen to know.
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link href="/signup">
            <Button size="lg" className="text-base px-8">Start matching free</Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline" className="text-base px-8">Sign in</Button>
          </Link>
        </div>

        {/* Score preview */}
        <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
          {[
            { label: "Subject Match", value: "40pts", color: "text-violet-400" },
            { label: "Availability", value: "30pts", color: "text-blue-400" },
            { label: "Skill Level", value: "20pts", color: "text-green-400" },
            { label: "Goals", value: "10pts", color: "text-yellow-400" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-border bg-card p-4 text-center">
              <div className={`text-2xl font-bold ${item.color}`}>{item.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{item.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-12">Everything you need to study smarter</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-6 hover:border-primary/50 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-6 py-20 text-center">
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-12">
          <h2 className="text-3xl font-bold mb-4">Ready to find your study squad?</h2>
          <p className="text-muted-foreground mb-8">Join thousands of students already using StudySync.</p>
          <Link href="/signup">
            <Button size="lg" className="text-base px-10">Create free account</Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-border/50 py-8 text-center text-sm text-muted-foreground">
        © 2024 StudySync. Built for students, by students.
      </footer>
    </div>
  );
}
