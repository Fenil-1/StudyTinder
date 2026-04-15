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
import { Send, Users, ArrowLeft } from "lucide-react";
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
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loadingMsgs, setLoadingMsgs] = useState(true);

  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout>>();

  // Init socket connection
  useEffect(() => {
    const s = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3000", {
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
      // Remove by userId — we stored userName so filter by checking
      setTypingUsers((prev) => prev.filter((_, i) => i !== 0)); // simple pop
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

  // Load group info + message history
  useEffect(() => {
    Promise.all([
      api.get(`/groups/${groupId}`),
      api.get(`/groups/${groupId}/messages?limit=50`),
    ])
      .then(([gRes, mRes]) => {
        setGroup(gRes.data.data.group);
        setMessages(mRes.data.data.messages);
      })
      .finally(() => setLoadingMsgs(false));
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
      setInput(content); // restore on failure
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

  return (
    <div className="flex h-screen overflow-hidden">
      {/* ── Main chat column ── */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-border bg-card shrink-0">
          <Link href="/chat">
            <Button variant="ghost" size="icon" className="shrink-0">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold truncate">{group?.name ?? "Loading…"}</h2>
            <p className="text-xs text-muted-foreground">
              {group?.subject} · {group?.members.length ?? 0} members
            </p>
          </div>
          <Badge variant="secondary" className="shrink-0">
            {group?.subject}
          </Badge>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 px-5 py-4">
          {loadingMsgs && (
            <p className="text-center text-sm text-muted-foreground py-8">
              Loading messages…
            </p>
          )}

          <div className="space-y-4">
            {messages.map((msg) => {
              if (msg.type === "system") {
                return (
                  <div key={msg._id} className="flex justify-center">
                    <span className="text-xs text-muted-foreground bg-secondary px-3 py-1 rounded-full">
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
                    <Avatar className="w-7 h-7 shrink-0">
                      <AvatarFallback className="text-xs">
                        {msg.sender.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  )}

                  <div
                    className={`flex flex-col max-w-xs lg:max-w-md ${
                      isOwn ? "items-end" : "items-start"
                    }`}
                  >
                    {!isOwn && (
                      <span className="text-xs text-muted-foreground mb-1 ml-1">
                        {msg.sender.name}
                      </span>
                    )}
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        isOwn
                          ? "bg-primary text-primary-foreground rounded-br-sm"
                          : "bg-secondary rounded-bl-sm"
                      }`}
                    >
                      {msg.content}
                    </div>
                    <span className="text-xs text-muted-foreground mt-1 mx-1">
                      {format(new Date(msg.createdAt), "h:mm a")}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Typing indicator */}
            {typingUsers.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex gap-1 px-4 py-3 bg-secondary rounded-2xl rounded-bl-sm">
                  {[0, 150, 300].map((delay) => (
                    <span
                      key={delay}
                      className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce"
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">
                  {typingUsers.join(", ")} typing…
                </span>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        {/* Input bar */}
        <div className="border-t border-border px-4 py-3 bg-card shrink-0">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Type a message…"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                emitTyping();
              }}
              onKeyDown={handleKeyDown}
              className="flex-1"
              disabled={sending}
            />
            <Button
              size="icon"
              onClick={sendMessage}
              disabled={!input.trim() || sending}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ── Members sidebar ── */}
      <div className="hidden lg:flex flex-col w-60 border-l border-border bg-card shrink-0">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">
            Members ({group?.members.length ?? 0})
          </span>
        </div>

        <ScrollArea className="flex-1 p-3">
          <div className="space-y-2">
            {group?.members.map((m) => (
              <div key={m._id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-secondary/50 transition-colors">
                <Avatar className="w-7 h-7 shrink-0">
                  <AvatarFallback className="text-xs">
                    {m.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{m.name}</p>
                  <p className={`text-xs ${skillColor[m.skillLevel] ?? "text-muted-foreground"}`}>
                    {m.skillLevel}
                  </p>
                </div>
                {m._id === user?._id && (
                  <Badge variant="secondary" className="text-xs px-1.5">You</Badge>
                )}
              </div>
            ))}
          </div>

          {group?.admin && (
            <>
              <Separator className="my-3" />
              <p className="text-xs text-muted-foreground px-2">
                Admin: {group.admin.name}
              </p>
            </>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}
