"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useApi } from "@/hooks/useApi";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Users, Plus, MessageSquare, X } from "lucide-react";

interface Group {
  _id: string;
  name: string;
  subject: string;
  description: string;
  members: { _id: string; name: string; avatar: string; skillLevel: string }[];
  admin: { _id: string; name: string };
  maxMembers: number;
}

export default function GroupsPage() {
  const api = useApi();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", subject: "", description: "", maxMembers: 5 });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api.get("/groups").then((r) => setGroups(r.data.data.groups)).finally(() => setLoading(false));
  }, []); // eslint-disable-line

  const createGroup = async () => {
    if (!form.name || !form.subject) return;
    setCreating(true);
    try {
      const res = await api.post("/groups", form);
      setGroups((prev) => [res.data.data.group, ...prev]);
      setShowCreate(false);
      setForm({ name: "", subject: "", description: "", maxMembers: 5 });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Study Groups</h1>
          <p className="text-muted-foreground mt-1">Collaborate with your matched partners</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" /> Create Group
        </Button>
      </div>

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Create Study Group</h2>
                <Button variant="ghost" size="icon" onClick={() => setShowCreate(false)}><X className="w-4 h-4" /></Button>
              </div>
              <div className="space-y-3">
                <Input placeholder="Group name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <Input placeholder="Subject (e.g. DBMS, DSA)" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                <Input placeholder="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Max members: {form.maxMembers}</label>
                  <input type="range" min={2} max={10} value={form.maxMembers} onChange={(e) => setForm({ ...form, maxMembers: parseInt(e.target.value) })} className="w-full" />
                </div>
                <Button className="w-full" onClick={createGroup} disabled={creating}>
                  {creating ? "Creating..." : "Create Group"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {loading && <p className="text-muted-foreground text-center py-12">Loading groups...</p>}

      <div className="grid md:grid-cols-2 gap-4">
        {groups.map((g) => (
          <Card key={g._id} className="hover:border-primary/30 transition-colors">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-lg">{g.name}</h3>
                  <Badge variant="secondary" className="mt-1">{g.subject}</Badge>
                </div>
                <div className="text-right text-sm text-muted-foreground">
                  {g.members.length}/{g.maxMembers} members
                </div>
              </div>
              {g.description && <p className="text-sm text-muted-foreground mb-3">{g.description}</p>}
              <div className="flex items-center gap-1 mb-4">
                {g.members.slice(0, 5).map((m) => (
                  <Avatar key={m._id} className="w-7 h-7 border-2 border-background -ml-1 first:ml-0">
                    <AvatarFallback className="text-xs">{m.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                ))}
                {g.members.length > 5 && (
                  <span className="text-xs text-muted-foreground ml-1">+{g.members.length - 5}</span>
                )}
              </div>
              <Link href={`/chat/${g._id}`}>
                <Button variant="outline" size="sm" className="w-full">
                  <MessageSquare className="w-4 h-4 mr-2" /> Open Chat
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      {!loading && groups.length === 0 && (
        <div className="text-center py-16">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No groups yet</h3>
          <p className="text-muted-foreground text-sm mb-4">Create a group or get invited by a matched partner.</p>
          <Button onClick={() => setShowCreate(true)}><Plus className="w-4 h-4 mr-2" /> Create your first group</Button>
        </div>
      )}
    </div>
  );
}
