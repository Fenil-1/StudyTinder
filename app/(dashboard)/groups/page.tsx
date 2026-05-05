"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useApi } from "@/hooks/useApi";
import { useAuthStore } from "@/hooks/useAuthStore";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Users, Plus, MessageSquare, X, Trash2, Shield, Search, UserPlus, Clock, Calendar } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { format } from "date-fns";

interface GroupMember {
  _id: string;
  name: string;
  avatar: string;
  skillLevel: string;
}

interface GroupSession {
  _id: string;
  title: string;
  scheduledAt: string;
}

interface Group {
  _id: string;
  name: string;
  subject: string;
  description: string;
  members: GroupMember[];
  admin: { _id: string; name: string; avatar?: string };
  maxMembers: number;
  upcomingSession?: GroupSession;
}

export default function GroupsPage() {
  const api = useApi();
  const { user } = useAuthStore();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"my" | "discover">("my");
  const [groups, setGroups] = useState<Group[]>([]);
  const [discoverGroups, setDiscoverGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", subject: "", description: "", maxMembers: 5 });
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === "my") {
      fetchGroups();
    } else {
      fetchDiscoverGroups();
    }
  }, [activeTab]); // eslint-disable-line

  const fetchGroups = async () => {
    setLoading(true);
    try {
      const res = await api.get("/groups");
      const groupsData = res.data.data.groups;
      
      // Enrich groups with their next upcoming session
      const enrichedGroups = await Promise.all(groupsData.map(async (g: Group) => {
        try {
          const sRes = await api.get(`/groups/${g._id}/sessions`);
          const sessions = sRes.data.data.sessions;
          return { ...g, upcomingSession: sessions[0] };
        } catch {
          return g;
        }
      }));
      
      setGroups(enrichedGroups);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDiscoverGroups = async () => {
    setLoading(true);
    try {
      const res = await api.get("/groups/discover");
      setDiscoverGroups(res.data.data.groups);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createGroup = async () => {
    if (!form.name || !form.subject) return;
    setCreating(true);
    try {
      const res = await api.post("/groups", form);
      const newGroup = res.data.data.group;
      setGroups((prev) => [newGroup, ...prev]);
      setShowCreate(false);
      setForm({ name: "", subject: "", description: "", maxMembers: 5 });
      toast({ title: "Success", description: "Group created successfully" });
    } catch (err) {
      toast({ title: "Error", description: "Failed to create group", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const deleteGroup = async (groupId: string) => {
    if (!confirm("Are you sure you want to delete this group? All messages will be lost.")) return;
    setDeletingId(groupId);
    try {
      await api.delete(`/groups/${groupId}`);
      setGroups((prev) => prev.filter((g) => g._id !== groupId));
      toast({ title: "Success", description: "Group deleted successfully" });
    } catch (err) {
      toast({ title: "Error", description: "Failed to delete group", variant: "destructive" });
    } finally {
      setDeletingId(null);
    }
  };

  const joinGroup = async (groupId: string) => {
    setJoiningId(groupId);
    try {
      await api.post(`/groups/${groupId}/join`);
      toast({ title: "Joined!", description: "You are now a member of this group." });
      // Move from discover to my groups if we switch tabs
      setDiscoverGroups((prev) => prev.filter((g) => g._id !== groupId));
      setActiveTab("my");
    } catch (err: any) {
      toast({ 
        title: "Error", 
        description: err.response?.data?.message || "Failed to join group", 
        variant: "destructive" 
      });
    } finally {
      setJoiningId(null);
    }
  };

  const createdGroups = groups.filter((g) => g.admin._id === user?._id);
  const joinedGroups = groups.filter((g) => g.admin._id !== user?._id);

  const GroupCard = ({ g, isOwner, canJoin }: { g: Group; isOwner: boolean; canJoin?: boolean }) => (
    <Card key={g._id} className="hover:border-primary/30 transition-colors relative group h-full flex flex-col">
      <CardContent className="p-6 flex-1 flex flex-col">
        <div className="flex items-start justify-between mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-lg truncate">{g.name}</h3>
              {isOwner && <Shield className="w-4 h-4 text-primary shrink-0" title="Owner" />}
            </div>
            <Badge variant="secondary" className="mt-1">{g.subject}</Badge>
          </div>
          <div className="text-right shrink-0">
            <div className="text-sm text-muted-foreground">
              {g.members.length}/{g.maxMembers}
            </div>
            {isOwner && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.preventDefault();
                  deleteGroup(g._id);
                }}
                disabled={deletingId === g._id}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
        
        {g.description && <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{g.description}</p>}
        
        {g.upcomingSession && (
          <div className="mb-4 p-2 rounded bg-primary/5 border border-primary/10">
            <p className="text-[10px] font-bold text-primary uppercase tracking-wider mb-1 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Next Session
            </p>
            <p className="text-xs font-medium line-clamp-1">{g.upcomingSession.title}</p>
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground mt-0.5">
              <Clock className="w-2.5 h-2.5" />
              {format(new Date(g.upcomingSession.scheduledAt), "MMM d, h:mm a")}
            </div>
          </div>
        )}
        
        <div className="mt-auto">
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

          {canJoin ? (
            <Button 
              className="w-full" 
              onClick={() => joinGroup(g._id)}
              disabled={joiningId === g._id}
            >
              <UserPlus className="w-4 h-4 mr-2" />
              {joiningId === g._id ? "Joining..." : "Join Group"}
            </Button>
          ) : (
            <Link href={`/chat/${g._id}`}>
              <Button variant="outline" size="sm" className="w-full">
                <MessageSquare className="w-4 h-4 mr-2" /> Open Chat
              </Button>
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Study Groups</h1>
          <p className="text-muted-foreground mt-1">Collaborate with your matched partners</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-secondary/50 p-1 rounded-lg flex">
            <button
              onClick={() => setActiveTab("my")}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                activeTab === "my" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              My Groups
            </button>
            <button
              onClick={() => setActiveTab("discover")}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                activeTab === "discover" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Discover
            </button>
          </div>
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4 mr-2" /> Create
          </Button>
        </div>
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

      {loading && (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
          <p>Loading groups...</p>
        </div>
      )}

      {!loading && activeTab === "my" && (
        <div className="space-y-12">
          {/* Created Groups */}
          <div>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              Groups You Manage <Badge variant="outline">{createdGroups.length}</Badge>
            </h2>
            {createdGroups.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-4">
                {createdGroups.map((g) => (
                  <GroupCard key={g._id} g={g} isOwner={true} />
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm italic py-4">You haven't created any groups yet.</p>
            )}
          </div>

          {/* Joined Groups */}
          <div>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              Groups You've Joined <Badge variant="outline">{joinedGroups.length}</Badge>
            </h2>
            {joinedGroups.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-4">
                {joinedGroups.map((g) => (
                  <GroupCard key={g._id} g={g} isOwner={false} />
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm italic py-4">You haven't joined any other groups yet.</p>
            )}
          </div>

          {groups.length === 0 && (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Your group list is empty</h3>
              <p className="text-muted-foreground text-sm mb-4">Try creating a group or explore the Discover tab.</p>
              <div className="flex items-center justify-center gap-2">
                <Button variant="outline" onClick={() => setActiveTab("discover")}>Explore Groups</Button>
                <Button onClick={() => setShowCreate(true)}><Plus className="w-4 h-4 mr-2" /> Create One</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {!loading && activeTab === "discover" && (
        <div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            Available Study Groups <Badge variant="outline">{discoverGroups.length}</Badge>
          </h2>
          {discoverGroups.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {discoverGroups.map((g) => (
                <GroupCard key={g._id} g={g} isOwner={false} canJoin={true} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No new groups found</h3>
              <p className="text-muted-foreground text-sm">Check back later or create your own group to get started!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
