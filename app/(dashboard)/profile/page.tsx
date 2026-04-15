"use client";
import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useApi } from "@/hooks/useApi";
import { useAuthStore } from "@/hooks/useAuthStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, X, CheckCircle } from "lucide-react";

const SUBJECTS = ["Mathematics", "Physics", "Chemistry", "Biology", "DBMS", "OS", "DSA", "Web Dev", "Machine Learning", "Networks", "Algorithms", "Statistics"];
const GOALS = [
  { value: "exam_prep", label: "Exam Prep" },
  { value: "coding", label: "Coding Practice" },
  { value: "revision", label: "Revision" },
  { value: "project", label: "Project Work" },
  { value: "research", label: "Research" },
];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const schema = z.object({
  college: z.string().min(2),
  branch: z.string().min(2),
  year: z.coerce.number().min(1).max(6),
  subjects: z.array(z.string()).min(1, "Select at least one subject"),
  skillLevel: z.enum(["Beginner", "Intermediate", "Advanced"]),
  goals: z.array(z.string()).min(1, "Select at least one goal"),
  availability: z.array(z.object({
    day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
    startTime: z.string(),
    endTime: z.string(),
  })).min(1, "Add at least one time slot"),
  studyMode: z.enum(["online", "offline", "both"]),
  bio: z.string().max(500).optional(),
});

type FormData = z.infer<typeof schema>;

export default function ProfilePage() {
  const api = useApi();
  const { user, updateUser } = useAuthStore();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      college: user?.college ?? "",
      branch: user?.branch ?? "",
      year: user?.year ?? 1,
      subjects: user?.subjects ?? [],
      skillLevel: user?.skillLevel ?? "Beginner",
      goals: user?.goals ?? [],
      availability: user?.availability ?? [],
      studyMode: user?.studyMode ?? "online",
      bio: user?.bio ?? "",
    },
  });

  const subjects = watch("subjects") ?? [];
  const goals = watch("goals") ?? [];
  const availability = watch("availability") ?? [];
  const skillLevel = watch("skillLevel");
  const studyMode = watch("studyMode");

  const toggleSubject = (s: string) => {
    setValue("subjects", subjects.includes(s) ? subjects.filter((x) => x !== s) : [...subjects, s]);
  };

  const toggleGoal = (g: string) => {
    setValue("goals", goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g]);
  };

  const addSlot = () => {
    setValue("availability", [...availability, { day: "Mon", startTime: "09:00", endTime: "11:00" }]);
  };

  const removeSlot = (i: number) => {
    setValue("availability", availability.filter((_, idx) => idx !== i));
  };

  const onSubmit = async (data: FormData) => {
    try {
      setError("");
      const res = await api.put("/users/profile", data);
      updateUser(res.data.data.user);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        setError((err as { response: { data: { error: string } } }).response?.data?.error ?? "Failed to save");
      }
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Your Profile</h1>
        <p className="text-muted-foreground mt-1">This info powers your match score — fill it out carefully.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Info */}
        <Card>
          <CardHeader><CardTitle className="text-base">Basic Info</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">College</label>
                <Input placeholder="e.g. MIT" {...register("college")} />
                {errors.college && <p className="text-destructive text-xs mt-1">{errors.college.message}</p>}
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Branch</label>
                <Input placeholder="e.g. Computer Science" {...register("branch")} />
                {errors.branch && <p className="text-destructive text-xs mt-1">{errors.branch.message}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Year</label>
                <Input type="number" min={1} max={6} {...register("year")} />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Bio (optional)</label>
                <Input placeholder="Tell others about yourself" {...register("bio")} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Subjects */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Subjects</CardTitle>
            <CardDescription>Select all subjects you study or want help with</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((s) => (
                <button key={s} type="button" onClick={() => toggleSubject(s)}>
                  <Badge variant={subjects.includes(s) ? "default" : "outline"} className="cursor-pointer">{s}</Badge>
                </button>
              ))}
            </div>
            {errors.subjects && <p className="text-destructive text-xs mt-2">{errors.subjects.message}</p>}
          </CardContent>
        </Card>

        {/* Skill Level */}
        <Card>
          <CardHeader><CardTitle className="text-base">Skill Level</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {(["Beginner", "Intermediate", "Advanced"] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setValue("skillLevel", level)}
                  className={`p-3 rounded-lg border text-sm font-medium transition-colors ${
                    skillLevel === level ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/50"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Goals */}
        <Card>
          <CardHeader><CardTitle className="text-base">Study Goals</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {GOALS.map((g) => (
                <button key={g.value} type="button" onClick={() => toggleGoal(g.value)}>
                  <Badge variant={goals.includes(g.value) ? "default" : "outline"} className="cursor-pointer">{g.label}</Badge>
                </button>
              ))}
            </div>
            {errors.goals && <p className="text-destructive text-xs mt-2">{errors.goals.message}</p>}
          </CardContent>
        </Card>

        {/* Availability */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Availability</CardTitle>
            <CardDescription>When are you free to study? (This heavily impacts matching)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {availability.map((slot, i) => (
              <div key={i} className="flex items-center gap-3">
                <select
                  value={slot.day}
                  onChange={(e) => {
                    const updated = [...availability];
                    updated[i] = { ...updated[i], day: e.target.value as typeof DAYS[number] };
                    setValue("availability", updated);
                  }}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <Input
                  type="time"
                  value={slot.startTime}
                  onChange={(e) => {
                    const updated = [...availability];
                    updated[i] = { ...updated[i], startTime: e.target.value };
                    setValue("availability", updated);
                  }}
                  className="w-32"
                />
                <span className="text-muted-foreground text-sm">to</span>
                <Input
                  type="time"
                  value={slot.endTime}
                  onChange={(e) => {
                    const updated = [...availability];
                    updated[i] = { ...updated[i], endTime: e.target.value };
                    setValue("availability", updated);
                  }}
                  className="w-32"
                />
                <Button type="button" variant="ghost" size="icon" onClick={() => removeSlot(i)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={addSlot}>
              <Plus className="w-4 h-4 mr-2" /> Add time slot
            </Button>
            {errors.availability && <p className="text-destructive text-xs">{errors.availability.message}</p>}
          </CardContent>
        </Card>

        {/* Study Mode */}
        <Card>
          <CardHeader><CardTitle className="text-base">Study Mode</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {(["online", "offline", "both"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setValue("studyMode", mode)}
                  className={`p-3 rounded-lg border text-sm font-medium capitalize transition-colors ${
                    studyMode === mode ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/50"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {error && <p className="text-destructive text-sm text-center">{error}</p>}

        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : saved ? (
            <span className="flex items-center gap-2"><CheckCircle className="w-4 h-4" /> Saved!</span>
          ) : "Save Profile"}
        </Button>
      </form>
    </div>
  );
}
