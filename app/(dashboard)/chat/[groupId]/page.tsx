"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { io, Socket } from "socket.io-client";
import { useApi } from "@/hooks/useApi";
import { useAuthStore } from "@/hooks/useAuthStore";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Send, Users, ArrowLeft, Video, VideoOff, Calendar as CalendarIcon, Clock, Plus } from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";

interface Message {
  _id: string;
  sender: { _id: string; name: string; avatar?: string };
  content: string;
  type: "text" | "system";
  createdAt: string;
}

interface GroupMember {
  _id: string;
  name: string;
  skillLevel: string;
  avatar?: string;
  matchScore?: number;
}

interface GroupSession {
  _id: string;
  title: string;
  scheduledAt: string;
  duration: number;
  status: string;
  link?: string;
}

interface Group {
  _id: string;
  name: string;
  subject: string;
  members: GroupMember[];
  admin: { _id: string; name: string };
}

const skillColor: Record<string, string> = {
  Beginner: "text-green-400",
  Intermediate: "text-yellow-400",
  Advanced: "text-violet-400",
};

export default function ChatPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const api = useApi();
  const { user } = useAuthStore();

  const [group, setGroup] = useState<Group | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessions, setSessions] = useState<GroupSession[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loadingMsgs, setLoadingMsgs] = useState(true);
  const [showVideo, setShowVideo] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout>>();

  // Init socket connection
  useEffect(() => {
    const s = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? window.location.origin, {
      transports: ["websocket"],
    });
    setSocket(s);

    s.emit("join-group", groupId);
    if (user?._id) s.emit("join-user", user._id);

    s.on("new-message", (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    });

    s.on("user-typing", ({ userName }: { userId: string; userName: string }) => {
      setTypingUsers((prev) =>
        prev.includes(userName) ? prev : [...prev, userName]
      );
    });

    s.on("user-stop-typing", ({ userId }: { userId: string }) => {
      setTypingUsers((prev) => prev.filter((_, i) => i !== 0));
      void userId;
    });

    s.on("member-joined", ({ name }: { userId: string; name: string }) => {
      setMessages((prev) => [
        ...prev,
        {
          _id: Date.now().toString(),
          sender: { _id: "", name: "System" },
          content: `${name} joined the group`,
          type: "system",
          createdAt: new Date().toISOString(),
        },
      ]);
    });

    return () => {
      s.emit("leave-group", groupId);
      s.disconnect();
    };
  }, [groupId, user?._id]);

  // Load data with individual error handling to prevent complete failure
  useEffect(() => {
    const loadData = async () => {
      setLoadingMsgs(true);
      try {
        const [gRes, mRes, sRes] = await Promise.allSettled([
          api.get(`/groups/${groupId}`),
          api.get(`/groups/${groupId}/messages?limit=50`),
          api.get(`/groups/${groupId}/sessions`),
        ]);

        if (gRes.status === "fulfilled") setGroup(gRes.value.data.data.group);
        if (mRes.status === "fulfilled") setMessages(mRes.value.data.data.messages);
        if (sRes.status === "fulfilled") setSessions(sRes.value.data.data.sessions);
      } catch (err) {
        console.error("Data load error:", err);
      } finally {
        setLoadingMsgs(false);
      }
    };
    loadData();
  }, [groupId]); // eslint-disable-line

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  const emitTyping = () => {
    if (!socket || !user) return;
    socket.emit("typing", { groupId, userId: user._id, userName: user.name });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit("stop-typing", { groupId, userId: user._id });
      setTypingUsers([]);
    }, 1500);
  };

  const sendMessage = async () => {
    const content = input.trim();
    if (!content || sending) return;

    setSending(true);
    setInput("");
    socket?.emit("stop-typing", { groupId, userId: user?._id });

    try {
      await api.post(`/groups/${groupId}/messages`, { content });
    } catch {
      setInput(content);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const videoRoomId = `studytinder-${groupId}`;
  const jitsiUrl = `https://meet.jit.si/${videoRoomId}#config.prejoinPageEnabled=false&userInfo.displayName="${user?.name || "Member"}"`;

  return (
    <div className="flex h-screen overflow-hidden relative bg-background">
      {/* ── Video Overlay ── */}
      {showVideo && (
        <div className="absolute inset-0 z-50 bg-background flex flex-col animate-in fade-in duration-300">
          <div className="p-4 border-b border-border flex items-center justify-between bg-card">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <Video className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-sm">Group Video Meeting</h2>
                <p className="text-[10px] text-muted-foreground">Live in {group?.name}</p>
              </div>
            </div>
            <Button variant="destructive" size="sm" onClick={() => setShowVideo(false)}>
              <VideoOff className="w-4 h-4 mr-2" /> End Call
            </Button>
          </div>
          <iframe
            src={jitsiUrl}
            allow="camera; microphone; display-capture; fullscreen; clipboard-read; clipboard-write; autoplay"
            className="flex-1 w-full border-none"
          />
        </div>
      )}

      {/* ── Main chat column ── */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card shrink-0 shadow-sm z-10">
          <Link href="/chat">
            <Button variant="ghost" size="icon" className="shrink-0 h-9 w-9">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-base truncate">{group?.name ?? "Loading…"}</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground truncate">{group?.subject}</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
              <span className="text-xs text-muted-foreground">{group?.members.length ?? 0} members</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="default" 
              size="sm" 
              className="h-8 px-3 text-xs bg-primary hover:bg-primary/90 transition-all"
              onClick={() => setShowVideo(true)}
            >
              <Video className="w-3.5 h-3.5 mr-2" /> <span className="hidden sm:inline">Join Video</span><span className="sm:hidden">Call</span>
            </Button>
            <Badge variant="secondary" className="hidden sm:flex shrink-0">
              {group?.subject}
            </Badge>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 px-4 py-4">
          {loadingMsgs && (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          )}

          <div className="space-y-5">
            {messages.map((msg) => {
              if (msg.type === "system") {
                return (
                  <div key={msg._id} className="flex justify-center my-2">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground bg-secondary/50 px-3 py-1 rounded-full">
                      {msg.content}
                    </span>
                  </div>
                );
              }

              const isOwn = msg.sender._id === user?._id;

              return (
                <div
                  key={msg._id}
                  className={`flex items-end gap-2 ${isOwn ? "flex-row-reverse" : ""}`}
                >
                  {!isOwn && (
                    <Avatar className="w-8 h-8 shrink-0 shadow-sm border border-border">
                      <AvatarFallback className="text-xs font-bold bg-primary/5">
                        {msg.sender.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  )}

                  <div
                    className={`flex flex-col max-w-[80%] lg:max-w-[70%] ${
                      isOwn ? "items-end" : "items-start"
                    }`}
                  >
                    {!isOwn && (
                      <span className="text-[10px] font-bold text-muted-foreground mb-1 ml-1">
                        {msg.sender.name}
                      </span>
                    )}
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                        isOwn
                          ? "bg-primary text-primary-foreground rounded-br-none"
                          : "bg-card border border-border rounded-bl-none"
                      }`}
                    >
                      {msg.content}
                    </div>
                    <span className="text-[10px] text-muted-foreground mt-1 mx-1 opacity-70">
                      {format(new Date(msg.createdAt), "h:mm a")}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Typing indicator */}
            {typingUsers.length > 0 && (
              <div className="flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex gap-1 px-4 py-3 bg-secondary/30 rounded-2xl rounded-bl-none border border-border/50 shadow-sm">
                  {[0, 150, 300].map((delay) => (
                    <span
                      key={delay}
                      className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-bounce"
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </div>
                <span className="text-[10px] font-medium text-muted-foreground italic">
                  {typingUsers.join(", ")} typing…
                </span>
              </div>
            )}

            <div ref={bottomRef} className="h-4" />
          </div>
        </ScrollArea>

        {/* Input bar */}
        <div className="border-t border-border px-4 py-4 bg-card shrink-0 shadow-[0_-1px_3px_rgba(0,0,0,0.05)]">
          <div className="flex items-center gap-2 max-w-5xl mx-auto">
            <Input
              placeholder="Type a message…"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                emitTyping();
              }}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-secondary/20 border-border/50 focus-visible:ring-primary focus-visible:ring-offset-0 h-11 rounded-xl"
              disabled={sending}
            />
            <Button
              size="icon"
              onClick={sendMessage}
              disabled={!input.trim() || sending}
              className="h-11 w-11 rounded-xl shadow-md transition-transform active:scale-95"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* ── Sidebar (Sessions + Members) ── */}
      <div className="hidden lg:flex flex-col w-72 border-l border-border bg-card shrink-0 overflow-hidden shadow-sm">
        {/* Sessions Section */}
        <div className="flex flex-col max-h-[45%] border-b border-border">
          <div className="flex items-center justify-between px-4 py-4 bg-secondary/5">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center">
                <CalendarIcon className="w-3.5 h-3.5 text-primary" />
              </div>
              <span className="text-sm font-bold tracking-tight">Study Sessions</span>
            </div>
            <Badge variant="outline" className="bg-background text-[10px] h-5">{sessions.length}</Badge>
          </div>
          <ScrollArea className="flex-1 p-3">
            <div className="space-y-3">
              {sessions.length === 0 ? (
                <div className="text-center py-10 px-4">
                  <div className="w-10 h-10 rounded-full bg-secondary/30 flex items-center justify-center mx-auto mb-3">
                    <Clock className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <p className="text-xs font-medium text-muted-foreground">No upcoming sessions</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Keep track of your study time here.</p>
                </div>
              ) : (
                sessions.map((s) => (
                  <div key={s._id} className="p-3 rounded-xl bg-secondary/20 border border-border/50 hover:border-primary/20 transition-colors group relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-primary/40" />
                    <p className="text-xs font-bold mb-2 line-clamp-2 leading-tight group-hover:text-primary transition-colors">{s.title}</p>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground">
                        <CalendarIcon className="w-3 h-3" />
                        {format(new Date(s.scheduledAt), "MMM d, yyyy")}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-medium text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {format(new Date(s.scheduledAt), "h:mm a")} · {s.duration}m
                      </div>
                    </div>
                    {s.status === "ongoing" && (
                      <Badge className="mt-3 text-[9px] h-4 bg-green-500 hover:bg-green-600 animate-pulse border-none">LIVE NOW</Badge>
                    )}
                  </div>
                ))
              )}
              <Link href="/sessions" className="block mt-2">
                <Button variant="outline" size="sm" className="w-full text-[10px] h-8 border-dashed border-2 hover:bg-primary/5 hover:border-primary/30 text-muted-foreground hover:text-primary transition-all">
                  <Plus className="w-3 h-3 mr-1.5" /> Schedule New
                </Button>
              </Link>
            </div>
          </ScrollArea>
        </div>

        {/* Members Section */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-4 bg-secondary/5 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-secondary/30 flex items-center justify-center">
                <Users className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              <span className="text-sm font-bold tracking-tight">Active Members</span>
            </div>
          </div>

          <ScrollArea className="flex-1 p-3">
            <div className="space-y-2">
              {[...(group?.members || [])].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0)).map((m) => (
                <div key={m._id} className="flex flex-col p-2.5 rounded-xl hover:bg-secondary/30 transition-all border border-transparent hover:border-border/50 gap-2">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Avatar className="w-8 h-8 shrink-0 shadow-sm">
                        <AvatarFallback className="text-xs font-bold bg-primary/5">
                          {m.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 border-2 border-card rounded-full" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold truncate">{m.name}</p>
                        {m._id === user?._id && (
                          <Badge className="text-[8px] h-3.5 px-1 bg-primary/10 text-primary hover:bg-primary/10 border-none font-bold">YOU</Badge>
                        )}
                      </div>
                      <p className={`text-[10px] font-medium ${skillColor[m.skillLevel] ?? "text-muted-foreground"}`}>
                        {m.skillLevel}
                      </p>
                    </div>
                  </div>
                  
                  {m._id !== user?._id && typeof m.matchScore === "number" && (
                    <div className="px-0.5">
                      <div className="flex items-center justify-between text-[9px] mb-1.5 font-bold">
                        <span className="text-muted-foreground/70 uppercase tracking-tighter">Match Score</span>
                        <span className="text-primary">{m.matchScore}%</span>
                      </div>
                      <div className="h-1 w-full bg-secondary/50 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary transition-all duration-700 ease-out shadow-[0_0_8px_rgba(var(--primary),0.5)]" 
                          style={{ width: `${m.matchScore}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {group?.admin && (
              <div className="mt-4 px-2 py-3 rounded-xl bg-primary/[0.03] border border-primary/5">
                <p className="text-[9px] uppercase tracking-widest text-primary/60 font-bold mb-1.5 px-1">
                  Organized By
                </p>
                <div className="flex items-center gap-2 px-1">
                  <Avatar className="w-5 h-5 border border-primary/20">
                    <AvatarFallback className="text-[10px] font-bold">{group.admin.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <p className="text-xs font-bold text-primary/80 truncate">
                    {group.admin.name}
                  </p>
                </div>
              </div>
            )}
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
