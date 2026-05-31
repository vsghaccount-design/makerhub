import { useState } from "react";
import { CATEGORIES, STATUSES } from "../data/projects";

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };
const STATUS_COLORS = {
  "Not Started": "#6B6455",
  "In Progress": "#F4A035",
  "On Hold": "#5B8FBF",
  "Complete": "#6BAF7A",
};

export default function ProjectList({ projects, onOpen, onNew }) {
  const [filter, setFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = projects.filter(p => {
    if (filter !== "all" && p.category !== filter) return false;
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (search && !p.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const inProgress = projects.filter(p => p.status === "In Progress").length;
  const complete = projects.filter(p => p.status === "Complete").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Stats bar */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {[
          { label: "Total", value: projects.length },
          { label: "In Progress", value: inProgress, color: "#F4A035" },
          { label: "Complete", value: complete, color: "#6BAF7A" },
        ].map(s => (
          <div key={s.label} style={{
            background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8,
            padding: "10px 16px", display: "flex", gap: 10, alignItems: "center",
          }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: 24, color: s.color || "var(--amber)", lineHeight: 1 }}>{s.value}</span>
            <span style={{ fontSize: 12, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Search + filters */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search projects…"
          style={{
            background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8,
            color: "var(--text)", padding: "9px 14px", fontSize: 14, outline: "none", width: "100%",
          }}
        />
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button onClick={() => setFilter("all")} className="btn" style={{
            background: filter === "all" ? "var(--amber-dim)" : "transparent",
            border: `1px solid ${filter === "all" ? "rgba(244,160,53,0.3)" : "var(--border)"}`,
            color: filter === "all" ? "var(--amber)" : "var(--text3)", fontSize: 12, padding: "5px 12px",
          }}>All</button>
          {CATEGORIES.map(c => (
            <button key={c.id} onClick={() => setFilter(c.id)} className="btn" style={{
              background: filter === c.id ? `${c.color}18` : "transparent",
              border: `1px solid ${filter === c.id ? c.color + "44" : "var(--border)"}`,
              color: filter === c.id ? c.color : "var(--text3)", fontSize: 12, padding: "5px 12px",
            }}>{c.icon} {c.label}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button onClick={() => setStatusFilter("all")} className="btn" style={{
            background: statusFilter === "all" ? "rgba(255,255,255,0.06)" : "transparent",
            border: `1px solid ${statusFilter === "all" ? "var(--border2)" : "var(--border)"}`,
            color: statusFilter === "all" ? "var(--text)" : "var(--text3)", fontSize: 11, padding: "4px 10px",
          }}>All Status</button>
          {STATUSES.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)} className="btn" style={{
              background: statusFilter === s ? `${STATUS_COLORS[s]}18` : "transparent",
              border: `1px solid ${statusFilter === s ? STATUS_COLORS[s] + "55" : "var(--border)"}`,
              color: statusFilter === s ? STATUS_COLORS[s] : "var(--text3)", fontSize: 11, padding: "4px 10px",
            }}>{s}</button>
          ))}
        </div>
      </div>

      {/* Project grid */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text3)" }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>🔧</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 13 }}>No projects found</div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
          {filtered.map(p => <ProjectCard key={p.id} project={p} onOpen={() => onOpen(p.id)} />)}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project: p, onOpen }) {
  const cat = CATEGORIES.find(c => c.id === p.category);
  const done = (p.steps || []).filter(s => s.done).length;
  const total = (p.steps || []).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const statusColor = STATUS_COLORS[p.status] || "var(--text3)";

  return (
    <div onClick={onOpen} className="card" style={{ padding: 18, cursor: "pointer", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <span style={{ fontSize: 11, color: cat?.color || "var(--text3)", fontFamily: "var(--font-mono)" }}>
          {cat?.icon} {cat?.label?.toUpperCase()}
        </span>
        <span className="tag" style={{ background: `${statusColor}18`, color: statusColor, border: `1px solid ${statusColor}33` }}>
          {p.status}
        </span>
      </div>

      <div style={{ fontFamily: "var(--font-display)", fontSize: 20, color: "var(--text)", letterSpacing: 0.5, lineHeight: 1.2 }}>
        {p.title}
      </div>

      <div style={{ display: "flex", gap: 10, fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>
        <span>{p.difficulty}</span>
        {p.priority && <span style={{ color: p.priority === "High" ? "var(--amber)" : "var(--text3)" }}>● {p.priority}</span>}
      </div>

      {total > 0 && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "var(--text3)", fontFamily: "var(--font-mono)", marginBottom: 5 }}>
            <span>{done}/{total} steps</span><span>{pct}%</span>
          </div>
          <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 99 }}>
            <div style={{ height: "100%", width: `${pct}%`, background: cat?.color || "var(--amber)", borderRadius: 99, transition: "width 0.4s" }} />
          </div>
        </div>
      )}

      {p.budget?.total > 0 && (
        <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--font-mono)" }}>
          💰 ${p.budget.spent || 0} / ${p.budget.total}
        </div>
      )}
    </div>
  );
}
