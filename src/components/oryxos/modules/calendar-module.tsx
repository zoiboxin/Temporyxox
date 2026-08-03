"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  Users,
  Video,
  Coffee,
  Briefcase,
  Bell,
  Flag,
  PartyPopper,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Record<string, any> = {
  meeting: Video,
  task: Briefcase,
  reminder: Bell,
  milestone: Flag,
  holiday: PartyPopper,
};

const TYPE_COLORS: Record<string, string> = {
  meeting: "#0078D4",
  task: "#107C10",
  reminder: "#FFB900",
  milestone: "#D83B01",
  holiday: "#605E5C",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarModule() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<"month" | "list">("month");
  const [addOpen, setAddOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Fetch events for the current month
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);
  const { data, isLoading } = useQuery({
    queryKey: ["calendar-events", year, month],
    queryFn: () =>
      api.get<{ items: any[] }>(
        `/api/calendar/events?from=${firstOfMonth.toISOString()}&to=${lastOfMonth.toISOString()}`
      ),
  });

  const events = data?.items || [];

  // Build calendar grid
  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthLast = new Date(year, month, 0).getDate();

    const days: { date: Date; isCurrentMonth: boolean; events: any[] }[] = [];

    // Previous month padding
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const date = new Date(year, month - 1, prevMonthLast - i);
      days.push({ date, isCurrentMonth: false, events: getEventsForDate(events, date) });
    }
    // Current month
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      days.push({ date, isCurrentMonth: true, events: getEventsForDate(events, date) });
    }
    // Next month padding to fill 6 rows (42 cells)
    const remaining = 42 - days.length;
    for (let d = 1; d <= remaining; d++) {
      const date = new Date(year, month + 1, d);
      days.push({ date, isCurrentMonth: false, events: getEventsForDate(events, date) });
    }
    return days;
  }, [events, year, month]);

  const today = new Date();
  const isToday = (d: Date) =>
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToday = () => setCurrentDate(new Date());

  const upcomingEvents = events
    .filter((e) => new Date(e.start) >= new Date(today.getFullYear(), today.getMonth(), today.getDate()))
    .slice(0, 6);

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#0078D4]">
              <CalendarDays className="h-4 w-4 text-white" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Calendar</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Schedule meetings, tasks, and team events
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-[4px] bg-primary hover:bg-primary/90">
              <Plus className="mr-1.5 h-4 w-4" />
              New Event
            </Button>
          </DialogTrigger>
          <AddEventDialog
            defaultDate={selectedDate || today.toISOString().slice(0, 10)}
            onClose={() => {
              setAddOpen(false);
              setSelectedDate(null);
            }}
          />
        </Dialog>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {/* Calendar */}
        <Card className="rounded-[4px] lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-semibold">
                {currentDate.toLocaleString("en-US", { month: "long", year: "numeric" })}
              </CardTitle>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="rounded-[4px]" onClick={goToday}>
                Today
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-[4px]" onClick={prevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-[4px]" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <div className="ml-2 flex gap-1 rounded-[4px] border border-border p-0.5">
                <button
                  onClick={() => setView("month")}
                  className={cn(
                    "rounded-[4px] px-2 py-1 text-xs font-medium transition-colors",
                    view === "month" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  )}
                >
                  Month
                </button>
                <button
                  onClick={() => setView("list")}
                  className={cn(
                    "rounded-[4px] px-2 py-1 text-xs font-medium transition-colors",
                    view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  )}
                >
                  List
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {view === "month" ? (
              <div>
                {/* Weekday header */}
                <div className="grid grid-cols-7 border-b border-border">
                  {WEEKDAYS.map((d) => (
                    <div
                      key={d}
                      className="py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {d}
                    </div>
                  ))}
                </div>
                {/* Calendar grid */}
                <div className="grid grid-cols-7">
                  {calendarDays.map((day, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setSelectedDate(day.date.toISOString().slice(0, 10));
                        setAddOpen(true);
                      }}
                      className={cn(
                        "group min-h-[88px] border-b border-r border-border/50 p-1.5 text-left transition-colors hover:bg-accent/40",
                        !day.isCurrentMonth && "bg-muted/20",
                        (i + 1) % 7 === 0 && "border-r-0"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded-[4px] text-xs font-medium",
                            isToday(day.date)
                              ? "bg-primary text-primary-foreground"
                              : day.isCurrentMonth
                              ? "text-foreground"
                              : "text-muted-foreground/50"
                          )}
                        >
                          {day.date.getDate()}
                        </span>
                        {day.events.length > 0 && day.isCurrentMonth && (
                          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        )}
                      </div>
                      <div className="mt-1 space-y-0.5">
                        {day.events.slice(0, 3).map((e) => {
                          const color = TYPE_COLORS[e.type] || "#0078D4";
                          return (
                            <div
                              key={e.id}
                              className="truncate rounded-[4px] px-1.5 py-0.5 text-[10px] font-medium"
                              style={{ backgroundColor: `${color}15`, color }}
                            >
                              {!e.allDay && new Date(e.start).getHours() > 0
                                ? new Date(e.start).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
                                : ""}
                              {" "}
                              {e.title}
                            </div>
                          );
                        })}
                        {day.events.length > 3 && (
                          <div className="px-1 text-[10px] text-muted-foreground">
                            +{day.events.length - 3} more
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {events.length === 0 ? (
                  <div className="py-12 text-center">
                    <CalendarDays className="mx-auto h-10 w-10 text-muted-foreground/40" />
                    <p className="mt-2 text-sm text-muted-foreground">No events this month</p>
                  </div>
                ) : (
                  events.map((e) => <EventRow key={e.id} event={e} showDate />)
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming sidebar */}
        <Card className="rounded-[4px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Upcoming</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {upcomingEvents.length === 0 ? (
                <div className="py-6 text-center">
                  <Coffee className="mx-auto h-8 w-8 text-muted-foreground/40" />
                  <p className="mt-2 text-xs text-muted-foreground">No upcoming events</p>
                </div>
              ) : (
                upcomingEvents.map((e) => <EventRow key={e.id} event={e} compact />)
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function getEventsForDate(events: any[], date: Date) {
  return events.filter((e) => {
    const ed = new Date(e.start);
    return (
      ed.getFullYear() === date.getFullYear() &&
      ed.getMonth() === date.getMonth() &&
      ed.getDate() === date.getDate()
    );
  });
}

function EventRow({ event, compact, showDate }: { event: any; compact?: boolean; showDate?: boolean }) {
  const qc = useQueryClient();
  const Icon = TYPE_ICONS[event.type] || CalendarDays;
  const color = TYPE_COLORS[event.type] || "#0078D4";
  const start = new Date(event.start);

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/api/calendar/events?id=${event.id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["calendar-events"] });
      toast.success("Event deleted");
    },
  });

  return (
    <div className="group flex gap-3 rounded-[4px] border border-border/60 bg-card p-3 transition-colors hover:border-border">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px]"
        style={{ backgroundColor: `${color}15` }}
      >
        <Icon className="h-4 w-4" style={{ color }} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold">{event.title}</span>
          <button
            onClick={() => deleteMutation.mutate()}
            className="opacity-0 transition-opacity group-hover:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
          </button>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {event.allDay
              ? "All day"
              : start.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
          </span>
          {showDate && (
            <span>
              {start.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
          )}
          {event.location && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {event.location}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function AddEventDialog({ defaultDate, onClose }: { defaultDate: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "meeting",
    date: defaultDate,
    time: "09:00",
    duration: "60",
    location: "",
    allDay: false,
  });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.title) {
      toast.error("Title is required");
      return;
    }
    setSaving(true);
    const start = new Date(`${form.date}T${form.allDay ? "00:00" : form.time}`);
    const end = form.allDay
      ? null
      : new Date(start.getTime() + parseInt(form.duration) * 60000);
    try {
      await api.post("/api/calendar/events", {
        title: form.title,
        description: form.description || undefined,
        type: form.type,
        start: start.toISOString(),
        end: end?.toISOString(),
        allDay: form.allDay,
        location: form.location || undefined,
        color: TYPE_COLORS[form.type] || "#0078D4",
      });
      qc.invalidateQueries({ queryKey: ["calendar-events"] });
      toast.success("Event created");
      onClose();
    } catch (e: any) {
      toast.error(e.message || "Failed to create event");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="rounded-[4px] sm:max-w-md">
      <DialogHeader>
        <DialogTitle>New Event</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Title</Label>
          <Input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Team standup"
            className="rounded-[4px]"
            autoFocus
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger className="rounded-[4px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[4px]">
                {["meeting", "task", "reminder", "milestone", "holiday"].map((t) => (
                  <SelectItem key={t} value={t} className="rounded-[4px] capitalize">
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="rounded-[4px]"
            />
          </div>
        </div>
        {!form.allDay && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Time</Label>
              <Input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="rounded-[4px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Duration (min)</Label>
              <Select value={form.duration} onValueChange={(v) => setForm({ ...form, duration: v })}>
                <SelectTrigger className="rounded-[4px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[4px]">
                  {["15", "30", "60", "90", "120", "240"].map((d) => (
                    <SelectItem key={d} value={d} className="rounded-[4px]">
                      {d} min
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
        <div className="space-y-1.5">
          <Label>Location</Label>
          <Input
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="e.g. Conference Room A / Zoom"
            className="rounded-[4px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Description</Label>
          <Textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Optional notes"
            className="rounded-[4px]"
            rows={2}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.allDay}
            onChange={(e) => setForm({ ...form, allDay: e.target.checked })}
            className="h-4 w-4 rounded-[4px] accent-primary"
          />
          All-day event
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" className="rounded-[4px]" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            className="rounded-[4px] bg-primary hover:bg-primary/90"
            onClick={submit}
            disabled={saving}
          >
            {saving ? "Creating…" : "Create Event"}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
