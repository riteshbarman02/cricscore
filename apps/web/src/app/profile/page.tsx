"use client";

import { useEffect, useState } from "react";
import { Button, Card, ErrorText, Input, Label, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";

export default function ProfilePage() {
  const { user, loading, refresh } = useRequireAuth();
  const [f, setF] = useState({ name: "", role: "", batting_style: "", bowling_style: "", city: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    const p = user.player;
    setF({
      name: p?.name ?? user.full_name,
      role: p?.role ?? "",
      batting_style: p?.batting_style ?? "",
      bowling_style: p?.bowling_style ?? "",
      city: p?.city ?? "",
    });
  }, [user]);

  if (loading || !user) return <p className="text-slate-500">Loading…</p>;

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    try {
      await api("/players/me", {
        body: {
          name: f.name,
          role: f.role || null,
          batting_style: f.batting_style || null,
          bowling_style: f.bowling_style || null,
          city: f.city || null,
        },
      });
      await refresh();
      setMsg("Saved");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <Card className="mx-auto max-w-md">
      <h1 className="mb-4 text-xl font-bold">{user.player ? "Edit player profile" : "Create player profile"}</h1>
      <form onSubmit={save} className="space-y-3">
        <div>
          <Label>Player name</Label>
          <Input required value={f.name} onChange={set("name")} />
        </div>
        <div>
          <Label>Role</Label>
          <Select value={f.role} onChange={set("role")}>
            <option value="">—</option>
            <option value="batter">Batter</option>
            <option value="bowler">Bowler</option>
            <option value="all_rounder">All-rounder</option>
            <option value="wicket_keeper">Wicket-keeper</option>
          </Select>
        </div>
        <div>
          <Label>Batting style</Label>
          <Select value={f.batting_style} onChange={set("batting_style")}>
            <option value="">—</option>
            <option value="Right-hand">Right-hand</option>
            <option value="Left-hand">Left-hand</option>
          </Select>
        </div>
        <div>
          <Label>Bowling style</Label>
          <Input placeholder="e.g. Right-arm medium" value={f.bowling_style} onChange={set("bowling_style")} />
        </div>
        <div>
          <Label>City</Label>
          <Input value={f.city} onChange={set("city")} />
        </div>
        <ErrorText>{error}</ErrorText>
        {msg && <p className="text-sm text-green-700">{msg}</p>}
        <Button type="submit">Save</Button>
      </form>
    </Card>
  );
}
