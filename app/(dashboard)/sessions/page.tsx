"use client";
import { useEffect, useState } from "react";
import { useApi } from "@/hooks/useApi";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Link as LinkIcon, Plus, X } from "lucide-react";
import { format } from "date-fns";

interface Session {
  _id: string;
  title: string;
  scheduledAt: string;
  duration: number;
  link: string;
  notes: string;
  status: string;
  group: { _id: string; name: string; subject: string };
  createdBy: { name: string };
}

interface Group {
  _id: string;
  name: string;
  subject: string;
}

export default function SessionsPage() {
  const api = useApi();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ groupId: "", title: "", scheduledAt: "", duration: 60, link: "", notes: "" });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/sessions"), api.get("/groups")]).then(([sRes, gRes]) => {
      setSessions(sRes.data.data.sessions);
      setGroups(gRes.data.data.groups);
    }).finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const createSession = async () => {
    if (!form.groupId || !form.title || !form.scheduledAt) return;
    setCreating(true);
    try {
      const res = await api.post("/sessions", { ...form, scheduledAt: new Date(form.scheduledAt).toISOString() });
      setSessions((prev) => [res.data.data.session, ...prev]);
      setShowCreate(false);
      setForm({ groupId: "", title: "", scheduledAt: "", duration: 60, link: "", notes: "" });
    } finally {
      setCreating(false);
    }
  };

  const statusColor: Record<string, string> = {
    upcoming: "text-blue-400",
    ongoing: "text-green-400",
    completed: "text-muted-foreground",
    cancelled: "text-destructive",
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Study Sessions</h1>
          <p className="text-muted-foreground mt-1">Schedule and track your study sessions</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" /> Schedule Session
        </Button>
      </div>

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Schedule Session</h2>
                <Button variant="ghost" size="icon" onClick={() => setShowCreate(false)}><X className="w-4 h-4" /></Button>
              </div>
              <div className="space-y-3">
                <select
                  value={form.groupId}
                  onChange={(e) => setForm({ ...form, groupId: e.target.value })}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Select group</option>
                  {groups.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}
                </select>
                <Input placeholder="Session title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                <Input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Duration: {form.duration} min</label>
                  <input type="range" min={15} max={480} step={15} value={form.duration} onChange={(e) => setForm({ ...form, duration: parseInt(e.target.value) })} className="w-full" />
                </div>
                <Input placeholder="Meeting link (optional)" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
                <Input placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                <Button className="w-full" onClick={createSession} disabled={creating}>
                  {creating ? "Scheduling..." : "Schedule Session"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {loading && <p className="text-muted-foreground text-center py-12">Loading sessions...</p>}

      <div className="space-y-4">
        {sessions.map((s) => (
          <Card key={s._id} className="hover:border-primary/30 transition-colors">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{s.title}</h3>
                    <Badge variant="secondary" className={`text-xs ${statusColor[s.status]}`}>{s.status}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{s.group.name} · {s.group.subject}</p>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {format(new Date(s.scheduledAt), "MMM d, yyyy")}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {format(new Date(s.scheduledAt), "h:mm a")} · {s.duration}min
                    </span>
                    {s.link && (
                      <a href={s.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                        <LinkIcon className="w-3.5 h-3.5" /> Join
                      </a>
                    )}
                  </div>
                  {s.notes && <p className="text-sm text-muted-foreground mt-2 italic">{s.notes}</p>}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!loading && sessions.length === 0 && (
        <div className="text-center py-16">
          <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No sessions scheduled</h3>
          <p className="text-muted-foreground text-sm mb-4">Schedule your first study session with a group.</p>
          <Button onClick={() => setShowCreate(true)}><Plus className="w-4 h-4 mr-2" /> Schedule Session</Button>
        </div>
      )}
    </div>
  );
}
