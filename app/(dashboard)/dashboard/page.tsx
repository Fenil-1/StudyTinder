"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useApi } from "@/hooks/useApi";
import { useAuthStore } from "@/hooks/useAuthStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Zap, Users, Calendar, Star, ArrowRight, BookOpen } from "lucide-react";
import SuggestionsPanel from "@/components/dashboard/SuggestionsPanel";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const api = useApi();
  const [matches, setMatches] = useState<unknown[]>([]);
  const [groups, setGroups] = useState<unknown[]>([]);
  const [sessions, setSessions] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [mRes, gRes, sRes] = await Promise.all([
          api.get("/matches").catch(() => ({ data: { data: { matches: [] } } })),
          api.get("/groups").catch(() => ({ data: { data: { groups: [] } } })),
          api.get("/sessions").catch(() => ({ data: { data: { sessions: [] } } })),
        ]);
        setMatches(mRes.data.data.matches.slice(0, 3));
        setGroups(gRes.data.data.groups.slice(0, 3));
        setSessions(sRes.data.data.sessions.slice(0, 3));
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = [
    { label: "Top Match Score", value: matches.length > 0 ? `${(matches[0] as { score: number }).score}/100` : "—", icon: Zap, color: "text-violet-400" },
    { label: "Study Groups", value: groups.length, icon: Users, color: "text-blue-400" },
    { label: "Upcoming Sessions", value: sessions.length, icon: Calendar, color: "text-green-400" },
    { label: "Reputation", value: user?.reputation ?? 0, icon: Star, color: "text-yellow-400" },
  ];

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Welcome back, {user?.name?.split(" ")[0]}</h1>
        <p className="text-muted-foreground mt-1">
          {user?.isProfileComplete ? "Here's what's happening with your study network." : "Complete your profile to start matching."}
        </p>
        {!user?.isProfileComplete && (
          <Link href="/profile">
            <Button className="mt-4" size="sm">Complete profile <ArrowRight className="w-4 h-4 ml-2" /></Button>
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">{s.label}</span>
                <s.icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <div className="text-2xl font-bold">{loading ? "..." : s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-3">
          <SuggestionsPanel />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Top Matches */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Top Matches</CardTitle>
            <Link href="/matches"><Button variant="ghost" size="sm" className="text-xs">View all <ArrowRight className="w-3 h-3 ml-1" /></Button></Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : matches.length === 0 ? (
              <div className="text-center py-4">
                <BookOpen className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No matches yet</p>
                {!user?.isProfileComplete && <Link href="/profile"><Button size="sm" variant="outline" className="mt-2 text-xs">Setup profile</Button></Link>}
              </div>
            ) : (
              matches.map((m: unknown) => {
                const match = m as { user: { name: string; skillLevel: string }; score: number; explanation: string[] };
                return (
                  <div key={match.user.name} className="flex items-center gap-3">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="text-xs">{match.user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{match.user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{match.explanation[0]}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-primary">{match.score}</div>
                      <Progress value={match.score} className="w-12 h-1 mt-1" />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Groups */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Your Groups</CardTitle>
            <Link href="/groups"><Button variant="ghost" size="sm" className="text-xs">View all <ArrowRight className="w-3 h-3 ml-1" /></Button></Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : groups.length === 0 ? (
              <div className="text-center py-4">
                <Users className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No groups yet</p>
                <Link href="/groups"><Button size="sm" variant="outline" className="mt-2 text-xs">Create group</Button></Link>
              </div>
            ) : (
              groups.map((g: unknown) => {
                const group = g as { _id: string; name: string; subject: string; members: unknown[] };
                return (
                  <Link key={group._id} href={`/chat/${group._id}`}>
                    <div className="flex items-center gap-3 hover:bg-secondary/50 rounded-lg p-2 -mx-2 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Users className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{group.name}</p>
                        <p className="text-xs text-muted-foreground">{group.subject} · {group.members.length} members</p>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Sessions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Upcoming Sessions</CardTitle>
            <Link href="/sessions"><Button variant="ghost" size="sm" className="text-xs">View all <ArrowRight className="w-3 h-3 ml-1" /></Button></Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : sessions.length === 0 ? (
              <div className="text-center py-4">
                <Calendar className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No sessions scheduled</p>
              </div>
            ) : (
              sessions.map((s: unknown) => {
                const session = s as { _id: string; title: string; scheduledAt: string; group: { name: string } };
                return (
                  <div key={session._id} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4 text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{session.title}</p>
                      <p className="text-xs text-muted-foreground">{session.group.name}</p>
                      <Badge variant="secondary" className="text-xs mt-1">
                        {new Date(session.scheduledAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </Badge>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
